import { useState } from "react";
import {
  addTrack,
  deletePlaylist,
  removeTrack,
  reorderTracks,
  savePlaylist,
} from "../services/api";
import { formatDuration } from "../validation";

export function PlaylistPanel({ songs, playlists, onChange }) {
  const [selectedId, setSelectedId] = useState("");
  const [songId, setSongId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editing, setEditing] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const selected = playlists.find(
    (playlist) => playlist.id === Number(selectedId),
  );
  const available = songs.filter(
    (song) => !selected?.tracks.some((track) => track.song.id === song.id),
  );

  async function act(action, message) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(message);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  function replace(updated) {
    onChange((current) =>
      current.map((playlist) =>
        playlist.id === updated.id ? updated : playlist,
      ),
    );
  }

  async function submit(event) {
    event.preventDefault();
    if (
      !name.trim() ||
      name.trim().length > 100 ||
      description.trim().length > 500
    ) {
      setError("Informe um nome de até 100 caracteres e descrição de até 500.");
      return;
    }
    await act(
      async () => {
        const saved = await savePlaylist(
          { name: name.trim(), description: description.trim() },
          editing,
        );
        if (editing) replace(saved);
        else onChange((current) => [...current, saved]);
        setSelectedId(String(saved.id));
        setName("");
        setDescription("");
        setEditing(null);
        setConfirming(false);
        setSongId("");
      },
      editing ? "Playlist atualizada." : "Playlist criada.",
    );
  }

  function move(index, delta) {
    const ids = selected.tracks.map((track) => track.song.id);
    [ids[index], ids[index + delta]] = [ids[index + delta], ids[index]];
    act(
      async () => replace(await reorderTracks(selected.id, ids)),
      "Ordem atualizada.",
    );
  }

  return (
    <section aria-labelledby="playlists-heading" className="space-y-4">
      <h2 id="playlists-heading" className="text-2xl font-bold">
        Playlists
      </h2>
      <p>
        Monte uma seleção para cada momento, organize a sequência e acompanhe o
        tempo total.
      </p>
      <div className="grid gap-6 lg:grid-cols-2">
        <form className="panel space-y-3" onSubmit={submit} noValidate>
          <h3 className="font-bold">
            {editing ? "Editar playlist" : "Nova playlist"}
          </h3>
          <label htmlFor="playlist-name">Nome da playlist</label>
          <input
            id="playlist-name"
            value={name}
            disabled={busy}
            maxLength={100}
            onChange={(event) => setName(event.target.value)}
          />
          <label htmlFor="playlist-description">Descrição</label>
          <textarea
            id="playlist-description"
            value={description}
            disabled={busy}
            maxLength={500}
            onChange={(event) => setDescription(event.target.value)}
          />
          <button className="primary" disabled={busy} type="submit">
            {editing ? "Salvar playlist" : "Criar playlist"}
          </button>
          {editing && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setEditing(null);
                setName("");
                setDescription("");
              }}
            >
              Cancelar edição da playlist
            </button>
          )}
        </form>
        <div className="panel space-y-4">
          <label htmlFor="playlist-select">Selecionar playlist</label>
          <select
            id="playlist-select"
            value={selectedId}
            disabled={busy}
            onChange={(event) => {
              setSelectedId(event.target.value);
              setSongId("");
              setConfirming(false);
              setNotice("");
              setError("");
            }}
          >
            <option value="">Escolha uma playlist</option>
            {playlists.map((playlist) => (
              <option key={playlist.id} value={playlist.id}>
                {playlist.name}
              </option>
            ))}
          </select>
          {!playlists.length && <p>Nenhuma playlist criada.</p>}
          {selected && (
            <>
              <h3 className="text-xl font-bold">{selected.name}</h3>
              <p>{selected.description}</p>
              <p data-testid="playlist-total">
                {selected.tracks.length} faixas · Duração total:{" "}
                {formatDuration(selected.total_duration_seconds)}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setEditing(selected.id);
                    setName(selected.name);
                    setDescription(selected.description);
                  }}
                >
                  Editar playlist
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirming(true)}
                >
                  Excluir playlist
                </button>
              </div>
              {confirming && (
                <div className="rounded border border-red-200 p-3">
                  <p>
                    Excluir “{selected.name}”? As músicas continuarão no
                    catálogo.
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      act(async () => {
                        await deletePlaylist(selected.id);
                        onChange((current) =>
                          current.filter(
                            (playlist) => playlist.id !== selected.id,
                          ),
                        );
                        if (editing === selected.id) {
                          setEditing(null);
                          setName("");
                          setDescription("");
                        }
                        setSelectedId("");
                        setConfirming(false);
                      }, "Playlist excluída.")
                    }
                  >
                    Confirmar exclusão da playlist
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirming(false)}
                  >
                    Cancelar exclusão da playlist
                  </button>
                </div>
              )}
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (songId)
                    act(async () => {
                      replace(await addTrack(selected.id, Number(songId)));
                      setSongId("");
                    }, "Música adicionada à playlist.");
                }}
              >
                <label htmlFor="track-select">Música para adicionar</label>
                <select
                  id="track-select"
                  value={songId}
                  disabled={busy}
                  onChange={(event) => setSongId(event.target.value)}
                >
                  <option value="">Escolha uma música</option>
                  {available.map((song) => (
                    <option value={song.id} key={song.id}>
                      {song.title} — {song.artist}
                    </option>
                  ))}
                </select>
                <button
                  className="primary mt-2"
                  disabled={busy || !songId}
                  type="submit"
                >
                  Adicionar à playlist
                </button>
              </form>
              {!selected.tracks.length && (
                <p>Esta playlist ainda não tem músicas.</p>
              )}
              <ol className="space-y-3">
                {selected.tracks.map((track, index) => (
                  <li className="rounded bg-slate-50 p-3" key={track.song.id}>
                    <p>
                      {track.position}. {track.song.title} ·{" "}
                      {formatDuration(track.song.duration_seconds)}
                    </p>
                    <p className="text-sm text-slate-600">
                      {track.song.artist}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy || index === 0}
                        aria-label={`Subir ${track.song.title}`}
                        onClick={() => move(index, -1)}
                      >
                        ↑ Subir
                      </button>
                      <button
                        type="button"
                        disabled={busy || index === selected.tracks.length - 1}
                        aria-label={`Descer ${track.song.title}`}
                        onClick={() => move(index, 1)}
                      >
                        ↓ Descer
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        aria-label={`Remover ${track.song.title} da playlist`}
                        onClick={() =>
                          act(
                            async () =>
                              replace(
                                await removeTrack(selected.id, track.song.id),
                              ),
                            "Música removida da playlist.",
                          )
                        }
                      >
                        Remover
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
      </div>
      {busy && <p role="status">Salvando playlist...</p>}
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}
