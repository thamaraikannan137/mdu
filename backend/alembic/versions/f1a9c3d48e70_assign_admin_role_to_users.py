"""assign admin role to existing users

Revision ID: f1a9c3d48e70
Revises: e4c8a1b67d20
Create Date: 2026-12-08 18:20:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "f1a9c3d48e70"
down_revision: Union[str, Sequence[str], None] = "e4c8a1b67d20"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

ADMIN_ROLE = "22222222-2222-4222-8222-222222222201"


def upgrade() -> None:
    op.add_column("users", sa.Column("role_id", sa.Uuid(), nullable=True))
    op.create_foreign_key("users_role_id_fkey", "users", "roles", ["role_id"], ["id"])
    op.execute(sa.text(f"UPDATE users SET role_id = '{ADMIN_ROLE}' WHERE role_id IS NULL"))


def downgrade() -> None:
    op.drop_constraint("users_role_id_fkey", "users", type_="foreignkey")
    op.drop_column("users", "role_id")
