"""Client management and client detail Pydantic schemas."""

from datetime import datetime
from typing import Literal
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator

ClientStatus = Literal["active", "onboarding", "paused", "archived"]


class ClientCommunicationPreferences(BaseModel):
    """Structured communication preferences for a client."""

    preferred_channel: Literal["email", "phone", "chat", "video"] = "email"
    meeting_cadence: str = Field(default="Weekly", max_length=64)
    working_hours: str = Field(default="09:00-17:00", max_length=64)
    language_notes: str = Field(default="", max_length=255)


class ClientBaseRequest(BaseModel):
    """Shared validation for client creation and updates."""

    name: str = Field(..., min_length=1, max_length=160)
    company: str | None = Field(default=None, max_length=160)
    email: str | None = Field(default=None, max_length=320)
    phone: str | None = Field(default=None, max_length=40)
    country: str | None = Field(default=None, max_length=100)
    preferred_language: str = Field(default="en", min_length=2, max_length=64)
    timezone: str = Field(default="UTC", min_length=1, max_length=64)
    industry: str | None = Field(default=None, max_length=100)
    communication_preferences: ClientCommunicationPreferences = Field(
        default_factory=ClientCommunicationPreferences
    )
    status: ClientStatus = "active"
    notes: str | None = Field(default=None, max_length=5000)

    @field_validator("name", "preferred_language", "timezone")
    @classmethod
    def strip_required(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned

    @field_validator("company", "phone", "country", "industry", "notes")
    @classmethod
    def normalize_optional(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            return None
        if "@" not in cleaned or "." not in cleaned.split("@")[-1]:
            raise ValueError("Please enter a valid client email address.")
        return cleaned


class ClientCreateRequest(ClientBaseRequest):
    """Payload for POST /api/v1/clients."""


class ClientUpdateRequest(ClientBaseRequest):
    """Payload for PUT /api/v1/clients/{client_id}."""


class ClientNoteCreateRequest(BaseModel):
    """Payload for appending or updating a client activity note."""

    note: str = Field(..., min_length=1, max_length=2000)
    update_client_notes: bool = True

    @field_validator("note")
    @classmethod
    def strip_note(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Note cannot be empty.")
        return cleaned


class ClientResponse(BaseModel):
    """Serialized client summary/record."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    name: str
    company: str | None = None
    email: str | None = None
    phone: str | None = None
    country: str | None = None
    preferred_language: str
    timezone: str
    industry: str | None = None
    communication_preferences: ClientCommunicationPreferences = Field(
        default_factory=ClientCommunicationPreferences
    )
    status: str
    notes: str | None = None
    project_count: int = 0
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    """Paginated/filtered list of clients."""

    items: list[ClientResponse]
    total: int


class ClientOverviewStats(BaseModel):
    """Aggregated counts for a single client profile."""

    total_projects: int = 0
    active_projects: int = 0
    completed_projects: int = 0
    meetings_count: int = 0
    conversations_count: int = 0
    tasks_count: int = 0
    documents_count: int = 0


class ClientProjectSummary(BaseModel):
    """Linked project summary inside Client Details."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    status: str
    priority: str
    progress: int
    start_date: datetime | None = None
    target_end_date: datetime | None = None
    updated_at: datetime


class ClientMeetingSummary(BaseModel):
    """Linked meeting summary inside Client Details."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    status: str
    scheduled_at: datetime | None = None
    duration_minutes: int


class ClientConversationSummary(BaseModel):
    """Linked conversation summary inside Client Details."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    channel: str
    updated_at: datetime


class ClientTaskSummary(BaseModel):
    """Linked task summary inside Client Details."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    status: str
    priority: str
    due_date: datetime | None = None


class ClientDocumentSummary(BaseModel):
    """Linked document summary inside Client Details."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    doc_type: str
    created_at: datetime


class ClientActivityResponse(BaseModel):
    """Client activity history entry."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    client_id: uuid.UUID
    project_id: uuid.UUID | None = None
    action_type: str
    title: str
    description: str | None = None
    created_at: datetime


class ClientDetailResponse(BaseModel):
    """Full client workspace payload returned by GET /api/v1/clients/{client_id}."""

    client: ClientResponse
    overview: ClientOverviewStats
    projects: list[ClientProjectSummary] = Field(default_factory=list)
    meetings: list[ClientMeetingSummary] = Field(default_factory=list)
    conversations: list[ClientConversationSummary] = Field(default_factory=list)
    tasks: list[ClientTaskSummary] = Field(default_factory=list)
    documents: list[ClientDocumentSummary] = Field(default_factory=list)
    activities: list[ClientActivityResponse] = Field(default_factory=list)
