"""add roles and employee login

Revision ID: e4c8a1b67d20
Revises: d9b3e7c25f01
Create Date: 2026-12-08 18:10:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "e4c8a1b67d20"
down_revision: Union[str, Sequence[str], None] = "d9b3e7c25f01"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

ADMIN_ROLE = "22222222-2222-4222-8222-222222222201"
EMPLOYEE_ROLE = "22222222-2222-4222-8222-222222222202"
PERMISSIONS = (
    ("11111111-1111-4111-8111-111111111101", "employees.read", "View employees"),
    ("11111111-1111-4111-8111-111111111102", "employees.write", "Add and edit employees"),
    ("11111111-1111-4111-8111-111111111103", "attendance.read", "View attendance for everyone"),
    ("11111111-1111-4111-8111-111111111104", "attendance.write", "Mark attendance"),
    ("11111111-1111-4111-8111-111111111105", "self.read", "View own attendance"),
)


def upgrade() -> None:
    op.create_table(
        "permissions",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("code", sa.String(length=64), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("created_by", sa.Uuid(), nullable=True),
        sa.Column("updated_by", sa.Uuid(), nullable=True),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], name="permissions_created_by_fkey", ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["updated_by"], ["users.id"], name="permissions_updated_by_fkey", ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("code", name="permissions_code_key"),
    )
    op.create_table(
        "roles",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=64), nullable=False),
        sa.Column("description", sa.String(length=255), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("created_by", sa.Uuid(), nullable=True),
        sa.Column("updated_by", sa.Uuid(), nullable=True),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], name="roles_created_by_fkey", ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["updated_by"], ["users.id"], name="roles_updated_by_fkey", ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("name", name="roles_name_key"),
    )
    op.create_table(
        "role_permissions",
        sa.Column("role_id", sa.Uuid(), nullable=False),
        sa.Column("permission_id", sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(["permission_id"], ["permissions.id"], name="role_permissions_permission_id_fkey", ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["role_id"], ["roles.id"], name="role_permissions_role_id_fkey", ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("role_id", "permission_id"),
    )
    op.execute(
        sa.text(
            "INSERT INTO permissions (id, code, name) VALUES "
            + ", ".join(f"('{item[0]}', '{item[1]}', '{item[2]}')" for item in PERMISSIONS)
        )
    )
    op.execute(
        sa.text(
            "INSERT INTO roles (id, name, description) VALUES "
            f"('{ADMIN_ROLE}', 'Admin', 'Manages employees and attendance for everyone'), "
            f"('{EMPLOYEE_ROLE}', 'Employee', 'Signs in and sees only their own attendance')"
        )
    )
    admin_links = ", ".join(f"('{ADMIN_ROLE}', '{item[0]}')" for item in PERMISSIONS)
    op.execute(sa.text(f"INSERT INTO role_permissions (role_id, permission_id) VALUES {admin_links}"))
    op.execute(
        sa.text(
            "INSERT INTO role_permissions (role_id, permission_id) VALUES "
            f"('{EMPLOYEE_ROLE}', '11111111-1111-4111-8111-111111111105')"
        )
    )
    op.add_column("employees", sa.Column("user_id", sa.Uuid(), nullable=True))
    op.add_column("employees", sa.Column("role_id", sa.Uuid(), nullable=True))
    op.execute(sa.text(f"UPDATE employees SET role_id = '{EMPLOYEE_ROLE}'"))
    op.alter_column("employees", "role_id", nullable=False)
    op.create_foreign_key("employees_user_id_fkey", "employees", "users", ["user_id"], ["id"], ondelete="SET NULL")
    op.create_foreign_key("employees_role_id_fkey", "employees", "roles", ["role_id"], ["id"])
    op.create_unique_constraint("employees_user_id_key", "employees", ["user_id"])


def downgrade() -> None:
    op.drop_constraint("employees_user_id_key", "employees", type_="unique")
    op.drop_constraint("employees_role_id_fkey", "employees", type_="foreignkey")
    op.drop_constraint("employees_user_id_fkey", "employees", type_="foreignkey")
    op.drop_column("employees", "role_id")
    op.drop_column("employees", "user_id")
    op.drop_table("role_permissions")
    op.drop_table("roles")
    op.drop_table("permissions")
