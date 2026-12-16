"""Pydantic schemas for Central AI Chat Agent, Reply Generator, and Agent Tools."""

from datetime import datetime
from typing import Any, Literal
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator

ReplyTone = Literal[
    "Professional",
    "Friendly",
    "Formal",
    "Technical",
    "Negotiation",
    "Follow-up",
    "Short and direct",
]


class AgentToolInfo(BaseModel):
    """Metadata describing an active or planned workspace tool."""

    key: str
    name: str
    description: str
    status: Literal["active", "planned"]


class AIStatusResponse(BaseModel):
    """Active LLM provider status (never exposes secrets) and tool registry."""

    configured: bool
    provider: str
    model: str
    tools: list[AgentToolInfo] = Field(default_factory=list)


class ContextUsedSummary(BaseModel):
    """Verified workspace records attached to an AI response."""

    user_name: str = ""
    client_id: uuid.UUID | None = None
    client_name: str | None = None
    project_id: uuid.UUID | None = None
    project_title: str | None = None
    missing_information: list[str] = Field(default_factory=list)


class ConversationCreateRequest(BaseModel):
    """Payload for POST /api/v1/ai/conversations."""

    title: str = Field(default="New Conversation", min_length=1, max_length=200)
    client_id: uuid.UUID | None = None
    project_id: uuid.UUID | None = None

    @field_validator("title")
    @classmethod
    def strip_title(cls, value: str) -> str:
        cleaned = value.strip()
        return cleaned or "New Conversation"


class ConversationSummaryResponse(BaseModel):
    """Conversation sidebar item."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    client_id: uuid.UUID | None = None
    client_name: str | None = None
    project_id: uuid.UUID | None = None
    project_title: str | None = None
    title: str
    channel: str
    message_count: int = 0
    last_message_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class ConversationListResponse(BaseModel):
    """List of user-owned conversations."""

    items: list[ConversationSummaryResponse]
    total: int


class ChatMessageResponse(BaseModel):
    """Persisted user or AI assistant message."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    conversation_id: uuid.UUID
    user_id: uuid.UUID
    sender_role: Literal["user", "assistant", "system"] | str
    content: str
    model_name: str | None = None
    metadata_json: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime
    updated_at: datetime


class ConversationDetailResponse(BaseModel):
    """Conversation header plus chronological message history."""

    conversation: ConversationSummaryResponse
    messages: list[ChatMessageResponse] = Field(default_factory=list)


class ChatSendMessageRequest(BaseModel):
    """Payload for sending a prompt into a persisted conversation."""

    content: str = Field(..., min_length=1, max_length=8000)
    client_id: uuid.UUID | None = None
    project_id: uuid.UUID | None = None

    @field_validator("content")
    @classmethod
    def strip_content(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Message cannot be empty.")
        return cleaned


class ChatExchangeResponse(BaseModel):
    """Returned after sending a message or regenerating the latest AI response."""

    conversation: ConversationSummaryResponse
    user_message: ChatMessageResponse
    assistant_message: ChatMessageResponse
    context_used: ContextUsedSummary
    provider: str
    model: str


class ReplyGeneratorRequest(BaseModel):
    """Payload for POST /api/v1/ai/reply."""

    client_message: str = Field(..., min_length=1, max_length=8000)
    conversation_context: str | None = Field(default=None, max_length=4000)
    client_id: uuid.UUID | None = None
    client_name: str | None = Field(default=None, max_length=160)
    project_id: uuid.UUID | None = None
    project_context: str | None = Field(default=None, max_length=4000)
    tone: ReplyTone = "Professional"

    @field_validator("client_message")
    @classmethod
    def strip_client_message(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Client message cannot be empty.")
        return cleaned

    @field_validator("conversation_context", "client_name", "project_context")
    @classmethod
    def normalize_optional(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class ReplyGeneratorResponse(BaseModel):
    """Generated client reply draft (never sent automatically)."""

    subject_suggestion: str | None = None
    reply_text: str
    tone: ReplyTone
    key_points: list[str] = Field(default_factory=list)
    missing_information: list[str] = Field(default_factory=list)
    context_used: ContextUsedSummary
    never_auto_sent: bool = True
    provider: str
    model: str
    generated_at: datetime
