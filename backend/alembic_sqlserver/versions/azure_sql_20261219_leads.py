"""add leads

Revision ID: azure_sql_20261219_leads
Revises: azure_sql_20261219_credentials
Create Date: 2026-12-19 11:20:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "azure_sql_20261219_leads"
down_revision: Union[str, Sequence[str], None] = "azure_sql_20261219_credentials"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

READ_PERMISSION = "11111111-1111-4111-8111-111111111113"
WRITE_PERMISSION = "11111111-1111-4111-8111-111111111114"
CUSTOMER_READ = "11111111-1111-4111-8111-111111111107"
CUSTOMER_WRITE = "11111111-1111-4111-8111-111111111108"


def upgrade() -> None:
    op.create_table(
        "leads",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("company_name", sa.String(length=255), nullable=False),
        sa.Column("first_name", sa.String(length=255), nullable=True),
        sa.Column("last_name", sa.String(length=255), nullable=True),
        sa.Column("email", sa.String(length=255), nullable=True),
        sa.Column("phone", sa.String(length=20), nullable=True),
        sa.Column("address", sa.String(length=255), nullable=True),
        sa.Column("city", sa.String(length=255), nullable=True),
        sa.Column("state", sa.String(length=255), nullable=True),
        sa.Column("country", sa.String(length=255), nullable=True),
        sa.Column("pincode", sa.String(length=6), nullable=True),
        sa.Column("enquiry", sa.String(length=1000), nullable=False),
        sa.Column("status", sa.String(length=16), nullable=False),
        sa.Column("customer_id", sa.Uuid(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("created_by", sa.Uuid(), nullable=True),
        sa.Column("updated_by", sa.Uuid(), nullable=True),
        sa.ForeignKeyConstraint(["customer_id"], ["customers.id"], name="leads_customer_id_fkey", ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], name="leads_created_by_fkey"),
        sa.ForeignKeyConstraint(["updated_by"], ["users.id"], name="leads_updated_by_fkey"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.execute(
        sa.text(
            "INSERT INTO permissions (id, code, name) VALUES "
            f"('{READ_PERMISSION}', 'leads.read', 'View leads'), "
            f"('{WRITE_PERMISSION}', 'leads.write', 'Add, edit, convert, and delete leads')"
        )
    )
    op.execute(
        sa.text(
            "INSERT INTO role_permissions (role_id, permission_id) "
            f"SELECT role_id, '{READ_PERMISSION}' FROM role_permissions WHERE permission_id = '{CUSTOMER_READ}'"
        )
    )
    op.execute(
        sa.text(
            "INSERT INTO role_permissions (role_id, permission_id) "
            f"SELECT role_id, '{WRITE_PERMISSION}' FROM role_permissions WHERE permission_id = '{CUSTOMER_WRITE}'"
        )
    )


def downgrade() -> None:
    op.execute(
        sa.text(
            "DELETE FROM role_permissions WHERE permission_id IN "
            f"('{READ_PERMISSION}', '{WRITE_PERMISSION}')"
        )
    )
    op.execute(sa.text(f"DELETE FROM permissions WHERE id IN ('{READ_PERMISSION}', '{WRITE_PERMISSION}')"))
    op.drop_table("leads")
