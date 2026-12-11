"""Tests for root and v1 health-check endpoints."""

from fastapi.testclient import TestClient


def test_root_endpoint(client: TestClient) -> None:
    """Root endpoint should return service metadata."""
    response = client.get("/")
    assert response.status_code == 200
    payload = response.json()
    assert payload["service"] == "AI Remote Work Companion API"
    assert payload["health"] == "/api/v1/health"


def test_health_check_when_database_not_configured(
    client: TestClient, monkeypatch: object
) -> None:
    """Health check should succeed cleanly when DATABASE_URL is unset."""
    monkeypatch.setenv("DATABASE_URL", "")
    response = client.get("/api/v1/health")
    assert response.status_code == 200

    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["database"]["provider"] == "postgresql"
    assert payload["database"]["platform"] == "supabase"
    assert payload["database"]["status"] == "not_configured"


def test_health_check_when_database_connected(
    client: TestClient, monkeypatch: object
) -> None:
    """Health check should reflect connected state when PostgreSQL check passes."""
    monkeypatch.setattr(
        "app.services.health_service.check_database_connection",
        lambda: ("connected", "PostgreSQL connection verified."),
    )
    response = client.get("/health")
    assert response.status_code == 200

    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["database"]["status"] == "connected"
