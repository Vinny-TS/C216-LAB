from typing import Annotated

from fastapi import APIRouter, Depends, Path, Response
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.repositories.playlist import PlaylistRepository
from app.schemas.playlist import PlaylistCreate, PlaylistRead, TrackCreate, TrackOrder
from app.services.playlist import PlaylistService

router = APIRouter(prefix="/playlists", tags=["Playlists"])
ResourceId = Annotated[int, Path(gt=0)]


def get_service(db: Annotated[Session, Depends(get_db)]):
    return PlaylistService(PlaylistRepository(db))


Service = Annotated[PlaylistService, Depends(get_service)]


@router.get("", response_model=list[PlaylistRead])
def list_playlists(service: Service):
    return service.list()


@router.get("/{playlist_id}", response_model=PlaylistRead)
def get_playlist(playlist_id: ResourceId, service: Service):
    return service.read(service.get(playlist_id))


@router.post("", response_model=PlaylistRead, status_code=201)
def create_playlist(data: PlaylistCreate, service: Service):
    return service.save(data)


@router.put("/{playlist_id}", response_model=PlaylistRead)
def update_playlist(playlist_id: ResourceId, data: PlaylistCreate, service: Service):
    return service.save(data, playlist_id)


@router.delete("/{playlist_id}", status_code=204)
def delete_playlist(playlist_id: ResourceId, service: Service):
    service.delete(playlist_id)
    return Response(status_code=204)


@router.post("/{playlist_id}/tracks", response_model=PlaylistRead, status_code=201)
def add_track(playlist_id: ResourceId, data: TrackCreate, service: Service):
    return service.add(playlist_id, data.song_id)


@router.delete("/{playlist_id}/tracks/{song_id}", response_model=PlaylistRead)
def remove_track(playlist_id: ResourceId, song_id: ResourceId, service: Service):
    return service.remove(playlist_id, song_id)


@router.put("/{playlist_id}/order", response_model=PlaylistRead)
def reorder_tracks(playlist_id: ResourceId, data: TrackOrder, service: Service):
    return service.reorder(playlist_id, data.song_ids)
