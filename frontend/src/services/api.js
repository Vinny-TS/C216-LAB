export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8001";

export async function request(path, method = "GET", body) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      ...(body === undefined
        ? {}
        : {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }),
    });
  } catch {
    throw new Error("Não foi possível conectar à API.");
  }
  if (!response.ok) {
    let message = "Não foi possível concluir a operação.";
    try {
      const data = await response.json();
      if (typeof data.detail === "string") message = data.detail;
      else if (Array.isArray(data.detail))
        message = "Confira os campos informados e tente novamente.";
    } catch {
      /* Usa a mensagem padrão para respostas sem JSON. */
    }
    throw new Error(message);
  }
  return response.status === 204 ? null : response.json();
}

export async function listSongs() {
  const songs = [];
  let page;
  do {
    page = await request(`/songs?limit=100&offset=${songs.length}`);
    songs.push(...page);
  } while (page.length === 100);
  return songs;
}

export const saveSong = (data, id) =>
  request(id ? `/songs/${id}` : "/songs", id ? "PUT" : "POST", data);
export const deleteSong = (id) => request(`/songs/${id}`, "DELETE");
export const listPlaylists = () => request("/playlists");
export const savePlaylist = (data, id) =>
  request(id ? `/playlists/${id}` : "/playlists", id ? "PUT" : "POST", data);
export const deletePlaylist = (id) => request(`/playlists/${id}`, "DELETE");
export const addTrack = (id, songId) =>
  request(`/playlists/${id}/tracks`, "POST", { song_id: songId });
export const removeTrack = (id, songId) =>
  request(`/playlists/${id}/tracks/${songId}`, "DELETE");
export const reorderTracks = (id, ids) =>
  request(`/playlists/${id}/order`, "PUT", { song_ids: ids });
