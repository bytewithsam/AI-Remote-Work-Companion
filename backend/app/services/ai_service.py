"""Central AI Chat Agent and Reply Generator service with PostgreSQL persistence."""

import json
import re
from typing import Any
import uuid

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.ai.context_builder import (
    GroundingContext,
    build_chat_system_prompt,
    build_grounding_context,
    format_context_for_prompt,
)
from app.ai.providers import ChatTurn, get_llm_provider
from app.ai.tools import get_agent_tools
from app.core.config import get_settings
from app.core.security import AuthenticatedUser
from app.models.ai_workspace import Conversation, Message
from app.models.crm import Client, Project
from app.schemas.ai import (
    AIStatusResponse,
    AgentToolInfo,
    ChatExchangeResponse,
    ChatMessageResponse,
    ChatSendMessageRequest,
    ContextUsedSummary,
    ConversationCreateRequest,
    ConversationDetailResponse,
    ConversationListResponse,
    ConversationSummaryResponse,
    ReplyGeneratorRequest,
    ReplyGeneratorResponse,
    ReplyTone,
)
from app.services.profile_service import _ensure_profile_and_settings
from app.utils.responses import utc_now

TONE_GUIDANCE: dict[ReplyTone, str] = {
    "Professional": "Balanced, clear, polite, solution-oriented business tone.",
    "Friendly": "Warm, approachable, collaborative tone while staying respectful.",
    "Formal": "Structured, executive, polished business correspondence without slang.",
    "Technical": "Precise, engineering-focused explanation covering architecture, constraints, and next steps.",
    "Negotiation": "Constructive, firm on scope/value/timelines while proposing mutually workable options.",
    "Follow-up": "Concise, courteous check-in reminding the client of pending decisions or next steps.",
    "Short and direct": "Brief, action-first response with zero fluff (3-5 sentences max).",
}


def get_ai_status() -> AIStatusResponse:
    """Return non-secret AI provider configuration status and registered tools."""
    settings = get_settings()
    tools = [
        AgentToolInfo(
            key=tool.key,
            name=tool.name,
            description=tool.description,
            status=tool.status,
        )
        for tool in get_agent_tools()
    ]
    return AIStatusResponse(
        configured=settings.is_ai_configured,
        provider=settings.ai_provider,
        model=settings.active_ai_model,
        tools=tools,
    )


def _get_owned_conversation(
    db: Session,
    auth_user: AuthenticatedUser,
    conversation_id: uuid.UUID,
) -> Conversation:
    conv = (
        db.query(Conversation)
        .filter(
            Conversation.id == conversation_id,
            Conversation.user_id == auth_user.id,
        )
        .first()
    )
    if conv is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found.",
        )
    return conv


def _validate_optional_links(
    db: Session,
    auth_user: AuthenticatedUser,
    client_id: uuid.UUID | None,
    project_id: uuid.UUID | None,
) -> tuple[Client | None, Project | None]:
    client_row: Client | None = None
    project_row: Project | None = None

    if client_id is not None:
        client_row = (
            db.query(Client)
            .filter(Client.id == client_id, Client.user_id == auth_user.id)
            .first()
        )
        if client_row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Selected client was not found in your workspace.",
            )

    if project_id is not None:
        project_row = (
            db.query(Project)
            .filter(Project.id == project_id, Project.user_id == auth_user.id)
            .first()
        )
        if project_row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Selected project was not found in your workspace.",
            )
        if client_row is None and project_row.client_id is not None:
            client_row = (
                db.query(Client)
                .filter(
                    Client.id == project_row.client_id,
                    Client.user_id == auth_user.id,
                )
                .first()
            )

    return client_row, project_row


def _serialize_conversation(
    conv: Conversation,
    *,
    client_name: str | None = None,
    project_title: str | None = None,
    message_count: int = 0,
) -> ConversationSummaryResponse:
    return ConversationSummaryResponse(
        id=conv.id,
        user_id=conv.user_id,
        client_id=conv.client_id,
        client_name=client_name,
        project_id=conv.project_id,
        project_title=project_title,
        title=conv.title,
        channel=conv.channel,
        message_count=message_count,
        last_message_at=conv.last_message_at,
        created_at=conv.created_at,
        updated_at=conv.updated_at,
    )


def _to_context_summary(ctx: GroundingContext) -> ContextUsedSummary:
    return ContextUsedSummary(
        user_name=ctx.profile.full_name,
        client_id=ctx.primary_client_id,
        client_name=ctx.primary_client_name,
        project_id=ctx.primary_project_id,
        project_title=ctx.primary_project_title,
        missing_information=ctx.missing_information,
    )


