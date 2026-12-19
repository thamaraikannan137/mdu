"""add customer credentials

Revision ID: c8a1d4e72f30
Revises: b4e7c2a91d08
Create Date: 2026-12-19 11:15:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c8a1d4e72f30"
down_revision: Union[str, Sequence[str], None] = "b4e7c2a91d08"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "customer_credentials",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("customer_id", sa.Uuid(), nullable=False),
        sa.Column("platform", sa.String(length=16), nullable=False),
        sa.Column("username", sa.String(length=255), nullable=False),
        sa.Column("password_encrypted", sa.String(length=1000), nullable=False),
        sa.Column("page_url", sa.String(length=500), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("created_by", sa.Uuid(), nullable=True),
        sa.Column("updated_by", sa.Uuid(), nullable=True),
        sa.ForeignKeyConstraint(["customer_id"], ["customers.id"], name="customer_credentials_customer_id_fkey", ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], name="customer_credentials_created_by_fkey", ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["updated_by"], ["users.id"], name="customer_credentials_updated_by_fkey", ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("customer_id", "platform", name="uq_customer_credentials_customer_platform"),
    )
    op.create_index("ix_customer_credentials_customer_id", "customer_credentials", ["customer_id"])


def downgrade() -> None:
    op.drop_index("ix_customer_credentials_customer_id", table_name="customer_credentials")
    op.drop_table("customer_credentials")
