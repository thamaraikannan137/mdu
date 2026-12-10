"""make customer details optional

Revision ID: e7c1a4b92d18
Revises: d4b8e2c71a05
Create Date: 2026-12-10 18:40:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "e7c1a4b92d18"
down_revision: Union[str, Sequence[str], None] = "d4b8e2c71a05"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

OPTIONAL = ("first_name", "last_name", "email", "phone", "address", "city", "state", "country", "pincode")
LENGTHS = {
    "first_name": 255,
    "last_name": 255,
    "email": 255,
    "phone": 20,
    "address": 255,
    "city": 255,
    "state": 255,
    "country": 255,
    "pincode": 6,
}


def upgrade() -> None:
    op.drop_index("ix_customers_email", table_name="customers")
    for column in OPTIONAL:
        op.alter_column(
            "customers",
            column,
            existing_type=sa.String(length=LENGTHS[column]),
            nullable=True,
        )
    op.create_index(
        "ix_customers_email",
        "customers",
        ["email"],
        unique=True,
        postgresql_where=sa.text("email IS NOT NULL"),
    )


def downgrade() -> None:
    op.drop_index("ix_customers_email", table_name="customers")
    op.execute(sa.text("UPDATE customers SET email = '' WHERE email IS NULL"))
    for column in OPTIONAL:
        if column != "email":
            op.execute(sa.text(f"UPDATE customers SET {column} = '' WHERE {column} IS NULL"))
        op.alter_column(
            "customers",
            column,
            existing_type=sa.String(length=LENGTHS[column]),
            nullable=False,
        )
    op.create_index("ix_customers_email", "customers", ["email"], unique=True)
