import type { Status } from "@tomo/shared";

export type Progresso = {
  status: Status;
  paginaAtual: number;
  totalPaginas: number | null;
  dataInicio: Date | null;
  dataFim: Date | null;
};

// Aplica um patch ao estado do livro mantendo-o coerente:
// READING abre dataInicio; READ fecha dataFim e completa as páginas; fora de READ a dataFim some
// (a menos que o patch a informe); a página nunca passa do total.
export function aplicarProgresso(atual: Progresso, patch: Partial<Progresso>, agora: Date): Progresso {
  const { status, paginaAtual, totalPaginas, dataInicio, dataFim } = atual;
  const p: Progresso = { status, paginaAtual, totalPaginas, dataInicio, dataFim };
  for (const [k, v] of Object.entries(patch)) if (v !== undefined) (p as Record<string, unknown>)[k] = v;
  if (p.status !== "WANT") p.dataInicio ??= agora;
  if (p.status === "READ") p.dataFim ??= agora;
  else if (patch.dataFim === undefined) p.dataFim = null;
  if (p.totalPaginas) p.paginaAtual = p.status === "READ" ? p.totalPaginas : Math.min(p.paginaAtual, p.totalPaginas);
  return p;
}
