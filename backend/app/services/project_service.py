"""Project management service with user isolation and client assignment verification."""

import uuid

from fastapi import HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.security import AuthenticatedUser
from app.models.ai_workspace import ProjectScope, Requirement, ScopeChange
from app.models.crm import Client, ClientActivity, Project
from app.models.meetings import Meeting
from app.models.operations import Document, Task
from app.schemas.project import (
    ProjectClientSummary,
    ProjectCreateRequest,
    ProjectDetailResponse,
    ProjectDocumentSummary,
    ProjectListResponse,
    ProjectMeetingSummary,
    ProjectProgressSummary,
    ProjectRequirementSummary,
    ProjectResponse,
    ProjectScopeChangeSummary,
    ProjectScopeSummary,
    ProjectTaskSummary,
    ProjectUpdateRequest,
)
from app.services.profile_service import _ensure_profile_and_settings


def _get_owned_project(
    db: Session, auth_user: AuthenticatedUser, project_id: uuid.UUID
) -> Project:
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.user_id == auth_user.id)
        .first()
    )
    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        )
    return project


def _validate_owned_client(
    db: Session, auth_user: AuthenticatedUser, client_id: uuid.UUID | None
) -> Client | None:
    if client_id is None:
        return None
    client = (
        db.query(Client)
        .filter(Client.id == client_id, Client.user_id == auth_user.id)
        .first()
    )
    if client is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assigned client was not found in your workspace.",
        )
    return client


def _serialize_project(project: Project, client_name: str | None = None) -> ProjectResponse:
    resolved_client_name = client_name
    if resolved_client_name is None and project.client is not None:
        resolved_client_name = project.client.name

    return ProjectResponse(
        id=project.id,
        user_id=project.user_id,
        client_id=project.client_id,
        client_name=resolved_client_name,
        title=project.title,
        description=project.description,
        status=project.status,
        priority=project.priority,
        progress=project.progress,
        notes=project.notes,
        start_date=project.start_date,
        target_end_date=project.target_end_date,
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


def list_projects(
    db: Session,
    auth_user: AuthenticatedUser,
    *,
    search: str | None = None,
    status_filter: str | None = None,
    priority: str | None = None,
    client_id: uuid.UUID | None = None,
) -> ProjectListResponse:
    """List user-owned projects with search and filters."""
    query = db.query(Project).filter(Project.user_id == auth_user.id)

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Project.title.ilike(pattern),
                Project.description.ilike(pattern),
                Project.notes.ilike(pattern),
            )
        )

    if status_filter and status_filter.strip() and status_filter != "all":
        query = query.filter(Project.status == status_filter.strip())

    if priority and priority.strip() and priority != "all":
        query = query.filter(Project.priority == priority.strip())

    if client_id is not None:
        query = query.filter(Project.client_id == client_id)

    projects = query.order_by(Project.updated_at.desc()).all()
    if not projects:
        return ProjectListResponse(items=[], total=0)

    client_ids = {p.client_id for p in projects if p.client_id is not None}
    client_names: dict[uuid.UUID, str] = {}
    if client_ids:
        rows = (
            db.query(Client.id, Client.name)
            .filter(Client.user_id == auth_user.id, Client.id.in_(list(client_ids)))
            .all()
        )
        client_names = {cid: name for cid, name in rows}

    items = [
        _serialize_project(
            project,
            client_names.get(project.client_id) if project.client_id else None,
        )
        for project in projects
    ]
    return ProjectListResponse(items=items, total=len(items))


def create_project(
    db: Session,
    auth_user: AuthenticatedUser,
    payload: ProjectCreateRequest,
) -> ProjectResponse:
    """Create a project owned by the authenticated user and optionally assign a client."""
    _ensure_profile_and_settings(db, auth_user)
    assigned_client = _validate_owned_client(db, auth_user, payload.client_id)

    progress_value = 100 if payload.status == "completed" else payload.progress

    project = Project(
        user_id=auth_user.id,
        client_id=assigned_client.id if assigned_client else None,
        title=payload.title,
        description=payload.description,
        status=payload.status,
        priority=payload.priority,
        progress=progress_value,
        notes=payload.notes,
        start_date=payload.start_date,
        target_end_date=payload.target_end_date,
    )
    db.add(project)
    db.flush()

    if assigned_client is not None:
        db.add(
            ClientActivity(
                user_id=auth_user.id,
                client_id=assigned_client.id,
                project_id=project.id,
                action_type="project_created",
                title=f"Created project {project.title}",
                description=f"Status: {project.status} • Priority: {project.priority}",
            )
        )

    db.commit()
    db.refresh(project)
    return _serialize_project(
        project, client_name=assigned_client.name if assigned_client else None
    )


