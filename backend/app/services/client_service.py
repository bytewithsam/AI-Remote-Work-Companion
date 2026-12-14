"""Client management service with strict user-level isolation."""

import uuid

from fastapi import HTTPException, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.core.security import AuthenticatedUser
from app.models.ai_workspace import Conversation
from app.models.crm import Client, ClientActivity, Project
from app.models.meetings import Meeting
from app.models.operations import Document, Task
from app.schemas.client import (
    ClientActivityResponse,
    ClientCommunicationPreferences,
    ClientConversationSummary,
    ClientCreateRequest,
    ClientDetailResponse,
    ClientDocumentSummary,
    ClientListResponse,
    ClientMeetingSummary,
    ClientNoteCreateRequest,
    ClientOverviewStats,
    ClientProjectSummary,
    ClientResponse,
    ClientTaskSummary,
    ClientUpdateRequest,
)
from app.services.profile_service import _ensure_profile_and_settings


def _get_owned_client(db: Session, auth_user: AuthenticatedUser, client_id: uuid.UUID) -> Client:
    client = (
        db.query(Client)
        .filter(Client.id == client_id, Client.user_id == auth_user.id)
        .first()
    )
    if client is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Client not found.",
        )
    return client


def _record_client_activity(
    db: Session,
    *,
    user_id: uuid.UUID,
    client_id: uuid.UUID,
    action_type: str,
    title: str,
    description: str | None = None,
    project_id: uuid.UUID | None = None,
) -> ClientActivity:
    activity = ClientActivity(
        user_id=user_id,
        client_id=client_id,
        project_id=project_id,
        action_type=action_type,
        title=title,
        description=description,
    )
    db.add(activity)
    return activity


def _serialize_client(client: Client, project_count: int = 0) -> ClientResponse:
    prefs_raw = client.communication_preferences or {}
    prefs = ClientCommunicationPreferences(**prefs_raw)
    return ClientResponse(
        id=client.id,
        user_id=client.user_id,
        name=client.name,
        company=client.company,
        email=client.email,
        phone=client.phone,
        country=client.country,
        preferred_language=client.preferred_language,
        timezone=client.timezone,
        industry=client.industry,
        communication_preferences=prefs,
        status=client.status,
        notes=client.notes,
        project_count=project_count,
        created_at=client.created_at,
        updated_at=client.updated_at,
    )


def list_clients(
    db: Session,
    auth_user: AuthenticatedUser,
    *,
    search: str | None = None,
    status_filter: str | None = None,
    country: str | None = None,
    industry: str | None = None,
) -> ClientListResponse:
    """List clients belonging to the authenticated user with search and filters."""
    query = db.query(Client).filter(Client.user_id == auth_user.id)

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Client.name.ilike(pattern),
                Client.company.ilike(pattern),
                Client.email.ilike(pattern),
                Client.industry.ilike(pattern),
                Client.country.ilike(pattern),
            )
        )

    if status_filter and status_filter.strip() and status_filter != "all":
        query = query.filter(Client.status == status_filter.strip())

    if country and country.strip() and country != "all":
        query = query.filter(Client.country.ilike(country.strip()))

    if industry and industry.strip() and industry != "all":
        query = query.filter(Client.industry.ilike(industry.strip()))

    clients = query.order_by(Client.updated_at.desc()).all()
    if not clients:
        return ClientListResponse(items=[], total=0)

    client_ids = [c.id for c in clients]
    counts_rows = (
        db.query(Project.client_id, func.count(Project.id))
        .filter(Project.user_id == auth_user.id, Project.client_id.in_(client_ids))
        .group_by(Project.client_id)
        .all()
    )
    project_counts = {cid: int(cnt) for cid, cnt in counts_rows if cid is not None}

    items = [
        _serialize_client(client, project_counts.get(client.id, 0))
        for client in clients
    ]
    return ClientListResponse(items=items, total=len(items))


def create_client(
    db: Session,
    auth_user: AuthenticatedUser,
    payload: ClientCreateRequest,
) -> ClientResponse:
    """Create a new client owned by the authenticated user."""
    _ensure_profile_and_settings(db, auth_user)

    client = Client(
        user_id=auth_user.id,
        name=payload.name,
        company=payload.company,
        email=payload.email,
        phone=payload.phone,
        country=payload.country,
        preferred_language=payload.preferred_language,
        timezone=payload.timezone,
        industry=payload.industry,
        communication_preferences=payload.communication_preferences.model_dump(),
        status=payload.status,
        notes=payload.notes,
    )
    db.add(client)
    db.flush()

    _record_client_activity(
        db,
        user_id=auth_user.id,
        client_id=client.id,
        action_type="client_created",
        title=f"Added client {client.name}",
        description=f"Company: {client.company}" if client.company else "Client profile created.",
    )

    db.commit()
    db.refresh(client)
    return _serialize_client(client, project_count=0)


