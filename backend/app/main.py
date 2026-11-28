from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
import json
import uuid
from urllib.parse import urlparse
import httpx
from fastapi import FastAPI, Depends, File, Form, HTTPException, Query, Request, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.concurrency import run_in_threadpool
from sqlalchemy import or_, select, func
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import Base, SessionLocal, engine, get_db
from app.data.seed import seed_database
from app.models import (
    AdminUser, AuditLog, GovernmentAgency, Helpline, Lawyer, LegalAidCenter,
    LegalArticle, LegalDocument, LegalDocumentChunk, OfficialSource, SiteSetting
)
from app.schemas import (
    AdminLogin, AnonymousChatRequest, AnonymousSession, ChatRequest,
    DocumentAnalysisRequest
)
from app.services.ai import answer_chat, analyze_document, stream_chat, DISCLAIMER
from app.services.documents import DOCUMENT_SESSIONS, extract_document, delete_extraction, validate_extraction
from app.services.retrieval import FACTS, retrieve
from app.services.security import (
    create_admin_cookie, enforce_rate_limit, require_admin, require_admin_csrf, verify_password
)
from app.services.ai import ingest_embeddings


ANONYMOUS_SESSIONS: dict[str, dict] = {}
MODEL_MAP = {
    "helplines": Helpline,
    "agencies": GovernmentAgency,
    "lawyers": Lawyer,
    "legal-aid": LegalAidCenter,
    "rights": LegalArticle,
    "sources": OfficialSource,
    "settings": SiteSetting
}
EDITABLE_FIELDS = {
    "helplines": {"name", "category", "phone_number", "department", "state", "coverage", "operating_hours", "official_url", "source_id", "verification_status", "verified_at", "publication_status"},
    "agencies": {"name", "slug", "category", "description", "jurisdiction", "responsibilities", "issue_keywords", "official_url", "complaint_portal", "source_id", "verification_status", "verified_at", "publication_status"},
    "lawyers": {"name", "specialization", "city", "state", "public_contact", "professional_source", "verification_status", "verified_at", "publication_status"},
    "legal-aid": {"name", "center_type", "address", "state", "district", "public_contact", "official_url", "source_id", "verification_status", "verified_at", "publication_status"},
    "rights": {"title", "slug", "category", "summary", "content", "practical_example", "common_misunderstandings", "language", "legal_reference", "source_url", "source_id", "publication_status", "reviewed_at"},
    "sources": {"key", "name", "url", "source_type", "jurisdiction", "last_checked_at", "verification_status", "notes"},
    "settings": {"key", "value"}
}
ANONYMOUS_TTL = settings.session_ttl_seconds


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if settings.app_env.lower() == "production":
        secret_key = settings.secret_key.strip()
        known_placeholders = ("development-only-change-this-before-deployment", "replace-with", "change-me", "your-secret")
        if len(secret_key) < 32 or any(marker in secret_key.lower() for marker in known_placeholders):
            raise RuntimeError("Production requires a unique SECRET_KEY with at least 32 characters.")
        if not settings.cookie_secure:
            raise RuntimeError("Production admin cookies require COOKIE_SECURE=true.")
    if settings.auto_create_schema and settings.database_url.startswith("sqlite"):
        Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield
    ANONYMOUS_SESSIONS.clear()
    DOCUMENT_SESSIONS.clear()


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="Public legal information, official-resource directories and privacy-conscious document processing.",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Requested-With"]
)


@app.middleware("http")
async def request_safety_headers(request: Request, call_next):
    content_length = request.headers.get("content-length")
    if request.url.path.endswith("/documents/extract") and content_length:
        try:
            if int(content_length) > settings.upload_limit_bytes + 256 * 1024:
                return Response(status_code=413, content="Upload exceeds the configured limit.")
        except ValueError:
            return Response(status_code=400, content="Invalid content length.")
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Cache-Control"] = "no-store" if request.url.path.startswith("/api/v1/anonymous") or request.url.path.startswith("/api/v1/documents") else "no-cache"
    return response


def _page(items, total: int, limit: int, offset: int) -> dict:
    return {"items": items, "count": total, "limit": limit, "offset": offset}


