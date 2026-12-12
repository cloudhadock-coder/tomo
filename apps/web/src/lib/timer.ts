// Cronômetro como dado puro: o tempo decorrido sai de timestamps, não de um contador (sobrevive a aba em segundo plano e reload).
import { useEffect, useState } from "react";

export type TimerState = { bookId: string; titulo: string; inicio: string; acumulado: number; retomadoEm: number | null };

const KEY = "tomo.timer";
const EVT = "tomo:timer";

export const iniciar = (bookId: string, titulo: string, agora: number): TimerState => ({ bookId, titulo, inicio: new Date(agora).toISOString(), acumulado: 0, retomadoEm: agora });
export const decorrido = (s: TimerState, agora: number) => s.acumulado + (s.retomadoEm === null ? 0 : agora - s.retomadoEm);
export const pausar = (s: TimerState, agora: number): TimerState => (s.retomadoEm === null ? s : { ...s, acumulado: decorrido(s, agora), retomadoEm: null });
export const retomar = (s: TimerState, agora: number): TimerState => (s.retomadoEm === null ? { ...s, retomadoEm: agora } : s);

/** Corpo de POST /books/:id/sessions. Mínimo 1 min; máximo 1440 (limite da API). shortcut: sessão acima de 24 h é truncada, dividir em várias se virar caso real. */
export function paraSessao(s: TimerState, agora: number) {
  const minutos = Math.min(1440, Math.max(1, Math.round(decorrido(s, agora) / 60000)));
  return { inicio: s.inicio, fim: new Date(agora).toISOString(), minutos };
}

export function lerTimer(): TimerState | null {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return o && typeof o.bookId === "string" && typeof o.inicio === "string" && typeof o.acumulado === "number" ? o : null;
  } catch {
    return null;
  }
}
export function salvarTimer(s: TimerState | null) {
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch { /* modo privado/cota cheia: o evento abaixo ainda atualiza a tela, sem persistir */ }
  window.dispatchEvent(new Event(EVT));
}

/** Estado persistido, sincronizado entre componentes e abas. */
export function useTimerState() {
  const [s, set] = useState(lerTimer);
  useEffect(() => {
    const f = () => set(lerTimer());
    window.addEventListener(EVT, f);
    window.addEventListener("storage", f);
    return () => (window.removeEventListener(EVT, f), window.removeEventListener("storage", f));
  }, []);
  return s;
}

/** Relógio de 1 s enquanto `ativo`. */
export function useAgora(ativo: boolean) {
  const [agora, set] = useState(Date.now);
  useEffect(() => {
    if (!ativo) return;
    set(Date.now());
    const t = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(t);
  }, [ativo]);
  return agora;
}
