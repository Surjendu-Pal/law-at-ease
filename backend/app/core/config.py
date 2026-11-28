from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_ENV_FILE = Path(__file__).resolve().parents[3] / ".env"


class Settings(BaseSettings):
    app_name: str = "Law At Ease API"
    app_env: str = "development"
    database_url: str = "sqlite:///./law_at_ease.db"
    ai_provider: str = "none"
    ai_model: str = ""
    google_api_key: str = ""
    openai_api_key: str = ""
    embedding_provider: str = "none"
    embedding_model: str = ""
    secret_key: str = "development-only-change-this-before-deployment"
    frontend_url: str = "http://localhost:3000"
    backend_url: str = "http://localhost:8000"
    allowed_origins: str = "http://localhost:3000"
    max_upload_size_mb: int = 10
    max_pdf_pages: int = 20
    max_extracted_chars: int = 60000
    ocr_languages: str = "eng+hin+ben"
    tesseract_cmd: str = ""
    session_ttl_seconds: int = 1800
    rate_limit: int = 12
    auto_create_schema: bool = True
    cookie_secure: bool = False

    model_config = SettingsConfigDict(env_file=ROOT_ENV_FILE, env_file_encoding="utf-8", extra="ignore", case_sensitive=False, env_ignore_empty=True)

    @property
    def cors_origins(self) -> list[str]:
        values = [self.frontend_url, *self.allowed_origins.split(",")]
        return list(dict.fromkeys(value.strip().rstrip("/") for value in values if value.strip()))

    @property
    def ai_ready(self) -> bool:
        if self.ai_provider.lower() == "openai":
            return bool(self.openai_api_key and self.ai_model)
        if self.ai_provider.lower() == "gemini":
            return bool(self.google_api_key and self.ai_model)
        return False

    @property
    def upload_limit_bytes(self) -> int:
        return max(1, self.max_upload_size_mb) * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