def _public_record(record) -> dict:
    return {column.name: getattr(record, column.name) for column in record.__table__.columns}


def _clean_anonymous_sessions() -> None:
    now = datetime.now(timezone.utc)
    for session_id, session in list(ANONYMOUS_SESSIONS.items()):
        if session["expires_at"] < now:
            ANONYMOUS_SESSIONS.pop(session_id, None)


def _admin(request: Request, db: Session) -> AdminUser:
    return require_admin(request, db)


@app.get("/api/v1/health")
def health():
    return {
        "status": "ok",
        "service": "law-at-ease-api",
        "ai_configured": settings.ai_ready,
        "ocr_configured": bool(settings.tesseract_cmd),
        "timestamp": datetime.now(timezone.utc).isoformat()
    }


@app.get("/api/v1/helplines")
def list_helplines(
    q: str = Query(default="", max_length=160),
    category: str = Query(default="", max_length=120),
    state: str = Query(default="", max_length=120),
    level: str = Query(default="", max_length=30),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db)
):
    filters = [Helpline.publication_status == "published", Helpline.verification_status == "verified"]
    if q.strip():
        pattern = f"%{q.strip()}%"
        filters.append(or_(Helpline.name.ilike(pattern), Helpline.category.ilike(pattern), Helpline.department.ilike(pattern), Helpline.phone_number.ilike(pattern)))
    if category:
        filters.append(Helpline.category == category)
    if state and state != "All":
        filters.append(or_(Helpline.state == state, Helpline.state == "All India"))
    if level.lower() == "state":
        filters.append(Helpline.coverage == "State")
    elif level.lower() == "national":
        filters.append(Helpline.coverage == "National")
    total = db.scalar(select(func.count()).select_from(Helpline).where(*filters)) or 0
    items = db.scalars(select(Helpline).where(*filters).order_by(Helpline.category, Helpline.name).limit(limit).offset(offset)).all()
    return _page([_public_record(item) for item in items], total, limit, offset)


@app.get("/api/v1/helplines/{helpline_id}")
def get_helpline(helpline_id: int, db: Session = Depends(get_db)):
    item = db.get(Helpline, helpline_id)
    if not item or item.publication_status != "published" or item.verification_status != "verified":
        raise HTTPException(status_code=404, detail="Helpline not found.")
    return _public_record(item)


@app.get("/api/v1/emergency")
def emergency_resources(db: Session = Depends(get_db)):
    items = db.scalars(
        select(Helpline).where(Helpline.publication_status == "published", Helpline.verification_status == "verified")
        .order_by(Helpline.category, Helpline.name)
    ).all()
    return {"items": [_public_record(item) for item in items], "verified_at": "2026-11-28"}


@app.get("/api/v1/agencies")
def list_agencies(
    q: str = Query(default="", max_length=160),
    category: str = Query(default="", max_length=120),
    issue: str = Query(default="", max_length=240),
    limit: int = Query(default=30, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db)
):
    filters = [GovernmentAgency.publication_status == "published", GovernmentAgency.verification_status == "verified"]
    if q.strip():
        pattern = f"%{q.strip()}%"
        filters.append(or_(GovernmentAgency.name.ilike(pattern), GovernmentAgency.category.ilike(pattern), GovernmentAgency.description.ilike(pattern)))
    if category:
        filters.append(GovernmentAgency.category == category)
    total = db.scalar(select(func.count()).select_from(GovernmentAgency).where(*filters)) or 0
    items = db.scalars(select(GovernmentAgency).where(*filters).order_by(GovernmentAgency.category, GovernmentAgency.name).limit(limit).offset(offset)).all()
    records = [_public_record(item) for item in items]
    if issue:
        terms = {term.lower() for term in issue.split() if len(term) > 2}
        for record in records:
            keywords = {value.lower() for value in record.get("issue_keywords", [])}
            record["match_score"] = sum(1 for term in terms if any(term in keyword or keyword in term for keyword in keywords))
        records = [item for item in records if item["match_score"] > 0]
        records.sort(key=lambda item: item["match_score"], reverse=True)
        total = len(records)
    return _page(records, total, limit, offset)


