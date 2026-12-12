import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Logo } from "../ui";

/** Moldura das telas sem login (landing, privacidade, 404). */
export function Publico({ children }: { children: ReactNode }) {
  return (
    <>
      <a href="#conteudo" className="sr-only z-50 bg-accent p-3 font-extrabold text-on-accent focus:not-sr-only focus:fixed focus:left-2 focus:top-2">Pular para o conteúdo</a>
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 md:px-10">
        <Link to="/" aria-label="Tomo, página inicial"><Logo className="h-9 text-fg" /></Link>
        <Link to="/privacidade" className="flex min-h-11 items-center text-small font-semibold underline underline-offset-4">Privacidade</Link>
      </header>
      <main id="conteudo" className="mx-auto max-w-6xl px-4 pb-16 md:px-10">{children}</main>
    </>
  );
}
