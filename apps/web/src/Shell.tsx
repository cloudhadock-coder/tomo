import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./auth";
import { Sininho } from "./components/Sininho";
import { Tutorial } from "./components/Tutorial";
import { UserBadge } from "./components/UserBadge";
import { Icon, Logo, useToast, type IconName } from "./ui";

const ITENS: { to: string; rotulo: string; icone: IconName }[] = [
  { to: "/painel", rotulo: "Painel", icone: "chart" },
  { to: "/biblioteca", rotulo: "Biblioteca", icone: "shelf" },
  { to: "/busca", rotulo: "Busca", icone: "search" },
  { to: "/sugestoes", rotulo: "Sugestões", icone: "spark" },
  { to: "/perfil", rotulo: "Perfil", icone: "user" },
];

export type ShellCtx = { abrirTutorial: () => void };

/** Moldura autenticada: navegação inferior no mobile, lateral a partir de md; mesmo <nav>, só muda o CSS. */
export function Shell() {
  const { perfil, erroPerfil, recarregarPerfil, atualizarPerfil } = useAuth();
  const aviso = useToast();
  const [tutorial, setTutorial] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => { if (perfil && !perfil.tutorialVisto) setTutorial(true); }, [perfil?.tutorialVisto]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { document.getElementById("conteudo")?.focus({ preventScroll: false }); window.scrollTo(0, 0); }, [pathname]);

  const fechar = () => {
    setTutorial(false);
    if (perfil && !perfil.tutorialVisto) atualizarPerfil({ tutorialVisto: true }).catch(() => aviso("erro", "Não foi possível salvar que você viu o tutorial."));
  };

  return (
    <>
      <a href="#conteudo" className="sr-only z-50 bg-accent p-3 font-extrabold text-on-accent focus:not-sr-only focus:fixed focus:left-2 focus:top-2">Pular para o conteúdo</a>
      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-40 flex border-t-4 bg-bg md:inset-y-0 md:right-auto md:w-60 md:flex-col md:border-r md:border-t-0 md:px-4 md:py-6">
        <Logo className="mb-8 hidden h-10 self-start text-fg md:block" />
        {/* shortcut: no celular o rótulo do menu tem teto em 3vw e não acompanha a fonte grande; rever se o menu ganhar mais espaço */}
        {ITENS.map((i, n) => (
          <NavLink
            key={i.to} to={i.to}
            className={({ isActive }) => `flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 border-t-8 text-[min(0.6875rem,3vw)] font-extrabold uppercase md:tracking-wider md:min-h-12 md:flex-none md:flex-row md:justify-start md:gap-3 md:border-l-8 md:border-t-0 md:px-3 md:text-small ${isActive ? "border-primary bg-surface" : "border-transparent text-muted hover:text-fg"}`}
          >
            <span className="hidden text-muted md:inline" aria-hidden="true">0{n + 1}</span>
            <Icon nome={i.icone} />
            {i.rotulo}
          </NavLink>
        ))}
        <div className="mt-auto hidden space-y-1 pt-6 md:block">
          <button type="button" onClick={() => setTutorial(true)} className="flex min-h-11 items-center gap-2 text-small font-semibold underline underline-offset-4"><Icon nome="help" /> Tutorial</button>
          <NavLink to="/privacidade" className="flex min-h-11 items-center text-small font-semibold underline underline-offset-4">Privacidade</NavLink>
        </div>
      </nav>
      <div className="md:pl-60">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 md:px-10">
          <Logo className="h-8 text-fg md:hidden" />
          <div className="ml-auto flex min-w-0 max-w-full items-center justify-end gap-2">
            <UserBadge />
            <Sininho />
            <button type="button" onClick={() => setTutorial(true)} className="grid min-h-11 min-w-11 shrink-0 place-items-center md:hidden" aria-label="Abrir tutorial"><Icon nome="help" /></button>
          </div>
        </header>
        <main id="conteudo" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-28 pt-8 outline-none md:px-10 md:pb-16">
          {erroPerfil && (
            <p role="alert" className="mb-6 border-4 border-fg p-4 font-semibold">
              Não foi possível carregar seu perfil. {erroPerfil} <button type="button" className="min-h-11 font-extrabold underline underline-offset-4" onClick={recarregarPerfil}>Tentar de novo</button>
            </p>
          )}
          <Outlet context={{ abrirTutorial: () => setTutorial(true) } satisfies ShellCtx} />
        </main>
      </div>
      <Tutorial aberto={tutorial} onFechar={fechar} />
    </>
  );
}