@app.get("/api/v1/agencies/{slug}")
def get_agency(slug: str, db: Session = Depends(get_db)):
    item = db.scalar(select(GovernmentAgency).where(GovernmentAgency.slug == slug, GovernmentAgency.publication_status == "published", GovernmentAgency.verification_status == "verified"))
    if not item:
        raise HTTPException(status_code=404, detail="Agency not found.")
    return _public_record(item)


@app.get("/api/v1/lawyers")
def list_lawyers(
    q: str = Query(default="", max_length=160),
    state: str = Query(default="", max_length=120),
    city: str = Query(default="", max_length=120),
    specialization: str = Query(default="", max_length=160),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db)
):
    filters = [Lawyer.publication_status == "published", Lawyer.verification_status == "verified"]
    if q:
        pattern = f"%{q}%"
        filters.append(or_(Lawyer.name.ilike(pattern), Lawyer.specialization.ilike(pattern), Lawyer.city.ilike(pattern), Lawyer.state.ilike(pattern)))
    if state:
        filters.append(Lawyer.state == state)
    if city:
        filters.append(Lawyer.city == city)
    if specialization:
        filters.append(Lawyer.specialization == specialization)
    total = db.scalar(select(func.count()).select_from(Lawyer).where(*filters)) or 0
    items = db.scalars(select(Lawyer).where(*filters).order_by(Lawyer.state, Lawyer.city, Lawyer.name).limit(limit).offset(offset)).all()
    return _page([_public_record(item) for item in items], total, limit, offset)


@app.get("/api/v1/legal-aid")
def list_legal_aid(db: Session = Depends(get_db)):
    items = db.scalars(select(LegalAidCenter).where(LegalAidCenter.publication_status == "published", LegalAidCenter.verification_status == "verified")).all()
    return {"items": [_public_record(item) for item in items]}


@app.get("/api/v1/rights")
def list_rights(
    q: str = Query(default="", max_length=160),
    category: str = Query(default="", max_length=120),
    limit: int = Query(default=40, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db)
):
    filters = [LegalArticle.publication_status == "published"]
    if q:
        pattern = f"%{q}%"
        filters.append(or_(LegalArticle.title.ilike(pattern), LegalArticle.category.ilike(pattern), LegalArticle.summary.ilike(pattern), LegalArticle.legal_reference.ilike(pattern)))
    if category:
        filters.append(LegalArticle.category == category)
    total = db.scalar(select(func.count()).select_from(LegalArticle).where(*filters)) or 0
    items = db.scalars(select(LegalArticle).where(*filters).order_by(LegalArticle.category, LegalArticle.title).limit(limit).offset(offset)).all()
    return _page([_public_record(item) for item in items], total, limit, offset)


@app.get("/api/v1/rights/{slug}")
def get_rights_article(slug: str, db: Session = Depends(get_db)):
    item = db.scalar(select(LegalArticle).where(LegalArticle.slug == slug, LegalArticle.publication_status == "published"))
    if not item:
        raise HTTPException(status_code=404, detail="Article not found.")
    return _public_record(item)


@app.get("/api/v1/resources")
def list_resources(db: Session = Depends(get_db)):
    sources = db.scalars(select(OfficialSource).where(OfficialSource.verification_status == "verified").order_by(OfficialSource.name)).all()
    return {"items": [_public_record(item) for item in sources]}


@app.get("/api/v1/search")
def search_public(q: str = Query(min_length=2, max_length=160), db: Session = Depends(get_db)):
    pattern = f"%{q.strip()}%"
    agencies = db.scalars(select(GovernmentAgency).where(GovernmentAgency.publication_status == "published", GovernmentAgency.verification_status == "verified", or_(GovernmentAgency.name.ilike(pattern), GovernmentAgency.description.ilike(pattern))).limit(10)).all()
    helplines = db.scalars(select(Helpline).where(Helpline.publication_status == "published", Helpline.verification_status == "verified", or_(Helpline.name.ilike(pattern), Helpline.category.ilike(pattern))).limit(10)).all()
    rights = db.scalars(select(LegalArticle).where(LegalArticle.publication_status == "published", or_(LegalArticle.title.ilike(pattern), LegalArticle.summary.ilike(pattern))).limit(10)).all()
    return {"agencies": [_public_record(item) for item in agencies], "helplines": [_public_record(item) for item in helplines], "rights": [_public_record(item) for item in rights]}


