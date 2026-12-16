"""Application settings loaded from environment variables."""

from functools import lru_cache
from typing import Any, Literal

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Centralized configuration for the FastAPI application."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "AI Remote Work Companion API"
    app_version: str = "0.1.0"
    environment: str = "development"
    debug: bool = True
    log_level: str = "INFO"
    api_v1_prefix: str = "/api/v1"

    cors_origins: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    database_url: str = ""
    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""
    supabase_jwt_secret: str = ""

    # AI / LLM Provider Settings (backend-only)
    ai_provider: Literal["gemini", "openai", "anthropic"] = "gemini"
    ai_timeout_seconds: int = 45
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    openai_base_url: str = "https://api.openai.com/v1"
    anthropic_api_key: str = ""
    anthropic_model: str = "claude-3-5-sonnet-latest"

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: Any) -> list[str]:
        """Accept either a comma-separated string or a list of origins."""
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        if isinstance(value, list):
            return [str(origin).strip() for origin in value if str(origin).strip()]
        return ["http://localhost:3000"]

    @field_validator("ai_provider", mode="before")
    @classmethod
    def normalize_ai_provider(cls, value: Any) -> str:
        cleaned = str(value or "gemini").strip().lower()
        return cleaned if cleaned in ("gemini", "openai", "anthropic") else "gemini"

    @property
    def is_database_configured(self) -> bool:
        """Return True when a PostgreSQL connection URL has been provided."""
        return bool(self.database_url and self.database_url.strip())

    @property
    def is_supabase_auth_configured(self) -> bool:
        """Return True when Supabase Auth verification settings are available."""
        return bool(
            (self.supabase_url and self.supabase_url.strip())
            or (self.supabase_jwt_secret and self.supabase_jwt_secret.strip())
        )

    @property
    def active_ai_model(self) -> str:
        """Return configured model name for the active AI provider."""
        if self.ai_provider == "openai":
            return self.openai_model.strip() or "gpt-4o-mini"
        if self.ai_provider == "anthropic":
            return self.anthropic_model.strip() or "claude-3-5-sonnet-latest"
        return self.gemini_model.strip() or "gemini-2.5-flash"

    @property
    def is_ai_configured(self) -> bool:
        """Return True when the active LLM provider has a non-empty API key."""
        if self.ai_provider == "openai":
            return bool(self.openai_api_key and self.openai_api_key.strip())
        if self.ai_provider == "anthropic":
            return bool(self.anthropic_api_key and self.anthropic_api_key.strip())
        return bool(self.gemini_api_key and self.gemini_api_key.strip())

    @property
    def sqlalchemy_database_url(self) -> str:
        """Normalize PostgreSQL URLs to use the psycopg3 SQLAlchemy dialect."""
        url = self.database_url.strip()
        if not url:
            return ""
        if url.startswith("postgres://"):
            return "postgresql+psycopg://" + url[len("postgres://") :]
        if url.startswith("postgresql://"):
            return "postgresql+psycopg://" + url[len("postgresql://") :]
        return url


@lru_cache
def get_settings() -> Settings:
    """Return a cached Settings instance."""
    return Settings()
