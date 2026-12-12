import { describe, expect, it } from "vitest";
import { BookCreateSchema } from "@tomo/shared";
import { livroDaBusca } from "./books";

const sb = { openLibraryId: "OL1W", isbn: "9780000000002", titulo: "T", autores: ["A"], generos: [], capaUrl: null, paginas: 200 };
const agora = new Date("2026-03-01T12:00:00Z");

describe("livroDaBusca", () => {
  it("Quero ler: sem datas, página 0", () => {
    const b = livroDaBusca(sb, "WANT", agora);
    expect(b).toMatchObject({ status: "WANT", paginaAtual: 0, dataInicio: null, dataFim: null });
    expect(BookCreateSchema.safeParse(b).success).toBe(true);
  });
  it("Lendo: início agora", () => expect(livroDaBusca(sb, "READING", agora)).toMatchObject({ dataInicio: agora.toISOString(), dataFim: null }));
  it("Lido: início e fim agora, página = total", () => expect(livroDaBusca(sb, "READ", agora)).toMatchObject({ paginaAtual: 200, dataFim: agora.toISOString() }));
});
