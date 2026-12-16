"""Tests for Day 4 Central AI Chat Agent, Reply Generator, context retrieval, and security."""

from datetime import datetime, timedelta, timezone
import json
from typing import Any
import uuid

from fastapi.testclient import TestClient
import httpx

from app.ai.providers import ChatTurn, LLMGenerationResult, LLMProvider
from app.database.session import get_db
from app.main import create_application
from tests.conftest import FakeSession, TEST_JWT_SECRET, make_test_jwt


class RecordingFakeProvider(LLMProvider):
    """Test LLM provider recording system prompts and turns without external network calls."""

    provider_name = "gemini"
    model_name = "gemini-2.5-flash"

    def __init__(self, reply_payload: str | None = None) -> None:
        self.calls: list[dict[str, Any]] = []
        self.reply_payload = reply_payload

    def generate(
        self,
        system_prompt: str,
        messages: list[ChatTurn],
        *,
        temperature: float = 0.4,
        max_tokens: int = 1200,
    ) -> LLMGenerationResult:
        self.calls.append(
            {
                "system_prompt": system_prompt,
                "messages": messages,
                "temperature": temperature,
                "max_tokens": max_tokens,
            }
        )
        content = self.reply_payload or (
            f"### Draft Guidance\n"
            f"Processed turn #{len(self.calls)} using verified context."
        )
        return LLMGenerationResult(
            content=content,
            provider=self.provider_name,
            model=self.model_name,
        )


def _build_test_app(fake_db: FakeSession, monkeypatch: Any) -> TestClient:
    monkeypatch.setenv("SUPABASE_JWT_SECRET", TEST_JWT_SECRET)
    monkeypatch.setenv("AI_PROVIDER", "gemini")
    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini-key")
    app = create_application()
    app.dependency_overrides[get_db] = lambda: fake_db
    return TestClient(app)


def test_ai_endpoints_require_authentication(client: TestClient) -> None:
    """All AI endpoints must reject unauthenticated callers with 401."""
    assert client.get("/api/v1/ai/status").status_code == 401
    assert client.get("/api/v1/ai/conversations").status_code == 401
    assert client.post("/api/v1/ai/conversations", json={"title": "Test"}).status_code == 401
    assert (
        client.post(
            "/api/v1/ai/reply",
            json={"client_message": "Can we move the deadline?", "tone": "Professional"},
        ).status_code
        == 401
    )


def test_ai_status_and_future_tool_interfaces(
    fake_db: FakeSession, monkeypatch: Any
) -> None:
    """Status endpoint exposes non-secret readiness and future planned tool interfaces."""
    with _build_test_app(fake_db, monkeypatch) as test_client:
        headers = {"Authorization": f"Bearer {make_test_jwt(uuid.uuid4(), 'ai@dev.io')}"}
        res = test_client.get("/api/v1/ai/status", headers=headers)

    assert res.status_code == 200
    payload = res.json()
    assert payload["configured"] is True
    assert payload["provider"] == "gemini"
    tool_map = {t["key"]: t["status"] for t in payload["tools"]}
    assert tool_map["client_management"] == "active"
    assert tool_map["project_management"] == "active"
    assert tool_map["user_profile"] == "active"
    for planned_key in (
        "meeting_assistant",
        "memory_twin",
        "requirement_analyst",
        "scope_guardian",
        "task_manager",
        "document_assistant",
    ):
        assert tool_map[planned_key] == "planned"


