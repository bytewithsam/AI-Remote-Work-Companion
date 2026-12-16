"""Day 4 AI chat conversation and message enhancements.

Revision ID: 20261216_0004
Revises: 20261214_0003
Create Date: 2026-12-16 00:00:00+00:00
"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "20261216_0004"
down_revision: str | Sequence[str] | None = "20261214_0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "conversations",
        sa.Column("last_message_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index(
        op.f("ix_conversations_last_message_at"),
        "conversations",
        ["last_message_at"],
        unique=False,
    )
    op.add_column(
        "messages",
        sa.Column("model_name", sa.String(length=120), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("messages", "model_name")
    op.drop_index(
        op.f("ix_conversations_last_message_at"),
        table_name="conversations",
    )
    op.drop_column("conversations", "last_message_at")
