"""Health-check API endpoint."""

from fastapi import APIRouter

from app.schemas.common import HealthResponse
from app.services.health_service import get_health_status

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse, summary="Service health check")
def health_check() -> HealthResponse:
    """Return service health and PostgreSQL connection status."""
    return get_health_status()
