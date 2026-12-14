"""Tests for Day 3 Client Management, Project Management, filtering, relationships, and isolation."""

from datetime import datetime, timedelta, timezone
import uuid

from fastapi.testclient import TestClient

from app.database.session import get_db
from app.main import create_application
from tests.conftest import FakeSession, TEST_JWT_SECRET, make_test_jwt


def _make_client_app(fake_db: FakeSession, monkeypatch: object) -> TestClient:
    monkeypatch.setenv("SUPABASE_JWT_SECRET", TEST_JWT_SECRET)  # type: ignore[attr-defined]
    app = create_application()
    app.dependency_overrides[get_db] = lambda: fake_db
    return TestClient(app)


def test_clients_and_projects_require_auth(client: TestClient) -> None:
    """All client and project endpoints must reject unauthenticated callers."""
    assert client.get("/api/v1/clients").status_code == 401
    assert client.post("/api/v1/clients", json={"name": "Test"}).status_code == 401
    assert client.get("/api/v1/projects").status_code == 401
    assert client.post("/api/v1/projects", json={"title": "Test"}).status_code == 401


def test_client_crud_search_filter_notes_and_detail(
    fake_db: FakeSession, monkeypatch: object
) -> None:
    """Verify creating, editing, searching, filtering, adding notes, viewing details, and deleting clients."""
    with _make_client_app(fake_db, monkeypatch) as test_client:
        user_id = uuid.uuid4()
        headers = {"Authorization": f"Bearer {make_test_jwt(user_id, 'owner@dev.io')}"}

        # Create 2 clients
        res1 = test_client.post(
            "/api/v1/clients",
            headers=headers,
            json={
                "name": "Elena Rostova",
                "company": "Nordic FinTech",
                "email": "elena@nordicfintech.eu",
                "phone": "+46 70 123 4567",
                "country": "Sweden",
                "preferred_language": "en",
                "timezone": "Europe/Stockholm",
                "industry": "FinTech",
                "communication_preferences": {
                    "preferred_channel": "video",
                    "meeting_cadence": "Bi-weekly",
                    "working_hours": "09:00-17:00 CET",
                    "language_notes": "Prefers written summaries after calls.",
                },
                "status": "active",
                "notes": "Key Q1 banking API stakeholder.",
            },
        )
        assert res1.status_code == 201
        client1 = res1.json()
        assert client1["phone"] == "+46 70 123 4567"
        assert client1["industry"] == "FinTech"

        res2 = test_client.post(
            "/api/v1/clients",
            headers=headers,
            json={
                "name": "Kenji Sato",
                "company": "Kansai Robotics",
                "email": "kenji@kansai.jp",
                "country": "Japan",
                "preferred_language": "ja",
                "industry": "Robotics",
                "status": "onboarding",
            },
        )
        assert res2.status_code == 201

        # Search & filtering
        search_res = test_client.get("/api/v1/clients?search=nordic", headers=headers)
        assert search_res.status_code == 200
        assert search_res.json()["total"] == 1
        assert search_res.json()["items"][0]["name"] == "Elena Rostova"

        filter_res = test_client.get("/api/v1/clients?status=onboarding", headers=headers)
        assert filter_res.status_code == 200
        assert filter_res.json()["total"] == 1
        assert filter_res.json()["items"][0]["name"] == "Kenji Sato"

        # Edit client
        edit_res = test_client.put(
            f"/api/v1/clients/{client1['id']}",
            headers=headers,
            json={
                "name": "Elena Rostova",
                "company": "Nordic FinTech AB",
                "email": "elena@nordicfintech.eu",
                "phone": "+46 70 999 0000",
                "country": "Sweden",
                "preferred_language": "en",
                "timezone": "Europe/Stockholm",
                "industry": "FinTech",
                "status": "paused",
                "notes": "Updated contract terms.",
            },
        )
        assert edit_res.status_code == 200
        assert edit_res.json()["company"] == "Nordic FinTech AB"
        assert edit_res.json()["status"] == "paused"

        # Add client note
        note_res = test_client.post(
            f"/api/v1/clients/{client1['id']}/notes",
            headers=headers,
            json={"note": "Follow up on API sandbox credentials next Tuesday."},
        )
        assert note_res.status_code == 201
        assert note_res.json()["action_type"] == "note_added"

        # Client detail view returns saved data and activities
        detail_res = test_client.get(
            f"/api/v1/clients/{client1['id']}",
            headers=headers,
        )
        assert detail_res.status_code == 200
        detail = detail_res.json()
        assert detail["client"]["company"] == "Nordic FinTech AB"
        assert len(detail["activities"]) >= 3

        # Delete client
        del_res = test_client.delete(
            f"/api/v1/clients/{client1['id']}",
            headers=headers,
        )
        assert del_res.status_code == 204
        assert (
            test_client.get(
                f"/api/v1/clients/{client1['id']}",
                headers=headers,
            ).status_code
            == 404
        )


