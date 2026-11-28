from pydantic import BaseModel, ConfigDict, Field

from app.schemas.song import SongRead


class PlaylistCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    name: str = Field(min_length=1, max_length=100)
    description: str = Field(default="", max_length=500)


class TrackCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    song_id: int = Field(gt=0)


class TrackOrder(BaseModel):
    model_config = ConfigDict(extra="forbid")
    song_ids: list[int] = Field(max_length=500)


class TrackRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    position: int
    song: SongRead


class PlaylistRead(PlaylistCreate):
    id: int
    tracks: list[TrackRead]
    total_duration_seconds: int
