"""Tests for protected Day 3 dashboard overview API calculations."""

from datetime import datetime, timedelta, timezone
import uuid

from fastapi.testclient import TestClient

from app.database.session import get_db
from app.main import create_application
from tests.conftest import FakeSession, TEST_JWT_SECRET, make_test_jwt


def test_dashboard_overview_requires_authentication(client: TestClient) -> None:
    """Unauthenticated access to /api/v1/dashboard/overview must return 401."""
    response = client.get("/api/v1/dashboard/overview")
    assert response.status_code == 401


def test_dashboard_overview_calculates_real_client_project_stats(
    fake_db: FakeSession, monkeypatch: object
) -> None:
    """Dashboard overview calculates live metrics, deadlines, and client activities."""
    monkeypatch.setenv("SUPABASE_JWT_SECRET", TEST_JWT_SECRET)  # type: ignore[attr-defined]
    app = create_application()
    app.dependency_overrides[get_db] = lambda: fake_db

    user_id = uuid.uuid4()
    token = make_test_jwt(user_id, "sam@agency.dev", full_name="Sam Patel")
    headers = {"Authorization": f"Bearer {token}"}

    with TestClient(app) as test_client:
        empty_res = test_client.get("/api/v1/dashboard/overview", headers=headers)
        assert empty_res.status_code == 200
        assert empty_res.json()["metrics"] == {
            "total_clients": 0,
            "active_projects": 0,
            "completed_projects": 0,
            "upcoming_meetings": 0,
            "pending_tasks": 0,
            "completed_tasks": 0,
        }

        # Create client + active & completed projects
        client_res = test_client.post(
            "/api/v1/clients",
            headers=headers,
            json={"name": "Acme Corp", "company": "Acme Ltd", "status": "active"},
        )
        assert client_res.status_code == 201
        client_id = client_res.json()["id"]

        deadline = (datetime.now(timezone.utc) + timedelta(days=7)).isoformat()
        test_client.post(
            "/api/v1/projects",
            headers=headers,
            json={
                "title": "Portal Redesign",
                "client_id": client_id,
                "status": "active",
                "priority": "high",
                "target_end_date": deadline,
            },
        )
        test_client.post(
            "/api/v1/projects",
            headers=headers,
            json={
                "title": "Discovery Audit",
                "client_id": client_id,
                "status": "completed",
                "priority": "medium",
            },
        )

        live_res = test_client.get("/api/v1/dashboard/overview", headers=headers)
        assert live_res.status_code == 200
        payload = live_res.json()
        assert payload["welcome_title"] == "Welcome back, Sam Patel"
        assert payload["metrics"]["total_clients"] == 1
        assert payload["metrics"]["active_projects"] == 1
        assert payload["metrics"]["completed_projects"] == 1
        assert len(payload["upcoming_deadlines"]) == 1
        assert payload["upcoming_deadlines"][0]["title"] == "Portal Redesign"
        assert payload["upcoming_deadlines"][0]["client_name"] == "Acme Corp"
        assert len(payload["recent_activities"]) >= 3


def test_unknown_route_uses_structured_error_format(client: TestClient) -> None:
    """HTTP exceptions should return the standardized error envelope."""
    response = client.get("/api/v1/nonexistent")
    assert response.status_code == 404
    payload = response.json()
    assert "error" in payload
    assert payload["error"]["code"] == "http_404"
