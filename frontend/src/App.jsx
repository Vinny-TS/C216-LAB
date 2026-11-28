import { useEffect, useState } from "react";
import { PlaylistPanel } from "./components/PlaylistPanel";
import { SongForm } from "./components/SongForm";
import { SongList } from "./components/SongList";
import { deleteSong, listPlaylists, listSongs, saveSong } from "./services/api";
import { formatDuration } from "./validation";

export default function App() {
  const [songs, setSongs] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([listSongs(), listPlaylists()])
      .then(([catalog, selections]) => {
        if (active) {
          setSongs(catalog);
          setPlaylists(selections);
        }
      })
      .catch((reason) => {
        if (active) setLoadError(reason.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function save(data) {
    setNotice("");
    const saved = await saveSong(data, editing?.id);
    setSongs((current) =>
      editing
        ? current.map((song) => (song.id === saved.id ? saved : song))
        : [...current, saved],
    );
    setPlaylists((current) =>
      current.map((playlist) => {
        const tracks = playlist.tracks.map((track) =>
          track.song.id === saved.id ? { ...track, song: saved } : track,
        );
        return {
          ...playlist,
          tracks,
          total_duration_seconds: tracks.reduce(
            (total, track) => total + track.song.duration_seconds,
            0,
          ),
        };
      }),
    );
    setNotice(
      editing
        ? "Música atualizada com sucesso."
        : "Música cadastrada com sucesso.",
    );
    setEditing(null);
  }

  async function confirmDelete() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await deleteSong(deleting.id);
      setSongs((current) => current.filter((song) => song.id !== deleting.id));
      if (editing?.id === deleting.id) setEditing(null);
      setDeleting(null);
      setNotice("Música excluída com sucesso.");
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  const genres = [...new Set(songs.map((song) => song.genre))].sort();
  const activeGenre = genres.includes(genre) ? genre : "";
  const filtered = songs.filter(
    (song) =>
      `${song.title} ${song.artist} ${song.album} ${song.genre}`
        .toLocaleLowerCase()
        .includes(query.trim().toLocaleLowerCase()) &&
      (!activeGenre || activeGenre === song.genre),
  );

  return (
    <main className="mx-auto min-h-screen max-w-6xl space-y-8 p-4 sm:p-8">
      <header className="rounded-2xl bg-slate-900 p-8 text-white">
        <p className="text-sm uppercase tracking-widest text-teal-300">
          Seu catálogo. Sua sequência.
        </p>
        <h1 className="mt-2 text-5xl font-bold">Ritmo</h1>
        <p className="mt-3 text-slate-300">
          Organize músicas e monte playlists para estudar, treinar ou curtir.
        </p>
      </header>
      {loading ? (
        <p role="status">Carregando músicas e playlists...</p>
      ) : loadError ? (
        <div>
          <p role="alert">{loadError}</p>
          <button type="button" onClick={() => window.location.reload()}>
            Tentar novamente
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              ["Músicas", songs.length],
              [
                "Artistas",
                new Set(songs.map((song) => song.artist.toLocaleLowerCase()))
                  .size,
              ],
              ["Playlists", playlists.length],
              [
                "Tempo do catálogo",
                formatDuration(
                  songs.reduce(
                    (total, song) => total + song.duration_seconds,
                    0,
                  ),
                ),
              ],
            ].map(([label, value]) => (
              <div className="panel" key={label}>
                <p className="text-sm text-slate-600">{label}</p>
                <p className="text-3xl font-bold">{value}</p>
              </div>
            ))}
          </div>
          {notice && <p role="status">{notice}</p>}
          <div className="grid gap-8 lg:grid-cols-2">
            <section aria-labelledby="song-form-heading" className="space-y-4">
              <h2 id="song-form-heading" className="text-2xl font-bold">
                {editing ? `Editar: ${editing.title}` : "Cadastrar música"}
              </h2>
              <p>
                Registre título, artista, álbum, gênero, ano e duração da faixa.
              </p>
              <SongForm
                key={editing?.id ?? "new"}
                song={editing}
                onSave={save}
                onCancel={editing ? () => setEditing(null) : undefined}
              />
            </section>
            <section aria-labelledby="catalog-heading" className="space-y-4">
              <h2 id="catalog-heading" className="text-2xl font-bold">
                Catálogo de músicas
              </h2>
              <label htmlFor="search">
                Buscar por título, artista, álbum ou gênero
              </label>
              <input
                id="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <label htmlFor="genre-filter">Filtrar por gênero</label>
              <select
                id="genre-filter"
                value={activeGenre}
                onChange={(event) => setGenre(event.target.value)}
              >
                <option value="">Todos os gêneros</option>
                {genres.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              {deleting && (
                <div className="panel border-red-200">
                  <p>
                    Excluir “{deleting.title}”? Remova a faixa das playlists
                    antes de excluí-la.
                  </p>
                  <button type="button" disabled={busy} onClick={confirmDelete}>
                    Confirmar exclusão da música
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setDeleting(null);
                      setError("");
                    }}
                  >
                    Cancelar exclusão
                  </button>
                  {error && <p role="alert">{error}</p>}
                </div>
              )}
              <SongList
                songs={filtered}
                busy={busy}
                onEdit={setEditing}
                onDelete={(song) => {
                  setDeleting(song);
                  setError("");
                }}
              />
            </section>
          </div>
          <PlaylistPanel
            songs={songs}
            playlists={playlists}
            onChange={setPlaylists}
          />
        </>
      )}
      <footer className="text-sm text-slate-500">
        Ritmo · Projeto Final C216 · Organização de catálogo e playlists, sem
        reprodução de áudio.
      </footer>
    </main>
  );
}
