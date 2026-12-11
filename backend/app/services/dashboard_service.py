"""Service providing initial Day 1 dashboard overview data."""

from typing import Literal, cast

from app.ai.registry import get_planned_ai_modules
from app.database.session import check_database_connection
from app.schemas.dashboard import DashboardMetrics, DashboardOverviewResponse
from app.utils.responses import utc_now


def get_dashboard_overview() -> DashboardOverviewResponse:
    """Return realistic empty-state dashboard overview metrics and module status."""
    db_status_raw, _ = check_database_connection()
    db_status = cast(
        Literal["connected", "disconnected", "not_configured"],
        db_status_raw,
    )

    return DashboardOverviewResponse(
        welcome_title="Welcome to AI Remote Work Companion",
        welcome_subtitle=(
            "Your centralized workspace foundation is live. Connect your database and "
            "begin onboarding clients, meetings, tasks, and documents as modules roll out."
        ),
        metrics=DashboardMetrics(
            total_clients=0,
            active_projects=0,
            upcoming_meetings=0,
            pending_tasks=0,
            completed_tasks=0,
        ),
        recent_activities=[],
        upcoming_deadlines=[],
        ai_modules=get_planned_ai_modules(),
        database_status=db_status,
        generated_at=utc_now(),
    )
