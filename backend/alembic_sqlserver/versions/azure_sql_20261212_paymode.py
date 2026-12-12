"""add payment mode

Revision ID: azure_sql_20261212_paymode
Revises: azure_sql_20261212_money
Create Date: 2026-12-12 10:22:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "azure_sql_20261212_paymode"
down_revision: Union[str, Sequence[str], None] = "azure_sql_20261212_money"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "money_entries",
        sa.Column("payment_mode", sa.String(length=16), server_default="cash", nullable=False),
    )
    op.alter_column(
        "money_entries",
        "payment_mode",
        server_default=None,
        existing_type=sa.String(length=16),
    )


def downgrade() -> None:
    op.drop_column("money_entries", "payment_mode")
