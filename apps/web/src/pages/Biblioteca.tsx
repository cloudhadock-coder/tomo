import { useState } from "react";
import { Link } from "react-router-dom";
import type { Book, Status } from "@tomo/shared";
import { api } from "../api";
import { ROTULO_STATUS } from "../components/BookResult";
import { UserBadge } from "../components/UserBadge";
import { useAsync, useTitulo } from "../hooks";
import { formatData, percentual } from "../lib/format";
import { buttonClass, Cover, Icon, Progress, Tabs } from "../ui";

const ABAS = [
  { id: "WANT", rotulo: ROTULO_STATUS.WANT },
  { id: "READING", rotulo: ROTULO_STATUS.READING },
  { id: "READ", rotulo: ROTULO_STATUS.READ },
] as const;

function Item({ l }: { l: Book }) {
  return (
    <li className="glass flex min-w-0 gap-4 p-4">
      <Cover src={l.capaUrl} titulo={l.titulo} className="w-20 self-start" />
      <div className="min-w-0 flex-1">
        <h2 className="text-h3 break-words"><Link to={`/livro/${l.id}`} className="underline-offset-4 hover:underline">{l.titulo}</Link></h2>
        <p className="text-small text-muted">{l.autores.join(", ") || "Autor não informado"}</p>
        {l.totalPaginas ? (
          <div className="mt-3 max-w-md">
            <Progress valor={l.paginaAtual} max={l.totalPaginas} rotulo={`Progresso de ${l.titulo}`} />
            <p className="mt-1 text-small tabular-nums">Página {l.paginaAtual} de {l.totalPaginas} ({percentual(l.paginaAtual, l.totalPaginas)}%)</p>
          </div>
        ) : l.status !== "WANT" ? <p className="mt-2 text-small">Página {l.paginaAtual}</p> : null}
        <p className="mt-2 text-small text-muted">
          {l.dataInicio && <>Início: {formatData(l.dataInicio)}</>}{l.dataInicio && l.dataFim && " · "}{l.dataFim && <>Fim: {formatData(l.dataFim)}</>}
          {l.review && <span className="ml-2 font-bold text-fg">Nota {l.review.nota}/5</span>}
        </p>
      </div>
    </li>
  );
}

// shortcut: até 100 livros por aba (limite da API por página); paginar com offset se a estante passar disso.
export default function Biblioteca() {
  useTitulo("Biblioteca");
  const [aba, setAba] = useState<Status>("READING");
  const { data, error, loading, recarregar } = useAsync((s) => api.livros({ status: aba, limit: 100 }, s), [aba]);
  return (
    <>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0"><p className="rotulo mb-2"><span className="text-fg">02</span> · Biblioteca</p><h1>Sua estante</h1><UserBadge className="mt-3" /></div>
        <Link to="/busca" className={buttonClass("primary")}><Icon nome="plus" /> Adicionar livro</Link>
      </header>
      <Tabs itens={[...ABAS]} valor={aba} onChange={setAba} rotulo="Status dos livros">
        {loading && !data && <p role="status">Carregando…</p>}
        {error && <p role="alert">Não foi possível carregar a estante. <button className="font-semibold underline" onClick={recarregar}>Tentar de novo</button></p>}
        {data && (data.itens.length ? (
          <ul className="grid gap-4 lg:grid-cols-2">{data.itens.map((l) => <Item key={l.id} l={l} />)}</ul>
        ) : (
          <p className="border-4 border-dashed p-8">Nada em “{ROTULO_STATUS[aba]}” ainda. <Link to="/busca" className="font-semibold text-link underline underline-offset-4">Procure um livro</Link> para começar.</p>
        ))}
      </Tabs>
    </>
  );
}
