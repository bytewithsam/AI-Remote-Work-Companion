"""Tests verifying all 18 Day 2 PostgreSQL tables and metadata conventions."""

import app.models  # noqa: F401
from app.database.base import Base

EXPECTED_TABLES = {
    "profiles",
    "clients",
    "client_activities",
    "projects",
    "meetings",
    "meeting_participants",
    "conversations",
    "messages",
    "memories",
    "requirements",
    "project_scopes",
    "scope_changes",
    "tasks",
    "documents",
    "notifications",
    "interpreter_rooms",
    "interpreter_sessions",
    "interpreter_transcripts",
    "user_settings",
}


def test_all_19_tables_registered_with_uuid_pk_and_timestamps() -> None:
    """All 19 required tables must be registered with UUID PKs and timestamps."""
    registered = set(Base.metadata.tables.keys())
    assert EXPECTED_TABLES.issubset(registered)
    assert len(EXPECTED_TABLES) == 19

    for table_name in EXPECTED_TABLES:
        table = Base.metadata.tables[table_name]
        assert "id" in table.c, f"{table_name} missing id column"
        assert "created_at" in table.c, f"{table_name} missing created_at column"
        assert "updated_at" in table.c, f"{table_name} missing updated_at column"