def list_conversations(
    db: Session,
    auth_user: AuthenticatedUser,
) -> ConversationListResponse:
    """List user-owned AI conversations ordered by most recent activity."""
    conversations = (
        db.query(Conversation)
        .filter(
            Conversation.user_id == auth_user.id,
            Conversation.channel == "ai_chat",
        )
        .order_by(Conversation.last_message_at.desc(), Conversation.updated_at.desc())
        .all()
    )
    if not conversations:
        return ConversationListResponse(items=[], total=0)

    conv_ids = [c.id for c in conversations]
    count_rows = (
        db.query(Message.conversation_id, func.count(Message.id))
        .filter(
            Message.user_id == auth_user.id,
            Message.conversation_id.in_(conv_ids),
        )
        .group_by(Message.conversation_id)
        .all()
    )
    counts = {cid: int(cnt) for cid, cnt in count_rows}

    client_ids = {c.client_id for c in conversations if c.client_id is not None}
    project_ids = {c.project_id for c in conversations if c.project_id is not None}

    client_names: dict[uuid.UUID, str] = {}
    if client_ids:
        rows = (
            db.query(Client.id, Client.name)
            .filter(Client.user_id == auth_user.id, Client.id.in_(list(client_ids)))
            .all()
        )
        client_names = {cid: name for cid, name in rows}

    project_titles: dict[uuid.UUID, str] = {}
    if project_ids:
        rows = (
            db.query(Project.id, Project.title)
            .filter(Project.user_id == auth_user.id, Project.id.in_(list(project_ids)))
            .all()
        )
        project_titles = {pid: title for pid, title in rows}

    items = [
        _serialize_conversation(
            conv,
            client_name=client_names.get(conv.client_id) if conv.client_id else None,
            project_title=project_titles.get(conv.project_id) if conv.project_id else None,
            message_count=counts.get(conv.id, 0),
        )
        for conv in conversations
    ]
    return ConversationListResponse(items=items, total=len(items))


def create_conversation(
    db: Session,
    auth_user: AuthenticatedUser,
    payload: ConversationCreateRequest,
) -> ConversationSummaryResponse:
    """Create a persistent AI conversation optionally bound to a client or project."""
    _ensure_profile_and_settings(db, auth_user)
    client_row, project_row = _validate_optional_links(
        db, auth_user, payload.client_id, payload.project_id
    )

    conv = Conversation(
        user_id=auth_user.id,
        client_id=client_row.id if client_row else None,
        project_id=project_row.id if project_row else None,
        title=payload.title,
        channel="ai_chat",
        last_message_at=None,
    )
    db.add(conv)
    db.commit()
    db.refresh(conv)

    return _serialize_conversation(
        conv,
        client_name=client_row.name if client_row else None,
        project_title=project_row.title if project_row else None,
        message_count=0,
    )


def get_conversation_detail(
    db: Session,
    auth_user: AuthenticatedUser,
    conversation_id: uuid.UUID,
) -> ConversationDetailResponse:
    """Fetch a user-owned conversation and its chronological message history."""
    conv = _get_owned_conversation(db, auth_user, conversation_id)
    client_row, project_row = _validate_optional_links(
        db, auth_user, conv.client_id, conv.project_id
    )
    messages = (
        db.query(Message)
        .filter(
            Message.conversation_id == conv.id,
            Message.user_id == auth_user.id,
        )
        .order_by(Message.created_at.asc())
        .all()
    )
    return ConversationDetailResponse(
        conversation=_serialize_conversation(
            conv,
            client_name=client_row.name if client_row else None,
            project_title=project_row.title if project_row else None,
            message_count=len(messages),
        ),
        messages=[ChatMessageResponse.model_validate(m) for m in messages],
    )


def _derive_conversation_title(prompt: str) -> str:
    compact = " ".join(prompt.split())
    if len(compact) <= 56:
        return compact
    return compact[:53].rstrip() + "..."


