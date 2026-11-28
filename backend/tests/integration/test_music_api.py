import pytest


def test_song_crud_search_and_pagination(client, song_payload):
    response = client.post("/songs", json=song_payload)
    assert response.status_code == 201
    song_id = response.json()["id"]
    assert client.get(f"/songs/{song_id}").json()["artist"] == "Legião Urbana"
    assert len(client.get("/songs?q=DOIS&limit=1").json()) == 1
    assert client.get("/songs?q=ausente").json() == []
    assert client.get("/songs?offset=1").json() == []
    assert client.get("/songs?limit=0").status_code == 422
    assert (
        client.put(f"/songs/{song_id}", json={**song_payload, "title": "Pais e Filhos"}).status_code
        == 200
    )
    assert client.delete(f"/songs/{song_id}").status_code == 204
    assert client.get(f"/songs/{song_id}").status_code == 404
    assert client.delete(f"/songs/{song_id}").status_code == 404


def test_song_identity_and_update_conflicts(client, song_payload):
    first = client.post("/songs", json=song_payload).json()
    assert (
        client.post("/songs", json={**song_payload, "title": "  TEMPO PERDIDO  "}).status_code
        == 409
    )
    second = client.post("/songs", json={**song_payload, "album": "Ao vivo"}).json()
    assert client.put(f"/songs/{second['id']}", json=song_payload).status_code == 409
    assert client.get(f"/songs/{first['id']}").json()["album"] == "Dois"


@pytest.mark.parametrize(
    "changes",
    [
        {"duration_seconds": 0},
        {"duration_seconds": 1.5},
        {"duration_seconds": 86401},
        {"year": 1876},
        {"year": 2101},
        {"title": "  "},
        {"artist": "x" * 101},
        {"album": ""},
        {"genre": ""},
        {"price": 10},
        {"duration_seconds": None},
    ],
)
def test_invalid_song(client, song_payload, changes):
    assert client.post("/songs", json={**song_payload, **changes}).status_code == 422
    assert client.get("/songs").json() == []


def test_playlist_full_flow_and_live_duration(client, song_payload):
    a = client.post("/songs", json=song_payload).json()["id"]
    b = client.post(
        "/songs", json={**song_payload, "title": "Outra faixa", "duration_seconds": 180}
    ).json()["id"]
    response = client.post("/playlists", json={"name": "  Estudar  ", "description": "Rock"})
    assert response.status_code == 201
    playlist_id = response.json()["id"]
    url = f"/playlists/{playlist_id}"
    assert response.json()["name"] == "Estudar"
    assert response.json()["total_duration_seconds"] == 0
    assert client.post(f"{url}/tracks", json={"song_id": a}).status_code == 201
    assert client.post(f"{url}/tracks", json={"song_id": a}).status_code == 409
    response = client.post(f"{url}/tracks", json={"song_id": b})
    assert response.json()["total_duration_seconds"] == 482
    assert client.delete(f"/songs/{a}").status_code == 409
    reordered = client.put(f"{url}/order", json={"song_ids": [b, a]}).json()
    assert [track["song"]["id"] for track in reordered["tracks"]] == [b, a]
    assert [track["position"] for track in reordered["tracks"]] == [1, 2]
    for ids in ([a, a], [a], [a, b, 999]):
        assert client.put(f"{url}/order", json={"song_ids": ids}).status_code == 422
    client.put(f"/songs/{a}", json={**song_payload, "duration_seconds": 300})
    assert client.get(url).json()["total_duration_seconds"] == 480
    assert (
        client.put(url, json={"name": "Treino", "description": "Nova"}).json()["name"] == "Treino"
    )
    removed = client.delete(f"{url}/tracks/{b}").json()
    assert removed["total_duration_seconds"] == 300
    assert removed["tracks"][0]["position"] == 1
    assert client.delete(f"{url}/tracks/{b}").status_code == 404
    assert client.delete(url).status_code == 204
    assert client.get(url).status_code == 404
    assert len(client.get("/songs").json()) == 2
    assert client.delete(f"/songs/{a}").status_code == 204


def test_missing_resources_and_playlist_validation(client):
    assert client.post("/playlists", json={"name": " "}).status_code == 422
    assert client.get("/playlists/999").status_code == 404
    assert client.put("/playlists/999", json={"name": "Teste"}).status_code == 404
    playlist_id = client.post("/playlists", json={"name": "Teste"}).json()["id"]
    assert client.post(f"/playlists/{playlist_id}/tracks", json={"song_id": 999}).status_code == 404
    assert client.put(f"/playlists/{playlist_id}/order", json={"song_ids": []}).status_code == 200
    assert client.get("/health/ready").json() == {"status": "ready"}


def test_legacy_routes_are_not_exposed(client):
    assert client.get("/books").status_code == 404
    assert client.get("/loans").status_code == 404
