"""Guarantee case-insensitive book identity under concurrent requests."""

import sqlalchemy as sa

from alembic import op

revision = "e3f4a5b6c7d8"
down_revision = "d2e3f4a5b6c7"
branch_labels = None
depends_on = None


def upgrade():
    op.create_index(
        "uq_books_identity_ci",
        "books",
        [sa.text("lower(title)"), sa.text("lower(author)")],
        unique=True,
    )


def downgrade():
    op.drop_index("uq_books_identity_ci", table_name="books")
