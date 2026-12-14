"""SQLAlchemy ORM models for all 18 core platform tables."""

from app.models.ai_workspace import (
    Conversation,
    Memory,
    Message,
    ProjectScope,
    Requirement,
    ScopeChange,
)
from app.models.crm import Client, ClientActivity, Project
from app.models.interpreter import (
    InterpreterRoom,
    InterpreterSession,
    InterpreterTranscript,
)
from app.models.meetings import Meeting, MeetingParticipant
from app.models.operations import Document, Notification, Task
from app.models.profile import Profile, UserSettings

__all__ = [
    "Client",
    "ClientActivity",
    "Conversation",
    "Document",
    "InterpreterRoom",
    "InterpreterSession",
    "InterpreterTranscript",
    "Meeting",
    "MeetingParticipant",
    "Memory",
    "Message",
    "Notification",
    "Profile",
    "Project",
    "ProjectScope",
    "Requirement",
    "ScopeChange",
    "Task",
    "UserSettings",
]
