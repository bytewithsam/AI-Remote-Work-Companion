"""Authentication verification API endpoints."""

from fastapi import APIRouter, Depends

from app.core.security import AuthenticatedUser, get_current_user
from app.schemas.auth import AuthUserResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.get(
    "/me",
    response_model=AuthUserResponse,
    summary="Inspect current authenticated user",
)
def read_authenticated_user(
    current_user: AuthenticatedUser = Depends(get_current_user),
) -> AuthUserResponse:
    """Return identity claims for the verified Supabase session token."""
    full_name = str((current_user.user_metadata or {}).get("full_name") or "").strip()
    return AuthUserResponse(
        id=current_user.id,
        email=current_user.email,
        role=current_user.role,
        full_name=full_name,
    )
