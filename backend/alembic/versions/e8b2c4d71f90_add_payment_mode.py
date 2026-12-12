"""add payment mode

Revision ID: e8b2c4d71f90
Revises: d6f3a8c12e40
Create Date: 2026-12-12 10:22:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "e8b2c4d71f90"
down_revision: Union[str, Sequence[str], None] = "d6f3a8c12e40"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "money_entries",
        sa.Column("payment_mode", sa.String(length=16), server_default="cash", nullable=False),
    )
    op.alter_column("money_entries", "payment_mode", server_default=None)


def downgrade() -> None:
    op.drop_column("money_entries", "payment_mode")
