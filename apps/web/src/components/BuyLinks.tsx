import type { BuyLink } from "@tomo/shared";
import { api } from "../api";
import { useAsync } from "../hooks";
import { Card, Icon } from "../ui";

export const AVISO_AFILIACAO = "Links podem conter afiliação.";

export function ListaLojas({ links, className = "" }: { links: BuyLink[]; className?: string }) {
  return (
    <ul className={`space-y-2 ${className}`}>
      {links.filter((l) => /^https?:\/\//i.test(l.url)).map((l) => (
        <li key={l.url}>
          <a href={l.url} target="_blank" rel="noopener noreferrer sponsored" className="flex min-h-11 items-center justify-between gap-3 border bg-surface px-4 font-extrabold uppercase tracking-wider text-small hover:bg-accent hover:text-on-accent">
            <span>{l.loja}<span className="sr-only"> (abre em nova aba)</span></span>
            <Icon nome="external" />
          </a>
        </li>
      ))}
    </ul>
  );
}

export function BuyLinks({ isbn, titulo }: { isbn: string | null; titulo: string }) {
  const { data, error, loading } = useAsync((s) => api.ondeComprar({ isbn, title: titulo }, s), [isbn, titulo]);
  return (
    <Card titulo="Onde comprar" num="06">
      {loading && !data ? <p role="status">Procurando lojas…</p> : error ? <p role="alert">Não foi possível carregar as lojas agora.</p> : data?.length ? (
        <ListaLojas links={data} />
      ) : <p>Nenhuma loja encontrada para este livro.</p>}
      <p className="mt-4 border-t pt-3 text-small text-muted">{AVISO_AFILIACAO}</p>
    </Card>
  );
}
