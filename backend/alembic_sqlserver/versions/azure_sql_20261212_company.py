"""add company profile

Revision ID: azure_sql_20261212_company
Revises: azure_sql_20261212_paymode
Create Date: 2026-12-12 10:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "azure_sql_20261212_company"
down_revision: Union[str, Sequence[str], None] = "azure_sql_20261212_paymode"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

COMPANY_ID = "33333333-3333-4333-8333-333333333301"
READ_PERMISSION = "11111111-1111-4111-8111-111111111111"
WRITE_PERMISSION = "11111111-1111-4111-8111-111111111112"
ADMIN_ROLE = "22222222-2222-4222-8222-222222222201"


def upgrade() -> None:
    op.create_table(
        "company",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("company_name", sa.String(length=255), nullable=False),
        sa.Column("gstin", sa.String(length=15), nullable=True),
        sa.Column("email", sa.String(length=255), nullable=True),
        sa.Column("phone", sa.String(length=20), nullable=True),
        sa.Column("address", sa.String(length=255), nullable=True),
        sa.Column("city", sa.String(length=255), nullable=True),
        sa.Column("state", sa.String(length=255), nullable=True),
        sa.Column("country", sa.String(length=255), nullable=True),
        sa.Column("pincode", sa.String(length=6), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("created_by", sa.Uuid(), nullable=True),
        sa.Column("updated_by", sa.Uuid(), nullable=True),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], name="company_created_by_fkey"),
        sa.ForeignKeyConstraint(["updated_by"], ["users.id"], name="company_updated_by_fkey"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.execute(
        sa.text(
            "INSERT INTO company (id, company_name) VALUES "
            f"('{COMPANY_ID}', 'mdusofttech')"
        )
    )
    op.execute(
        sa.text(
            "INSERT INTO permissions (id, code, name) VALUES "
            f"('{READ_PERMISSION}', 'company.read', 'View company details'), "
            f"('{WRITE_PERMISSION}', 'company.write', 'Edit company details')"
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
            "UPDATE roles SET description = 'Manages employees, customers, money, company, and attendance for everyone' "
            f"WHERE id = '{ADMIN_ROLE}'"
        )
    )


def downgrade() -> None:
    op.execute(
        sa.text(
            "UPDATE roles SET description = 'Manages employees, customers, money, and attendance for everyone' "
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
    op.drop_table("company")
