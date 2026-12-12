"""add money entries

Revision ID: azure_sql_20261212_money
Revises: azure_sql_20261210_limits
Create Date: 2026-12-12 10:10:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "azure_sql_20261212_money"
down_revision: Union[str, Sequence[str], None] = "azure_sql_20261210_limits"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

READ_PERMISSION = "11111111-1111-4111-8111-111111111109"
WRITE_PERMISSION = "11111111-1111-4111-8111-111111111110"
ADMIN_ROLE = "22222222-2222-4222-8222-222222222201"


def upgrade() -> None:
    op.add_column("customers", sa.Column("spend_limit", sa.Integer(), server_default="0", nullable=False))
    op.alter_column("customers", "spend_limit", server_default=None, existing_type=sa.Integer())
    op.create_table(
        "money_entries",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("kind", sa.String(length=16), nullable=False),
        sa.Column("spent_on", sa.Date(), nullable=False),
        sa.Column("amount_paise", sa.Integer(), nullable=False),
        sa.Column("customer_id", sa.Uuid(), nullable=True),
        sa.Column("category", sa.String(length=32), nullable=False),
        sa.Column("description", sa.String(length=500), nullable=False),
        sa.Column("party", sa.String(length=255), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("created_by", sa.Uuid(), nullable=True),
        sa.Column("updated_by", sa.Uuid(), nullable=True),
        sa.ForeignKeyConstraint(["customer_id"], ["customers.id"], name="money_entries_customer_id_fkey", ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], name="money_entries_created_by_fkey"),
        sa.ForeignKeyConstraint(["updated_by"], ["users.id"], name="money_entries_updated_by_fkey"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_money_entries_customer_id_spent_on", "money_entries", ["customer_id", "spent_on"])
    op.execute(
        sa.text(
            "INSERT INTO permissions (id, code, name) VALUES "
            f"('{READ_PERMISSION}', 'money.read', 'View money'), "
            f"('{WRITE_PERMISSION}', 'money.write', 'Add, edit, and delete money')"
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
            "UPDATE roles SET description = 'Manages employees, customers, money, and attendance for everyone' "
            f"WHERE id = '{ADMIN_ROLE}'"
        )
    )


def downgrade() -> None:
    op.execute(
        sa.text(
            "UPDATE roles SET description = 'Manages employees, customers, and attendance for everyone' "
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
    op.drop_index("ix_money_entries_customer_id_spent_on", table_name="money_entries")
    op.drop_table("money_entries")
    op.drop_column("customers", "spend_limit")
