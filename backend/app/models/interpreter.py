"""Live AI Interpreter rooms, sessions, and transcripts ORM models."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.meetings import Meeting
    from app.models.profile import Profile


class InterpreterRoom(Base, TimestampMixin):
    """Reusable interpretation room configuration."""

    __tablename__ = "interpreter_rooms"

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
    meeting_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("meetings.id", ondelete="SET NULL"),
        index=True,
        nullable=True,
    )
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    source_language: Mapped[str] = mapped_column(
        String(32),
        default="en",
        nullable=False,
    )
    target_language: Mapped[str] = mapped_column(
        String(32),
        default="es",
        nullable=False,
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    owner: Mapped[Profile] = relationship(back_populates="interpreter_rooms")
    meeting: Mapped[Meeting | None] = relationship(back_populates="interpreter_rooms")
    sessions: Mapped[list[InterpreterSession]] = relationship(
        back_populates="room",
        cascade="all, delete-orphan",
    )


class InterpreterSession(Base, TimestampMixin):
    """Live interpretation session inside an interpreter room."""

    __tablename__ = "interpreter_sessions"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    room_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("interpreter_rooms.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    status: Mapped[str] = mapped_column(
        String(32),
        default="created",
        index=True,
        nullable=False,
    )
    started_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    ended_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    room: Mapped[InterpreterRoom] = relationship(back_populates="sessions")
    owner: Mapped[Profile] = relationship(back_populates="interpreter_sessions")
    transcripts: Mapped[list[InterpreterTranscript]] = relationship(
        back_populates="session",
        cascade="all, delete-orphan",
    )


class InterpreterTranscript(Base, TimestampMixin):
    """Bilingual utterance transcript produced during an interpreter session."""

    __tablename__ = "interpreter_transcripts"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("interpreter_sessions.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    speaker_label: Mapped[str] = mapped_column(String(120), nullable=False)
    source_language: Mapped[str] = mapped_column(String(32), nullable=False)
    target_language: Mapped[str] = mapped_column(String(32), nullable=False)
    original_text: Mapped[str] = mapped_column(Text, nullable=False)
    translated_text: Mapped[str] = mapped_column(Text, nullable=False)
    spoken_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    session: Mapped[InterpreterSession] = relationship(back_populates="transcripts")
    owner: Mapped[Profile] = relationship(back_populates="interpreter_transcripts")
