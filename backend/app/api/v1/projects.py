"""Protected project management REST endpoints."""

import uuid

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.security import AuthenticatedUser, get_current_user
from app.database.session import get_db
from app.schemas.project import (
    ProjectCreateRequest,
    ProjectDetailResponse,
    ProjectListResponse,
    ProjectResponse,
    ProjectUpdateRequest,
)
from app.services.project_service import (
    create_project,
    delete_project,
    get_project_detail,
    list_projects,
    update_project,
)

router = APIRouter(prefix="/projects", tags=["Projects"])


@router.get(
    "",
    response_model=ProjectListResponse,
    summary="List projects for the authenticated user",
)
def get_projects(
    search: str | None = Query(default=None, max_length=120),
    status_filter: str | None = Query(default=None, alias="status", max_length=32),
    priority: str | None = Query(default=None, max_length=32),
    client_id: uuid.UUID | None = Query(default=None),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProjectListResponse:
    """List, search, and filter projects owned by the current user."""
    return list_projects(
        db,
        current_user,
        search=search,
        status_filter=status_filter,
        priority=priority,
        client_id=client_id,
    )


@router.post(
    "",
    response_model=ProjectResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new project",
)
def post_project(
    payload: ProjectCreateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProjectResponse:
    """Create a project owned by the authenticated user."""
    return create_project(db, current_user, payload)


@router.get(
    "/{project_id}",
    response_model=ProjectDetailResponse,
    summary="Get full project workspace",
)
def get_project(
    project_id: uuid.UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProjectDetailResponse:
    """Return full project workspace with client, requirements, tasks, meetings, documents, and scope."""
    return get_project_detail(db, current_user, project_id)


@router.put(
    "/{project_id}",
    response_model=ProjectResponse,
    summary="Update project details",
)
def put_project(
    project_id: uuid.UUID,
    payload: ProjectUpdateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProjectResponse:
    """Update a project owned by the authenticated user."""
    return update_project(db, current_user, project_id, payload)


@router.delete(
    "/{project_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a project",
)
def remove_project(
    project_id: uuid.UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    """Delete a project owned by the authenticated user."""
    delete_project(db, current_user, project_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
