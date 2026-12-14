"""Service providing authenticated, user-scoped dashboard overview data."""

from typing import Literal, cast

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.ai.registry import get_planned_ai_modules
from app.core.security import AuthenticatedUser
from app.database.session import check_database_connection
from app.models.crm import Client, ClientActivity, Project
from app.models.meetings import Meeting
from app.models.operations import Task
from app.schemas.dashboard import (
    ActivityItem,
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
    """Return live PostgreSQL dashboard metrics, deadlines, and client activities."""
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
    completed_projects = (
        db.query(func.count(Project.id))
        .filter(Project.user_id == auth_user.id, Project.status == "completed")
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

    upcoming_project_rows = (
        db.query(Project)
        .filter(
            Project.user_id == auth_user.id,
            Project.status != "completed",
            Project.target_end_date.is_not(None),
        )
        .order_by(Project.target_end_date.asc())
        .limit(5)
        .all()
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

    client_ids_needed = {
        *(p.client_id for p in upcoming_project_rows if p.client_id is not None),
        *(t.client_id for t in upcoming_task_rows if t.client_id is not None),
    }

    recent_activity_rows = (
        db.query(ClientActivity)
        .filter(ClientActivity.user_id == auth_user.id)
        .order_by(ClientActivity.created_at.desc())
        .limit(8)
        .all()
    )
    client_ids_needed.update(a.client_id for a in recent_activity_rows)

    client_name_map: dict[object, str] = {}
    if client_ids_needed:
        rows = (
            db.query(Client.id, Client.name)
            .filter(Client.user_id == auth_user.id, Client.id.in_(list(client_ids_needed)))
            .all()
        )
        client_name_map = {cid: name for cid, name in rows}

    combined_deadlines: list[DeadlineItem] = []
    for project in upcoming_project_rows:
        if project.target_end_date is not None:
            combined_deadlines.append(
                DeadlineItem(
                    id=str(project.id),
                    title=project.title,
                    item_type="project",
                    client_name=client_name_map.get(project.client_id, "Unassigned")
                    if project.client_id
                    else "Unassigned",
                    due_date=project.target_end_date,
                    priority=cast(
                        Literal["low", "medium", "high", "urgent"],
                        project.priority
                        if project.priority in ("low", "medium", "high", "urgent")
                        else "medium",
                    ),
                    route=f"/dashboard/projects/{project.id}",
                )
            )

    for task in upcoming_task_rows:
        if task.due_date is not None:
            combined_deadlines.append(
                DeadlineItem(
                    id=str(task.id),
                    title=task.title,
                    item_type="task",
                    client_name=client_name_map.get(task.client_id, "Unassigned")
                    if task.client_id
                    else "Unassigned",
                    due_date=task.due_date,
                    priority=cast(
                        Literal["low", "medium", "high", "urgent"],
                        task.priority
                        if task.priority in ("low", "medium", "high", "urgent")
                        else "medium",
                    ),
                    route="/dashboard/tasks",
                )
            )

    combined_deadlines.sort(key=lambda item: item.due_date)
    deadlines = combined_deadlines[:6]

    recent_activities = [
        ActivityItem(
            id=str(activity.id),
            title=activity.title,
            category=activity.action_type,
            client_id=str(activity.client_id),
            client_name=client_name_map.get(activity.client_id),
            description=activity.description,
            timestamp=activity.created_at,
        )
        for activity in recent_activity_rows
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
            "Live overview calculated from your PostgreSQL clients, projects, "
            "meetings, tasks, and activity timeline."
        ),
        metrics=DashboardMetrics(
            total_clients=int(total_clients),
            active_projects=int(active_projects),
            completed_projects=int(completed_projects),
            upcoming_meetings=int(upcoming_meetings),
            pending_tasks=int(pending_tasks),
            completed_tasks=int(completed_tasks),
        ),
        recent_activities=recent_activities,
        upcoming_deadlines=deadlines,
        ai_modules=get_planned_ai_modules(),
        database_status=db_status,
        generated_at=utc_now(),
    )
