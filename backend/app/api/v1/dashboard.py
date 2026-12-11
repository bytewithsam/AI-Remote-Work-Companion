"""Dashboard overview API endpoint."""

from fastapi import APIRouter

from app.schemas.dashboard import DashboardOverviewResponse
from app.services.dashboard_service import get_dashboard_overview

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get(
    "/overview",
    response_model=DashboardOverviewResponse,
    summary="Get dashboard overview",
)
def read_dashboard_overview() -> DashboardOverviewResponse:
    """Return initial Day 1 dashboard overview with realistic empty states."""
    return get_dashboard_overview()
