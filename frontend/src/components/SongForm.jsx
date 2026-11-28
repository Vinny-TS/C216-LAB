import { useState } from "react";
import { validateSong } from "../validation";

const fields = [
  ["title", "Título", "text"],
  ["artist", "Artista", "text"],
  ["album", "Álbum", "text"],
  ["genre", "Gênero", "text"],
  ["year", "Ano de lançamento", "number"],
  ["duration_seconds", "Duração (segundos)", "number"],
];
const empty = Object.fromEntries(fields.map(([field]) => [field, ""]));

export function SongForm({ song, onSave, onCancel }) {
  const [values, setValues] = useState(song ?? empty);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const result = validateSong(values);
    setErrors(result.errors);
    setError("");
    if (Object.keys(result.errors).length) return;
    setBusy(true);
    try {
      await onSave(result.values);
      setValues(empty);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="panel space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map(([field, label, type]) => (
          <div key={field}>
            <label htmlFor={`song-${field}`}>{label}</label>
            <input
              id={`song-${field}`}
              type={type}
              value={values[field]}
              disabled={busy}
              aria-invalid={!!errors[field]}
              aria-describedby={errors[field] ? `${field}-error` : undefined}
              onChange={(event) =>
                setValues({ ...values, [field]: event.target.value })
              }
            />
            {errors[field] && (
              <p role="alert" id={`${field}-error`}>
                {errors[field]}
              </p>
            )}
          </div>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      <button className="primary" type="submit" disabled={busy}>
        {busy ? "Salvando..." : song ? "Salvar alterações" : "Cadastrar música"}
      </button>
      {onCancel && (
        <button type="button" disabled={busy} onClick={onCancel}>
          Cancelar edição
        </button>
      )}
    </form>
  );
}
