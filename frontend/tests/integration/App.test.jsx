import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import App from "../../src/App";
import * as api from "../../src/services/api";

vi.mock("../../src/services/api");
const song = {
  id: 1,
  title: "Tempo Perdido",
  artist: "Legião Urbana",
  album: "Dois",
  genre: "Rock",
  year: 1986,
  duration_seconds: 302,
};
const playlist = {
  id: 1,
  name: "Estudar",
  description: "Rock",
  tracks: [],
  total_duration_seconds: 0,
};

beforeEach(() => {
  vi.resetAllMocks();
  api.listSongs.mockResolvedValue([song]);
  api.listPlaylists.mockResolvedValue([playlist]);
});

it("exibe carregamento e erro de conexão", async () => {
  api.listSongs.mockRejectedValue(new Error("API indisponível"));
  render(<App />);
  expect(screen.getByRole("status")).toHaveTextContent("Carregando");
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "API indisponível",
  );
  expect(
    screen.getByRole("button", { name: "Tentar novamente" }),
  ).toBeInTheDocument();
});

it("filtra catálogo e mostra erro ao excluir música vinculada", async () => {
  api.deleteSong.mockRejectedValue(
    new Error("Remova a música das playlists antes de excluí-la"),
  );
  render(<App />);
  await screen.findByRole("heading", { name: song.title });
  await userEvent.type(screen.getByLabelText(/Buscar por/), "inexistente");
  expect(
    screen.queryByRole("heading", { name: song.title }),
  ).not.toBeInTheDocument();
  await userEvent.clear(screen.getByLabelText(/Buscar por/));
  await userEvent.click(
    screen.getByRole("button", { name: `Excluir ${song.title}` }),
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Confirmar exclusão da música" }),
  );
  expect(await screen.findByRole("alert")).toHaveTextContent("Remova a música");
});

it("adiciona e remove faixa atualizando duração e seleção", async () => {
  api.addTrack.mockResolvedValue({
    ...playlist,
    tracks: [{ position: 1, song }],
    total_duration_seconds: 302,
  });
  api.removeTrack.mockResolvedValue(playlist);
  render(<App />);
  await screen.findByRole("heading", { name: song.title });
  await userEvent.selectOptions(
    screen.getByLabelText("Selecionar playlist"),
    "1",
  );
  await userEvent.selectOptions(
    screen.getByLabelText("Música para adicionar"),
    "1",
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Adicionar à playlist" }),
  );
  expect(
    await screen.findByText(/1 faixas · Duração total: 5:02/),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: `Subir ${song.title}` }),
  ).toBeDisabled();
  await userEvent.click(
    screen.getByRole("button", { name: `Remover ${song.title} da playlist` }),
  );
  expect(
    await screen.findByText(/0 faixas · Duração total: 0:00/),
  ).toBeInTheDocument();
});
