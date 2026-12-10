"""add post description

Revision ID: b2e9c4a71f08
Revises: f8d2b6c41e90
Create Date: 2026-12-10 18:32:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "b2e9c4a71f08"
down_revision: Union[str, Sequence[str], None] = "f8d2b6c41e90"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("customer_posts", sa.Column("description", sa.String(length=500), nullable=False))


def downgrade() -> None:
    op.drop_column("customer_posts", "description")
