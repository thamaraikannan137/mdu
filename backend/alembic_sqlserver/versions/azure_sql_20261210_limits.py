"""add customer post limits

Revision ID: azure_sql_20261210_limits
Revises: azure_sql_20261210_post_desc
Create Date: 2026-12-10 18:38:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "azure_sql_20261210_limits"
down_revision: Union[str, Sequence[str], None] = "azure_sql_20261210_post_desc"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("customers", sa.Column("video_limit", sa.Integer(), server_default="0", nullable=False))
    op.add_column("customers", sa.Column("poster_limit", sa.Integer(), server_default="0", nullable=False))
    op.alter_column("customers", "video_limit", server_default=None, existing_type=sa.Integer())
    op.alter_column("customers", "poster_limit", server_default=None, existing_type=sa.Integer())


def downgrade() -> None:
    op.drop_column("customers", "poster_limit")
    op.drop_column("customers", "video_limit")
