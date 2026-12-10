"""add customer post limits

Revision ID: c5a8d1e34b20
Revises: b2e9c4a71f08
Create Date: 2026-12-10 18:38:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c5a8d1e34b20"
down_revision: Union[str, Sequence[str], None] = "b2e9c4a71f08"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("customers", sa.Column("video_limit", sa.Integer(), server_default="0", nullable=False))
    op.add_column("customers", sa.Column("poster_limit", sa.Integer(), server_default="0", nullable=False))
    op.alter_column("customers", "video_limit", server_default=None)
    op.alter_column("customers", "poster_limit", server_default=None)


def downgrade() -> None:
    op.drop_column("customers", "poster_limit")
    op.drop_column("customers", "video_limit")
