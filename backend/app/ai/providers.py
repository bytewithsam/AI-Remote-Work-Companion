"""Modular LLM provider abstraction for Gemini, OpenAI, and Anthropic."""

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any, Literal

from fastapi import status
import httpx

from app.core.config import Settings, get_settings
from app.core.exceptions import AppError
from app.core.logging import get_logger

logger = get_logger(__name__)


@dataclass(frozen=True)
class ChatTurn:
    """Single conversation turn passed to an LLM provider."""

    role: Literal["user", "assistant"]
    content: str


@dataclass(frozen=True)
class LLMGenerationResult:
    """Normalized output returned by any LLM provider."""

    content: str
    provider: str
    model: str


class LLMProvider(ABC):
    """Abstract base interface so LLM providers can be swapped without changing callers."""

    provider_name: str
    model_name: str

    @abstractmethod
    def generate(
        self,
        system_prompt: str,
        messages: list[ChatTurn],
        *,
        temperature: float = 0.4,
        max_tokens: int = 1200,
    ) -> LLMGenerationResult:
        """Generate a text response given a system prompt and turn history."""


def _handle_http_request(
    *,
    method: str,
    url: str,
    headers: dict[str, str],
    json_body: dict[str, Any],
    timeout_seconds: int,
    provider_label: str,
) -> dict[str, Any]:
    """Execute an upstream LLM HTTP request with controlled error mapping."""
    try:
        response = httpx.request(
            method,
            url,
            headers=headers,
            json=json_body,
            timeout=float(timeout_seconds),
        )
    except httpx.TimeoutException as exc:
        logger.warning("%s API timed out after %ss", provider_label, timeout_seconds)
        raise AppError(
            f"{provider_label} timed out while generating a response. Please retry.",
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            code="ai_provider_timeout",
        ) from exc
    except httpx.HTTPError as exc:
        logger.warning("%s HTTP transport failure: %s", provider_label, exc.__class__.__name__)
        raise AppError(
            f"Unable to reach {provider_label} API. Check network connectivity.",
            status_code=status.HTTP_502_BAD_GATEWAY,
            code="ai_provider_unreachable",
        ) from exc

    if response.status_code in (401, 403):
        logger.error("%s rejected API credentials (status=%s)", provider_label, response.status_code)
        raise AppError(
            f"{provider_label} authentication failed. Verify the backend API key.",
            status_code=status.HTTP_502_BAD_GATEWAY,
            code="ai_provider_auth_error",
        )

    if response.status_code == 429:
        raise AppError(
            f"{provider_label} rate limit or quota exceeded. Please try again shortly.",
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            code="ai_provider_rate_limited",
        )

    if response.status_code >= 400:
        logger.warning("%s API error status=%s", provider_label, response.status_code)
        raise AppError(
            f"{provider_label} returned an error (HTTP {response.status_code}).",
            status_code=status.HTTP_502_BAD_GATEWAY,
            code="ai_provider_error",
        )

    try:
        return response.json()  # type: ignore[no-any-return]
    except ValueError as exc:
        raise AppError(
            f"{provider_label} returned an invalid JSON response.",
            status_code=status.HTTP_502_BAD_GATEWAY,
            code="ai_provider_invalid_response",
        ) from exc


class GeminiProvider(LLMProvider):
    """Google Gemini REST API provider."""

    provider_name = "gemini"

    def __init__(self, api_key: str, model_name: str, timeout_seconds: int = 45) -> None:
        self.api_key = api_key
        self.model_name = model_name
        self.timeout_seconds = timeout_seconds

    def generate(
        self,
        system_prompt: str,
        messages: list[ChatTurn],
        *,
        temperature: float = 0.4,
        max_tokens: int = 1200,
    ) -> LLMGenerationResult:
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self.model_name}:generateContent"
        )
        contents = [
            {
                "role": "model" if turn.role == "assistant" else "user",
                "parts": [{"text": turn.content}],
            }
            for turn in messages
        ]
        payload = {
            "system_instruction": {"parts": [{"text": system_prompt}]},
            "contents": contents,
            "generationConfig": {
                "temperature": temperature,
                "maxOutputTokens": max_tokens,
            },
        }
        data = _handle_http_request(
            method="POST",
            url=url,
            headers={
                "Content-Type": "application/json",
                "x-goog-api-key": self.api_key,
            },
            json_body=payload,
            timeout_seconds=self.timeout_seconds,
            provider_label="Gemini",
        )

        candidates = data.get("candidates") or []
        parts = (
            candidates[0].get("content", {}).get("parts", [])
            if candidates
            else []
        )
        text = "".join(str(part.get("text") or "") for part in parts).strip()
        if not text:
            raise AppError(
                "Gemini returned an empty response.",
                status_code=status.HTTP_502_BAD_GATEWAY,
                code="ai_empty_response",
            )
        return LLMGenerationResult(
            content=text,
            provider=self.provider_name,
            model=self.model_name,
        )


