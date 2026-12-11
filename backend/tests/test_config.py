"""Tests for configuration and PostgreSQL URL normalization."""

from app.core.config import Settings


def test_postgres_url_normalization() -> None:
    """Both postgres:// and postgresql:// normalize to postgresql+psycopg://."""
    legacy = Settings(database_url="postgres://user:pass@localhost:5432/app")
    standard = Settings(database_url="postgresql://user:pass@localhost:5432/app")
    empty = Settings(database_url="")

    assert legacy.sqlalchemy_database_url == "postgresql+psycopg://user:pass@localhost:5432/app"
    assert standard.sqlalchemy_database_url == "postgresql+psycopg://user:pass@localhost:5432/app"
    assert empty.is_database_configured is False
    assert empty.sqlalchemy_database_url == ""


def test_cors_origins_parses_comma_separated_string() -> None:
    """Comma-separated CORS_ORIGINS env values should parse cleanly."""
    settings = Settings(cors_origins="http://localhost:3000, https://example.com")
    assert settings.cors_origins == ["http://localhost:3000", "https://example.com"]
