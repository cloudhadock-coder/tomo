import type { ButtonHTMLAttributes } from "react";

export type Variante = "primary" | "secondary" | "accent" | "ghost";

const BASE = "inline-flex min-h-11 select-none items-center justify-center gap-2 border px-5 text-small font-extrabold uppercase tracking-wider transition-transform duration-75 disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50";
const PRESS = "shadow-block active:translate-y-1 active:scale-[0.97] active:shadow-none disabled:shadow-none disabled:active:translate-y-0 disabled:active:scale-100";
const VARIANTES: Record<Variante, string> = {
  primary: `border-fg bg-primary text-on-primary ${PRESS}`,
  secondary: `border-fg bg-surface text-fg ${PRESS}`,
  accent: `border-fg bg-accent text-on-accent ${PRESS}`,
  ghost: "border-transparent px-3 text-link underline decoration-2 underline-offset-4",
};
export const buttonClass = (v: Variante = "primary", extra = "") => `${BASE} ${VARIANTES[v]} ${extra}`;

/** Vibração curta de confirmação, quando o aparelho suporta e o usuário não pediu menos movimento. */
export function vibrar() {
  if (typeof navigator.vibrate === "function" && !matchMedia("(prefers-reduced-motion: reduce)").matches) navigator.vibrate(12);
}

export function Button({ variante = "primary", className = "", onClick, type = "button", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante }) {
  return <button type={type} className={buttonClass(variante, className)} onClick={(e) => { vibrar(); onClick?.(e); }} {...p} />;
}