@app.post("/api/v1/ai/retrieve")
async def retrieve_resources(payload: dict, request: Request, db: Session = Depends(get_db)):
    enforce_rate_limit(f"retrieve:{request.client.host if request.client else 'unknown'}", 60, 60)
    query = str(payload.get("query", ""))[:2000]
    if not query.strip():
        raise HTTPException(status_code=422, detail="Enter a question to search verified sources.")
    contexts = await retrieve(query, db)
    return {"items": [{"title": item.title, "url": item.url, "snippet": item.snippet} for item in contexts]}


@app.post("/api/v1/ai/chat")
async def ai_chat(payload: ChatRequest, request: Request, db: Session = Depends(get_db)):
    enforce_rate_limit(f"ai:{request.client.host if request.client else 'unknown'}", settings.rate_limit, 60)
    return await answer_chat(payload, db)


@app.post("/api/v1/ai/chat/stream")
async def ai_chat_stream(payload: ChatRequest, request: Request, db: Session = Depends(get_db)):
    enforce_rate_limit(f"ai-stream:{request.client.host if request.client else 'unknown'}", settings.rate_limit, 60)
    citations, chunks = await stream_chat(payload, db)

    async def events():
        yield "event: citations\ndata: " + json.dumps([item.model_dump() for item in citations], ensure_ascii=False) + "\n\n"
        try:
            async for chunk in chunks:
                yield "event: delta\ndata: " + json.dumps(chunk, ensure_ascii=False) + "\n\n"
            yield "event: done\ndata: {}\n\n"
        except HTTPException as exc:
            yield "event: error\ndata: " + json.dumps({"detail": exc.detail}, ensure_ascii=False) + "\n\n"
        except httpx.HTTPError:
            yield "event: error\ndata: " + json.dumps({"detail": "The configured AI provider is unavailable. Please retry later."}, ensure_ascii=False) + "\n\n"

    return StreamingResponse(events(), media_type="text/event-stream", headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"})


@app.post("/api/v1/documents/extract")
async def extract_uploaded_document(file: UploadFile = File(...)):
    try:
        data = await file.read(settings.upload_limit_bytes + 1)
        return await run_in_threadpool(extract_document, file.filename or "upload", file.content_type or "application/octet-stream", data)
    finally:
        await file.close()


@app.post("/api/v1/documents/analyze")
async def analyze_uploaded_document(payload: DocumentAnalysisRequest, request: Request, db: Session = Depends(get_db)):
    enforce_rate_limit(f"document:{request.client.host if request.client else 'unknown'}", 6, 60)
    validate_extraction(payload.extraction_id, payload.text)
    analysis = await analyze_document(payload, db)
    delete_extraction(payload.extraction_id)
    return {"analysis": analysis.model_dump(), "disclaimer": DISCLAIMER}


@app.delete("/api/v1/documents/session")
def delete_document_session(extraction_id: str | None = Query(default=None, max_length=80)):
    delete_extraction(extraction_id)
    return {"deleted": True}


@app.post("/api/v1/anonymous/session", response_model=AnonymousSession)
def create_anonymous_session(request: Request):
    _clean_anonymous_sessions()
    enforce_rate_limit(f"anonymous:{request.client.host if request.client else 'unknown'}", 20, 60)
    session_id = str(uuid.uuid4())
    ANONYMOUS_SESSIONS[session_id] = {
        "messages": [],
        "expires_at": datetime.now(timezone.utc) + timedelta(seconds=ANONYMOUS_TTL)
    }
    return {"session_id": session_id, "expires_in_seconds": ANONYMOUS_TTL}


@app.post("/api/v1/anonymous/chat")
async def anonymous_chat(payload: AnonymousChatRequest, request: Request, db: Session = Depends(get_db)):
    _clean_anonymous_sessions()
    session = ANONYMOUS_SESSIONS.get(payload.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="The temporary session expired. Start a new anonymous session.")
    enforce_rate_limit(f"anonymous-chat:{request.client.host if request.client else 'unknown'}", settings.rate_limit, 60)
    messages = [*session["messages"], {"role": "user", "content": payload.message}]
    response = await answer_chat(ChatRequest(messages=messages, language=payload.language, anonymous=True), db)
    session["messages"] = [*messages, {"role": "assistant", "content": response.answer}][-24:]
    session["expires_at"] = datetime.now(timezone.utc) + timedelta(seconds=ANONYMOUS_TTL)
    return response


@app.delete("/api/v1/anonymous/session")
def delete_anonymous_session(session_id: str = Query(min_length=12, max_length=80)):
    ANONYMOUS_SESSIONS.pop(session_id, None)
    return {"deleted": True}


@app.post("/api/v1/admin/login")
def admin_login(payload: AdminLogin, request: Request, response: Response, db: Session = Depends(get_db)):
    require_admin_csrf(request)
    client_ip = request.client.host if request.client else "unknown"
    enforce_rate_limit(f"admin-login:{client_ip}", 5, 900)
    admin = db.scalar(select(AdminUser).where(func.lower(AdminUser.email) == payload.email.lower()))
    if not admin or not admin.is_active or not verify_password(admin.password_hash, payload.password):
        raise HTTPException(status_code=401, detail="Email or password is incorrect.")
    response.set_cookie(
        key="law_admin_session",
        value=create_admin_cookie(admin.id),
        httponly=True,
        secure=settings.cookie_secure,
        samesite="none" if settings.cookie_secure else "strict",
        max_age=8 * 60 * 60,
        path="/"
    )
    return {"authenticated": True, "email": admin.email, "role": admin.role}


@app.post("/api/v1/admin/logout")
def admin_logout(request: Request, response: Response):
    require_admin_csrf(request)
    response.delete_cookie("law_admin_session", path="/", httponly=True, secure=settings.cookie_secure, samesite="strict")
    return {"logged_out": True}


@app.get("/api/v1/admin/dashboard")
def admin_dashboard(request: Request, db: Session = Depends(get_db)):
    admin = _admin(request, db)
    return {
        "admin": {"email": admin.email, "role": admin.role},
        "counts": {
            "helplines": db.scalar(select(func.count()).select_from(Helpline)) or 0,
            "agencies": db.scalar(select(func.count()).select_from(GovernmentAgency)) or 0,
            "lawyers": db.scalar(select(func.count()).select_from(Lawyer)) or 0,
            "legal_aid": db.scalar(select(func.count()).select_from(LegalAidCenter)) or 0,
            "rights": db.scalar(select(func.count()).select_from(LegalArticle)) or 0,
            "sources": db.scalar(select(func.count()).select_from(OfficialSource)) or 0,
            "rag_documents": db.scalar(select(func.count()).select_from(LegalDocument)) or 0,
            "pending_review": db.scalar(select(func.count()).select_from(LegalArticle).where(LegalArticle.publication_status != "published")) or 0
        },
        "recent_activity": [
            {"action": item.action, "resource_type": item.resource_type, "created_at": item.created_at.isoformat()}
            for item in db.scalars(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(10)).all()
        ],
        "privacy": "Anonymous conversations and private document contents are not stored in the database or exposed to administrators."
    }


def _resource_type(value: str):
    model = MODEL_MAP.get(value)
    if not model or value not in EDITABLE_FIELDS:
        raise HTTPException(status_code=404, detail="Unknown resource type.")
    return model


def _validate_publication(db: Session, resource_type: str, fields: dict, record=None):
    verification = fields.get("verification_status", getattr(record, "verification_status", "pending"))
    publication = fields.get("publication_status", getattr(record, "publication_status", "draft"))
    if resource_type == "sources" and verification == "verified":
        url = fields.get("url", getattr(record, "url", ""))
        host = (urlparse(str(url)).hostname or "").lower()
        official_domain = host.endswith(".gov.in") or host.endswith(".nic.in") or host == "rbi.org.in" or host.endswith(".rbi.org.in")
        if urlparse(str(url)).scheme != "https" or not official_domain:
            raise HTTPException(status_code=422, detail="A verified source must use HTTPS on a recognized official government or regulator domain.")
    if publication != "published" or verification != "verified" or resource_type in {"sources", "settings"}:
        return
    if resource_type == "lawyers":
        professional_source = fields.get("professional_source", getattr(record, "professional_source", ""))
        if not str(professional_source or "").startswith("https://"):
            raise HTTPException(status_code=422, detail="A published lawyer profile requires an HTTPS public professional source.")
        return
    source_id = fields.get("source_id", getattr(record, "source_id", None))
    source = db.get(OfficialSource, source_id) if source_id else None
    if not source or source.verification_status != "verified":
        raise HTTPException(status_code=422, detail="A published resource requires a verified official source record.")


def _coerce_fields(fields: dict) -> dict:
    datetime_fields = {"verified_at", "reviewed_at", "last_checked_at"}
    for key in datetime_fields.intersection(fields):
        value = fields[key]
        if isinstance(value, str) and value:
            try:
                fields[key] = datetime.fromisoformat(value.replace("Z", "+00:00"))
            except ValueError as exc:
                raise HTTPException(status_code=422, detail=f"{key} must be an ISO 8601 date or datetime.") from exc
    return fields


def _audit(db: Session, admin: AdminUser, action: str, resource_type: str, resource_id: str | None = None):
    db.add(AuditLog(admin_id=admin.id, action=action, resource_type=resource_type, resource_id=resource_id))
    db.commit()


@app.get("/api/v1/admin/resources/{resource_type}")
def admin_list_resources(resource_type: str, request: Request, limit: int = Query(default=100, ge=1, le=500), offset: int = Query(default=0, ge=0), db: Session = Depends(get_db)):
    _admin(request, db)
    model = _resource_type(resource_type)
    total = db.scalar(select(func.count()).select_from(model)) or 0
    items = db.scalars(select(model).order_by(model.id).limit(limit).offset(offset)).all()
    return _page([_public_record(item) for item in items], total, limit, offset)


@app.post("/api/v1/admin/resources/{resource_type}")
def admin_create_resource(resource_type: str, payload: dict, request: Request, db: Session = Depends(get_db)):
    admin = _admin(request, db)
    require_admin_csrf(request)
    model = _resource_type(resource_type)
    fields = {key: value for key, value in payload.items() if key in EDITABLE_FIELDS[resource_type]}
    if not fields:
        raise HTTPException(status_code=422, detail="Provide at least one supported resource field.")
    fields = _coerce_fields(fields)
    _validate_publication(db, resource_type, fields)
    record = model(**fields)
    db.add(record)
    db.commit()
    db.refresh(record)
    _audit(db, admin, "create", resource_type, str(record.id))
    return _public_record(record)


@app.patch("/api/v1/admin/resources/{resource_type}/{resource_id}")
def admin_update_resource(resource_type: str, resource_id: int, payload: dict, request: Request, db: Session = Depends(get_db)):
    admin = _admin(request, db)
    require_admin_csrf(request)
    model = _resource_type(resource_type)
    record = db.get(model, resource_id)
    if not record:
        raise HTTPException(status_code=404, detail="Resource not found.")
    fields = {key: value for key, value in payload.items() if key in EDITABLE_FIELDS[resource_type]}
    fields = _coerce_fields(fields)
    _validate_publication(db, resource_type, fields, record)
    for key, value in fields.items():
        setattr(record, key, value)
    db.commit()
    db.refresh(record)
    _audit(db, admin, "update", resource_type, str(record.id))
    return _public_record(record)


@app.delete("/api/v1/admin/resources/{resource_type}/{resource_id}")
def admin_delete_resource(resource_type: str, resource_id: int, request: Request, db: Session = Depends(get_db)):
    admin = _admin(request, db)
    require_admin_csrf(request)
    model = _resource_type(resource_type)
    record = db.get(model, resource_id)
    if not record:
        raise HTTPException(status_code=404, detail="Resource not found.")
    if hasattr(record, "publication_status"):
        record.publication_status = "archived"
        action = "archive"
    else:
        db.delete(record)
        action = "delete"
    db.commit()
    _audit(db, admin, action, resource_type, str(resource_id))
    return {"archived": action == "archive", "deleted": action == "delete"}


@app.get("/api/v1/admin/sources")
def admin_sources(request: Request, db: Session = Depends(get_db)):
    _admin(request, db)
    rows = db.scalars(select(OfficialSource).order_by(OfficialSource.name)).all()
    return {"items": [_public_record(item) for item in rows]}


@app.get("/api/v1/admin/documents")
def admin_documents(request: Request, db: Session = Depends(get_db)):
    _admin(request, db)
    rows = db.scalars(select(LegalDocument).order_by(LegalDocument.created_at.desc())).all()
    return {"items": [_public_record(item) for item in rows]}


@app.post("/api/v1/admin/documents/ingest")
async def admin_ingest_document(payload: dict, request: Request, db: Session = Depends(get_db)):
    admin = _admin(request, db)
    require_admin_csrf(request)
    title = str(payload.get("title", "")).strip()[:240]
    source_url = str(payload.get("source_url", "")).strip()
    content = str(payload.get("content", "")).strip()
    host = (urlparse(source_url).hostname or "").lower()
    allowed_host = host.endswith(".gov.in") or host == "gov.in" or host.endswith(".nic.in") or host.endswith(".indiacode.nic.in")
    if not title or not content or len(content) < 100 or len(content) > 200000:
        raise HTTPException(status_code=422, detail="Provide a title and 100–200,000 characters of reviewed source text.")
    if urlparse(source_url).scheme != "https" or not allowed_host:
        raise HTTPException(status_code=422, detail="RAG sources must use HTTPS on an official .gov.in or .nic.in domain.")
    source = db.scalar(select(OfficialSource).where(OfficialSource.url == source_url, OfficialSource.verification_status == "verified"))
    if not source:
        raise HTTPException(status_code=422, detail="Add and verify this official source in the source register first.")
    document = LegalDocument(
        title=title, source_id=source.id, source_url=source_url, jurisdiction="India",
        effective_date=str(payload.get("effective_date") or "")[:40] or None,
        version=str(payload.get("version") or "")[:120] or None,
        ingestion_status="pending_review"
    )
    db.add(document)
    db.flush()
    chunks = [content[index:index + 1200] for index in range(0, len(content), 1040)]
    for chunk in chunks:
        embedding = None
        try:
            embedding = await ingest_embeddings(chunk)
        except Exception:
            embedding = None
        db.add(LegalDocumentChunk(document_id=document.id, content=chunk, embedding=embedding, metadata_json={"ingested_by": admin.id}))
    db.commit()
    db.refresh(document)
    _audit(db, admin, "ingest_pending_review", "legal_document", str(document.id))
    return {"document": _public_record(document), "chunks": len(chunks), "status": "pending_review", "embeddings_ready": all(chunk.embedding is not None for chunk in db.scalars(select(LegalDocumentChunk).where(LegalDocumentChunk.document_id == document.id)).all())}


@app.post("/api/v1/admin/documents/{document_id}/publish")
def publish_rag_document(document_id: int, request: Request, db: Session = Depends(get_db)):
    admin = _admin(request, db)
    require_admin_csrf(request)
    document = db.get(LegalDocument, document_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found.")
    source = db.get(OfficialSource, document.source_id)
    chunks = db.scalars(select(LegalDocumentChunk).where(LegalDocumentChunk.document_id == document.id)).all()
    if not source or source.verification_status != "verified" or not chunks:
        raise HTTPException(status_code=409, detail="A verified source and at least one text chunk are required before publication.")
    document.ingestion_status = "published"
    db.commit()
    _audit(db, admin, "publish", "legal_document", str(document.id))
    return {"published": True, "document_id": document.id}
