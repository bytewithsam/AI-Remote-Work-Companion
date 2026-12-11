"""Common API schemas for health checks and standardized errors."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class DatabaseHealth(BaseModel):
    """Database connectivity status payload."""

    provider: str = "postgresql"
    platform: str = "supabase"
    status: Literal["connected", "disconnected", "not_configured"]
    detail: str


class HealthResponse(BaseModel):
    """Health-check endpoint response payload."""

    status: Literal["ok", "degraded"]
    service: str
    version: str
    environment: str
    timestamp: datetime
    database: DatabaseHealth


class ErrorDetail(BaseModel):
    """Standardized error detail object."""

    code: str
    message: str
    details: list[dict[str, object]] | None = Field(default=None)


class ErrorResponse(BaseModel):
    """Top-level error wrapper."""

    error: ErrorDetail
