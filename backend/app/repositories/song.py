from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.playlist import PlaylistTrack
from app.models.song import Song
from app.repositories.errors import PersistenceConflictError


class SongRepository:
    def __init__(self, db: Session):
        self.db = db

    def list(self, query: str, limit: int, offset: int):
        statement = select(Song).order_by(Song.id)
        if query:
            statement = statement.where(
                func.lower(
                    Song.title + " " + Song.artist + " " + Song.album + " " + Song.genre
                ).contains(query.lower(), autoescape=True)
            )
        return list(self.db.scalars(statement.limit(limit).offset(offset)))

    def get(self, song_id: int):
        return self.db.get(Song, song_id)

    def identity(self, data):
        return self.db.scalar(
            select(Song).where(
                func.lower(Song.title) == data.title.lower(),
                func.lower(Song.artist) == data.artist.lower(),
                func.lower(Song.album) == data.album.lower(),
            )
        )

    def in_playlist(self, song_id: int):
        return (
            self.db.scalar(
                select(PlaylistTrack.song_id).where(PlaylistTrack.song_id == song_id).limit(1)
            )
            is not None
        )

    def save(self, song):
        self.db.add(song)
        self.commit()
        self.db.refresh(song)
        return song

    def delete(self, song):
        self.db.delete(song)
        self.commit()

    def commit(self):
        try:
            self.db.commit()
        except IntegrityError:
            self.db.rollback()
            raise PersistenceConflictError from None
