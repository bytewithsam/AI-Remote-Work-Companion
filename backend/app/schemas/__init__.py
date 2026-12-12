"""Pydantic response and request schemas."""

from app.schemas.auth import AuthUserResponse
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

__all__ = [
    "AIModuleStatus",
    "AuthUserResponse",
    "CommunicationPreferences",
    "DashboardMetrics",
    "DashboardOverviewResponse",
    "ErrorDetail",
    "ErrorResponse",
    "HealthResponse",
    "ProfileResponse",
    "ProfileUpdateRequest",
    "ProfileWithSettingsResponse",
    "UserSettingsResponse",
    "UserSettingsUpdateRequest",
]
