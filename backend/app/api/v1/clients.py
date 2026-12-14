"""Protected client management REST endpoints."""

import uuid

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.security import AuthenticatedUser, get_current_user
from app.database.session import get_db
from app.schemas.client import (
    ClientActivityResponse,
    ClientCreateRequest,
    ClientDetailResponse,
    ClientListResponse,
    ClientNoteCreateRequest,
    ClientResponse,
    ClientUpdateRequest,
)
from app.services.client_service import (
    add_client_note,
    create_client,
    delete_client,
    get_client_detail,
    list_clients,
    update_client,
)

router = APIRouter(prefix="/clients", tags=["Clients"])


@router.get(
    "",
    response_model=ClientListResponse,
    summary="List clients for the authenticated user",
)
def get_clients(
    search: str | None = Query(default=None, max_length=120),
    status_filter: str | None = Query(default=None, alias="status", max_length=32),
    country: str | None = Query(default=None, max_length=100),
    industry: str | None = Query(default=None, max_length=100),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ClientListResponse:
    """List, search, and filter clients owned by the current user."""
    return list_clients(
        db,
        current_user,
        search=search,
        status_filter=status_filter,
        country=country,
        industry=industry,
    )


@router.post(
    "",
    response_model=ClientResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new client",
)
def post_client(
    payload: ClientCreateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ClientResponse:
    """Create a client owned by the authenticated user."""
    return create_client(db, current_user, payload)


@router.get(
    "/{client_id}",
    response_model=ClientDetailResponse,
    summary="Get full client profile and linked records",
)
def get_client(
    client_id: uuid.UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ClientDetailResponse:
    """Return full client profile with projects, meetings, tasks, documents, and activities."""
    return get_client_detail(db, current_user, client_id)


@router.put(
    "/{client_id}",
    response_model=ClientResponse,
    summary="Update client details",
)
def put_client(
    client_id: uuid.UUID,
    payload: ClientUpdateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ClientResponse:
    """Update a client owned by the authenticated user."""
    return update_client(db, current_user, client_id, payload)


@router.post(
    "/{client_id}/notes",
    response_model=ClientActivityResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Add a note to a client profile and activity history",
)
def post_client_note(
    client_id: uuid.UUID,
    payload: ClientNoteCreateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ClientActivityResponse:
    """Append a note to the client record and record an activity entry."""
    return add_client_note(db, current_user, client_id, payload)


@router.delete(
    "/{client_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a client",
)
def remove_client(
    client_id: uuid.UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    """Delete a client owned by the authenticated user."""
    delete_client(db, current_user, client_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
