"""Pydantic response and request schemas."""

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
)
from app.schemas.auth import AuthUserResponse
from app.schemas.client import (
    ClientActivityResponse,
    ClientCommunicationPreferences,
    ClientCreateRequest,
    ClientDetailResponse,
    ClientListResponse,
    ClientNoteCreateRequest,
    ClientResponse,
    ClientUpdateRequest,
)
from app.schemas.common import ErrorDetail, ErrorResponse, HealthResponse
from app.schemas.dashboard import (
    AIModuleStatus,
    DashboardMetrics,
    DashboardOverviewResponse,
)
from app.schemas.profile import (
    CommunicationPreferences,
    ProfileResponse,
    ProfileUpdateRequest,
    ProfileWithSettingsResponse,
    UserSettingsResponse,
    UserSettingsUpdateRequest,
)
from app.schemas.project import (
    ProjectCreateRequest,
    ProjectDetailResponse,
    ProjectListResponse,
    ProjectResponse,
    ProjectUpdateRequest,
)

__all__ = [
    "AIModuleStatus",
    "AIStatusResponse",
    "AgentToolInfo",
    "AuthUserResponse",
    "ChatExchangeResponse",
    "ChatMessageResponse",
    "ChatSendMessageRequest",
    "ClientActivityResponse",
    "ClientCommunicationPreferences",
    "ClientCreateRequest",
    "ClientDetailResponse",
    "ClientListResponse",
    "ClientNoteCreateRequest",
    "ClientResponse",
    "ClientUpdateRequest",
    "CommunicationPreferences",
    "ContextUsedSummary",
    "ConversationCreateRequest",
    "ConversationDetailResponse",
    "ConversationListResponse",
    "ConversationSummaryResponse",
    "DashboardMetrics",
    "DashboardOverviewResponse",
    "ErrorDetail",
    "ErrorResponse",
    "HealthResponse",
    "ProfileResponse",
    "ProfileUpdateRequest",
    "ProfileWithSettingsResponse",
    "ProjectCreateRequest",
    "ProjectDetailResponse",
    "ProjectListResponse",
    "ProjectResponse",
    "ProjectUpdateRequest",
    "ReplyGeneratorRequest",
    "ReplyGeneratorResponse",
    "UserSettingsResponse",
    "UserSettingsUpdateRequest",
]
