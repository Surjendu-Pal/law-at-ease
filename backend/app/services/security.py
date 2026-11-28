from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, VerificationError
from fastapi import HTTPException, Request, status
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models import AdminUser

_serializer = URLSafeTimedSerializer(settings.secret_key, salt="law-at-ease-admin-session")
_hasher = PasswordHasher(time_cost=3, memory_cost=65536, parallelism=2)
_attempts: dict[str, deque[datetime]] = defaultdict(deque)


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def verify_password(password_hash: str, password: str) -> bool:
    try:
        return _hasher.verify(password_hash, password)
    except (VerifyMismatchError, VerificationError, ValueError):
        return False


def create_admin_cookie(admin_id: int) -> str:
    return _serializer.dumps({"admin_id": admin_id})


def decode_admin_cookie(cookie: str) -> int | None:
    try:
        payload = _serializer.loads(cookie, max_age=8 * 60 * 60)
        return int(payload["admin_id"])
    except (BadSignature, SignatureExpired, KeyError, TypeError, ValueError):
        return None


def enforce_rate_limit(key: str, maximum: int, window_seconds: int) -> None:
    now = datetime.now(timezone.utc)
    cutoff = now - timedelta(seconds=window_seconds)
    attempts = _attempts[key]
    while attempts and attempts[0] < cutoff:
        attempts.popleft()
    if len(attempts) >= maximum:
        raise HTTPException(status_code=429, detail="Too many attempts. Please wait and try again.")
    attempts.append(now)


def require_admin(request: Request, db: Session) -> AdminUser:
    admin_id = decode_admin_cookie(request.cookies.get("law_admin_session", ""))
    if admin_id is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Please sign in as an administrator.")
    admin = db.get(AdminUser, admin_id)
    if not admin or not admin.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Administrator session is no longer active.")
    return admin


def require_admin_csrf(request: Request) -> None:
    if request.headers.get("x-requested-with") != "LAW-AT-EASE":
        raise HTTPException(status_code=403, detail="The request could not be verified.")
    origin = request.headers.get("origin")
    if origin and origin.rstrip("/") not in settings.cors_origins:
        raise HTTPException(status_code=403, detail="The request origin is not allowed.")
