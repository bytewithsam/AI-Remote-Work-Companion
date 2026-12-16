"""Pytest fixtures for FastAPI backend tests."""

from collections import defaultdict
from collections.abc import Generator
from datetime import datetime, timedelta, timezone
from typing import Any
import uuid

from fastapi.testclient import TestClient
import jwt
import pytest
from sqlalchemy.sql import operators
from sqlalchemy.sql.elements import BinaryExpression, BooleanClauseList, ColumnElement

from app.core.config import get_settings
from app.main import create_application
from app.models.ai_workspace import (
    Conversation,
    Message,
    ProjectScope,
    Requirement,
    ScopeChange,
)
from app.models.crm import Client, ClientActivity, Project
from app.models.meetings import Meeting
from app.models.operations import Document, Task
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


def _eval_criterion(obj: Any, criterion: Any) -> bool:
    """Evaluate basic SQLAlchemy filter expressions against in-memory ORM objects."""
    if isinstance(criterion, BooleanClauseList):
        if criterion.operator == operators.or_:
            return any(_eval_criterion(obj, clause) for clause in criterion.clauses)
        return all(_eval_criterion(obj, clause) for clause in criterion.clauses)

    if isinstance(criterion, BinaryExpression):
        col_name = getattr(criterion.left, "name", None)
        if not col_name:
            return True
        actual = getattr(obj, col_name, None)
        op = criterion.operator

        if op is operators.is_not:
            expected = getattr(criterion.right, "value", None)
            return actual is not expected
        if op is operators.is_:
            expected = getattr(criterion.right, "value", None)
            return actual is expected
        if op is operators.in_op:
            expected = getattr(criterion.right, "value", None) or []
            return actual in expected
        if op is operators.ilike_op:
            expected = str(getattr(criterion.right, "value", "") or "")
            if actual is None:
                return False
            needle = expected.strip("%").lower()
            return needle in str(actual).lower()

        expected = getattr(criterion.right, "value", None)
        if op is operators.eq:
            return actual == expected
        if op is operators.ne:
            return actual != expected

    return True


class FakeQuery:
    """In-memory query stub supporting filter/ilike/in_/count/group_by/order_by."""

    def __init__(self, store: dict[type[Any], list[Any]], entities: tuple[Any, ...]) -> None:
        self.store = store
        self.entities = entities
        self._filters: list[Any] = []
        self._order_cols: list[Any] = []
        self._limit: int | None = None
        self._group_col: Any = None

    def _primary_model(self) -> Any:
        first = self.entities[0]
        if isinstance(first, type):
            return first
        if hasattr(first, "class_"):
            return first.class_
        # func.count(Model.id)
        for clause in getattr(first, "clauses", ()):
            tbl = getattr(clause, "table", None)
            if tbl is not None:
                for model in self.store:
                    if getattr(model, "__tablename__", None) == tbl.name:
                        return model
        return Client

    def filter(self, *criteria: Any) -> "FakeQuery":
        self._filters.extend(criteria)
        return self

    def group_by(self, col: Any) -> "FakeQuery":
        self._group_col = col
        return self

    def order_by(self, *cols: Any) -> "FakeQuery":
        self._order_cols.extend(cols)
        return self

    def limit(self, count: int) -> "FakeQuery":
        self._limit = count
        return self

    def _matching_rows(self) -> list[Any]:
        model = self._primary_model()
        rows = [
            item
            for item in self.store.get(model, [])
            if all(_eval_criterion(item, c) for c in self._filters)
        ]

        for order_expr in reversed(self._order_cols):
            element = getattr(order_expr, "element", order_expr)
            col_name = getattr(element, "name", None)
            desc = getattr(order_expr, "modifier", None) is operators.desc_op
            if col_name:
                rows.sort(
                    key=lambda r: (getattr(r, col_name, None) is None, getattr(r, col_name, None) or datetime.min.replace(tzinfo=timezone.utc)),
                    reverse=desc,
                )

        if self._limit is not None:
            rows = rows[: self._limit]
        return rows

    def first(self) -> Any:
        rows = self._matching_rows()
        return rows[0] if rows else None

    def scalar(self) -> int:
        return len(self._matching_rows())

    def all(self) -> list[Any]:
        rows = self._matching_rows()
        if self._group_col is not None and len(self.entities) == 2:
            col_name = getattr(self._group_col, "name", None)
            grouped: dict[Any, int] = defaultdict(int)
            for row in rows:
                grouped[getattr(row, col_name, None)] += 1
            return list(grouped.items())

        if all(
            isinstance(e, ColumnElement) or (hasattr(e, "class_") and hasattr(e, "key"))
            for e in self.entities
        ):
            col_names = [getattr(e, "key", getattr(e, "name", "")) for e in self.entities]
            return [tuple(getattr(row, name, None) for name in col_names) for row in rows]

        return rows


class FakeSession:
    """In-memory session stub supporting all Day 3 models without a live Postgres server."""

    def __init__(self) -> None:
        self.store: dict[type[Any], list[Any]] = {
            Profile: [],
            UserSettings: [],
            Client: [],
            Project: [],
            ClientActivity: [],
            Meeting: [],
            Conversation: [],
            Message: [],
            Task: [],
            Document: [],
            Requirement: [],
            ProjectScope: [],
            ScopeChange: [],
        }

    def query(self, *entities: Any) -> FakeQuery:
        return FakeQuery(self.store, entities)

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

    def delete(self, instance: Any) -> None:
        bucket = self.store.get(type(instance), [])
        if instance in bucket:
            bucket.remove(instance)
        # Cascade cleanup for Client deletion in fake session
        if isinstance(instance, Client):
            self.store[ClientActivity] = [
                a for a in self.store[ClientActivity] if a.client_id != instance.id
            ]
            for project in self.store[Project]:
                if project.client_id == instance.id:
                    project.client_id = None
        if isinstance(instance, Conversation):
            self.store[Message] = [
                m for m in self.store[Message] if m.conversation_id != instance.id
            ]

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
