import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Profile, User } from "@tomo/shared";
import { api, aoSessaoExpirar, ApiError } from "./api";
import { salvarTema } from "./prefs";
import { salvarTimer } from "./lib/timer";
import { apagarFotos, gravarFoto, lerFoto, removerFoto } from "./lib/foto";

type Auth = {
  carregando: boolean;
  user: User | null;
  perfil: Profile | null;
  /** Falha ao carregar o perfil (mensagem para a tela); null quando não houve. */
  erroPerfil: string | null;
  recarregarPerfil: () => Promise<void>;
  /** data: URL guardada só nesta sessão do navegador. */
  foto: string | null;
  /** null remove. Lança se o armazenamento recusar. */
  definirFoto: (dataUrl: string | null) => void;
  entrar: (u: User) => Promise<void>;
  sair: () => Promise<void>;
  /** Limpa o estado local sem chamar a API (conta já excluída). */
  limpar: () => void;
  atualizarPerfil: (p: Parameters<typeof api.atualizarPerfil>[0]) => Promise<void>;
};
const Ctx = createContext<Auth | null>(null);
export const useAuth = () => { const c = useContext(Ctx); if (!c) throw new Error("useAuth fora do AuthProvider"); return c; };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [carregando, setCarregando] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [perfil, setPerfil] = useState<Profile | null>(null);

  const [erroPerfil, setErroPerfil] = useState<string | null>(null);

  // não lança: a falha vira estado, visível na moldura com "Tentar de novo"
  const carregarPerfil = useCallback(async () => {
    setErroPerfil(null);
    try {
      const p = await api.perfil();
      setPerfil(p);
      salvarTema(p.tema); // o perfil manda: mantém o aparelho alinhado
    } catch (e) {
      setErroPerfil((e as Error).message);
    }
  }, []);
  const limpar = useCallback(() => { setUser(null); setPerfil(null); salvarTimer(null); apagarFotos(); }, []);

  useEffect(() => {
    aoSessaoExpirar(limpar);
    api.eu().then((u) => { setUser(u); return carregarPerfil(); }).catch((e) => { if (e instanceof ApiError && e.status === 401) apagarFotos(); else console.error(e); }).finally(() => setCarregando(false));
    return () => aoSessaoExpirar(undefined);
  }, [carregarPerfil, limpar]);

  const entrar = useCallback(async (u: User) => { setUser(u); await carregarPerfil(); }, [carregarPerfil]);
  const sair = useCallback(async () => { try { await api.sair(); } finally { limpar(); } }, [limpar]);
  const atualizarPerfil = useCallback(async (p: Parameters<typeof api.atualizarPerfil>[0]) => {
    const novo = await api.atualizarPerfil(p);
    setPerfil(novo);
    if (p.tema) salvarTema(novo.tema);
  }, []);

  const [, setVersaoFoto] = useState(0); // a foto é lida do sessionStorage a cada render
  const foto = user ? lerFoto(user.id) : null;
  const definirFoto = useCallback((dataUrl: string | null) => {
    if (!user) return;
    if (dataUrl) gravarFoto(user.id, dataUrl); else removerFoto(user.id);
    setVersaoFoto((n) => n + 1);
  }, [user]);

  return <Ctx.Provider value={{ carregando, user, perfil, erroPerfil, recarregarPerfil: carregarPerfil, foto, definirFoto, entrar, sair, limpar, atualizarPerfil }}>{children}</Ctx.Provider>;
}
