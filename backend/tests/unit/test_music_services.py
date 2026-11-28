from types import SimpleNamespace
from unittest.mock import Mock

import pytest

from app.repositories.errors import PersistenceConflictError
from app.schemas.song import SongCreate
from app.services.errors import ConflictError, InvalidOrderError, NotFoundError
from app.services.playlist import PlaylistService
from app.services.song import SongService


def test_duplicate_song_race_is_domain_conflict():
    repository = Mock()
    repository.identity.return_value = None
    repository.save.side_effect = PersistenceConflictError
    data = SongCreate(
        title="A", artist="B", album="C", genre="Rock", year=2000, duration_seconds=120
    )
    with pytest.raises(ConflictError):
        SongService(repository).save(data)


def test_song_in_playlist_cannot_be_deleted():
    repository = Mock()
    repository.in_playlist.return_value = True
    with pytest.raises(ConflictError):
        SongService(repository).delete(1)
    repository.delete.assert_not_called()


def test_missing_song():
    repository = Mock()
    repository.get.return_value = None
    with pytest.raises(NotFoundError):
        SongService(repository).get(1)


@pytest.mark.parametrize("ids", [[1, 1], [1], [1, 3], []])
def test_reorder_must_preserve_exact_membership(ids):
    repository = Mock()
    repository.get.return_value = SimpleNamespace(
        tracks=[SimpleNamespace(song_id=1), SimpleNamespace(song_id=2)]
    )
    with pytest.raises(InvalidOrderError):
        PlaylistService(repository).reorder(7, ids)
    repository.set_tracks.assert_not_called()
    repository.get.assert_called_once_with(7, lock=True)


def test_playlist_limit():
    repository = Mock()
    repository.get.return_value = SimpleNamespace(
        tracks=[SimpleNamespace(song_id=i) for i in range(500)]
    )
    with pytest.raises(ConflictError, match="500"):
        PlaylistService(repository).add(1, 501)
    repository.set_tracks.assert_not_called()


def test_duplicate_track():
    repository = Mock()
    repository.get.return_value = SimpleNamespace(tracks=[SimpleNamespace(song_id=1)])
    with pytest.raises(ConflictError, match="já está"):
        PlaylistService(repository).add(1, 1)
    repository.set_tracks.assert_not_called()


def test_membership_conflict_is_domain_error():
    repository = Mock()
    repository.get.return_value = SimpleNamespace(tracks=[])
    repository.set_tracks.side_effect = PersistenceConflictError
    with pytest.raises(ConflictError):
        PlaylistService(repository).add(1, 1)
