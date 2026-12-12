"""User profile and settings schemas with strict validation."""

from datetime import datetime
from typing import Literal
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator


class CommunicationPreferences(BaseModel):
    """Structured communication preferences stored on a user profile."""

    preferred_channel: Literal["email", "chat", "video"] = "email"
    email_updates: bool = True
    meeting_reminders: bool = True
    weekly_digest: bool = False
    working_hours: str = Field(default="09:00-17:00", max_length=64)


class UserSettingsResponse(BaseModel):
    """Serialized per-user workspace settings."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    theme: str
    email_notifications: bool
    meeting_reminders: bool
    scope_alerts: bool
    default_ai_language: str
    created_at: datetime
    updated_at: datetime


class UserSettingsUpdateRequest(BaseModel):
    """Validated update payload for user_settings."""

    theme: Literal["light", "dark", "system"] | None = None
    email_notifications: bool | None = None
    meeting_reminders: bool | None = None
    scope_alerts: bool | None = None
    default_ai_language: str | None = Field(default=None, min_length=2, max_length=64)


class ProfileResponse(BaseModel):
    """Serialized user profile record."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str
    full_name: str
    avatar_url: str | None = None
    country: str | None = None
    preferred_language: str
    timezone: str
    professional_role: str | None = None
    industry: str | None = None
    communication_preferences: CommunicationPreferences = Field(
        default_factory=CommunicationPreferences
    )
    is_active: bool
    created_at: datetime
    updated_at: datetime


class ProfileUpdateRequest(BaseModel):
    """Validated payload for updating the authenticated user's profile."""

    full_name: str = Field(..., min_length=1, max_length=120)
    avatar_url: str | None = Field(default=None, max_length=1024)
    country: str | None = Field(default=None, max_length=100)
    preferred_language: str = Field(default="en", min_length=2, max_length=64)
    timezone: str = Field(default="UTC", min_length=1, max_length=64)
    professional_role: str | None = Field(default=None, max_length=100)
    industry: str | None = Field(default=None, max_length=100)
    communication_preferences: CommunicationPreferences = Field(
        default_factory=CommunicationPreferences
    )

    @field_validator("full_name", "preferred_language", "timezone")
    @classmethod
    def strip_required_strings(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned

    @field_validator("country", "professional_role", "industry")
    @classmethod
    def normalize_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None

    @field_validator("avatar_url")
    @classmethod
    def validate_avatar_url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            return None
        if not (cleaned.startswith("https://") or cleaned.startswith("http://")):
            raise ValueError("Profile image URL must start with http:// or https://.")
        return cleaned


class ProfileWithSettingsResponse(BaseModel):
    """Combined profile and settings payload returned by /profiles/me."""

    profile: ProfileResponse
    settings: UserSettingsResponse
