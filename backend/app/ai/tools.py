"""Extensible tool architecture for active Day 4 context and future modules."""

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any, Literal


@dataclass(frozen=True)
class ToolResult:
    """Standardized output produced by an AI agent tool."""

    tool_key: str
    status: Literal["success", "not_implemented", "error"]
    summary: str
    data: dict[str, Any] = field(default_factory=dict)


class AgentTool(ABC):
    """Base interface for pluggable workspace tools used by the central AI agent."""

    key: str
    name: str
    description: str
    status: Literal["active", "planned"]

    @abstractmethod
    def execute(self, **_kwargs: Any) -> ToolResult:
        """Execute the tool or report planned status."""


class PlannedToolInterface(AgentTool):
    """Base class for future tool integrations that are not operational yet."""

    status: Literal["active", "planned"] = "planned"

    def execute(self, **_kwargs: Any) -> ToolResult:
        return ToolResult(
            tool_key=self.key,
            status="not_implemented",
            summary=f"{self.name} is a planned integration and is not operational yet.",
        )


class UserProfileContextTool(AgentTool):
    """Retrieves the authenticated user's profile and communication preferences."""

    key = "user_profile"
    name = "User Profile Context"
    description = "Reads the authenticated user's role, timezone, language, and sign-off metadata."
    status = "active"

    def execute(self, **kwargs: Any) -> ToolResult:
        return ToolResult(
            tool_key=self.key,
            status="success",
            summary="Loaded authenticated user profile context.",
            data=kwargs,
        )


class ClientContextTool(AgentTool):
    """Retrieves authorized client details from Client Management."""

    key = "client_management"
    name = "Client Management Context"
    description = "Resolves user-owned client contacts, preferences, notes, and activity."
    status = "active"

    def execute(self, **kwargs: Any) -> ToolResult:
        return ToolResult(
            tool_key=self.key,
            status="success",
            summary="Loaded authorized client context.",
            data=kwargs,
        )


class ProjectContextTool(AgentTool):
    """Retrieves authorized project status, deadlines, and notes from Project Management."""

    key = "project_management"
    name = "Project Management Context"
    description = "Resolves user-owned project timelines, deadlines, priorities, and status."
    status = "active"

    def execute(self, **kwargs: Any) -> ToolResult:
        return ToolResult(
            tool_key=self.key,
            status="success",
            summary="Loaded authorized project context.",
            data=kwargs,
        )


class MeetingAssistantTool(PlannedToolInterface):
    key = "meeting_assistant"
    name = "Meeting Assistant"
    description = "Future integration for agendas, call summaries, and action items."


class MemoryTwinTool(PlannedToolInterface):
    key = "memory_twin"
    name = "Memory Twin"
    description = "Future integration for recalling long-term client and project decisions."


class RequirementAnalystTool(PlannedToolInterface):
    key = "requirement_analyst"
    name = "Requirement Analyst"
    description = "Future integration for structuring raw client briefs into requirements."


class ScopeGuardianTool(PlannedToolInterface):
    key = "scope_guardian"
    name = "Scope Guardian"
    description = "Future integration for detecting scope creep against project baselines."


class TaskManagerTool(PlannedToolInterface):
    key = "task_manager"
    name = "Task Manager"
    description = "Future integration for querying and organizing project tasks."


class DocumentAssistantTool(PlannedToolInterface):
    key = "document_assistant"
    name = "Document Assistant"
    description = "Future integration for summarizing contracts, SOWs, and documents."


def get_agent_tools() -> list[AgentTool]:
    """Return all registered active and planned agent tool interfaces."""
    return [
        UserProfileContextTool(),
        ClientContextTool(),
        ProjectContextTool(),
        MeetingAssistantTool(),
        MemoryTwinTool(),
        RequirementAnalystTool(),
        ScopeGuardianTool(),
        TaskManagerTool(),
        DocumentAssistantTool(),
    ]
