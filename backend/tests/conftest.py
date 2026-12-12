"""Pytest fixtures for FastAPI backend tests."""

from collections.abc import Generator
from datetime import datetime, timedelta, timezone
from typing import Any
import uuid

from fastapi.testclient import TestClient
import jwt
import pytest

from app.core.config import get_settings
from app.main import create_application
from app.models.profile import Profile, UserSettings

TEST_JWT_SECRET = "day2-test-supabase-jwt-secret-at-least-32-bytes"


def make_test_jwt(
    user_id: uuid.UUID,
    email: str,
    *,
    secret: str = TEST_JWT_SECRET,
    expired: bool = False,
    full_name: str = "Test User",
) -> str:
    """Create a signed HS256 JWT mimicking Supabase Auth access tokens."""
    now = datetime.now(timezone.utc)
    exp = now - timedelta(minutes=5) if expired else now + timedelta(hours=1)
    payload: dict[str, Any] = {
        "sub": str(user_id),
        "email": email,
        "role": "authenticated",
        "aud": "authenticated",
        "iat": int(now.timestamp()),
        "exp": int(exp.timestamp()),
        "user_metadata": {"full_name": full_name},
    }
    return jwt.encode(payload, secret, algorithm="HS256")


class FakeQuery:
    """Minimal query stub for testing profile/settings isolation without a live Postgres server."""

    def __init__(self, store: dict[type[Any], list[Any]], model: Any) -> None:
        self.store = store
        self.model = model
        self._filters: list[Any] = []

    def filter(self, *criteria: Any) -> "FakeQuery":
        self._filters.extend(criteria)
        return self

    def _matches(self, obj: Any) -> bool:
        for criterion in self._filters:
            left = getattr(criterion, "left", None)
            right = getattr(criterion, "right", None)
            if left is None or right is None:
                continue
            col_name = getattr(left, "name", None)
            expected = getattr(right, "value", None)
            if col_name and getattr(obj, col_name, None) != expected:
                return False
        return True

    def first(self) -> Any:
        for item in self.store.get(self.model, []):
            if self._matches(item):
                return item
        return None

    def scalar(self) -> int:
        return 0

    def order_by(self, *_args: Any) -> "FakeQuery":
        return self

    def limit(self, *_args: Any) -> "FakeQuery":
        return self

    def all(self) -> list[Any]:
        return []


class FakeSession:
    """In-memory session stub supporting add/flush/commit/refresh/query."""

    def __init__(self) -> None:
        self.store: dict[type[Any], list[Any]] = {Profile: [], UserSettings: []}

    def query(self, model: Any) -> FakeQuery:
        return FakeQuery(self.store, model)

    def add(self, instance: Any) -> None:
        bucket = self.store.setdefault(type(instance), [])
        now = datetime.now(timezone.utc)
        if getattr(instance, "id", None) is None:
            instance.id = uuid.uuid4()
        if getattr(instance, "created_at", None) is None:
            instance.created_at = now
        instance.updated_at = now
        if getattr(instance, "is_active", None) is None and isinstance(instance, Profile):
            instance.is_active = True
        if instance not in bucket:
            bucket.append(instance)

    def flush(self) -> None:
        return None

    def commit(self) -> None:
        return None

    def refresh(self, _instance: Any) -> None:
        return None

    def close(self) -> None:
        return None


@pytest.fixture(autouse=True)
def reset_settings_cache() -> Generator[None, None, None]:
    """Ensure cached settings do not leak across test cases."""
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


@pytest.fixture
def fake_db() -> FakeSession:
    """Provide an isolated in-memory session stub."""
    return FakeSession()


@pytest.fixture
def client(monkeypatch: pytest.MonkeyPatch) -> Generator[TestClient, None, None]:
    """Return a FastAPI TestClient instance configured with test JWT secret."""
    monkeypatch.setenv("SUPABASE_JWT_SECRET", TEST_JWT_SECRET)
    app = create_application()
    with TestClient(app) as test_client:
        yield test_client
