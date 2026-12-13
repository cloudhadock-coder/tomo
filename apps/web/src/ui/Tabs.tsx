import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";

/** Abas com teclado completo (setas, Home, End) e foco móvel; `children` é o painel da aba ativa. */
export function Tabs<T extends string>({ itens, valor, onChange, rotulo, children }: { itens: { id: T; rotulo: string }[]; valor: T; onChange: (v: T) => void; rotulo: string; children: ReactNode }) {
  const base = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const tecla = (e: KeyboardEvent, i: number) => {
    const n = itens.length;
    const j = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (j < 0) return;
    e.preventDefault();
    onChange(itens[j].id);
    refs.current[j]?.focus();
  };
  return (
    <div>
      <div role="tablist" aria-label={rotulo} className="flex flex-wrap border-b">
        {itens.map((t, i) => (
          <button
            key={t.id} ref={(el) => { refs.current[i] = el; }} role="tab" type="button" id={`${base}-t-${t.id}`} aria-selected={t.id === valor} aria-controls={`${base}-p`}
            tabIndex={t.id === valor ? 0 : -1} onClick={() => onChange(t.id)} onKeyDown={(e) => tecla(e, i)}
            className={`min-h-11 flex-1 border-b-8 px-3 text-small font-extrabold uppercase tracking-wider md:flex-none md:px-4 ${t.id === valor ? "border-primary bg-surface text-fg" : "border-transparent text-muted hover:text-fg"}`}
          >
            {t.rotulo}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${base}-p`} aria-labelledby={`${base}-t-${valor}`} className="pt-5">{children}</div>
    </div>
  );
}
