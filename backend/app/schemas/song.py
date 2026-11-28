from pydantic import BaseModel, ConfigDict, Field


class SongCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True, str_strip_whitespace=True, extra="forbid")

    title: str = Field(min_length=1, max_length=200, examples=["Tempo Perdido"])
    artist: str = Field(min_length=1, max_length=100, examples=["Legião Urbana"])
    album: str = Field(min_length=1, max_length=200, examples=["Dois"])
    genre: str = Field(min_length=1, max_length=50, examples=["Rock"])
    year: int = Field(ge=1877, le=2100, examples=[1986])
    duration_seconds: int = Field(gt=0, le=86400, examples=[302])


class SongRead(SongCreate):
    id: int
