from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query, Response
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.repositories.song import SongRepository
from app.schemas.song import SongCreate, SongRead
from app.services.song import SongService

router = APIRouter(prefix="/songs", tags=["Músicas"])
SongId = Annotated[int, Path(gt=0)]


def get_service(db: Annotated[Session, Depends(get_db)]):
    return SongService(SongRepository(db))


Service = Annotated[SongService, Depends(get_service)]


@router.get("", response_model=list[SongRead])
def list_songs(
    service: Service,
    q: str = "",
    limit: Annotated[int, Query(ge=1, le=100)] = 100,
    offset: Annotated[int, Query(ge=0)] = 0,
):
    return service.list(q.strip(), limit, offset)


@router.get("/{song_id}", response_model=SongRead)
def get_song(song_id: SongId, service: Service):
    return service.get(song_id)


@router.post("", response_model=SongRead, status_code=201)
def create_song(data: SongCreate, service: Service):
    return service.save(data)


@router.put("/{song_id}", response_model=SongRead)
def update_song(song_id: SongId, data: SongCreate, service: Service):
    return service.save(data, song_id)


@router.delete("/{song_id}", status_code=204)
def delete_song(song_id: SongId, service: Service):
    service.delete(song_id)
    return Response(status_code=204)
