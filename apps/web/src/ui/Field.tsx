import { createContext, useContext, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

const Ctx = createContext<{ id: string; descr?: string; invalido: boolean } | null>(null);

/** Rótulo + dica + erro ligados ao controle por id/aria-describedby; Input, Select e Textarea leem o contexto. */
export function Field({ label, dica, erro, children, className = "" }: { label: ReactNode; dica?: ReactNode; erro?: string | null; children: ReactNode; className?: string }) {
  const id = useId();
  const descr = [dica && `${id}-d`, erro && `${id}-e`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-small font-extrabold uppercase tracking-wider">{label}</label>
      <Ctx.Provider value={{ id, descr, invalido: !!erro }}>{children}</Ctx.Provider>
      {dica && <p id={`${id}-d`} className="mt-1 text-small text-muted">{dica}</p>}
      {erro && <p id={`${id}-e`} role="alert" className="mt-1 text-small font-semibold">{erro}</p>}
    </div>
  );
}

const CONTROLE = "block min-h-11 w-full border bg-surface px-3 py-2 text-body text-fg placeholder:text-muted aria-[invalid=true]:border-4 aria-[invalid=true]:border-primary";
const useCampo = () => {
  const c = useContext(Ctx);
  return { id: c?.id, "aria-describedby": c?.descr, "aria-invalid": c?.invalido || undefined };
};

export const Input = ({ className = "", ...p }: InputHTMLAttributes<HTMLInputElement>) => <input className={`${CONTROLE} ${className}`} {...useCampo()} {...p} />;
export const Textarea = ({ className = "", ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea className={`${CONTROLE} ${className}`} {...useCampo()} {...p} />;
export const Select = ({ className = "", ...p }: SelectHTMLAttributes<HTMLSelectElement>) => <select className={`${CONTROLE} ${className}`} {...useCampo()} {...p} />;
