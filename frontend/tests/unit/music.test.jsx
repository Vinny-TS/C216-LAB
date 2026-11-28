import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SongForm } from "../../src/components/SongForm";
import { SongList } from "../../src/components/SongList";
import { formatDuration, validateSong } from "../../src/validation";

const song = {
  id: 1,
  title: "Tempo Perdido",
  artist: "Legião Urbana",
  album: "Dois",
  genre: "Rock",
  year: 1986,
  duration_seconds: 302,
};

describe("Músicas", () => {
  it("normaliza campos e valida duração e ano", () => {
    expect(
      validateSong({ ...song, title: "  Tempo Perdido " }).values.title,
    ).toBe("Tempo Perdido");
    expect(
      validateSong({ ...song, year: 1500, duration_seconds: 1.5 }).errors,
    ).toHaveProperty("year");
    expect(
      validateSong({ ...song, duration_seconds: 0 }).errors,
    ).toHaveProperty("duration_seconds");
    expect(formatDuration(302)).toBe("5:02");
    expect(formatDuration(0)).toBe("0:00");
  });
  it("impede envio vazio e mostra validação", async () => {
    const save = vi.fn();
    render(<SongForm onSave={save} />);
    await userEvent.click(
      screen.getByRole("button", { name: "Cadastrar música" }),
    );
    expect(screen.getAllByRole("alert")).toHaveLength(6);
    expect(save).not.toHaveBeenCalled();
  });
  it("edita duração e mostra erro da API sem perder dados", async () => {
    const save = vi.fn().mockRejectedValue(new Error("Música duplicada"));
    render(<SongForm song={song} onSave={save} />);
    await userEvent.clear(screen.getByLabelText("Duração (segundos)"));
    await userEvent.type(screen.getByLabelText("Duração (segundos)"), "300");
    await userEvent.click(
      screen.getByRole("button", { name: "Salvar alterações" }),
    );
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({ duration_seconds: 300 }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Música duplicada",
    );
    expect(screen.getByLabelText("Título")).toHaveValue(song.title);
  });
  it("lista metadados e encaminha edição e exclusão", async () => {
    const edit = vi.fn();
    const remove = vi.fn();
    render(<SongList songs={[song]} onEdit={edit} onDelete={remove} />);
    expect(screen.getByText(/5:02/)).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Editar Tempo Perdido" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Excluir Tempo Perdido" }),
    );
    expect(edit).toHaveBeenCalledWith(song);
    expect(remove).toHaveBeenCalledWith(song);
  });
});