def test_project_crud_client_assignment_filters_and_isolation(
    fake_db: FakeSession, monkeypatch: object
) -> None:
    """Verify project lifecycle, client assignment, search/filter, and cross-user isolation."""
    with _make_client_app(fake_db, monkeypatch) as test_client:
        user_a = uuid.uuid4()
        user_b = uuid.uuid4()
        headers_a = {"Authorization": f"Bearer {make_test_jwt(user_a, 'a@dev.io')}"}
        headers_b = {"Authorization": f"Bearer {make_test_jwt(user_b, 'b@dev.io')}"}

        # User A creates a client
        client_a = test_client.post(
            "/api/v1/clients",
            headers=headers_a,
            json={"name": "Global Retail Co", "status": "active"},
        ).json()

        start = datetime.now(timezone.utc)
        deadline = start + timedelta(days=14)

        # User A creates a project assigned to Client A
        proj_res = test_client.post(
            "/api/v1/projects",
            headers=headers_a,
            json={
                "title": "Checkout Localization",
                "client_id": client_a["id"],
                "description": "Multi-currency and multi-language checkout.",
                "status": "planning",
                "priority": "urgent",
                "progress": 15,
                "start_date": start.isoformat(),
                "target_end_date": deadline.isoformat(),
                "notes": "Confirm Stripe webhook testing.",
            },
        )
        assert proj_res.status_code == 201
        project = proj_res.json()
        assert project["client_id"] == client_a["id"]
        assert project["client_name"] == "Global Retail Co"
        assert project["status"] == "planning"
        assert project["priority"] == "urgent"

        # Invalid date order rejected with 422
        bad_dates = test_client.post(
            "/api/v1/projects",
            headers=headers_a,
            json={
                "title": "Invalid Dates",
                "start_date": deadline.isoformat(),
                "target_end_date": start.isoformat(),
            },
        )
        assert bad_dates.status_code == 422

        # Filter by status and priority
        assert (
            test_client.get(
                "/api/v1/projects?status=planning&priority=urgent", headers=headers_a
            ).json()["total"]
            == 1
        )
        assert (
            test_client.get(
                "/api/v1/projects?search=localization", headers=headers_a
            ).json()["total"]
            == 1
        )

        # Update project status to completed (progress auto-sets to 100)
        upd_res = test_client.put(
            f"/api/v1/projects/{project['id']}",
            headers=headers_a,
            json={
                "title": "Checkout Localization",
                "client_id": client_a["id"],
                "description": "Multi-currency and multi-language checkout.",
                "status": "completed",
                "priority": "high",
                "progress": 90,
                "notes": "Launched to production.",
            },
        )
        assert upd_res.status_code == 200
        assert upd_res.json()["status"] == "completed"
        assert upd_res.json()["progress"] == 100

        # Project details workspace includes associated client
        detail_res = test_client.get(
            f"/api/v1/projects/{project['id']}",
            headers=headers_a,
        )
        assert detail_res.status_code == 200
        detail = detail_res.json()
        assert detail["client"]["id"] == client_a["id"]
        assert detail["progress_summary"]["reported_progress"] == 100

        # Client detail now lists the assigned project
        client_detail = test_client.get(
            f"/api/v1/clients/{client_a['id']}",
            headers=headers_a,
        ).json()
        assert client_detail["overview"]["total_projects"] == 1
        assert client_detail["overview"]["completed_projects"] == 1
        assert client_detail["projects"][0]["id"] == project["id"]

        # Cross-user isolation: User B cannot read/update/delete User A's client or project
        assert (
            test_client.get(
                f"/api/v1/clients/{client_a['id']}", headers=headers_b
            ).status_code
            == 404
        )
        assert (
            test_client.get(
                f"/api/v1/projects/{project['id']}", headers=headers_b
            ).status_code
            == 404
        )
        assert (
            test_client.post(
                "/api/v1/projects",
                headers=headers_b,
                json={"title": "Hijack Attempt", "client_id": client_a["id"]},
            ).status_code
            == 404
        )

        # Delete project
        assert (
            test_client.delete(
                f"/api/v1/projects/{project['id']}", headers=headers_a
            ).status_code
            == 204
        )
