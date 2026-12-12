import type { ReactNode } from "react";

const V = { neutral: "border-fg bg-surface text-fg", primary: "border-fg bg-primary text-on-primary", accent: "border-fg bg-accent text-on-accent", ink: "border-fg bg-fg text-bg" };
export const Badge = ({ tom = "neutral", children }: { tom?: keyof typeof V; children: ReactNode }) => (
  <span className={`inline-flex items-center gap-1 border px-2 py-0.5 text-small font-extrabold uppercase tracking-wider ${V[tom]}`}>{children}</span>
);
