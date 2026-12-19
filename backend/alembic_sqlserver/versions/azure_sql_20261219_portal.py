"""add customer login and monthly notes

Revision ID: azure_sql_20261219_portal
Revises: azure_sql_20261219_leads
Create Date: 2026-12-19 12:10:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "azure_sql_20261219_portal"
down_revision: Union[str, Sequence[str], None] = "azure_sql_20261219_leads"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

PORTAL_PERMISSION = "11111111-1111-4111-8111-111111111115"
CUSTOMER_ROLE = "22222222-2222-4222-8222-222222222203"


def upgrade() -> None:
    op.add_column("customers", sa.Column("user_id", sa.Uuid(), nullable=True))
    op.create_foreign_key(
        "customers_user_id_fkey",
        "customers",
        "users",
        ["user_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.create_index(
        "ix_customers_user_id",
        "customers",
        ["user_id"],
        unique=True,
        mssql_where=sa.text("user_id IS NOT NULL"),
    )
    op.create_table(
        "customer_monthly_notes",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("customer_id", sa.Uuid(), nullable=False),
        sa.Column("month", sa.String(length=7), nullable=False),
        sa.Column("body", sa.String(length=2000), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("created_by", sa.Uuid(), nullable=True),
        sa.Column("updated_by", sa.Uuid(), nullable=True),
        sa.ForeignKeyConstraint(
            ["customer_id"],
            ["customers.id"],
            name="customer_monthly_notes_customer_id_fkey",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], name="customer_monthly_notes_created_by_fkey"),
        sa.ForeignKeyConstraint(["updated_by"], ["users.id"], name="customer_monthly_notes_updated_by_fkey"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("customer_id", "month", name="uq_customer_monthly_notes_customer_month"),
    )
    op.create_index("ix_customer_monthly_notes_customer_id", "customer_monthly_notes", ["customer_id"])
    op.execute(
        sa.text(
            "INSERT INTO permissions (id, code, name) VALUES "
            f"('{PORTAL_PERMISSION}', 'portal.read', 'View own customer dashboard, notes, and progress')"
        )
    )
    op.execute(
        sa.text(
            "INSERT INTO roles (id, name, description) VALUES "
            f"('{CUSTOMER_ROLE}', 'Customer', 'Signs in and sees only their own dashboard, monthly notes, and progress')"
        )
    )
    op.execute(
        sa.text(
            "INSERT INTO role_permissions (role_id, permission_id) VALUES "
            f"('{CUSTOMER_ROLE}', '{PORTAL_PERMISSION}')"
        )
    )


def downgrade() -> None:
    op.execute(sa.text(f"DELETE FROM role_permissions WHERE role_id = '{CUSTOMER_ROLE}'"))
    op.execute(sa.text(f"DELETE FROM roles WHERE id = '{CUSTOMER_ROLE}'"))
    op.execute(sa.text(f"DELETE FROM permissions WHERE id = '{PORTAL_PERMISSION}'"))
    op.drop_index("ix_customer_monthly_notes_customer_id", table_name="customer_monthly_notes")
    op.drop_table("customer_monthly_notes")
    op.drop_index("ix_customers_user_id", table_name="customers")
    op.drop_constraint("customers_user_id_fkey", "customers", type_="foreignkey")
    op.drop_column("customers", "user_id")
