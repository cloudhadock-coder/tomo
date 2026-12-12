import { useEffect, useState } from "react";
import type { SearchBook } from "@tomo/shared";
import { api } from "../api";
import { BookResult } from "../components/BookResult";
import { useDebounced, useTitulo } from "../hooks";
import { Field, Icon, Input } from "../ui";

type Estado = { tipo: "ocioso" } | { tipo: "carregando" } | { tipo: "erro"; msg: string } | { tipo: "ok"; itens: SearchBook[] };

export default function Busca() {
  useTitulo("Busca");
  const [q, setQ] = useState("");
  const termo = useDebounced(q.trim(), 300);
  const [st, setSt] = useState<Estado>({ tipo: "ocioso" });

  useEffect(() => {
    if (termo.length < 2) return setSt({ tipo: "ocioso" });
    const c = new AbortController(); // cancela a busca anterior ao digitar mais
    setSt({ tipo: "carregando" });
    api.buscar(termo, c.signal).then(
      (itens) => setSt({ tipo: "ok", itens }),
      (e) => !c.signal.aborted && setSt({ tipo: "erro", msg: e.message }),
    );
    return () => c.abort();
  }, [termo]);

  const resumo = st.tipo === "carregando" ? "Buscando…" : st.tipo === "ok" ? (st.itens.length ? `${st.itens.length} resultados` : "Nenhum resultado") : st.tipo === "erro" ? "Erro na busca" : "";

  return (
    <>
      <header className="mb-6"><p className="rotulo mb-2"><span className="text-fg">03</span> · Busca</p><h1>Encontre um livro</h1></header>
      <div className="grid-12">
        <Field label="Título, autor ou ISBN" dica="Digite ao menos 2 letras; os resultados aparecem enquanto você escreve." className="col-span-4 md:col-span-8">
          <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
        </Field>
      </div>
      <p role="status" aria-live="polite" className="mb-3 mt-6 text-small font-extrabold uppercase tracking-wider">{resumo}</p>
      {st.tipo === "ocioso" && <p className="flex items-center gap-3 border-4 border-dashed p-6 text-muted"><Icon nome="search" />Comece a digitar para buscar na Open Library.</p>}
      {st.tipo === "erro" && <p role="alert" className="flex items-center gap-3 border-4 border-fg bg-primary p-4 text-on-primary"><Icon nome="alert" />{st.msg}</p>}
      {st.tipo === "ok" && !st.itens.length && <p className="border-4 border-dashed p-6">Nada encontrado para “{termo}”. Tente outro título ou o nome do autor.</p>}
      {st.tipo === "ok" && st.itens.length > 0 && <ul className="grid gap-4 lg:grid-cols-2">{st.itens.map((l) => <BookResult key={l.openLibraryId} livro={l} />)}</ul>}
    </>
  );
}
