from app.models.song import Song
from app.repositories.errors import PersistenceConflictError
from app.services.errors import ConflictError, NotFoundError


class SongService:
    def __init__(self, repository):
        self.repository = repository

    def list(self, query="", limit=100, offset=0):
        return self.repository.list(query, limit, offset)

    def get(self, song_id):
        song = self.repository.get(song_id)
        if song is None:
            raise NotFoundError("Música não encontrada")
        return song

    def save(self, data, song_id=None):
        song = self.get(song_id) if song_id is not None else Song()
        duplicate = self.repository.identity(data)
        if duplicate and duplicate.id != song_id:
            raise ConflictError("Já existe uma música com esse título, artista e álbum")
        for field, value in data.model_dump().items():
            setattr(song, field, value)
        try:
            return self.repository.save(song)
        except PersistenceConflictError:
            raise ConflictError("Já existe uma música com esse título, artista e álbum") from None

    def delete(self, song_id):
        song = self.get(song_id)
        if self.repository.in_playlist(song_id):
            raise ConflictError("Remova a música das playlists antes de excluí-la")
        try:
            self.repository.delete(song)
        except PersistenceConflictError:
            raise ConflictError("Remova a música das playlists antes de excluí-la") from None
