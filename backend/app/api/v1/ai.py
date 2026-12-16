"""Protected AI Chat Agent and Reply Generator REST endpoints."""

import uuid

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.core.security import AuthenticatedUser, get_current_user
from app.database.session import get_db
from app.schemas.ai import (
    AIStatusResponse,
    ChatExchangeResponse,
    ChatSendMessageRequest,
    ConversationCreateRequest,
    ConversationDetailResponse,
    ConversationListResponse,
    ConversationSummaryResponse,
    ReplyGeneratorRequest,
    ReplyGeneratorResponse,
)
from app.services.ai_service import (
    clear_conversation_messages,
    create_conversation,
    delete_conversation,
    generate_client_reply,
    get_ai_status,
    get_conversation_detail,
    list_conversations,
    regenerate_last_response,
    send_chat_message,
)

router = APIRouter(prefix="/ai", tags=["AI Agent"])


@router.get(
    "/status",
    response_model=AIStatusResponse,
    summary="Inspect AI provider readiness and agent tool interfaces",
)
def read_ai_status(
    _current_user: AuthenticatedUser = Depends(get_current_user),
) -> AIStatusResponse:
    """Return active AI provider status (without secrets) and registered tool metadata."""
    return get_ai_status()


@router.get(
    "/conversations",
    response_model=ConversationListResponse,
    summary="List user AI chat conversations",
)
def get_conversations(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ConversationListResponse:
    """List persistent AI chat threads owned by the authenticated user."""
    return list_conversations(db, current_user)


@router.post(
    "/conversations",
    response_model=ConversationSummaryResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new AI conversation",
)
def post_conversation(
    payload: ConversationCreateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ConversationSummaryResponse:
    """Create a persistent AI chat thread optionally linked to a client/project."""
    return create_conversation(db, current_user, payload)


@router.get(
    "/conversations/{conversation_id}",
    response_model=ConversationDetailResponse,
    summary="Get conversation details and message history",
)
def get_conversation(
    conversation_id: uuid.UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ConversationDetailResponse:
    """Return full chronological chat history for a user-owned conversation."""
    return get_conversation_detail(db, current_user, conversation_id)


@router.post(
    "/conversations/{conversation_id}/messages",
    response_model=ChatExchangeResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Send message to Central AI Chat Agent",
)
def post_chat_message(
    conversation_id: uuid.UUID,
    payload: ChatSendMessageRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ChatExchangeResponse:
    """Send a prompt, retrieve verified workspace context, call LLM, and persist history."""
    return send_chat_message(db, current_user, conversation_id, payload)


@router.post(
    "/conversations/{conversation_id}/regenerate",
    response_model=ChatExchangeResponse,
    summary="Regenerate latest AI assistant response",
)
def post_regenerate_response(
    conversation_id: uuid.UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ChatExchangeResponse:
    """Regenerate the latest assistant turn using current verified context."""
    return regenerate_last_response(db, current_user, conversation_id)


@router.delete(
    "/conversations/{conversation_id}/messages",
    response_model=ConversationSummaryResponse,
    summary="Clear all messages inside a conversation",
)
def clear_messages(
    conversation_id: uuid.UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ConversationSummaryResponse:
    """Clear messages inside a conversation thread without deleting the thread."""
    return clear_conversation_messages(db, current_user, conversation_id)


@router.delete(
    "/conversations/{conversation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete an AI conversation",
)
def remove_conversation(
    conversation_id: uuid.UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    """Delete a user-owned conversation and all its messages."""
    delete_conversation(db, current_user, conversation_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/reply",
    response_model=ReplyGeneratorResponse,
    summary="Generate a tone-adapted client reply draft",
)
def post_generate_reply(
    payload: ReplyGeneratorRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ReplyGeneratorResponse:
    """Draft a reply for user review and editing; never sends messages to clients."""
    return generate_client_reply(db, current_user, payload)
