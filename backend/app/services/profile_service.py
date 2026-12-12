"""User profile and workspace settings service with strict user isolation."""

from sqlalchemy.orm import Session

from app.core.security import AuthenticatedUser
from app.models.profile import Profile, UserSettings
from app.schemas.profile import (
    CommunicationPreferences,
    ProfileResponse,
    ProfileUpdateRequest,
    ProfileWithSettingsResponse,
    UserSettingsResponse,
    UserSettingsUpdateRequest,
)


def _ensure_profile_and_settings(
    db: Session, auth_user: AuthenticatedUser
) -> tuple[Profile, UserSettings]:
    """Fetch or provision the authenticated user's Profile and UserSettings."""
    profile = db.query(Profile).filter(Profile.id == auth_user.id).first()
    created = False

    if profile is None:
        metadata = auth_user.user_metadata or {}
        default_name = str(metadata.get("full_name") or "").strip()
        default_role = str(metadata.get("professional_role") or "").strip() or None
        profile = Profile(
            id=auth_user.id,
            email=auth_user.email,
            full_name=default_name,
            professional_role=default_role,
            preferred_language="en",
            timezone="UTC",
            communication_preferences=CommunicationPreferences().model_dump(),
        )
        db.add(profile)
        db.flush()
        created = True
    elif profile.email != auth_user.email:
        profile.email = auth_user.email
        created = True

    settings_row = (
        db.query(UserSettings).filter(UserSettings.user_id == auth_user.id).first()
    )
    if settings_row is None:
        settings_row = UserSettings(
            user_id=auth_user.id,
            theme="system",
            email_notifications=True,
            meeting_reminders=True,
            scope_alerts=True,
            default_ai_language=profile.preferred_language or "en",
            preferences={},
        )
        db.add(settings_row)
        created = True

    if created:
        db.commit()
        db.refresh(profile)
        db.refresh(settings_row)

    return profile, settings_row


def _to_profile_with_settings(
    profile: Profile, settings_row: UserSettings
) -> ProfileWithSettingsResponse:
    return ProfileWithSettingsResponse(
        profile=ProfileResponse.model_validate(profile),
        settings=UserSettingsResponse.model_validate(settings_row),
    )


def get_my_profile(
    db: Session, auth_user: AuthenticatedUser
) -> ProfileWithSettingsResponse:
    """Return the authenticated user's profile and settings."""
    profile, settings_row = _ensure_profile_and_settings(db, auth_user)
    return _to_profile_with_settings(profile, settings_row)


def update_my_profile(
    db: Session,
    auth_user: AuthenticatedUser,
    payload: ProfileUpdateRequest,
) -> ProfileWithSettingsResponse:
    """Update only the authenticated user's own profile in PostgreSQL."""
    profile, settings_row = _ensure_profile_and_settings(db, auth_user)

    profile.full_name = payload.full_name
    profile.avatar_url = payload.avatar_url
    profile.country = payload.country
    profile.preferred_language = payload.preferred_language
    profile.timezone = payload.timezone
    profile.professional_role = payload.professional_role
    profile.industry = payload.industry
    profile.communication_preferences = payload.communication_preferences.model_dump()

    db.add(profile)
    db.commit()
    db.refresh(profile)
    db.refresh(settings_row)

    return _to_profile_with_settings(profile, settings_row)


def update_my_settings(
    db: Session,
    auth_user: AuthenticatedUser,
    payload: UserSettingsUpdateRequest,
) -> UserSettingsResponse:
    """Update only the authenticated user's workspace settings."""
    _, settings_row = _ensure_profile_and_settings(db, auth_user)

    if payload.theme is not None:
        settings_row.theme = payload.theme
    if payload.email_notifications is not None:
        settings_row.email_notifications = payload.email_notifications
    if payload.meeting_reminders is not None:
        settings_row.meeting_reminders = payload.meeting_reminders
    if payload.scope_alerts is not None:
        settings_row.scope_alerts = payload.scope_alerts
    if payload.default_ai_language is not None:
        settings_row.default_ai_language = payload.default_ai_language

    db.add(settings_row)
    db.commit()
    db.refresh(settings_row)

    return UserSettingsResponse.model_validate(settings_row)
