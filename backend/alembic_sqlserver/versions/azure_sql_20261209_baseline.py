"""create Azure SQL baseline

Revision ID: azure_sql_20261209
Revises:
Create Date: 2026-12-09 21:30:00.000000

"""
from typing import Sequence, Union
from uuid import UUID

from alembic import op
import sqlalchemy as sa


revision: str = "azure_sql_20261209"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

ADMIN_ROLE = UUID("22222222-2222-4222-8222-222222222201")
EMPLOYEE_ROLE = UUID("22222222-2222-4222-8222-222222222202")
PERMISSIONS = (
    (UUID("11111111-1111-4111-8111-111111111101"), "employees.read", "View employees"),
    (UUID("11111111-1111-4111-8111-111111111102"), "employees.write", "Add and edit employees"),
    (UUID("11111111-1111-4111-8111-111111111103"), "attendance.read", "View attendance for everyone"),
    (UUID("11111111-1111-4111-8111-111111111104"), "attendance.write", "Mark attendance"),
    (UUID("11111111-1111-4111-8111-111111111105"), "self.read", "View own attendance"),
    (UUID("11111111-1111-4111-8111-111111111106"), "self.write", "Update own timesheet"),
)


def audit_columns() -> list[sa.Column]:
    return [
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("created_by", sa.Uuid(), nullable=True),
        sa.Column("updated_by", sa.Uuid(), nullable=True),
    ]


def audit_constraints(table: str) -> list[sa.ForeignKeyConstraint]:
    return [
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], name=f"{table}_created_by_fkey"),
        sa.ForeignKeyConstraint(["updated_by"], ["users.id"], name=f"{table}_updated_by_fkey"),
    ]


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("role_id", sa.Uuid(), nullable=True),
        *audit_columns(),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], name="users_created_by_fkey"),
        sa.ForeignKeyConstraint(["updated_by"], ["users.id"], name="users_updated_by_fkey"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    op.create_table(
        "permissions",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("code", sa.String(length=64), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        *audit_columns(),
        *audit_constraints("permissions"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("code", name="permissions_code_key"),
    )
    op.create_table(
        "roles",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=64), nullable=False),
        sa.Column("description", sa.String(length=255), nullable=False),
        *audit_columns(),
        *audit_constraints("roles"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("name", name="roles_name_key"),
    )
    op.create_table(
        "role_permissions",
        sa.Column("role_id", sa.Uuid(), nullable=False),
        sa.Column("permission_id", sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(
            ["permission_id"],
            ["permissions.id"],
            name="role_permissions_permission_id_fkey",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["role_id"],
            ["roles.id"],
            name="role_permissions_role_id_fkey",
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("role_id", "permission_id"),
    )
    op.create_foreign_key("users_role_id_fkey", "users", "roles", ["role_id"], ["id"])

    permissions_table = sa.table(
        "permissions",
        sa.column("id", sa.Uuid()),
        sa.column("code", sa.String()),
        sa.column("name", sa.String()),
    )
    roles_table = sa.table(
        "roles",
        sa.column("id", sa.Uuid()),
        sa.column("name", sa.String()),
        sa.column("description", sa.String()),
    )
    role_permissions_table = sa.table(
        "role_permissions",
        sa.column("role_id", sa.Uuid()),
        sa.column("permission_id", sa.Uuid()),
    )
    op.bulk_insert(
        permissions_table,
        [{"id": permission_id, "code": code, "name": name} for permission_id, code, name in PERMISSIONS],
    )
    op.bulk_insert(
        roles_table,
        [
            {
                "id": ADMIN_ROLE,
                "name": "Admin",
                "description": "Manages employees and attendance for everyone",
            },
            {
                "id": EMPLOYEE_ROLE,
                "name": "Employee",
                "description": "Signs in, records their own in and out times, and sees only their attendance",
            },
        ],
    )
    op.bulk_insert(
        role_permissions_table,
        [
            *[{"role_id": ADMIN_ROLE, "permission_id": permission_id} for permission_id, _, _ in PERMISSIONS],
            {
                "role_id": EMPLOYEE_ROLE,
                "permission_id": UUID("11111111-1111-4111-8111-111111111105"),
            },
            {
                "role_id": EMPLOYEE_ROLE,
                "permission_id": UUID("11111111-1111-4111-8111-111111111106"),
            },
        ],
    )

    op.create_table(
        "employees",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("job_title", sa.String(length=255), nullable=False),
        sa.Column("phone", sa.String(length=20), nullable=False),
        sa.Column("address", sa.String(length=255), nullable=False),
        sa.Column("city", sa.String(length=255), nullable=False),
        sa.Column("state", sa.String(length=255), nullable=False),
        sa.Column("country", sa.String(length=255), nullable=False),
        sa.Column("pincode", sa.String(length=6), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=True),
        sa.Column("role_id", sa.Uuid(), nullable=False),
        *audit_columns(),
        *audit_constraints("employees"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name="employees_user_id_fkey"),
        sa.ForeignKeyConstraint(["role_id"], ["roles.id"], name="employees_role_id_fkey"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", name="employees_user_id_key"),
    )
    op.create_index("ix_employees_email", "employees", ["email"], unique=True)

    op.create_table(
        "attendance_records",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("employee_id", sa.Uuid(), nullable=False),
        sa.Column("work_date", sa.Date(), nullable=False),
        sa.Column("status", sa.String(length=16), nullable=False),
        *audit_columns(),
        *audit_constraints("attendance_records"),
        sa.ForeignKeyConstraint(
            ["employee_id"],
            ["employees.id"],
            name="attendance_records_employee_id_fkey",
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("employee_id", "work_date", name="attendance_records_employee_id_work_date_key"),
    )
    op.create_table(
        "attendance_punches",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("attendance_id", sa.Uuid(), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("in_time", sa.Time(), nullable=False),
        sa.Column("out_time", sa.Time(), nullable=True),
        *audit_columns(),
        *audit_constraints("attendance_punches"),
        sa.ForeignKeyConstraint(
            ["attendance_id"],
            ["attendance_records.id"],
            name="attendance_punches_attendance_id_fkey",
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("attendance_id", "in_time", name="attendance_punches_attendance_id_in_time_key"),
    )
    op.create_index("attendance_punches_attendance_id_idx", "attendance_punches", ["attendance_id"])


def downgrade() -> None:
    op.drop_index("attendance_punches_attendance_id_idx", table_name="attendance_punches")
    op.drop_table("attendance_punches")
    op.drop_table("attendance_records")
    op.drop_index("ix_employees_email", table_name="employees")
    op.drop_table("employees")
    op.drop_constraint("users_role_id_fkey", "users", type_="foreignkey")
    op.drop_table("role_permissions")
    op.drop_table("roles")
    op.drop_table("permissions")
    op.drop_index("ix_users_email", table_name="users")
    op.drop_table("users")
