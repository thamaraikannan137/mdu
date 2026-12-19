"""add employee date of birth

Revision ID: b4e7c2a91d08
Revises: a9d4e1c83b20
Create Date: 2026-12-19 11:05:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "b4e7c2a91d08"
down_revision: Union[str, Sequence[str], None] = "a9d4e1c83b20"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("employees", sa.Column("date_of_birth", sa.Date(), nullable=True))


def downgrade() -> None:
    op.drop_column("employees", "date_of_birth")
