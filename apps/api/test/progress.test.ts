import { describe, expect, it } from "vitest";
import { aplicarProgresso, type Progresso } from "../src/progress.js";

const agora = new Date("2026-03-10T10:00:00Z");
const novo: Progresso = { status: "WANT", paginaAtual: 0, totalPaginas: 300, dataInicio: null, dataFim: null };

describe("aplicarProgresso", () => {
  it("READING abre dataInicio", () => {
    const p = aplicarProgresso(novo, { status: "READING", paginaAtual: 50 }, agora);
    expect(p).toMatchObject({ status: "READING", paginaAtual: 50, dataInicio: agora, dataFim: null });
  });
  it("READ fecha dataFim e completa as páginas", () => {
    const p = aplicarProgresso({ ...novo, status: "READING", paginaAtual: 120, dataInicio: new Date("2026-03-01") }, { status: "READ" }, agora);
    expect(p).toMatchObject({ paginaAtual: 300, dataFim: agora, dataInicio: new Date("2026-03-01") });
  });
  it("respeita dataFim informada", () => {
    const d = new Date("2026-02-01");
    expect(aplicarProgresso(novo, { status: "READ", dataFim: d }, agora).dataFim).toEqual(d);
  });
  it("voltar de READ limpa dataFim", () => {
    const lido = aplicarProgresso(novo, { status: "READ" }, agora);
    expect(aplicarProgresso(lido, { status: "READING" }, agora).dataFim).toBeNull();
  });
  it("página não passa do total e undefined não sobrescreve", () => {
    const p = aplicarProgresso({ ...novo, status: "READING", dataInicio: agora }, { paginaAtual: 999, totalPaginas: undefined }, agora);
    expect(p.paginaAtual).toBe(300);
  });
  it("WANT sem datas", () => expect(aplicarProgresso(novo, {}, agora)).toEqual(novo));
});
