import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { Icon } from "./Icon";

type T = { id: number; tipo: "ok" | "erro"; texto: string };
const Ctx = createContext<(tipo: T["tipo"], texto: string) => void>(() => {});
export const useToast = () => useContext(Ctx);

/** Sucesso e erro se distinguem por ícone, rótulo e forma (borda grossa e bloco cheio), não por cor extra. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [itens, set] = useState<T[]>([]);
  const mostrar = useCallback((tipo: T["tipo"], texto: string) => {
    const id = Date.now() + Math.random();
    set((l) => [...l, { id, tipo, texto }]);
    setTimeout(() => set((l) => l.filter((x) => x.id !== id)), 6000);
  }, []);
  return (
    <Ctx.Provider value={mostrar}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6 md:items-end md:pr-6">
        {itens.map((t) => (
          <div key={t.id} role={t.tipo === "erro" ? "alert" : "status"} className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 border-fg p-3 shadow-block-lg ${t.tipo === "erro" ? "border-4 bg-primary text-on-primary" : "border bg-accent text-on-accent"}`}>
            <Icon nome={t.tipo === "erro" ? "alert" : "check"} />
            <p className="flex-1 text-small font-semibold"><span className="uppercase tracking-wider">{t.tipo === "erro" ? "Erro: " : "Pronto: "}</span>{t.texto}</p>
            <button type="button" aria-label="Fechar aviso" onClick={() => set((l) => l.filter((x) => x.id !== t.id))} className="-m-2 grid min-h-11 min-w-11 place-items-center"><Icon nome="x" /></button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
