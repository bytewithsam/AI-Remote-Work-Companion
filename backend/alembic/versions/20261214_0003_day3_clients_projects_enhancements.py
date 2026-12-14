"""Day 3 client and project enhancements plus client_activities table.

Revision ID: 20261214_0003
Revises: 20261212_0002
Create Date: 2026-12-14 00:00:00+00:00
"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "20261214_0003"
down_revision: str | Sequence[str] | None = "20261212_0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # Extend clients with Day 3 fields
    op.add_column("clients", sa.Column("phone", sa.String(length=40), nullable=True))
    op.add_column(
        "clients", sa.Column("industry", sa.String(length=100), nullable=True)
    )
    op.add_column(
        "clients",
        sa.Column(
            "communication_preferences",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'{}'::jsonb"),
            nullable=False,
        ),
    )

    # Extend projects with priority, progress, and notes
    op.add_column(
        "projects",
        sa.Column(
            "priority",
            sa.String(length=32),
            server_default="medium",
            nullable=False,
        ),
    )
    op.add_column(
        "projects",
        sa.Column("progress", sa.Integer(), server_default="0", nullable=False),
    )
    op.add_column("projects", sa.Column("notes", sa.Text(), nullable=True))
    op.create_index(
        op.f("ix_projects_priority"), "projects", ["priority"], unique=False
    )

    # Create client_activities timeline table
    op.create_table(
        "client_activities",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("client_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("project_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("action_type", sa.String(length=64), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["client_id"],
            ["clients.id"],
            name=op.f("fk_client_activities_client_id_clients"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["project_id"],
            ["projects.id"],
            name=op.f("fk_client_activities_project_id_projects"),
            ondelete="SET NULL",
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["profiles.id"],
            name=op.f("fk_client_activities_user_id_profiles"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_client_activities")),
    )
    op.create_index(
        op.f("ix_client_activities_user_id"),
        "client_activities",
        ["user_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_client_activities_client_id"),
        "client_activities",
        ["client_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_client_activities_project_id"),
        "client_activities",
        ["project_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_client_activities_action_type"),
        "client_activities",
        ["action_type"],
        unique=False,
    )

    op.execute("ALTER TABLE client_activities ENABLE ROW LEVEL SECURITY;")
    op.execute(
        """
        DO $$
        BEGIN
            IF EXISTS (
                SELECT 1
                FROM pg_proc p
                JOIN pg_namespace n ON p.pronamespace = n.oid
                WHERE n.nspname = 'auth' AND p.proname = 'uid'
            ) THEN
                DROP POLICY IF EXISTS client_activities_owner_policy ON client_activities;
                CREATE POLICY client_activities_owner_policy ON client_activities
                    USING (auth.uid() = user_id)
                    WITH CHECK (auth.uid() = user_id);
            END IF;
        END
        $$;
        """
    )


def downgrade() -> None:
    op.execute(
        "DROP POLICY IF EXISTS client_activities_owner_policy ON client_activities;"
    )
    op.drop_index(
        op.f("ix_client_activities_action_type"), table_name="client_activities"
    )
    op.drop_index(
        op.f("ix_client_activities_project_id"), table_name="client_activities"
    )
    op.drop_index(
        op.f("ix_client_activities_client_id"), table_name="client_activities"
    )
    op.drop_index(op.f("ix_client_activities_user_id"), table_name="client_activities")
    op.drop_table("client_activities")

    op.drop_index(op.f("ix_projects_priority"), table_name="projects")
    op.drop_column("projects", "notes")
    op.drop_column("projects", "progress")
    op.drop_column("projects", "priority")

    op.drop_column("clients", "communication_preferences")
    op.drop_column("clients", "industry")
    op.drop_column("clients", "phone")
