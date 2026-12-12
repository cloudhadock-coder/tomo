const dois = (n: number) => String(n).padStart(2, "0");

/** 3725000 -> "01:02:05" */
export function formatClock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${dois(Math.floor(s / 3600))}:${dois(Math.floor((s % 3600) / 60))}:${dois(s % 60)}`;
}

/** 65 -> "1 h 05 min"; 120 -> "2 h"; 45 -> "45 min" */
export function formatMinutos(min: number): string {
  const m = Math.max(0, Math.round(min));
  const h = Math.floor(m / 60);
  if (!h) return `${m} min`;
  return m % 60 ? `${h} h ${dois(m % 60)} min` : `${h} h`;
}

/** 12.5 -> "12,5 h" */
export const formatHoras = (h: number) => `${h.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} h`;

export const formatData = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });

/** Percentual inteiro limitado a 0..100; total ausente ou zero -> 0 */
export const percentual = (atual: number, total: number | null | undefined) => (total && total > 0 ? Math.min(100, Math.round((atual / total) * 100)) : 0);

export const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
