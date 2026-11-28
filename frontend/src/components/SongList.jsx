import { formatDuration } from "../validation";

export function SongList({ songs, onEdit, onDelete, busy }) {
  if (!songs.length)
    return (
      <p>Nenhuma música encontrada. Cadastre uma faixa ou ajuste a busca.</p>
    );
  return (
    <ul className="space-y-3">
      {songs.map((song) => (
        <li className="panel" key={song.id}>
          <h3 className="text-lg font-bold">{song.title}</h3>
          <p>
            {song.artist} · {song.album}
          </p>
          <p className="text-sm text-slate-600">
            {song.genre} · {song.year} · {formatDuration(song.duration_seconds)}
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => onEdit(song)}
              aria-label={`Editar ${song.title}`}
            >
              Editar
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onDelete(song)}
              aria-label={`Excluir ${song.title}`}
            >
              Excluir
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
