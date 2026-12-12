import { useEffect, useId, useRef, type ReactNode } from "react";

/** <dialog> nativo: foco preso, Esc e inerte ao fundo vêm do navegador. */
export function Dialog({ aberto, onFechar, titulo, children }: { aberto: boolean; onFechar: () => void; titulo: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const tid = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);
  return (
    <dialog ref={ref} aria-labelledby={tid} onClose={() => aberto && onFechar()} className="m-auto w-[calc(100%-2rem)] max-w-lg border-4 border-fg bg-bg p-0 text-fg shadow-block-lg">
      {aberto && (
        <div className="p-6">
          <h2 id={tid} className="mb-4 text-h2">{titulo}</h2>
          {children}
        </div>
      )}
    </dialog>
  );
}
