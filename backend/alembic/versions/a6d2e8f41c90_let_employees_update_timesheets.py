"""let employees update their own timesheet

Revision ID: a6d2e8f41c90
Revises: f1a9c3d48e70
Create Date: 2026-12-08 18:20:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "a6d2e8f41c90"
down_revision: Union[str, Sequence[str], None] = "f1a9c3d48e70"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

PERMISSION = "11111111-1111-4111-8111-111111111106"
ADMIN_ROLE = "22222222-2222-4222-8222-222222222201"
EMPLOYEE_ROLE = "22222222-2222-4222-8222-222222222202"


def upgrade() -> None:
    op.execute(
        sa.text(
            "INSERT INTO permissions (id, code, name) VALUES "
            f"('{PERMISSION}', 'self.write', 'Update own timesheet')"
        )
    )
    op.execute(
        sa.text(
            "INSERT INTO role_permissions (role_id, permission_id) VALUES "
            f"('{ADMIN_ROLE}', '{PERMISSION}'), ('{EMPLOYEE_ROLE}', '{PERMISSION}')"
        )
    )
    op.execute(
        sa.text(
            "UPDATE roles SET description = "
            "'Signs in, records their own in and out times, and sees only their attendance' "
            f"WHERE id = '{EMPLOYEE_ROLE}'"
        )
    )


def downgrade() -> None:
    op.execute(sa.text(f"DELETE FROM role_permissions WHERE permission_id = '{PERMISSION}'"))
    op.execute(sa.text(f"DELETE FROM permissions WHERE id = '{PERMISSION}'"))
    op.execute(
        sa.text(
            "UPDATE roles SET description = 'Signs in and sees only their own attendance' "
            f"WHERE id = '{EMPLOYEE_ROLE}'"
        )
    )
