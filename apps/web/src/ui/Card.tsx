import type { ReactNode } from "react";

/** Bloco de vidro com filete superior grosso e numeração opcional. */
export function Card({ titulo, num, className = "", children }: { titulo?: ReactNode; num?: string; className?: string; children: ReactNode }) {
  return (
    <section className={`glass border-t-8 p-5 ${className}`}>
      {titulo && (
        <h2 className="mb-4 flex items-baseline gap-3 text-h3">
          {num && <span className="rotulo text-fg">{num}</span>}
          {titulo}
        </h2>
      )}
      {children}
    </section>
  );
}
