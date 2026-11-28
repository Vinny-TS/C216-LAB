from sqlalchemy import CheckConstraint, Index, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class Song(Base):
    __tablename__ = "songs"
    __table_args__ = (
        CheckConstraint(
            "duration_seconds > 0 AND duration_seconds <= 86400", name="ck_song_duration"
        ),
        CheckConstraint("year >= 1877 AND year <= 2100", name="ck_song_year"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(200))
    artist: Mapped[str] = mapped_column(String(100))
    album: Mapped[str] = mapped_column(String(200))
    genre: Mapped[str] = mapped_column(String(50))
    year: Mapped[int] = mapped_column(Integer)
    duration_seconds: Mapped[int] = mapped_column(Integer)


Index(
    "uq_songs_identity",
    func.lower(Song.title),
    func.lower(Song.artist),
    func.lower(Song.album),
    unique=True,
)
