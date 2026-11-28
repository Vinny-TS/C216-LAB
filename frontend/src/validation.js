export function validateSong(data = {}) {
  const errors = {};
  const values = {};
  for (const [field, label, max] of [
    ["title", "título", 200],
    ["artist", "artista", 100],
    ["album", "álbum", 200],
    ["genre", "gênero", 50],
  ]) {
    values[field] = String(data[field] ?? "").trim();
    if (!values[field]) errors[field] = `O ${label} é obrigatório.`;
    else if (values[field].length > max)
      errors[field] = `O ${label} deve ter no máximo ${max} caracteres.`;
  }
  values.year = Number(data.year);
  if (
    !Number.isInteger(values.year) ||
    values.year < 1877 ||
    values.year > 2100
  ) {
    errors.year = "O ano deve ser um inteiro entre 1877 e 2100.";
  }
  values.duration_seconds = Number(data.duration_seconds);
  if (
    !Number.isInteger(values.duration_seconds) ||
    values.duration_seconds <= 0 ||
    values.duration_seconds > 86400
  ) {
    errors.duration_seconds =
      "A duração deve ser um inteiro entre 1 e 86400 segundos.";
  }
  return { values, errors };
}

export function formatDuration(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
