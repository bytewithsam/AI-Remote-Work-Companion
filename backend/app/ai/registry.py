"""AI module registry reporting active and planned AI capabilities."""

from app.schemas.dashboard import AIModuleStatus


def get_planned_ai_modules() -> list[AIModuleStatus]:
    """Return accurate status metadata for platform AI modules."""
    return [
        AIModuleStatus(
            key="ai_chat_agent",
            name="AI Chat Agent",
            route="/dashboard/ai-chat",
            status="foundation",
            description="Central context-aware assistant and reply generator connected to Client & Project data.",
        ),
        AIModuleStatus(
            key="live_ai_interpreter",
            name="Live AI Interpreter",
            route="/dashboard/interpreter",
            status="planned",
            description="Real-time multilingual translation for international client calls.",
        ),
        AIModuleStatus(
            key="ai_memory_twin",
            name="AI Memory Twin",
            route="/dashboard/memory-twin",
            status="planned",
            description="Long-term recall of client decisions, preferences, and project history.",
        ),
        AIModuleStatus(
            key="requirement_analyst",
            name="Requirement Analyst",
            route="/dashboard/requirement-analyst",
            status="planned",
            description="Structures raw client briefs and notes into clear specifications.",
        ),
        AIModuleStatus(
            key="scope_guardian",
            name="Scope Guardian",
            route="/dashboard/scope-guardian",
            status="planned",
            description="Flags scope changes and out-of-contract requests early.",
        ),
    ]
