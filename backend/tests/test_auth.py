"""Tests for Day 2 Supabase JWT authentication and protected endpoints."""

import uuid

from fastapi.testclient import TestClient

from tests.conftest import make_test_jwt


def test_auth_me_requires_bearer_token(client: TestClient) -> None:
    """Unauthenticated requests to /api/v1/auth/me must return 401."""
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "http_401"


def test_auth_me_rejects_expired_token(client: TestClient) -> None:
    """Expired JWTs must be rejected with 401."""
    token = make_test_jwt(uuid.uuid4(), "expired@example.com", expired=True)
    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 401


def test_auth_me_rejects_invalid_signature(client: TestClient) -> None:
    """Tokens signed with a different secret must be rejected."""
    token = make_test_jwt(
        uuid.uuid4(),
        "bad@example.com",
        secret="wrong-secret-key-at-least-32-bytes-long",
    )
    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 401


def test_auth_me_succeeds_with_valid_token(client: TestClient) -> None:
    """Valid Supabase JWT returns verified user ID, email, and metadata."""
    user_id = uuid.uuid4()
    token = make_test_jwt(user_id, "alex@studio.dev", full_name="Alex Rivera")
    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["id"] == str(user_id)
    assert payload["email"] == "alex@studio.dev"
    assert payload["full_name"] == "Alex Rivera"
    assert payload["role"] == "authenticated"
