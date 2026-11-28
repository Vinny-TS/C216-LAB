import { expect, test } from "@playwright/test";

const api = process.env.E2E_API_URL ?? "http://localhost:8001";

test("catálogo e playlists persistem no PostgreSQL pelo fluxo real da interface", async ({
  page,
  request,
}) => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const titleA = `Horizonte ${suffix}`;
  const titleB = `Amanhecer ${suffix}`;
  const name = `Estudar ${suffix}`;
  let playlistId;
  const ids = [];
  try {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Ritmo", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("status").filter({ hasText: "Carregando" }),
    ).toHaveCount(0);
    for (const [title, duration] of [
      [titleA, "180"],
      [titleB, "240"],
    ]) {
      await page.getByLabel("Título", { exact: true }).fill(title);
      await page.getByLabel("Artista", { exact: true }).fill("Banda Aurora");
      await page.getByLabel("Álbum", { exact: true }).fill("Sessões");
      await page.getByLabel("Gênero", { exact: true }).fill("Rock");
      await page.getByLabel("Ano de lançamento").fill("2024");
      await page.getByLabel("Duração (segundos)").fill(duration);
      const created = page.waitForResponse(
        (res) =>
          res.url().endsWith("/songs") && res.request().method() === "POST",
      );
      await page
        .getByRole("button", { name: "Cadastrar música", exact: true })
        .click();
      ids.push((await (await created).json()).id);
      await expect(
        page.getByRole("heading", { name: title, exact: true }),
      ).toBeVisible();
    }
    await page.getByLabel("Nome da playlist").fill(name);
    await page
      .getByLabel("Descrição", { exact: true })
      .fill("Seleção para concentração");
    const createdPlaylist = page.waitForResponse(
      (res) =>
        res.url().endsWith("/playlists") && res.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Criar playlist" }).click();
    playlistId = (await (await createdPlaylist).json()).id;
    for (const id of ids) {
      await page.getByLabel("Música para adicionar").selectOption(String(id));
      await page.getByRole("button", { name: "Adicionar à playlist" }).click();
      await expect(
        page.getByRole("button", { name: "Adicionar à playlist" }),
      ).toBeDisabled();
    }
    await expect(page.getByTestId("playlist-total")).toHaveText(
      "2 faixas · Duração total: 7:00",
    );
    await page
      .getByRole("button", { name: `Subir ${titleB}`, exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: `Subir ${titleB}`, exact: true }),
    ).toBeDisabled();
    await page.reload();
    await page
      .getByLabel("Selecionar playlist")
      .selectOption(String(playlistId));
    await expect(page.locator("ol li").first()).toContainText(titleB);
    await expect(page.getByTestId("playlist-total")).toContainText("7:00");
    await page
      .getByRole("button", { name: `Editar ${titleA}`, exact: true })
      .click();
    await page.getByLabel("Duração (segundos)").fill("200");
    await page
      .getByRole("button", { name: "Salvar alterações", exact: true })
      .click();
    await expect(page.getByTestId("playlist-total")).toContainText("7:20");
    await page
      .getByRole("button", { name: `Excluir ${titleA}`, exact: true })
      .click();
    await page
      .getByRole("button", { name: "Confirmar exclusão da música" })
      .click();
    await expect(page.getByRole("alert")).toContainText(
      "Remova a música das playlists",
    );
    await page
      .getByRole("button", { name: "Cancelar exclusão", exact: true })
      .click();
    await page
      .getByRole("button", {
        name: `Remover ${titleA} da playlist`,
        exact: true,
      })
      .click();
    await expect(page.getByTestId("playlist-total")).toContainText("4:00");
    await page
      .getByRole("button", { name: "Editar playlist", exact: true })
      .click();
    await page.getByLabel("Nome da playlist").fill(`${name} revisada`);
    await page
      .getByRole("button", { name: "Salvar playlist", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: `${name} revisada`, exact: true }),
    ).toBeVisible();
    await page.reload();
    await page
      .getByLabel("Selecionar playlist")
      .selectOption(String(playlistId));
    await expect(page.getByTestId("playlist-total")).toHaveText(
      "1 faixas · Duração total: 4:00",
    );
    await page
      .getByRole("button", { name: `Excluir ${titleA}`, exact: true })
      .click();
    await page
      .getByRole("button", { name: "Confirmar exclusão da música" })
      .click();
    await expect(
      page.getByRole("heading", { name: titleA, exact: true }),
    ).toHaveCount(0);
    await page
      .getByRole("button", { name: "Excluir playlist", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Confirmar exclusão da playlist" })
      .click();
    await expect(
      page.getByRole("status").filter({ hasText: "Playlist excluída." }),
    ).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole("heading", { name: titleB, exact: true }),
    ).toBeVisible();
    expect((await request.get(`${api}/songs/${ids[0]}`)).status()).toBe(404);
    expect((await request.get(`${api}/playlists/${playlistId}`)).status()).toBe(
      404,
    );
  } finally {
    if (playlistId) await request.delete(`${api}/playlists/${playlistId}`);
    for (const id of ids) await request.delete(`${api}/songs/${id}`);
  }
});

test("requisições concorrentes não duplicam faixas nem posições", async ({
  request,
}) => {
  const suffix = `${Date.now()}-${Math.random()}`;
  const song = await (
    await request.post(`${api}/songs`, {
      data: {
        title: `Concorrência ${suffix}`,
        artist: "Teste",
        album: "Teste",
        genre: "Rock",
        year: 2024,
        duration_seconds: 100,
      },
    })
  ).json();
  const playlist = await (
    await request.post(`${api}/playlists`, {
      data: { name: `Concorrência ${suffix}` },
    })
  ).json();
  try {
    const responses = await Promise.all(
      [1, 2].map(() =>
        request.post(`${api}/playlists/${playlist.id}/tracks`, {
          data: { song_id: song.id },
        }),
      ),
    );
    expect(responses.map((res) => res.status()).sort()).toEqual([201, 409]);
    const saved = await (
      await request.get(`${api}/playlists/${playlist.id}`)
    ).json();
    expect(saved.tracks).toHaveLength(1);
    expect(saved.total_duration_seconds).toBe(100);
  } finally {
    await request.delete(`${api}/playlists/${playlist.id}`);
    await request.delete(`${api}/songs/${song.id}`);
  }
});
