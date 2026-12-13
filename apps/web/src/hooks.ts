import { useEffect, useState } from "react";
import { useAuth } from "./auth";

/** Nome e foto do usuário, do contexto de autenticação (sem nova requisição). */
export function useProfile() {
  const { perfil, erroPerfil, foto } = useAuth();
  return { nome: perfil?.nome?.trim() || null, foto, carregando: !perfil && !erroPerfil };
}

/** Carrega dados com cancelamento ao trocar `deps`/desmontar. Mantém o dado anterior durante o recarregamento. */
export function useAsync<T>(fn: (signal: AbortSignal) => Promise<T>, deps: unknown[]) {
  const [st, set] = useState<{ data?: T; error?: Error; loading: boolean }>({ loading: true });
  const [n, setN] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    set((s) => ({ data: s.data, loading: true }));
    fn(c.signal).then(
      (data) => !c.signal.aborted && set({ data, loading: false }),
      (error) => !c.signal.aborted && set({ error, loading: false }),
    );
    return () => c.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n]);
  return { ...st, recarregar: () => setN((x) => x + 1) };
}

export function useTitulo(t: string) {
  useEffect(() => { document.title = `${t} · Tomo`; }, [t]);
}

/** Valor atrasado em `ms` (debounce). */
export function useDebounced<T>(valor: T, ms: number) {
  const [v, set] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => set(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return v;
}
