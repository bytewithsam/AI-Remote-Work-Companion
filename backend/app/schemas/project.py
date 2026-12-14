"""Project management and project workspace Pydantic schemas."""

from datetime import datetime
from typing import Literal
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

ProjectStatus = Literal["planning", "active", "on_hold", "completed"]
ProjectPriority = Literal["low", "medium", "high", "urgent"]


class ProjectBaseRequest(BaseModel):
    """Shared validation for project creation and updates."""

    title: str = Field(..., min_length=1, max_length=200)
    client_id: uuid.UUID | None = None
    description: str | None = Field(default=None, max_length=5000)
    status: ProjectStatus = "planning"
    priority: ProjectPriority = "medium"
    progress: int = Field(default=0, ge=0, le=100)
    start_date: datetime | None = None
    target_end_date: datetime | None = None
    notes: str | None = Field(default=None, max_length=5000)

    @field_validator("title")
    @classmethod
    def strip_title(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Project title cannot be blank.")
        return cleaned

    @field_validator("description", "notes")
    @classmethod
    def normalize_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None

    @model_validator(mode="after")
    def validate_dates(self) -> "ProjectBaseRequest":
        if (
            self.start_date is not None
            and self.target_end_date is not None
            and self.target_end_date < self.start_date
        ):
            raise ValueError("Project deadline cannot be earlier than start date.")
        return self


class ProjectCreateRequest(ProjectBaseRequest):
    """Payload for POST /api/v1/projects."""


class ProjectUpdateRequest(ProjectBaseRequest):
    """Payload for PUT /api/v1/projects/{project_id}."""


class ProjectResponse(BaseModel):
    """Serialized project record."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    client_id: uuid.UUID | None = None
    client_name: str | None = None
    title: str
    description: str | None = None
    status: str
    priority: str
    progress: int
    notes: str | None = None
    start_date: datetime | None = None
    target_end_date: datetime | None = None
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    """Filtered list of projects."""

    items: list[ProjectResponse]
    total: int


class ProjectClientSummary(BaseModel):
    """Associated client snapshot inside Project Details."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    company: str | None = None
    email: str | None = None
    country: str | None = None
    preferred_language: str
    status: str


class ProjectProgressSummary(BaseModel):
    """Calculated progress breakdown for a project."""

    reported_progress: int = 0
    total_tasks: int = 0
    completed_tasks: int = 0
    total_requirements: int = 0
    approved_requirements: int = 0


class ProjectRequirementSummary(BaseModel):
    """Requirement item inside Project Details."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    description: str | None = None
    priority: str
    status: str
    created_at: datetime


class ProjectTaskSummary(BaseModel):
    """Task item inside Project Details."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    priority: str
    status: str
    due_date: datetime | None = None


class ProjectMeetingSummary(BaseModel):
    """Meeting history item inside Project Details."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    status: str
    scheduled_at: datetime | None = None
    duration_minutes: int


class ProjectDocumentSummary(BaseModel):
    """Document item inside Project Details."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    doc_type: str
    created_at: datetime


class ProjectScopeSummary(BaseModel):
    """Scope baseline inside Project Details."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    version: int
    title: str
    summary: str | None = None
    deliverables: list[object] = Field(default_factory=list)
    is_active: bool
    created_at: datetime


class ProjectScopeChangeSummary(BaseModel):
    """Scope change entry inside Project Details."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    description: str | None = None
    impact_level: str
    status: str
    created_at: datetime


class ProjectDetailResponse(BaseModel):
    """Full project workspace payload returned by GET /api/v1/projects/{project_id}."""

    project: ProjectResponse
    client: ProjectClientSummary | None = None
    progress_summary: ProjectProgressSummary
    requirements: list[ProjectRequirementSummary] = Field(default_factory=list)
    tasks: list[ProjectTaskSummary] = Field(default_factory=list)
    meetings: list[ProjectMeetingSummary] = Field(default_factory=list)
    documents: list[ProjectDocumentSummary] = Field(default_factory=list)
    scopes: list[ProjectScopeSummary] = Field(default_factory=list)
    scope_changes: list[ProjectScopeChangeSummary] = Field(default_factory=list)