def update_client(
    db: Session,
    auth_user: AuthenticatedUser,
    client_id: uuid.UUID,
    payload: ClientUpdateRequest,
) -> ClientResponse:
    """Update an existing client owned by the authenticated user."""
    client = _get_owned_client(db, auth_user, client_id)

    previous_status = client.status
    previous_notes = client.notes

    client.name = payload.name
    client.company = payload.company
    client.email = payload.email
    client.phone = payload.phone
    client.country = payload.country
    client.preferred_language = payload.preferred_language
    client.timezone = payload.timezone
    client.industry = payload.industry
    client.communication_preferences = payload.communication_preferences.model_dump()
    client.status = payload.status
    client.notes = payload.notes

    db.add(client)

    if previous_status != payload.status:
        _record_client_activity(
            db,
            user_id=auth_user.id,
            client_id=client.id,
            action_type="client_status_changed",
            title=f"Updated {client.name} status to {payload.status}",
            description=f"Status changed from {previous_status} to {payload.status}.",
        )
    elif previous_notes != payload.notes:
        _record_client_activity(
            db,
            user_id=auth_user.id,
            client_id=client.id,
            action_type="note_updated",
            title=f"Updated notes for {client.name}",
            description=(payload.notes or "")[:180] or None,
        )
    else:
        _record_client_activity(
            db,
            user_id=auth_user.id,
            client_id=client.id,
            action_type="client_updated",
            title=f"Updated client details for {client.name}",
            description="Contact and profile details updated.",
        )

    db.commit()
    db.refresh(client)

    project_count = (
        db.query(func.count(Project.id))
        .filter(Project.user_id == auth_user.id, Project.client_id == client.id)
        .scalar()
        or 0
    )
    return _serialize_client(client, project_count=int(project_count))


def add_client_note(
    db: Session,
    auth_user: AuthenticatedUser,
    client_id: uuid.UUID,
    payload: ClientNoteCreateRequest,
) -> ClientActivityResponse:
    """Record a note in client activity history and optionally update client.notes."""
    client = _get_owned_client(db, auth_user, client_id)

    if payload.update_client_notes:
        if client.notes:
            client.notes = f"{client.notes}\n\n{payload.note}"
        else:
            client.notes = payload.note
        db.add(client)

    activity = _record_client_activity(
        db,
        user_id=auth_user.id,
        client_id=client.id,
        action_type="note_added",
        title=f"Added note for {client.name}",
        description=payload.note,
    )
    db.commit()
    db.refresh(activity)
    return ClientActivityResponse.model_validate(activity)


def delete_client(
    db: Session,
    auth_user: AuthenticatedUser,
    client_id: uuid.UUID,
) -> None:
    """Delete a client owned by the authenticated user."""
    client = _get_owned_client(db, auth_user, client_id)
    db.delete(client)
    db.commit()


def get_client_detail(
    db: Session,
    auth_user: AuthenticatedUser,
    client_id: uuid.UUID,
) -> ClientDetailResponse:
    """Return full client profile with linked projects, meetings, conversations, tasks, documents, and activities."""
    client = _get_owned_client(db, auth_user, client_id)

    projects = (
        db.query(Project)
        .filter(Project.user_id == auth_user.id, Project.client_id == client.id)
        .order_by(Project.updated_at.desc())
        .all()
    )
    meetings = (
        db.query(Meeting)
        .filter(Meeting.user_id == auth_user.id, Meeting.client_id == client.id)
        .order_by(Meeting.scheduled_at.desc())
        .all()
    )
    conversations = (
        db.query(Conversation)
        .filter(Conversation.user_id == auth_user.id, Conversation.client_id == client.id)
        .order_by(Conversation.updated_at.desc())
        .all()
    )
    tasks = (
        db.query(Task)
        .filter(Task.user_id == auth_user.id, Task.client_id == client.id)
        .order_by(Task.due_date.asc())
        .all()
    )
    documents = (
        db.query(Document)
        .filter(Document.user_id == auth_user.id, Document.client_id == client.id)
        .order_by(Document.created_at.desc())
        .all()
    )
    activities = (
        db.query(ClientActivity)
        .filter(
            ClientActivity.user_id == auth_user.id,
            ClientActivity.client_id == client.id,
        )
        .order_by(ClientActivity.created_at.desc())
        .all()
    )

    active_projects = sum(1 for p in projects if p.status == "active")
    completed_projects = sum(1 for p in projects if p.status == "completed")

    return ClientDetailResponse(
        client=_serialize_client(client, project_count=len(projects)),
        overview=ClientOverviewStats(
            total_projects=len(projects),
            active_projects=active_projects,
            completed_projects=completed_projects,
            meetings_count=len(meetings),
            conversations_count=len(conversations),
            tasks_count=len(tasks),
            documents_count=len(documents),
        ),
        projects=[ClientProjectSummary.model_validate(p) for p in projects],
        meetings=[ClientMeetingSummary.model_validate(m) for m in meetings],
        conversations=[
            ClientConversationSummary.model_validate(c) for c in conversations
        ],
        tasks=[ClientTaskSummary.model_validate(t) for t in tasks],
        documents=[ClientDocumentSummary.model_validate(d) for d in documents],
        activities=[ClientActivityResponse.model_validate(a) for a in activities],
    )
