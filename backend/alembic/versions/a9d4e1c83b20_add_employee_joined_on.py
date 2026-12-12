"""add employee date of joining

Revision ID: a9d4e1c83b20
Revises: f1c8a3e52b70
Create Date: 2026-12-12 10:45:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "a9d4e1c83b20"
down_revision: Union[str, Sequence[str], None] = "f1c8a3e52b70"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("employees", sa.Column("joined_on", sa.Date(), nullable=True))


def downgrade() -> None:
    op.drop_column("employees", "joined_on")
