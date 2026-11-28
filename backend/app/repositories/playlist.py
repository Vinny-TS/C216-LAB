from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.playlist import Playlist, PlaylistTrack
from app.models.song import Song
from app.repositories.errors import PersistenceConflictError


class PlaylistRepository:
    def __init__(self, db: Session):
        self.db = db

    def list(self):
        return list(self.db.scalars(select(Playlist).order_by(Playlist.id)))

    def get(self, playlist_id: int, lock=False):
        statement = select(Playlist).where(Playlist.id == playlist_id)
        if lock:
            statement = statement.with_for_update()
        return self.db.scalar(statement.execution_options(populate_existing=True))

    def get_song(self, song_id):
        return self.db.get(Song, song_id)

    def save(self, playlist):
        self.db.add(playlist)
        self.commit()
        return self.get(playlist.id)

    def set_tracks(self, playlist, song_ids):
        # A transação já mantém bloqueio na playlist. Recriar associações evita
        # colisões temporárias no índice único de posição durante uma troca.
        self.db.execute(delete(PlaylistTrack).where(PlaylistTrack.playlist_id == playlist.id))
        self.db.add_all(
            [
                PlaylistTrack(playlist_id=playlist.id, song_id=song_id, position=index)
                for index, song_id in enumerate(song_ids, start=1)
            ]
        )
        self.commit()
        return self.get(playlist.id)

    def delete(self, playlist):
        self.db.delete(playlist)
        self.commit()

    def commit(self):
        try:
            self.db.commit()
        except IntegrityError:
            self.db.rollback()
            raise PersistenceConflictError from None
