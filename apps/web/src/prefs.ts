// Preferências de aparência. Tema também vai ao perfil (servidor); contraste e fonte ficam só no aparelho.
// shortcut: contraste/fonte não existem no contrato do perfil; pedir campos ao Back se for preciso sincronizar entre dispositivos.
import { TemaSchema, type Tema } from "@tomo/shared";

export const FONTES = [
  { valor: "sm", rotulo: "Pequeno" },
  { valor: "md", rotulo: "Normal" },
  { valor: "lg", rotulo: "Grande" },
  { valor: "xl", rotulo: "Muito grande" },
] as const;
export type Fonte = (typeof FONTES)[number]["valor"];

const K = { tema: "tomo.tema", contraste: "tomo.contraste", fonte: "tomo.fonte" };
const ler = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const gravar = (k: string, v: string | null) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* modo privado: vale só na sessão */ } };

export const lerTema = (): Tema => { const r = TemaSchema.safeParse(ler(K.tema)); return r.success ? r.data : "system"; };
export const lerContraste = () => ler(K.contraste) === "1";
export const lerFonte = (): Fonte => FONTES.find((f) => f.valor === ler(K.fonte))?.valor ?? "md";

export function aplicarPrefs() {
  const d = document.documentElement, t = lerTema();
  d.dataset.theme = t === "system" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : t;
  if (lerContraste()) d.dataset.contrast = "high"; else delete d.dataset.contrast;
  d.dataset.font = lerFonte();
}
export const salvarTema = (t: Tema) => { gravar(K.tema, t); aplicarPrefs(); };
export const salvarContraste = (on: boolean) => { gravar(K.contraste, on ? "1" : null); aplicarPrefs(); };
export const salvarFonte = (f: Fonte) => { gravar(K.fonte, f); aplicarPrefs(); };

/** Reaplica quando o sistema muda (vale só com tema "system"). */
export function observarSistema() {
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", aplicarPrefs);
}
