"""Add RESERVED and EXPIRED to bookingstatus enum

Revision ID: 62f3fb28de21
Revises: cfec44ff575b
Create Date: 2026-04-05 01:04:38.839155

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '62f3fb28de21'
down_revision: Union[str, Sequence[str], None] = 'cfec44ff575b'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Add new enum values to bookingstatus type
    # Note: PostgreSQL doesn't allow removing enum values, so we only add
    op.execute("ALTER TYPE bookingstatus ADD VALUE 'RESERVED'")
    op.execute("ALTER TYPE bookingstatus ADD VALUE 'EXPIRED'")


def downgrade() -> None:
    """Downgrade schema."""
    # Note: PostgreSQL doesn't support removing enum values
    # This is a limitation of PostgreSQL enum types
    pass
