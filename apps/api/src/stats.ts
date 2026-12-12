import type { Stats, Status } from "@tomo/shared";

export type LivroStat = { status: Status; totalPaginas: number | null; paginaAtual: number; dataFim: Date | null; atualizadoEm: Date };
export type SessaoStat = { inicio: Date; minutos: number };

export const horas = (minutos: number) => Math.round((minutos / 60) * 100) / 100;

/**
 * Definições (UTC):
 * - livrosLidos: status READ com dataFim no ano.
 * - paginasLidas: livros READ com dataFim no ano contam totalPaginas (ou paginaAtual se o total é desconhecido);
 *   livros READING contam paginaAtual no mês/ano de atualizadoEm.
 *   shortcut: páginas em andamento ficam no mês da última atualização (sem histórico por dia), criar log de progresso se precisar de precisão.
 * - horas: soma dos minutos das sessões com início no ano.
 */
export function calcularStats(ano: number, metaAnual: number, livros: LivroStat[], sessoes: SessaoStat[]): Stats {
  const porMes = Array.from({ length: 12 }, (_, i) => ({ mes: i + 1, livros: 0, paginas: 0, minutos: 0 }));
  const mesDe = (d: Date) => (d.getUTCFullYear() === ano ? porMes[d.getUTCMonth()] : undefined);

  for (const l of livros) {
    if (l.status === "READ" && l.dataFim) {
      const m = mesDe(l.dataFim);
      if (m) { m.livros++; m.paginas += l.totalPaginas ?? l.paginaAtual; }
    } else if (l.status === "READING") {
      const m = mesDe(l.atualizadoEm);
      if (m) m.paginas += l.paginaAtual;
    }
  }
  for (const s of sessoes) {
    const m = mesDe(s.inicio);
    if (m) m.minutos += s.minutos;
  }

  const soma = (k: "livros" | "paginas" | "minutos") => porMes.reduce((a, m) => a + m[k], 0);
  return {
    ano,
    livrosLidos: soma("livros"),
    paginasLidas: soma("paginas"),
    horasLidas: horas(soma("minutos")),
    metaAnual,
    porMes: porMes.map(({ mes, livros, paginas, minutos }) => ({ mes, livros, paginas, horas: horas(minutos) })),
  };
}
