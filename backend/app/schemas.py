from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class Citation(BaseModel):
    title: str
    url: str
    snippet: str = ""


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=8000)


class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(min_length=1, max_length=24)
    language: Literal["en", "hi", "bn"] = "en"
    anonymous: bool = False

    @field_validator("messages")
    @classmethod
    def has_user_message(cls, messages):
        if not any(message.role == "user" for message in messages):
            raise ValueError("At least one user message is required.")
        return messages


class ChatResponse(BaseModel):
    answer: str
    citations: list[Citation]
    uncertainty: str
    disclaimer: str


class PageText(BaseModel):
    page_number: int
    text: str
    extraction_method: str
    confidence_note: str | None = None


class DocumentExtraction(BaseModel):
    extraction_id: str
    filename: str
    page_count: int
    pages: list[PageText]
    extracted_text: str
    ocr_used: bool
    warnings: list[str]
    expires_in_seconds: int


class DocumentAnalysisRequest(BaseModel):
    extraction_id: str = Field(min_length=12, max_length=80)
    text: str = Field(min_length=40, max_length=60000)
    consent: bool
    language: Literal["en", "hi", "bn"] = "en"

    @field_validator("consent")
    @classmethod
    def require_consent(cls, consent):
        if not consent:
            raise ValueError("Consent is required before external AI processing.")
        return consent


class DocumentAnalysis(BaseModel):
    document_type: str = "Not clear from the text"
    plain_language_summary: str
    main_purpose: str
    parties_involved: list[str] = Field(default_factory=list)
    important_clauses: list[dict] = Field(default_factory=list)
    rights_and_obligations: list[str] = Field(default_factory=list)
    financial_amounts: list[str] = Field(default_factory=list)
    dates_and_deadlines: list[str] = Field(default_factory=list)
    concerns_for_human_review: list[str] = Field(default_factory=list)
    questions_for_a_lawyer: list[str] = Field(default_factory=list)
    disclaimer: str = "This is an automated explanation, not a legal opinion. Ask a qualified lawyer to review important documents."


class AdminLogin(BaseModel):
    email: str = Field(min_length=3, max_length=320)
    password: str = Field(min_length=1, max_length=256)


class AnonymousSession(BaseModel):
    session_id: str
    expires_in_seconds: int


class AnonymousChatRequest(BaseModel):
    session_id: str = Field(min_length=12, max_length=80)
    message: str = Field(min_length=1, max_length=8000)
    language: Literal["en", "hi", "bn"] = "en"
