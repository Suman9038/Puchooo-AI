"""add model_name to messages

Revision ID: 2bb390c5750d
Revises: 1aa289b4649c
Create Date: 2026-11-23 03:15:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '2bb390c5750d'
down_revision: Union[str, Sequence[str], None] = '1aa289b4649c'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('messages', sa.Column('model_name', sa.String(length=100), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('messages', 'model_name')
