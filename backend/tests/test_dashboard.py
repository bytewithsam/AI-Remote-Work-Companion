"""Tests for Day 1 dashboard overview API endpoint."""

from fastapi.testclient import TestClient


def test_dashboard_overview_returns_realistic_empty_states(client: TestClient) -> None:
    """Dashboard overview must return zeroed metrics and empty lists instead of fake analytics."""
    response = client.get("/api/v1/dashboard/overview")
    assert response.status_code == 200

    payload = response.json()
    assert payload["welcome_title"] == "Welcome to AI Remote Work Companion"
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
    assert all(module["status"] == "planned" for module in payload["ai_modules"])


def test_unknown_route_uses_structured_error_format(client: TestClient) -> None:
    """HTTP exceptions should return the standardized error envelope."""
    response = client.get("/api/v1/nonexistent")
    assert response.status_code == 404
    payload = response.json()
    assert "error" in payload
    assert payload["error"]["code"] == "http_404"
