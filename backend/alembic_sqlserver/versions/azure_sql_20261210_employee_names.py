"""split employee name into first and last name

Revision ID: azure_sql_20261210
Revises: azure_sql_20261209
Create Date: 2026-12-10 15:40:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "azure_sql_20261210"
down_revision: Union[str, Sequence[str], None] = "azure_sql_20261209"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("employees", sa.Column("first_name", sa.String(length=255), nullable=True))
    op.add_column("employees", sa.Column("last_name", sa.String(length=255), nullable=True))
    op.execute(
        """
        UPDATE employees SET
          first_name = CASE
            WHEN CHARINDEX(' ', name) = 0 THEN name
            ELSE LEFT(name, CHARINDEX(' ', name) - 1)
          END,
          last_name = CASE
            WHEN CHARINDEX(' ', name) = 0 THEN ''
            ELSE LTRIM(SUBSTRING(name, CHARINDEX(' ', name) + 1, 255))
          END
        """
    )
    op.alter_column("employees", "first_name", existing_type=sa.String(length=255), nullable=False)
    op.alter_column("employees", "last_name", existing_type=sa.String(length=255), nullable=False)
    op.drop_column("employees", "name")


def downgrade() -> None:
    op.add_column("employees", sa.Column("name", sa.String(length=255), nullable=True))
    op.execute(
        """
        UPDATE employees SET
          name = LTRIM(RTRIM(first_name + CASE WHEN last_name = '' THEN '' ELSE ' ' + last_name END))
        """
    )
    op.alter_column("employees", "name", existing_type=sa.String(length=255), nullable=False)
    op.drop_column("employees", "last_name")
    op.drop_column("employees", "first_name")
