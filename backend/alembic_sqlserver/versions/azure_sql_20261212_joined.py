"""add employee date of joining

Revision ID: azure_sql_20261212_joined
Revises: azure_sql_20261212_company
Create Date: 2026-12-12 10:45:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "azure_sql_20261212_joined"
down_revision: Union[str, Sequence[str], None] = "azure_sql_20261212_company"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("employees", sa.Column("joined_on", sa.Date(), nullable=True))


def downgrade() -> None:
    op.drop_column("employees", "joined_on")
