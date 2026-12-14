"""Dashboard overview schemas populated from PostgreSQL."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class DashboardMetrics(BaseModel):
    """User-scoped dashboard counters calculated from PostgreSQL."""

    total_clients: int = 0
    active_projects: int = 0
    completed_projects: int = 0
    upcoming_meetings: int = 0
    pending_tasks: int = 0
    completed_tasks: int = 0


class ActivityItem(BaseModel):
    """Recent client or project activity feed entry."""

    id: str
    title: str
    category: str
    client_id: str | None = None
    client_name: str | None = None
    description: str | None = None
    timestamp: datetime


class DeadlineItem(BaseModel):
    """Upcoming project or task deadline entry."""

    id: str
    title: str
    item_type: Literal["project", "task"] = "project"
    client_name: str
    due_date: datetime
    priority: Literal["low", "medium", "high", "urgent"]
    route: str = "/dashboard/projects"


class AIModuleStatus(BaseModel):
    """Describes an AI capability module and its current readiness."""

    key: str
    name: str
    route: str
    status: Literal["planned", "foundation"]
    description: str


class DashboardOverviewResponse(BaseModel):
    """Full dashboard overview payload returned by GET /api/v1/dashboard/overview."""

    welcome_title: str
    welcome_subtitle: str
    metrics: DashboardMetrics
    recent_activities: list[ActivityItem] = Field(default_factory=list)
    upcoming_deadlines: list[DeadlineItem] = Field(default_factory=list)
    ai_modules: list[AIModuleStatus] = Field(default_factory=list)
    database_status: Literal["connected", "disconnected", "not_configured"]
    generated_at: datetime
