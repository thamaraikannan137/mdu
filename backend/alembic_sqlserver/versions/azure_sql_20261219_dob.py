"""add employee date of birth

Revision ID: azure_sql_20261219_dob
Revises: azure_sql_20261212_joined
Create Date: 2026-12-19 11:05:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "azure_sql_20261219_dob"
down_revision: Union[str, Sequence[str], None] = "azure_sql_20261212_joined"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("employees", sa.Column("date_of_birth", sa.Date(), nullable=True))


def downgrade() -> None:
    op.drop_column("employees", "date_of_birth")
