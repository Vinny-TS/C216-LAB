from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

import app.models
from app.database.base import Base
from app.database.session import get_db
from app.main import app


@pytest.fixture
def client() -> Iterator[TestClient]:
    """Client com banco SQLite em memória, novo e isolado a cada teste.

    Assim os testes não dependem do PostgreSQL (nem do Docker) para rodar,
    inclusive no CI.
    """
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def enable_foreign_keys(connection, _):
        connection.execute("PRAGMA foreign_keys=ON")

    Base.metadata.create_all(engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False)

    def override_get_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    engine.dispose()


@pytest.fixture
def song_payload() -> dict:
    return {
        "title": "Tempo Perdido",
        "artist": "Legião Urbana",
        "album": "Dois",
        "year": 1986,
        "genre": "Rock",
        "duration_seconds": 302,
    }
