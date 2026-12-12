"""Protected user profile and settings API endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.security import AuthenticatedUser, get_current_user
from app.database.session import get_db
from app.schemas.profile import (
    ProfileUpdateRequest,
    ProfileWithSettingsResponse,
    UserSettingsResponse,
    UserSettingsUpdateRequest,
)
from app.services.profile_service import (
    get_my_profile,
    update_my_profile,
    update_my_settings,
)

router = APIRouter(prefix="/profiles", tags=["Profiles"])


@router.get(
    "/me",
    response_model=ProfileWithSettingsResponse,
    summary="Get authenticated user's profile and settings",
)
def read_my_profile(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProfileWithSettingsResponse:
    """Return the authenticated user's profile, auto-provisioning on first access."""
    return get_my_profile(db, current_user)


@router.put(
    "/me",
    response_model=ProfileWithSettingsResponse,
    summary="Update authenticated user's profile",
)
def put_my_profile(
    payload: ProfileUpdateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProfileWithSettingsResponse:
    """Update only the authenticated user's profile record."""
    return update_my_profile(db, current_user, payload)


@router.put(
    "/me/settings",
    response_model=UserSettingsResponse,
    summary="Update authenticated user's workspace settings",
)
def put_my_settings(
    payload: UserSettingsUpdateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserSettingsResponse:
    """Update only the authenticated user's workspace settings."""
    return update_my_settings(db, current_user, payload)