def send_chat_message(
    db: Session,
    auth_user: AuthenticatedUser,
    conversation_id: uuid.UUID,
    payload: ChatSendMessageRequest,
) -> ChatExchangeResponse:
    """Send a prompt, invoke the configured LLM with grounded workspace context, and persist both turns."""
    conv = _get_owned_conversation(db, auth_user, conversation_id)

    effective_client_id = payload.client_id if payload.client_id is not None else conv.client_id
    effective_project_id = payload.project_id if payload.project_id is not None else conv.project_id

    ctx = build_grounding_context(
        db,
        auth_user,
        prompt_text=payload.content,
        client_id=effective_client_id,
        project_id=effective_project_id,
    )
    system_prompt = build_chat_system_prompt(ctx)

    prior_messages = (
        db.query(Message)
        .filter(
            Message.conversation_id == conv.id,
            Message.user_id == auth_user.id,
        )
        .order_by(Message.created_at.asc())
        .all()
    )
    history_turns: list[ChatTurn] = [
        ChatTurn(
            role="assistant" if m.sender_role == "assistant" else "user",
            content=m.content,
        )
        for m in prior_messages[-14:]
        if m.sender_role in ("user", "assistant")
    ]
    history_turns.append(ChatTurn(role="user", content=payload.content))

    provider = get_llm_provider()
    llm_result = provider.generate(system_prompt, history_turns)

    now = utc_now()
    context_summary = _to_context_summary(ctx)

    user_msg = Message(
        conversation_id=conv.id,
        user_id=auth_user.id,
        sender_role="user",
        content=payload.content,
        model_name=None,
        metadata_json={},
    )
    db.add(user_msg)
    db.flush()

    assistant_msg = Message(
        conversation_id=conv.id,
        user_id=auth_user.id,
        sender_role="assistant",
        content=llm_result.content,
        model_name=llm_result.model,
        metadata_json={
            "provider": llm_result.provider,
            "model": llm_result.model,
            "context_used": context_summary.model_dump(mode="json"),
        },
    )
    db.add(assistant_msg)

    if conv.title == "New Conversation":
        conv.title = _derive_conversation_title(payload.content)
    if conv.client_id is None and ctx.primary_client_id is not None:
        conv.client_id = ctx.primary_client_id
    if conv.project_id is None and ctx.primary_project_id is not None:
        conv.project_id = ctx.primary_project_id
    conv.last_message_at = now
    db.add(conv)

    db.commit()
    db.refresh(user_msg)
    db.refresh(assistant_msg)
    db.refresh(conv)

    total_count = len(prior_messages) + 2
    return ChatExchangeResponse(
        conversation=_serialize_conversation(
            conv,
            client_name=ctx.primary_client_name,
            project_title=ctx.primary_project_title,
            message_count=total_count,
        ),
        user_message=ChatMessageResponse.model_validate(user_msg),
        assistant_message=ChatMessageResponse.model_validate(assistant_msg),
        context_used=context_summary,
        provider=llm_result.provider,
        model=llm_result.model,
    )


def regenerate_last_response(
    db: Session,
    auth_user: AuthenticatedUser,
    conversation_id: uuid.UUID,
) -> ChatExchangeResponse:
    """Regenerate the latest assistant response in a conversation."""
    conv = _get_owned_conversation(db, auth_user, conversation_id)
    messages = (
        db.query(Message)
        .filter(
            Message.conversation_id == conv.id,
            Message.user_id == auth_user.id,
        )
        .order_by(Message.created_at.asc())
        .all()
    )

    last_user_idx = -1
    for idx in range(len(messages) - 1, -1, -1):
        if messages[idx].sender_role == "user":
            last_user_idx = idx
            break

    if last_user_idx == -1:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="There is no user message to regenerate a response for.",
        )

    last_user_msg = messages[last_user_idx]
    ctx = build_grounding_context(
        db,
        auth_user,
        prompt_text=last_user_msg.content,
        client_id=conv.client_id,
        project_id=conv.project_id,
    )
    system_prompt = build_chat_system_prompt(ctx)

    turns_up_to_user = [
        ChatTurn(
            role="assistant" if m.sender_role == "assistant" else "user",
            content=m.content,
        )
        for m in messages[: last_user_idx + 1][-15:]
        if m.sender_role in ("user", "assistant")
    ]

    provider = get_llm_provider()
    llm_result = provider.generate(system_prompt, turns_up_to_user, temperature=0.6)

    # Remove previous assistant response(s) after the last user message
    trailing_messages = messages[last_user_idx + 1 :]
    for old_reply in trailing_messages:
        db.delete(old_reply)

    context_summary = _to_context_summary(ctx)
    new_assistant = Message(
        conversation_id=conv.id,
        user_id=auth_user.id,
        sender_role="assistant",
        content=llm_result.content,
        model_name=llm_result.model,
        metadata_json={
            "provider": llm_result.provider,
            "model": llm_result.model,
            "regenerated": True,
            "context_used": context_summary.model_dump(mode="json"),
        },
    )
    db.add(new_assistant)
    conv.last_message_at = utc_now()
    db.add(conv)

    db.commit()
    db.refresh(new_assistant)
    db.refresh(conv)

    return ChatExchangeResponse(
        conversation=_serialize_conversation(
            conv,
            client_name=ctx.primary_client_name,
            project_title=ctx.primary_project_title,
            message_count=last_user_idx + 2,
        ),
        user_message=ChatMessageResponse.model_validate(last_user_msg),
        assistant_message=ChatMessageResponse.model_validate(new_assistant),
        context_used=context_summary,
        provider=llm_result.provider,
        model=llm_result.model,
    )


