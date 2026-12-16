"""AI capabilities package: providers, context builder, tools, and registry."""

from app.ai.context_builder import (
    GroundingContext,
    build_chat_system_prompt,
    build_grounding_context,
    format_context_for_prompt,
)
from app.ai.providers import (
    AnthropicProvider,
    ChatTurn,
    GeminiProvider,
    LLMGenerationResult,
    LLMProvider,
    OpenAIProvider,
    get_llm_provider,
)
from app.ai.registry import get_planned_ai_modules
from app.ai.tools import AgentTool, ToolResult, get_agent_tools

__all__ = [
    "AgentTool",
    "AnthropicProvider",
    "ChatTurn",
    "GeminiProvider",
    "GroundingContext",
    "LLMGenerationResult",
    "LLMProvider",
    "OpenAIProvider",
    "ToolResult",
    "build_chat_system_prompt",
    "build_grounding_context",
    "format_context_for_prompt",
    "get_agent_tools",
    "get_llm_provider",
    "get_planned_ai_modules",
]
