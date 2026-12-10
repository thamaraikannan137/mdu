"""add customers

Revision ID: azure_sql_20261210_customers
Revises: azure_sql_20261210
Create Date: 2026-12-10 18:20:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "azure_sql_20261210_customers"
down_revision: Union[str, Sequence[str], None] = "azure_sql_20261210"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

READ_PERMISSION = "11111111-1111-4111-8111-111111111107"
WRITE_PERMISSION = "11111111-1111-4111-8111-111111111108"
ADMIN_ROLE = "22222222-2222-4222-8222-222222222201"


def upgrade() -> None:
    op.create_table(
        "customers",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("company_name", sa.String(length=255), nullable=False),
        sa.Column("first_name", sa.String(length=255), nullable=False),
        sa.Column("last_name", sa.String(length=255), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("phone", sa.String(length=20), nullable=False),
        sa.Column("address", sa.String(length=255), nullable=False),
        sa.Column("city", sa.String(length=255), nullable=False),
        sa.Column("state", sa.String(length=255), nullable=False),
        sa.Column("country", sa.String(length=255), nullable=False),
        sa.Column("pincode", sa.String(length=6), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("created_by", sa.Uuid(), nullable=True),
        sa.Column("updated_by", sa.Uuid(), nullable=True),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], name="customers_created_by_fkey"),
        sa.ForeignKeyConstraint(["updated_by"], ["users.id"], name="customers_updated_by_fkey"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_customers_email", "customers", ["email"], unique=True)
    op.execute(
        sa.text(
            "INSERT INTO permissions (id, code, name) VALUES "
            f"('{READ_PERMISSION}', 'customers.read', 'View customers'), "
            f"('{WRITE_PERMISSION}', 'customers.write', 'Add, edit, and delete customers')"
        )
    )
    op.execute(
        sa.text(
            "INSERT INTO role_permissions (role_id, permission_id) VALUES "
            f"('{ADMIN_ROLE}', '{READ_PERMISSION}'), ('{ADMIN_ROLE}', '{WRITE_PERMISSION}')"
        )
    )
    op.execute(
        sa.text(
            "UPDATE roles SET description = 'Manages employees, customers, and attendance for everyone' "
            f"WHERE id = '{ADMIN_ROLE}'"
        )
    )


def downgrade() -> None:
    op.execute(
        sa.text(
            "UPDATE roles SET description = 'Manages employees and attendance for everyone' "
            f"WHERE id = '{ADMIN_ROLE}'"
        )
    )
    op.execute(
        sa.text(
            "DELETE FROM role_permissions WHERE permission_id IN "
            f"('{READ_PERMISSION}', '{WRITE_PERMISSION}')"
        )
    )
    op.execute(sa.text(f"DELETE FROM permissions WHERE id IN ('{READ_PERMISSION}', '{WRITE_PERMISSION}')"))
    op.drop_index("ix_customers_email", table_name="customers")
    op.drop_table("customers")
