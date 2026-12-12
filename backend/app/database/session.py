"""PostgreSQL (Supabase) engine, session factory, and health check."""

from collections.abc import Generator

from fastapi import HTTPException, status
from sqlalchemy import Engine, create_engine, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings
from app.core.logging import get_logger

logger = get_logger(__name__)

_engine: Engine | None = None
_session_factory: sessionmaker[Session] | None = None


def get_engine() -> Engine | None:
    """Create or return the singleton PostgreSQL SQLAlchemy engine."""
    global _engine
    settings = get_settings()

    if not settings.is_database_configured:
        return None

    if _engine is None:
        _engine = create_engine(
            settings.sqlalchemy_database_url,
            pool_pre_ping=True,
            pool_size=5,
            max_overflow=10,
        )
    return _engine


def get_session_factory() -> sessionmaker[Session] | None:
    """Create or return the SQLAlchemy sessionmaker."""
    global _session_factory
    engine = get_engine()
    if engine is None:
        return None

    if _session_factory is None:
        _session_factory = sessionmaker(
            bind=engine,
            autocommit=False,
            autoflush=False,
            expire_on_commit=False,
        )
    return _session_factory


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a PostgreSQL database session."""
    factory = get_session_factory()
    if factory is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="DATABASE_URL is not configured. Set it in backend/.env to connect to PostgreSQL.",
        )

    db = factory()
    try:
        yield db
    finally:
        db.close()


def check_database_connection() -> tuple[str, str]:
    """Verify PostgreSQL connectivity without failing application startup."""
    settings = get_settings()
    if not settings.is_database_configured:
        return (
            "not_configured",
            "DATABASE_URL is not set. Configure your Supabase PostgreSQL connection string.",
        )

    engine = get_engine()
    if engine is None:
        return ("not_configured", "Database engine could not be initialized.")

    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return ("connected", "PostgreSQL connection verified.")
    except SQLAlchemyError as exc:
        logger.warning("Database connectivity check failed: %s", exc)
        return ("disconnected", f"PostgreSQL connection failed: {exc.__class__.__name__}")