def clear_conversation_messages(
    db: Session,
    auth_user: AuthenticatedUser,
    conversation_id: uuid.UUID,
) -> ConversationSummaryResponse:
    """Clear all messages in a user-owned conversation while keeping the thread."""
    conv = _get_owned_conversation(db, auth_user, conversation_id)
    messages = (
        db.query(Message)
        .filter(
            Message.conversation_id == conv.id,
            Message.user_id == auth_user.id,
        )
        .all()
    )
    for msg in messages:
        db.delete(msg)
    conv.last_message_at = None
    db.add(conv)
    db.commit()
    db.refresh(conv)

    client_row, project_row = _validate_optional_links(
        db, auth_user, conv.client_id, conv.project_id
    )
    return _serialize_conversation(
        conv,
        client_name=client_row.name if client_row else None,
        project_title=project_row.title if project_row else None,
        message_count=0,
    )


def delete_conversation(
    db: Session,
    auth_user: AuthenticatedUser,
    conversation_id: uuid.UUID,
) -> None:
    """Delete a user-owned conversation and its messages."""
    conv = _get_owned_conversation(db, auth_user, conversation_id)
    db.delete(conv)
    db.commit()


def _parse_reply_json(raw_text: str) -> dict[str, Any]:
    """Extract structured reply JSON even if wrapped in markdown fences."""
    cleaned = raw_text.strip()
    fence_match = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", cleaned, re.DOTALL)
    if fence_match:
        cleaned = fence_match.group(1)

    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict) and parsed.get("reply_text"):
            return parsed
    except ValueError:
        pass

    return {
        "subject_suggestion": None,
        "reply_text": raw_text.strip(),
        "key_points": [],
    }


def generate_client_reply(
    db: Session,
    auth_user: AuthenticatedUser,
    payload: ReplyGeneratorRequest,
) -> ReplyGeneratorResponse:
    """Generate a tone-adapted client reply draft without ever sending it."""
    ctx = build_grounding_context(
        db,
        auth_user,
        prompt_text=f"{payload.client_message}\n{payload.conversation_context or ''}",
        client_id=payload.client_id,
        project_id=payload.project_id,
        client_name_hint=payload.client_name,
        project_context_hint=payload.project_context,
    )

    context_block = format_context_for_prompt(ctx)
    tone_instruction = TONE_GUIDANCE[payload.tone]
    system_prompt = (
        "You are an expert remote-work communication assistant drafting a client reply "
        "for review by the user (freelancer/developer/agency).\n\n"
        "STRICT RULES:\n"
        "1. Use ONLY facts provided in the user's input and VERIFIED WORKSPACE CONTEXT.\n"
        "2. NEVER invent dates, pricing, deliverables, or commitments not present in the context.\n"
        "3. If crucial information is missing (such as an unknown deadline), write a clear placeholder "
        "like [INSERT CONFIRMED DATE] in the draft and list the gap in missing_information.\n"
        "4. Match the requested tone strictly: "
        f"{payload.tone} ({tone_instruction}).\n"
        "5. Return ONLY valid JSON with keys: "
        '"subject_suggestion" (string or null), "reply_text" (string), '
        '"key_points" (array of short strings), and "missing_information" (array of short strings).\n\n'
        f"{context_block}"
    )

    user_prompt = "\n".join(
        [
            f"Requested Tone: {payload.tone}",
            f"Client Name Provided: {payload.client_name or ctx.primary_client_name or '(not specified)'}",
            f"Client Message:\n{payload.client_message}",
            f"Conversation Context:\n{payload.conversation_context or '(none provided)'}",
            f"Project Context Provided:\n{payload.project_context or '(none provided)'}",
        ]
    )

    provider = get_llm_provider()
    llm_result = provider.generate(
        system_prompt,
        [ChatTurn(role="user", content=user_prompt)],
        temperature=0.45,
        max_tokens=1100,
    )

    parsed = _parse_reply_json(llm_result.content)
    llm_missing = parsed.get("missing_information")
    combined_missing = list(ctx.missing_information)
    if isinstance(llm_missing, list):
        for item in llm_missing:
            text_item = str(item).strip()
            if text_item and text_item not in combined_missing:
                combined_missing.append(text_item)

    key_points_raw = parsed.get("key_points")
    key_points = (
        [str(kp).strip() for kp in key_points_raw if str(kp).strip()]
        if isinstance(key_points_raw, list)
        else []
    )

    subject = parsed.get("subject_suggestion")
    subject_str = str(subject).strip() if subject else None

    return ReplyGeneratorResponse(
        subject_suggestion=subject_str,
        reply_text=str(parsed.get("reply_text") or llm_result.content).strip(),
        tone=payload.tone,
        key_points=key_points,
        missing_information=combined_missing,
        context_used=_to_context_summary(ctx),
        never_auto_sent=True,
        provider=llm_result.provider,
        model=llm_result.model,
        generated_at=utc_now(),
    )