def update_project(
    db: Session,
    auth_user: AuthenticatedUser,
    project_id: uuid.UUID,
    payload: ProjectUpdateRequest,
) -> ProjectResponse:
    """Update a user-owned project and record client activity if linked."""
    project = _get_owned_project(db, auth_user, project_id)
    assigned_client = _validate_owned_client(db, auth_user, payload.client_id)

    previous_status = project.status
    previous_client_id = project.client_id

    project.client_id = assigned_client.id if assigned_client else None
    project.title = payload.title
    project.description = payload.description
    project.status = payload.status
    project.priority = payload.priority
    project.progress = 100 if payload.status == "completed" else payload.progress
    project.notes = payload.notes
    project.start_date = payload.start_date
    project.target_end_date = payload.target_end_date

    db.add(project)

    if assigned_client is not None:
        if previous_client_id != assigned_client.id:
            action_type = "project_assigned"
            title = f"Assigned project {project.title} to {assigned_client.name}"
            description = f"Status: {project.status} • Priority: {project.priority}"
        elif previous_status != payload.status:
            action_type = "project_status_changed"
            title = f"Project {project.title} marked {payload.status}"
            description = f"Status changed from {previous_status} to {payload.status}."
        else:
            action_type = "project_updated"
            title = f"Updated project {project.title}"
            description = f"Progress: {project.progress}% • Priority: {project.priority}"

        db.add(
            ClientActivity(
                user_id=auth_user.id,
                client_id=assigned_client.id,
                project_id=project.id,
                action_type=action_type,
                title=title,
                description=description,
            )
        )

    db.commit()
    db.refresh(project)
    return _serialize_project(
        project, client_name=assigned_client.name if assigned_client else None
    )


def delete_project(
    db: Session,
    auth_user: AuthenticatedUser,
    project_id: uuid.UUID,
) -> None:
    """Delete a user-owned project."""
    project = _get_owned_project(db, auth_user, project_id)
    db.delete(project)
    db.commit()


def get_project_detail(
    db: Session,
    auth_user: AuthenticatedUser,
    project_id: uuid.UUID,
) -> ProjectDetailResponse:
    """Return full project workspace including client, requirements, tasks, meetings, documents, and scope."""
    project = _get_owned_project(db, auth_user, project_id)

    client_row: Client | None = None
    if project.client_id is not None:
        client_row = (
            db.query(Client)
            .filter(Client.id == project.client_id, Client.user_id == auth_user.id)
            .first()
        )

    requirements = (
        db.query(Requirement)
        .filter(Requirement.user_id == auth_user.id, Requirement.project_id == project.id)
        .order_by(Requirement.created_at.desc())
        .all()
    )
    tasks = (
        db.query(Task)
        .filter(Task.user_id == auth_user.id, Task.project_id == project.id)
        .order_by(Task.due_date.asc())
        .all()
    )
    meetings = (
        db.query(Meeting)
        .filter(Meeting.user_id == auth_user.id, Meeting.project_id == project.id)
        .order_by(Meeting.scheduled_at.desc())
        .all()
    )
    documents = (
        db.query(Document)
        .filter(Document.user_id == auth_user.id, Document.project_id == project.id)
        .order_by(Document.created_at.desc())
        .all()
    )
    scopes = (
        db.query(ProjectScope)
        .filter(ProjectScope.user_id == auth_user.id, ProjectScope.project_id == project.id)
        .order_by(ProjectScope.version.desc())
        .all()
    )
    scope_changes = (
        db.query(ScopeChange)
        .filter(ScopeChange.user_id == auth_user.id, ScopeChange.project_id == project.id)
        .order_by(ScopeChange.created_at.desc())
        .all()
    )

    completed_tasks = sum(1 for t in tasks if t.status == "completed")
    approved_reqs = sum(1 for r in requirements if r.status == "approved")

    return ProjectDetailResponse(
        project=_serialize_project(
            project, client_name=client_row.name if client_row else None
        ),
        client=ProjectClientSummary.model_validate(client_row) if client_row else None,
        progress_summary=ProjectProgressSummary(
            reported_progress=project.progress,
            total_tasks=len(tasks),
            completed_tasks=completed_tasks,
            total_requirements=len(requirements),
            approved_requirements=approved_reqs,
        ),
        requirements=[ProjectRequirementSummary.model_validate(r) for r in requirements],
        tasks=[ProjectTaskSummary.model_validate(t) for t in tasks],
        meetings=[ProjectMeetingSummary.model_validate(m) for m in meetings],
        documents=[ProjectDocumentSummary.model_validate(d) for d in documents],
        scopes=[ProjectScopeSummary.model_validate(s) for s in scopes],
        scope_changes=[ProjectScopeChangeSummary.model_validate(sc) for sc in scope_changes],
    )
