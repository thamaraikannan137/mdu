"""add customer posts

Revision ID: azure_sql_20261210_videos
Revises: azure_sql_20261210_cust_opt
Create Date: 2026-12-10 18:50:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "azure_sql_20261210_videos"
down_revision: Union[str, Sequence[str], None] = "azure_sql_20261210_cust_opt"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "customer_posts",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("customer_id", sa.Uuid(), nullable=False),
        sa.Column("kind", sa.String(length=16), nullable=False),
        sa.Column("posted_on", sa.Date(), nullable=False),
        sa.Column("instagram", sa.Boolean(), nullable=False),
        sa.Column("facebook", sa.Boolean(), nullable=False),
        sa.Column("youtube", sa.Boolean(), nullable=False),
        sa.Column("duration_seconds", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("created_by", sa.Uuid(), nullable=True),
        sa.Column("updated_by", sa.Uuid(), nullable=True),
        sa.ForeignKeyConstraint(["customer_id"], ["customers.id"], name="customer_posts_customer_id_fkey", ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], name="customer_posts_created_by_fkey"),
        sa.ForeignKeyConstraint(["updated_by"], ["users.id"], name="customer_posts_updated_by_fkey"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_customer_posts_customer_id_posted_on", "customer_posts", ["customer_id", "posted_on"])


def downgrade() -> None:
    op.drop_index("ix_customer_posts_customer_id_posted_on", table_name="customer_posts")
    op.drop_table("customer_posts")
