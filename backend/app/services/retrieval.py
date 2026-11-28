from dataclasses import dataclass
import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models import LegalArticle, LegalDocument, LegalDocumentChunk, OfficialSource


@dataclass
class RetrievedContext:
    title: str
    url: str
    snippet: str
    score: int
    document_id: int | None = None


FACTS = [
    RetrievedContext("Emergency Response Support System (ERSS)", "https://www.mha.gov.in/emergency-response-support-system-erss", "The Ministry of Home Affairs describes 112 as a nationwide single emergency number for all kinds of emergencies. ERSS is operated through state and Union Territory response systems.", 0),
    RetrievedContext("Child Helpline 1098", "https://www.wcd.gov.in/offerings/child-helpline-1098", "The Ministry of Women and Child Development describes Child Helpline 1098 as operating with State and District functionaries and integrated with ERSS 112.", 0),
    RetrievedContext("National Cyber Crime Reporting Portal", "https://www.cybercrime.gov.in/", "The Ministry of Home Affairs identifies 1930 as the helpline for assistance with reporting financial cyber fraud. The official reporting portal is cybercrime.gov.in.", 0),
    RetrievedContext("NALSA legal aid information", "https://nalsa.gov.in/promoting-inclusive-legal-system/", "NALSA lists toll-free legal aid helpline 15100 and describes access through legal services institutions. Eligibility depends on the Legal Services Authorities Act and applicable State rules.", 0),
    RetrievedContext("NALSA legal aid eligibility FAQs", "https://nalsa.gov.in/faqs/", "NALSA explains categories in section 12 of the Legal Services Authorities Act and notes that income limits vary by State and by court level.", 0),
    RetrievedContext("National Consumer Helpline contact details", "https://consumerhelpline.gov.in/public/contact", "The Department of Consumer Affairs lists 1915 and 1800-11-4000. The page lists call availability from 08:00 to 20:00, daily except national holidays.", 0),
    RetrievedContext("CPGRAMS", "https://www.pgportal.gov.in/", "The CPGRAMS portal is available to citizens to lodge service-delivery grievances with public authorities. The official site says grievances sent by email will not be entertained; use the portal.", 0),
    RetrievedContext("Passport Seva grievance information", "https://www.passportindia.gov.in/psp/Grievance", "The Ministry of External Affairs Passport Seva portal provides official passport service information and a feedback/grievance route.", 0),
    RetrievedContext("RBI Complaint Management System FAQs", "https://www.rbi.org.in/CommonPerson/English/Scripts/FAQs.aspx?Id=3407", "The RBI describes CMS as a route for eligible grievances against covered regulated entities and sets out maintainability requirements. Check the current RBI instructions before filing.", 0),
    RetrievedContext("Constitution of India", "https://www.legislative.gov.in/static/uploads/2025/08/b9a933fb88c0a5afba254256bc55a3f0.pdf", "The Legislative Department provides the Constitution text as on 10 September 2026. Part III contains Fundamental Rights and Part IV-A contains Fundamental Duties, including Article 51A. Consult the official text for the current wording of a constitutional provision.", 0)
]


async def embed_text(text: str) -> list[float] | None:
    provider = settings.embedding_provider.lower()
    if provider != "openai" or not settings.openai_api_key:
        return None
    model = settings.embedding_model or "text-embedding-3-small"
    async with httpx.AsyncClient(timeout=25) as client:
        response = await client.post(
            "https://api.openai.com/v1/embeddings",
            headers={"Authorization": f"Bearer {settings.openai_api_key}"},
            json={"model": model, "input": text[:8000], "dimensions": 1536}
        )
    response.raise_for_status()
    return response.json()["data"][0]["embedding"]


def _lexical_score(query: str, text: str) -> int:
    words = {word for word in query.lower().split() if len(word) > 2}
    haystack = text.lower()
    return sum(1 for word in words if word in haystack)


async def retrieve(query: str, db: Session, limit: int = 5) -> list[RetrievedContext]:
    ranked = []
    for fact in FACTS:
        score = _lexical_score(query, fact.title + " " + fact.snippet + " " + fact.url)
        if score:
            ranked.append(RetrievedContext(fact.title, fact.url, fact.snippet, score))
    articles = db.scalars(select(LegalArticle).where(LegalArticle.publication_status == "published")).all()
    for article in articles:
        material = " ".join([article.title, article.category, article.legal_reference, article.summary, article.practical_example])
        score = _lexical_score(query, material)
        if score:
            ranked.append(RetrievedContext(article.title, article.source_url, (article.summary + " " + article.practical_example)[:1200], score + 2))

    vector = None
    try:
        vector = await embed_text(query)
    except (httpx.HTTPError, KeyError, ValueError):
        vector = None
    if vector and db.get_bind().dialect.name == "postgresql":
        distance = LegalDocumentChunk.embedding.cosine_distance(vector)
        rows = db.execute(
            select(LegalDocumentChunk, LegalDocument, OfficialSource)
            .join(LegalDocument, LegalDocumentChunk.document_id == LegalDocument.id)
            .join(OfficialSource, LegalDocument.source_id == OfficialSource.id)
            .where(LegalDocument.ingestion_status == "published")
            .order_by(distance)
            .limit(limit)
        ).all()
        for chunk, document, source in rows:
            ranked.append(RetrievedContext(document.title, source.url, chunk.content[:1200], 20, document.id))
    else:
        rows = db.execute(
            select(LegalDocumentChunk, LegalDocument, OfficialSource)
            .join(LegalDocument, LegalDocumentChunk.document_id == LegalDocument.id)
            .join(OfficialSource, LegalDocument.source_id == OfficialSource.id)
            .where(LegalDocument.ingestion_status == "published")
        ).all()
        for chunk, document, source in rows:
            score = _lexical_score(query, chunk.content)
            if score:
                ranked.append(RetrievedContext(document.title, source.url, chunk.content[:1200], score + 1, document.id))

    unique = {}
    for item in ranked:
        if item.url not in unique or item.score > unique[item.url].score:
            unique[item.url] = item
    return sorted(unique.values(), key=lambda item: item.score, reverse=True)[:limit]