def test_chat_persistence_context_retrieval_regenerate_and_clear(
    fake_db: FakeSession, monkeypatch: Any
) -> None:
    """Verify conversation persistence, automatic client/project context lookup, regenerate, clear, and isolation."""
    fake_provider = RecordingFakeProvider()
    monkeypatch.setattr("app.services.ai_service.get_llm_provider", lambda: fake_provider)

    with _build_test_app(fake_db, monkeypatch) as test_client:
        user_a = uuid.uuid4()
        user_b = uuid.uuid4()
        headers_a = {
            "Authorization": f"Bearer {make_test_jwt(user_a, 'alice@dev.io', full_name='Alice Chen')}"
        }
        headers_b = {
            "Authorization": f"Bearer {make_test_jwt(user_b, 'bob@dev.io', full_name='Bob Silva')}"
        }

        # Seed Client + Project with deadline for User A
        client_res = test_client.post(
            "/api/v1/clients",
            headers=headers_a,
            json={
                "name": "Nordic FinTech",
                "company": "Nordic FinTech AB",
                "email": "elena@nordicfintech.eu",
                "status": "active",
            },
        )
        assert client_res.status_code == 201
        client_id = client_res.json()["id"]

        deadline = (datetime.now(timezone.utc) + timedelta(days=10)).strftime("%Y-%m-%d")
        proj_res = test_client.post(
            "/api/v1/projects",
            headers=headers_a,
            json={
                "title": "Banking Portal",
                "client_id": client_id,
                "status": "active",
                "priority": "high",
                "progress": 60,
                "target_end_date": f"{deadline}T17:00:00Z",
            },
        )
        assert proj_res.status_code == 201

        # Create conversation
        conv_res = test_client.post(
            "/api/v1/ai/conversations",
            headers=headers_a,
            json={"title": "New Conversation"},
        )
        assert conv_res.status_code == 201
        conv_id = conv_res.json()["id"]

        # Send prompt mentioning client without explicitly linking IDs
        msg_res = test_client.post(
            f"/api/v1/ai/conversations/{conv_id}/messages",
            headers=headers_a,
            json={
                "content": "Write a professional update for Nordic FinTech about our project deadline."
            },
        )
        assert msg_res.status_code == 201
        exchange = msg_res.json()
        assert exchange["context_used"]["client_name"] == "Nordic FinTech"
        assert exchange["context_used"]["project_title"] == "Banking Portal"
        assert exchange["conversation"]["title"].startswith("Write a professional update")

        # Verify verified DB facts were injected into system prompt
        system_prompt_sent = fake_provider.calls[0]["system_prompt"]
        assert "Nordic FinTech" in system_prompt_sent
        assert "Banking Portal" in system_prompt_sent
        assert deadline in system_prompt_sent
        assert "Alice Chen" in system_prompt_sent

        # Verify persisted history
        detail_res = test_client.get(
            f"/api/v1/ai/conversations/{conv_id}",
            headers=headers_a,
        )
        assert detail_res.status_code == 200
        assert len(detail_res.json()["messages"]) == 2

        # Regenerate latest AI response
        regen_res = test_client.post(
            f"/api/v1/ai/conversations/{conv_id}/regenerate",
            headers=headers_a,
        )
        assert regen_res.status_code == 200
        assert regen_res.json()["assistant_message"]["metadata_json"]["regenerated"] is True
        detail_after_regen = test_client.get(
            f"/api/v1/ai/conversations/{conv_id}",
            headers=headers_a,
        ).json()
        assert len(detail_after_regen["messages"]) == 2

        # Cross-user isolation: User B cannot view, send to, clear, or delete User A's conversation
        assert (
            test_client.get(
                f"/api/v1/ai/conversations/{conv_id}", headers=headers_b
            ).status_code
            == 404
        )
        assert (
            test_client.post(
                f"/api/v1/ai/conversations/{conv_id}/messages",
                headers=headers_b,
                json={"content": "Unauthorized prompt"},
            ).status_code
            == 404
        )
        assert (
            test_client.delete(
                f"/api/v1/ai/conversations/{conv_id}", headers=headers_b
            ).status_code
            == 404
        )

        # Clear conversation messages
        clear_res = test_client.delete(
            f"/api/v1/ai/conversations/{conv_id}/messages",
            headers=headers_a,
        )
        assert clear_res.status_code == 200
        assert clear_res.json()["message_count"] == 0

        # Delete conversation
        assert (
            test_client.delete(
                f"/api/v1/ai/conversations/{conv_id}", headers=headers_a
            ).status_code
            == 204
        )


