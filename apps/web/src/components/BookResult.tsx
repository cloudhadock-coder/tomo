import { useState } from "react";
import { Link } from "react-router-dom";
import type { SearchBook, Status } from "@tomo/shared";
import { api } from "../api";
import { livroDaBusca } from "../lib/books";
import { Badge, Button, Cover, Icon, Select, useToast } from "../ui";

export const ROTULO_STATUS: Record<Status, string> = { WANT: "Quero ler", READING: "Lendo", READ: "Lido" };

/** Resultado de busca/sugestão com ação de adicionar à estante. */
export function BookResult({ livro }: { livro: SearchBook }) {
  const aviso = useToast();
  const [status, setStatus] = useState<Status>("WANT");
  const [enviando, setEnviando] = useState(false);
  const [idNaEstante, setId] = useState<string | null>(null);

  async function adicionar() {
    setEnviando(true);
    try {
      const b = await api.criarLivro(livroDaBusca(livro, status));
      setId(b.id);
      aviso("ok", `“${livro.titulo}” entrou em ${ROTULO_STATUS[status]}.`);
    } catch (e) {
      aviso("erro", (e as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <li className="glass flex min-w-0 gap-4 p-4">
      <Cover src={livro.capaUrl} titulo={livro.titulo} className="w-20 self-start" />
      <div className="min-w-0 flex-1">
        <h3 className="break-words">{livro.titulo}</h3>
        <p className="text-small text-muted">{livro.autores.join(", ") || "Autor não informado"}{livro.paginas ? ` · ${livro.paginas} páginas` : ""}</p>
        {idNaEstante ? (
          <p className="mt-3 flex flex-wrap items-center gap-3">
            <Badge tom="accent"><Icon nome="check" className="h-4 w-4" /> Na estante</Badge>
            <Link to={`/livro/${idNaEstante}`} className="text-small font-semibold text-link underline underline-offset-4">Abrir livro</Link>
          </p>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor={`st-${livro.openLibraryId}`}>Status de {livro.titulo}</label>
            <Select id={`st-${livro.openLibraryId}`} value={status} onChange={(e) => setStatus(e.target.value as Status)} className="!w-auto">
              {(Object.keys(ROTULO_STATUS) as Status[]).map((s) => <option key={s} value={s}>{ROTULO_STATUS[s]}</option>)}
            </Select>
            <Button onClick={adicionar} disabled={enviando}><Icon nome="plus" />{enviando ? "Adicionando…" : "Adicionar"}</Button>
          </div>
        )}
      </div>
    </li>
  );
}
