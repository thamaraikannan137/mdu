"""add post description

Revision ID: azure_sql_20261210_post_desc
Revises: azure_sql_20261210_videos
Create Date: 2026-12-10 18:32:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "azure_sql_20261210_post_desc"
down_revision: Union[str, Sequence[str], None] = "azure_sql_20261210_videos"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("customer_posts", sa.Column("description", sa.String(length=500), nullable=False))


def downgrade() -> None:
    op.drop_column("customer_posts", "description")
