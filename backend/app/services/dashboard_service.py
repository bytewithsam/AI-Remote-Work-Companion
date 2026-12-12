"""Service providing authenticated, user-scoped dashboard overview data."""

from typing import Literal, cast

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.ai.registry import get_planned_ai_modules
from app.core.security import AuthenticatedUser
from app.database.session import check_database_connection
from app.models.crm import Client, Project
from app.models.meetings import Meeting
from app.models.operations import Task
from app.schemas.dashboard import (
    DashboardMetrics,
    DashboardOverviewResponse,
    DeadlineItem,
)
from app.services.profile_service import _ensure_profile_and_settings
from app.utils.responses import utc_now


def get_dashboard_overview(
    db: Session,
    auth_user: AuthenticatedUser,
) -> DashboardOverviewResponse:
    """Return dashboard metrics and items isolated to the authenticated user."""
    profile, _ = _ensure_profile_and_settings(db, auth_user)
    db_status_raw, _ = check_database_connection()
    db_status = cast(
        Literal["connected", "disconnected", "not_configured"],
        db_status_raw,
    )

    total_clients = (
        db.query(func.count(Client.id))
        .filter(Client.user_id == auth_user.id)
        .scalar()
        or 0
    )
    active_projects = (
        db.query(func.count(Project.id))
        .filter(Project.user_id == auth_user.id, Project.status == "active")
        .scalar()
        or 0
    )
    upcoming_meetings = (
        db.query(func.count(Meeting.id))
        .filter(Meeting.user_id == auth_user.id, Meeting.status == "scheduled")
        .scalar()
        or 0
    )
    pending_tasks = (
        db.query(func.count(Task.id))
        .filter(Task.user_id == auth_user.id, Task.status != "completed")
        .scalar()
        or 0
    )
    completed_tasks = (
        db.query(func.count(Task.id))
        .filter(Task.user_id == auth_user.id, Task.status == "completed")
        .scalar()
        or 0
    )

    upcoming_task_rows = (
        db.query(Task)
        .filter(
            Task.user_id == auth_user.id,
            Task.status != "completed",
            Task.due_date.is_not(None),
        )
        .order_by(Task.due_date.asc())
        .limit(5)
        .all()
    )

    deadlines = [
        DeadlineItem(
            id=str(task.id),
            title=task.title,
            client_name=task.client.name if task.client else "Unassigned",
            due_date=task.due_date,  # type: ignore[arg-type]
            priority=cast(Literal["low", "medium", "high"], task.priority),
        )
        for task in upcoming_task_rows
        if task.due_date is not None
    ]

    display_name = profile.full_name.strip()
    welcome_title = (
        f"Welcome back, {display_name}"
        if display_name
        else "Welcome to AI Remote Work Companion"
    )

    return DashboardOverviewResponse(
        welcome_title=welcome_title,
        welcome_subtitle=(
            "Your authenticated workspace is connected to PostgreSQL. Manage your "
            "profile, clients, meetings, tasks, and documents with user-isolated data."
        ),
        metrics=DashboardMetrics(
            total_clients=int(total_clients),
            active_projects=int(active_projects),
            upcoming_meetings=int(upcoming_meetings),
            pending_tasks=int(pending_tasks),
            completed_tasks=int(completed_tasks),
        ),
        recent_activities=[],
        upcoming_deadlines=deadlines,
        ai_modules=get_planned_ai_modules(),
        database_status=db_status,
        generated_at=utc_now(),
    )