class OpenAIProvider(LLMProvider):
    """OpenAI Chat Completions REST API provider (also supports compatible base URLs)."""

    provider_name = "openai"

    def __init__(
        self,
        api_key: str,
        model_name: str,
        base_url: str = "https://api.openai.com/v1",
        timeout_seconds: int = 45,
    ) -> None:
        self.api_key = api_key
        self.model_name = model_name
        self.base_url = base_url.rstrip("/")
        self.timeout_seconds = timeout_seconds

    def generate(
        self,
        system_prompt: str,
        messages: list[ChatTurn],
        *,
        temperature: float = 0.4,
        max_tokens: int = 1200,
    ) -> LLMGenerationResult:
        url = f"{self.base_url}/chat/completions"
        formatted_messages = [{"role": "system", "content": system_prompt}] + [
            {"role": turn.role, "content": turn.content} for turn in messages
        ]
        payload = {
            "model": self.model_name,
            "messages": formatted_messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }
        data = _handle_http_request(
            method="POST",
            url=url,
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {self.api_key}",
            },
            json_body=payload,
            timeout_seconds=self.timeout_seconds,
            provider_label="OpenAI",
        )

        choices = data.get("choices") or []
        text = (
            str(choices[0].get("message", {}).get("content") or "").strip()
            if choices
            else ""
        )
        if not text:
            raise AppError(
                "OpenAI returned an empty response.",
                status_code=status.HTTP_502_BAD_GATEWAY,
                code="ai_empty_response",
            )
        return LLMGenerationResult(
            content=text,
            provider=self.provider_name,
            model=self.model_name,
        )


class AnthropicProvider(LLMProvider):
    """Anthropic Messages REST API provider."""

    provider_name = "anthropic"

    def __init__(self, api_key: str, model_name: str, timeout_seconds: int = 45) -> None:
        self.api_key = api_key
        self.model_name = model_name
        self.timeout_seconds = timeout_seconds

    def generate(
        self,
        system_prompt: str,
        messages: list[ChatTurn],
        *,
        temperature: float = 0.4,
        max_tokens: int = 1200,
    ) -> LLMGenerationResult:
        url = "https://api.anthropic.com/v1/messages"
        payload = {
            "model": self.model_name,
            "system": system_prompt,
            "max_tokens": max_tokens,
            "temperature": temperature,
            "messages": [
                {"role": turn.role, "content": turn.content} for turn in messages
            ],
        }
        data = _handle_http_request(
            method="POST",
            url=url,
            headers={
                "Content-Type": "application/json",
                "x-api-key": self.api_key,
                "anthropic-version": "2023-06-01",
            },
            json_body=payload,
            timeout_seconds=self.timeout_seconds,
            provider_label="Anthropic",
        )

        blocks = data.get("content") or []
        text = "".join(
            str(block.get("text") or "")
            for block in blocks
            if block.get("type") == "text"
        ).strip()
        if not text:
            raise AppError(
                "Anthropic returned an empty response.",
                status_code=status.HTTP_502_BAD_GATEWAY,
                code="ai_empty_response",
            )
        return LLMGenerationResult(
            content=text,
            provider=self.provider_name,
            model=self.model_name,
        )


def get_llm_provider(settings: Settings | None = None) -> LLMProvider:
    """Instantiate the configured LLM provider or raise a controlled 503 error."""
    cfg = settings or get_settings()

    if cfg.ai_provider == "openai":
        if not cfg.openai_api_key.strip():
            raise AppError(
                "OpenAI API key is not configured. Set OPENAI_API_KEY in backend/.env.",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                code="ai_provider_not_configured",
            )
        return OpenAIProvider(
            api_key=cfg.openai_api_key.strip(),
            model_name=cfg.active_ai_model,
            base_url=cfg.openai_base_url,
            timeout_seconds=cfg.ai_timeout_seconds,
        )

    if cfg.ai_provider == "anthropic":
        if not cfg.anthropic_api_key.strip():
            raise AppError(
                "Anthropic API key is not configured. Set ANTHROPIC_API_KEY in backend/.env.",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                code="ai_provider_not_configured",
            )
        return AnthropicProvider(
            api_key=cfg.anthropic_api_key.strip(),
            model_name=cfg.active_ai_model,
            timeout_seconds=cfg.ai_timeout_seconds,
        )

    if not cfg.gemini_api_key.strip():
        raise AppError(
            "Gemini API key is not configured. Set GEMINI_API_KEY in backend/.env.",
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            code="ai_provider_not_configured",
        )
    return GeminiProvider(
        api_key=cfg.gemini_api_key.strip(),
        model_name=cfg.active_ai_model,
        timeout_seconds=cfg.ai_timeout_seconds,
    )
