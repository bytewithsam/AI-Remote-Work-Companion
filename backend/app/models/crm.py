"""Client, client activity, and project ORM models."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.ai_workspace import (
        Conversation,
        Memory,
        ProjectScope,
        Requirement,
        ScopeChange,
    )
    from app.models.meetings import Meeting, MeetingParticipant
    from app.models.operations import Document, Task
    from app.models.profile import Profile


class Client(Base, TimestampMixin):
    """Represents a user-owned remote client record."""

    __tablename__ = "clients"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    company: Mapped[str | None] = mapped_column(String(160), nullable=True)
    email: Mapped[str | None] = mapped_column(String(320), index=True, nullable=True)
    phone: Mapped[str | None] = mapped_column(String(40), nullable=True)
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
    industry: Mapped[str | None] = mapped_column(String(100), nullable=True)
    communication_preferences: Mapped[dict[str, Any]] = mapped_column(
        JSONB,
        default=dict,
        nullable=False,
    )
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(
        String(32),
        default="active",
        index=True,
        nullable=False,
    )

    owner: Mapped[Profile] = relationship(back_populates="clients")
    projects: Mapped[list[Project]] = relationship(back_populates="client")
    activities: Mapped[list[ClientActivity]] = relationship(
        back_populates="client",
        cascade="all, delete-orphan",
    )
    meetings: Mapped[list[Meeting]] = relationship(back_populates="client")
    meeting_participations: Mapped[list[MeetingParticipant]] = relationship(
        back_populates="client"
    )
    conversations: Mapped[list[Conversation]] = relationship(back_populates="client")
    memories: Mapped[list[Memory]] = relationship(back_populates="client")
    tasks: Mapped[list[Task]] = relationship(back_populates="client")
    documents: Mapped[list[Document]] = relationship(back_populates="client")


class Project(Base, TimestampMixin):
    """Represents a user-owned project, optionally linked to a client."""

    __tablename__ = "projects"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    client_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="SET NULL"),
        index=True,
        nullable=True,
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(
        String(32),
        default="planning",
        index=True,
        nullable=False,
    )
    priority: Mapped[str] = mapped_column(
        String(32),
        default="medium",
        index=True,
        nullable=False,
    )
    progress: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False,
    )
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    start_date: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    target_end_date: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    owner: Mapped[Profile] = relationship(back_populates="projects")
    client: Mapped[Client | None] = relationship(back_populates="projects")
    activities: Mapped[list[ClientActivity]] = relationship(back_populates="project")
    meetings: Mapped[list[Meeting]] = relationship(back_populates="project")
    conversations: Mapped[list[Conversation]] = relationship(back_populates="project")
    memories: Mapped[list[Memory]] = relationship(back_populates="project")
    requirements: Mapped[list[Requirement]] = relationship(
        back_populates="project",
        cascade="all, delete-orphan",
    )
    scopes: Mapped[list[ProjectScope]] = relationship(
        back_populates="project",
        cascade="all, delete-orphan",
    )
    scope_changes: Mapped[list[ScopeChange]] = relationship(
        back_populates="project",
        cascade="all, delete-orphan",
    )
    tasks: Mapped[list[Task]] = relationship(back_populates="project")
    documents: Mapped[list[Document]] = relationship(back_populates="project")


class ClientActivity(Base, TimestampMixin):
    """Audit and activity timeline entry associated with a client and optional project."""

    __tablename__ = "client_activities"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    client_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    project_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("projects.id", ondelete="SET NULL"),
        index=True,
        nullable=True,
    )
    action_type: Mapped[str] = mapped_column(
        String(64),
        index=True,
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)

    owner: Mapped[Profile] = relationship(back_populates="client_activities")
    client: Mapped[Client] = relationship(back_populates="activities")
    project: Mapped[Project | None] = relationship(back_populates="activities")
