"""Add EXPIRED to ticketstatus enum

Revision ID: 5eebeae8f497
Revises: 62f3fb28de21
Create Date: 2026-04-05 01:05:02.628862

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '5eebeae8f497'
down_revision: Union[str, Sequence[str], None] = '62f3fb28de21'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Add EXPIRED enum value to ticketstatus type
    op.execute("ALTER TYPE ticketstatus ADD VALUE 'EXPIRED'")


def downgrade() -> None:
    """Downgrade schema."""
    # Note: PostgreSQL doesn't support removing enum values
    pass
