from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.database.session import get_db

router = APIRouter(tags=["health"])


@router.get("/")
def status():
    return {"status": "ok"}


@router.get("/health/ready")
def ready(db: Annotated[Session, Depends(get_db)]):
    try:
        db.execute(text("SELECT id FROM songs LIMIT 1"))
        db.execute(text("SELECT id FROM playlists LIMIT 1"))
        db.execute(text("SELECT song_id FROM playlist_tracks LIMIT 1"))
    except SQLAlchemyError:
        raise HTTPException(503, "Banco ou migrações indisponíveis") from None
    return {"status": "ready"}
