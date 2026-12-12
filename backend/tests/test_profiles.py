"""Tests for Day 2 user profiles, updates, validation, and user-level isolation."""

import uuid

from fastapi.testclient import TestClient

from app.database.session import get_db
from app.main import create_application
from tests.conftest import FakeSession, make_test_jwt


def test_profiles_me_requires_authentication(client: TestClient) -> None:
    """Unauthenticated GET/PUT on /api/v1/profiles/me must return 401."""
    assert client.get("/api/v1/profiles/me").status_code == 401
    assert client.put("/api/v1/profiles/me", json={"full_name": "Test"}).status_code == 401


def test_profile_provisioning_update_and_isolation(
    fake_db: FakeSession, monkeypatch: object
) -> None:
    """Each authenticated user can only access and update their own profile."""
    monkeypatch.setenv("SUPABASE_JWT_SECRET", "day2-test-supabase-jwt-secret-at-least-32-bytes")  # type: ignore[attr-defined]
    app = create_application()
    app.dependency_overrides[get_db] = lambda: fake_db

    user_a = uuid.uuid4()
    user_b = uuid.uuid4()
    token_a = make_test_jwt(user_a, "alice@remote.dev", full_name="Alice Chen")
    token_b = make_test_jwt(user_b, "bob@remote.dev", full_name="Bob Silva")

    with TestClient(app) as client:
        # First access provisions Alice's profile & default settings
        res_a = client.get(
            "/api/v1/profiles/me",
            headers={"Authorization": f"Bearer {token_a}"},
        )
        assert res_a.status_code == 200
        body_a = res_a.json()
        assert body_a["profile"]["id"] == str(user_a)
        assert body_a["profile"]["email"] == "alice@remote.dev"
        assert body_a["profile"]["full_name"] == "Alice Chen"
        assert body_a["settings"]["user_id"] == str(user_a)

        # Update Alice's full profile fields
        update_res = client.put(
            "/api/v1/profiles/me",
            headers={"Authorization": f"Bearer {token_a}"},
            json={
                "full_name": "Alice Chen",
                "avatar_url": "https://example.com/avatar.png",
                "country": "Canada",
                "preferred_language": "en",
                "timezone": "America/Toronto",
                "professional_role": "Lead Full-Stack Engineer",
                "industry": "Software & SaaS",
                "communication_preferences": {
                    "preferred_channel": "chat",
                    "email_updates": True,
                    "meeting_reminders": True,
                    "weekly_digest": True,
                    "working_hours": "09:00-18:00 EST",
                },
            },
        )
        assert update_res.status_code == 200
        updated_profile = update_res.json()["profile"]
        assert updated_profile["country"] == "Canada"
        assert updated_profile["timezone"] == "America/Toronto"
        assert updated_profile["professional_role"] == "Lead Full-Stack Engineer"
        assert updated_profile["industry"] == "Software & SaaS"
        assert updated_profile["communication_preferences"]["preferred_channel"] == "chat"

        # Bob's session gets only Bob's isolated profile (never Alice's data)
        res_b = client.get(
            "/api/v1/profiles/me",
            headers={"Authorization": f"Bearer {token_b}"},
        )
        assert res_b.status_code == 200
        body_b = res_b.json()
        assert body_b["profile"]["id"] == str(user_b)
        assert body_b["profile"]["email"] == "bob@remote.dev"
        assert body_b["profile"]["country"] is None

        # Reject invalid avatar URL scheme
        bad_res = client.put(
            "/api/v1/profiles/me",
            headers={"Authorization": f"Bearer {token_a}"},
            json={
                "full_name": "Alice Chen",
                "avatar_url": "javascript:alert(1)",
            },
        )
        assert bad_res.status_code == 422
