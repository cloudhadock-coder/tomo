import { describe, expect, it } from "vitest";
import { StatsSchema } from "@tomo/shared";
import { calcularStats, horas } from "../src/stats.js";

const d = (s: string) => new Date(s);

describe("stats", () => {
  it("horas arredonda a 2 casas", () => {
    expect(horas(90)).toBe(1.5);
    expect(horas(100)).toBe(1.67);
    expect(horas(0)).toBe(0);
  });

  it("ano vazio tem 12 meses zerados", () => {
    const s = calcularStats(2026, 12, [], []);
    expect(StatsSchema.parse(s).porMes).toHaveLength(12);
    expect(s).toMatchObject({ livrosLidos: 0, paginasLidas: 0, horasLidas: 0, metaAnual: 12 });
  });

  it("conta lidos pelo ano de dataFim, páginas e horas por mês", () => {
    const s = calcularStats(
      2026, 10,
      [
        { status: "READ", totalPaginas: 300, paginaAtual: 300, dataFim: d("2026-01-31T23:00:00Z"), atualizadoEm: d("2026-01-31") },
        { status: "READ", totalPaginas: null, paginaAtual: 120, dataFim: d("2026-03-05T10:00:00Z"), atualizadoEm: d("2026-03-05") },
        { status: "READ", totalPaginas: 500, paginaAtual: 500, dataFim: d("2025-12-31T23:59:59Z"), atualizadoEm: d("2025-12-31") }, // ano anterior
        { status: "READ", totalPaginas: 200, paginaAtual: 200, dataFim: null, atualizadoEm: d("2026-02-01") }, // sem dataFim
        { status: "READING", totalPaginas: 400, paginaAtual: 80, dataFim: null, atualizadoEm: d("2026-03-20") },
      ],
      [
        { inicio: d("2026-03-01T10:00:00Z"), minutos: 90 },
        { inicio: d("2026-03-02T10:00:00Z"), minutos: 30 },
        { inicio: d("2025-03-01T10:00:00Z"), minutos: 600 },
      ],
    );
    expect(s.livrosLidos).toBe(2);
    expect(s.paginasLidas).toBe(300 + 120 + 80);
    expect(s.horasLidas).toBe(2);
    expect(s.porMes[0]).toEqual({ mes: 1, livros: 1, paginas: 300, horas: 0 });
    expect(s.porMes[2]).toEqual({ mes: 3, livros: 1, paginas: 200, horas: 2 });
    expect(StatsSchema.parse(s)).toBeTruthy();
  });
});
