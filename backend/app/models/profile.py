"""User profile and settings ORM models."""

from __future__ import annotations

import uuid
from typing import TYPE_CHECKING, Any

from sqlalchemy import Boolean, ForeignKey, String
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.ai_workspace import (
        Conversation,
        Memory,
        Message,
        ProjectScope,
        Requirement,
        ScopeChange,
    )
    from app.models.crm import Client, ClientActivity, Project
    from app.models.interpreter import (
        InterpreterRoom,
        InterpreterSession,
        InterpreterTranscript,
    )
    from app.models.meetings import Meeting, MeetingParticipant
    from app.models.operations import Document, Notification, Task


class Profile(Base, TimestampMixin):
    """User profile synchronized with Supabase Auth user IDs."""

    __tablename__ = "profiles"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    email: Mapped[str] = mapped_column(
        String(320),
        unique=True,
        index=True,
        nullable=False,
    )
    full_name: Mapped[str] = mapped_column(
        String(120),
        default="",
        nullable=False,
    )
    avatar_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    country: Mapped[str | None] = mapped_column(String(100), nullable=True)
    preferred_language: Mapped[str] = mapped_column(
        String(64),
        default="en",
        nullable=False,
    )
    timezone: Mapped[str] = mapped_column(
        String(64),
        default="UTC",
        nullable=False,
    )
    professional_role: Mapped[str | None] = mapped_column(String(100), nullable=True)
    industry: Mapped[str | None] = mapped_column(String(100), nullable=True)
    communication_preferences: Mapped[dict[str, Any]] = mapped_column(
        JSONB,
        default=dict,
        nullable=False,
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
    )

    settings: Mapped[UserSettings | None] = relationship(
        back_populates="profile",
        uselist=False,
        cascade="all, delete-orphan",
    )
    clients: Mapped[list[Client]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan",
    )
    client_activities: Mapped[list[ClientActivity]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan",
    )
    projects: Mapped[list[Project]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan",
    )
    meetings: Mapped[list[Meeting]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan",
    )
    meeting_participants: Mapped[list[MeetingParticipant]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan",
    )
    conversations: Mapped[list[Conversation]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan",
    )
    messages: Mapped[list[Message]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan",
    )
    memories: Mapped[list[Memory]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan",
    )
    requirements: Mapped[list[Requirement]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan",
    )
    project_scopes: Mapped[list[ProjectScope]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan",
    )
    scope_changes: Mapped[list[ScopeChange]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan",
    )
    tasks: Mapped[list[Task]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan",
    )
    documents: Mapped[list[Document]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan",
    )
    notifications: Mapped[list[Notification]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan",
    )
    interpreter_rooms: Mapped[list[InterpreterRoom]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan",
    )
    interpreter_sessions: Mapped[list[InterpreterSession]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan",
    )
    interpreter_transcripts: Mapped[list[InterpreterTranscript]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan",
    )


class UserSettings(Base, TimestampMixin):
    """Per-user application preferences and notification settings."""

    __tablename__ = "user_settings"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        unique=True,
        index=True,
        nullable=False,
    )
    theme: Mapped[str] = mapped_column(String(32), default="system", nullable=False)
    email_notifications: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
    )
    meeting_reminders: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
    )
    scope_alerts: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
    )
    default_ai_language: Mapped[str] = mapped_column(
        String(64),
        default="en",
        nullable=False,
    )
    preferences: Mapped[dict[str, Any]] = mapped_column(
        JSONB,
        default=dict,
        nullable=False,
    )

    profile: Mapped[Profile] = relationship(back_populates="settings")
