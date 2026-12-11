"""Service for reporting API and PostgreSQL health."""

from typing import Literal, cast

from app.core.config import get_settings
from app.database.session import check_database_connection
from app.schemas.common import DatabaseHealth, HealthResponse
from app.utils.responses import utc_now


def get_health_status() -> HealthResponse:
    """Gather service metadata and PostgreSQL connectivity status."""
    settings = get_settings()
    db_status_raw, db_detail = check_database_connection()
    db_status = cast(
        Literal["connected", "disconnected", "not_configured"],
        db_status_raw,
    )
    overall_status: Literal["ok", "degraded"] = (
        "degraded" if db_status == "disconnected" else "ok"
    )

    return HealthResponse(
        status=overall_status,
        service=settings.app_name,
        version=settings.app_version,
        environment=settings.environment,
        timestamp=utc_now(),
        database=DatabaseHealth(
            status=db_status,
            detail=db_detail,
        ),
    )
