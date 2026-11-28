from fastapi.testclient import TestClient

from app.core.config import CORS_ORIGINS


def test_cors_allows_configured_origin(client: TestClient) -> None:
    response = client.options(
        "/songs",
        headers={
            "Origin": CORS_ORIGINS[0],
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "Content-Type",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == CORS_ORIGINS[0]


def test_cors_blocks_unknown_origin(client: TestClient) -> None:
    response = client.get("/", headers={"Origin": "http://evil.example"})

    assert response.status_code == 200
    assert "access-control-allow-origin" not in response.headers
