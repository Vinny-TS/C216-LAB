from app.models.playlist import Playlist
from app.repositories.errors import PersistenceConflictError
from app.schemas.playlist import PlaylistRead, TrackRead
from app.services.errors import ConflictError, InvalidOrderError, NotFoundError


class PlaylistService:
    MAX_TRACKS = 500

    def __init__(self, repository):
        self.repository = repository

    @staticmethod
    def read(playlist):
        return PlaylistRead(
            id=playlist.id,
            name=playlist.name,
            description=playlist.description,
            tracks=[TrackRead.model_validate(track) for track in playlist.tracks],
            total_duration_seconds=sum(track.song.duration_seconds for track in playlist.tracks),
        )

    def list(self):
        return [self.read(playlist) for playlist in self.repository.list()]

    def get(self, playlist_id, lock=False):
        playlist = self.repository.get(playlist_id, lock=lock)
        if playlist is None:
            raise NotFoundError("Playlist não encontrada")
        return playlist

    def save(self, data, playlist_id=None):
        playlist = self.get(playlist_id, lock=True) if playlist_id is not None else Playlist()
        playlist.name, playlist.description = data.name, data.description
        return self.read(self.repository.save(playlist))

    def add(self, playlist_id, song_id):
        playlist = self.get(playlist_id, lock=True)
        if self.repository.get_song(song_id) is None:
            raise NotFoundError("Música não encontrada")
        ids = [track.song_id for track in playlist.tracks]
        if song_id in ids:
            raise ConflictError("Essa música já está na playlist")
        if len(ids) >= self.MAX_TRACKS:
            raise ConflictError("A playlist permite no máximo 500 músicas")
        return self._set_tracks(playlist, [*ids, song_id])

    def remove(self, playlist_id, song_id):
        playlist = self.get(playlist_id, lock=True)
        ids = [track.song_id for track in playlist.tracks]
        if song_id not in ids:
            raise NotFoundError("Música não encontrada nesta playlist")
        return self._set_tracks(playlist, [item for item in ids if item != song_id])

    def reorder(self, playlist_id, ids):
        playlist = self.get(playlist_id, lock=True)
        current = [track.song_id for track in playlist.tracks]
        if len(ids) != len(set(ids)) or set(ids) != set(current):
            raise InvalidOrderError("Envie todas as músicas da playlist uma única vez")
        return self._set_tracks(playlist, ids)

    def _set_tracks(self, playlist, ids):
        try:
            return self.read(self.repository.set_tracks(playlist, ids))
        except PersistenceConflictError:
            raise ConflictError("O catálogo mudou. Atualize a página e tente novamente") from None

    def delete(self, playlist_id):
        self.repository.delete(self.get(playlist_id, lock=True))