def test_reply_generator_tones_and_missing_info_detection(
    fake_db: FakeSession, monkeypatch: Any
) -> None:
    """Reply generator handles all tones, parses structured JSON, and reports missing deadlines."""
    structured = json.dumps(
        {
            "subject_suggestion": "Project Timeline Update",
            "reply_text": "Hi client, thank you for reaching out. Here is our current status.",
            "key_points": ["Acknowledged client message", "Flagged missing deadline"],
            "missing_information": ["Target delivery date is not recorded yet."],
        }
    )
    fake_provider = RecordingFakeProvider(reply_payload=structured)
    monkeypatch.setattr("app.services.ai_service.get_llm_provider", lambda: fake_provider)

    with _build_test_app(fake_db, monkeypatch) as test_client:
        user_id = uuid.uuid4()
        headers = {"Authorization": f"Bearer {make_test_jwt(user_id, 'sam@dev.io')}"}

        # Project with NO deadline and client with NO email
        client_id = test_client.post(
            "/api/v1/clients",
            headers=headers,
            json={"name": "Solstice Media", "status": "active"},
        ).json()["id"]
        project_id = test_client.post(
            "/api/v1/projects",
            headers=headers,
            json={"title": "Mobile App MVP", "client_id": client_id, "status": "active"},
        ).json()["id"]

        for tone in (
            "Professional",
            "Friendly",
            "Formal",
            "Technical",
            "Negotiation",
            "Follow-up",
            "Short and direct",
        ):
            res = test_client.post(
                "/api/v1/ai/reply",
                headers=headers,
                json={
                    "client_message": "Can you confirm the project deadline?",
                    "client_id": client_id,
                    "project_id": project_id,
                    "tone": tone,
                },
            )
            assert res.status_code == 200
            data = res.json()
            assert data["tone"] == tone
            assert data["never_auto_sent"] is True
            assert data["subject_suggestion"] == "Project Timeline Update"
            assert any("deadline" in item.lower() for item in data["missing_information"])


def test_ai_provider_missing_key_and_upstream_errors(
    fake_db: FakeSession, monkeypatch: Any
) -> None:
    """Missing API keys and upstream HTTP errors must return controlled 503/504/502 responses."""
    monkeypatch.setenv("SUPABASE_JWT_SECRET", TEST_JWT_SECRET)
    monkeypatch.setenv("AI_PROVIDER", "gemini")
    monkeypatch.setenv("GEMINI_API_KEY", "")

    app = create_application()
    app.dependency_overrides[get_db] = lambda: fake_db
    headers = {"Authorization": f"Bearer {make_test_jwt(uuid.uuid4(), 'err@dev.io')}"}

    with TestClient(app) as test_client:
        # 1. Missing API key -> 503
        res_unconfigured = test_client.post(
            "/api/v1/ai/reply",
            headers=headers,
            json={"client_message": "Hello", "tone": "Professional"},
        )
        assert res_unconfigured.status_code == 503
        assert res_unconfigured.json()["error"]["code"] == "ai_provider_not_configured"

        # 2. Upstream timeout -> 504
        monkeypatch.setenv("GEMINI_API_KEY", "configured-key")
        from app.core.config import get_settings

        get_settings.cache_clear()

        def raise_timeout(*_args: Any, **_kwargs: Any) -> Any:
            raise httpx.TimeoutException("timed out")

        monkeypatch.setattr("app.ai.providers.httpx.request", raise_timeout)
        res_timeout = test_client.post(
            "/api/v1/ai/reply",
            headers=headers,
            json={"client_message": "Hello", "tone": "Professional"},
        )
        assert res_timeout.status_code == 504
        assert res_timeout.json()["error"]["code"] == "ai_provider_timeout"

        # 3. Upstream OpenAI provider HTTP 200 formatting verification
        monkeypatch.setenv("AI_PROVIDER", "openai")
        monkeypatch.setenv("OPENAI_API_KEY", "sk-test")
        get_settings.cache_clear()

        class FakeHTTPResponse:
            status_code = 200

            def json(self) -> dict[str, Any]:
                return {
                    "choices": [
                        {
                            "message": {
                                "content": json.dumps(
                                    {
                                        "subject_suggestion": "Re: Status",
                                        "reply_text": "OpenAI reply body.",
                                        "key_points": ["Clear"],
                                        "missing_information": [],
                                    }
                                )
                            }
                        }
                    ]
                }

        monkeypatch.setattr("app.ai.providers.httpx.request", lambda *_a, **_kw: FakeHTTPResponse())
        res_openai = test_client.post(
            "/api/v1/ai/reply",
            headers=headers,
            json={"client_message": "Status check?", "tone": "Short and direct"},
        )
        assert res_openai.status_code == 200
        assert res_openai.json()["provider"] == "openai"
        assert res_openai.json()["reply_text"] == "OpenAI reply body."
