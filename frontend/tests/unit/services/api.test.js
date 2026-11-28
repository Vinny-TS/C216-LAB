import { afterEach, expect, it, vi } from "vitest";
import { listSongs, request } from "../../../src/services/api";

afterEach(() => vi.unstubAllGlobals());

it("busca todas as páginas do catálogo", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce({
      ok: true,
      json: async () => Array.from({ length: 100 }, (_, id) => ({ id })),
    })
    .mockResolvedValueOnce({ ok: true, json: async () => [{ id: 100 }] });
  vi.stubGlobal("fetch", fetch);
  expect(await listSongs()).toHaveLength(101);
  expect(fetch.mock.calls[1][0]).toContain("offset=100");
});

it("traduz falha de conexão", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
  await expect(request("/songs")).rejects.toThrow("conectar à API");
});

it("preserva mensagem de conflito retornada pela API", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ detail: "Essa música já está na playlist" }),
    }),
  );
  await expect(
    request("/playlists/1/tracks", "POST", { song_id: 1 }),
  ).rejects.toThrow("já está");
});
