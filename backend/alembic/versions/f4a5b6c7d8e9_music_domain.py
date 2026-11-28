"""Introduce music catalog and playlists; preserve previous data in legacy schema.

Revision ID: f4a5b6c7d8e9
Revises: e3f4a5b6c7d8
"""

import sqlalchemy as sa

from alembic import op

revision = "f4a5b6c7d8e9"
down_revision = "e3f4a5b6c7d8"
branch_labels = None
depends_on = None


def upgrade():
    # PostgreSQL: não converter livros em músicas nem apagar dados anteriores.
    op.execute("CREATE SCHEMA IF NOT EXISTS legacy")
    op.execute("ALTER TABLE books SET SCHEMA legacy")
    op.execute("ALTER TABLE loans SET SCHEMA legacy")
    op.create_table(
        "songs",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("title", sa.String(200), nullable=False),
        sa.Column("artist", sa.String(100), nullable=False),
        sa.Column("album", sa.String(200), nullable=False),
        sa.Column("genre", sa.String(50), nullable=False),
        sa.Column("year", sa.Integer(), nullable=False),
        sa.Column("duration_seconds", sa.Integer(), nullable=False),
        sa.CheckConstraint(
            "duration_seconds > 0 AND duration_seconds <= 86400", name="ck_song_duration"
        ),
        sa.CheckConstraint("year >= 1877 AND year <= 2100", name="ck_song_year"),
    )
    op.create_index(
        "uq_songs_identity",
        "songs",
        [sa.text("lower(title)"), sa.text("lower(artist)"), sa.text("lower(album)")],
        unique=True,
    )
    op.create_table(
        "playlists",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("description", sa.String(500), nullable=False),
    )
    op.create_table(
        "playlist_tracks",
        sa.Column(
            "playlist_id",
            sa.Integer(),
            sa.ForeignKey("playlists.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column(
            "song_id",
            sa.Integer(),
            sa.ForeignKey("songs.id", ondelete="RESTRICT"),
            primary_key=True,
        ),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.UniqueConstraint("playlist_id", "position", name="uq_playlist_position"),
        sa.CheckConstraint("position > 0", name="ck_track_position"),
    )


def downgrade():
    op.drop_table("playlist_tracks")
    op.drop_table("playlists")
    op.drop_table("songs")
    op.execute("ALTER TABLE legacy.books SET SCHEMA public")
    op.execute("ALTER TABLE legacy.loans SET SCHEMA public")
    op.execute("DROP SCHEMA legacy")
