"""Tests for protected Day 2 dashboard overview API endpoint."""

import uuid

from fastapi.testclient import TestClient

from app.database.session import get_db
from app.main import create_application
from tests.conftest import FakeSession, make_test_jwt


def test_dashboard_overview_requires_authentication(client: TestClient) -> None:
    """Unauthenticated access to /api/v1/dashboard/overview must return 401."""
    response = client.get("/api/v1/dashboard/overview")
    assert response.status_code == 401


def test_dashboard_overview_returns_user_scoped_empty_states(
    fake_db: FakeSession, monkeypatch: object
) -> None:
    """Authenticated dashboard overview returns personalized empty states."""
    monkeypatch.setenv("SUPABASE_JWT_SECRET", "day2-test-supabase-jwt-secret-at-least-32-bytes")  # type: ignore[attr-defined]
    app = create_application()
    app.dependency_overrides[get_db] = lambda: fake_db

    token = make_test_jwt(uuid.uuid4(), "sam@agency.dev", full_name="Sam Patel")
    with TestClient(app) as test_client:
        response = test_client.get(
            "/api/v1/dashboard/overview",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 200
    payload = response.json()
    assert payload["welcome_title"] == "Welcome back, Sam Patel"
    assert payload["metrics"] == {
        "total_clients": 0,
        "active_projects": 0,
        "upcoming_meetings": 0,
        "pending_tasks": 0,
        "completed_tasks": 0,
    }
    assert payload["recent_activities"] == []
    assert payload["upcoming_deadlines"] == []
    assert len(payload["ai_modules"]) == 5


def test_unknown_route_uses_structured_error_format(client: TestClient) -> None:
    """HTTP exceptions should return the standardized error envelope."""
    response = client.get("/api/v1/nonexistent")
    assert response.status_code == 404
    payload = response.json()
    assert "error" in payload
    assert payload["error"]["code"] == "http_404"
