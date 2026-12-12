import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BookUpdateSchema, STATUS, type Book, type Status } from "@tomo/shared";
import { api, ApiError } from "../api";
import { ROTULO_STATUS } from "../components/BookResult";
import { BuyLinks } from "../components/BuyLinks";
import { ManualSession } from "../components/ManualSession";
import { ReadingTimer } from "../components/ReadingTimer";
import { ReviewForm } from "../components/ReviewForm";
import { useAsync, useTitulo } from "../hooks";
import { formatData, percentual } from "../lib/format";
import { Badge, Button, buttonClass, Card, Cover, Dialog, Field, Icon, Input, Progress, Select, useToast } from "../ui";

function Progresso({ livro, aoSalvar }: { livro: Book; aoSalvar: () => void }) {
  const aviso = useToast();
  const [status, setStatus] = useState<Status>(livro.status);
  const [pagina, setPagina] = useState(String(livro.paginaAtual));
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const agora = new Date().toISOString();
    let paginaAtual = Number(pagina);
    if (status === "READ" && livro.totalPaginas) paginaAtual = livro.totalPaginas; // terminou: completa a barra
    const r = BookUpdateSchema.safeParse({
      status, paginaAtual,
      // datas acompanham o status; não sobrescreve as que o usuário já tem
      dataInicio: status === "WANT" ? null : livro.dataInicio ?? agora,
      dataFim: status === "READ" ? livro.dataFim ?? agora : null,
    });
    if (!r.success || (livro.totalPaginas && paginaAtual > livro.totalPaginas)) return setErro(`Informe uma página de 0${livro.totalPaginas ? ` a ${livro.totalPaginas}` : ""}.`);
    setErro(null);
    try { await api.atualizarLivro(livro.id, r.data); aviso("ok", "Progresso salvo."); aoSalvar(); } catch (err) { aviso("erro", (err as Error).message); }
  }

  return (
    <Card titulo="Progresso" num="02">
      {livro.totalPaginas ? <Progress valor={livro.paginaAtual} max={livro.totalPaginas} rotulo="Progresso de leitura" className="mb-2" /> : null}
      <p className="mb-4 text-small tabular-nums">
        {livro.totalPaginas ? `Página ${livro.paginaAtual} de ${livro.totalPaginas} (${percentual(livro.paginaAtual, livro.totalPaginas)}%)` : `Página ${livro.paginaAtual}`}
        {livro.dataInicio && ` · Início ${formatData(livro.dataInicio)}`}{livro.dataFim && ` · Fim ${formatData(livro.dataFim)}`}
      </p>
      <form onSubmit={enviar} noValidate className="flex flex-wrap items-start gap-3">
        <Field label="Status" className="w-44"><Select value={status} onChange={(e) => setStatus(e.target.value as Status)}>{STATUS.map((s) => <option key={s} value={s}>{ROTULO_STATUS[s]}</option>)}</Select></Field>
        <Field label="Página atual" erro={erro} className="w-40"><Input inputMode="numeric" value={pagina} onChange={(e) => setPagina(e.target.value)} /></Field>
        <Button type="submit" className="mt-6">Salvar</Button>
      </form>
    </Card>
  );
}

export default function Livro() {
  const { id = "" } = useParams();
  const nav = useNavigate();
  const aviso = useToast();
  const { data: livro, error, loading, recarregar } = useAsync((s) => api.livro(id, s), [id]);
  const { data: det } = useAsync((s) => (livro?.openLibraryId ? api.detalheBusca(livro.openLibraryId, s) : Promise.resolve(null)), [livro?.openLibraryId]);
  const [remover, setRemover] = useState(false);
  useTitulo(livro?.titulo ?? "Livro");

  if (loading && !livro) return <p role="status">Carregando livro…</p>;
  if (error || !livro) {
    const nao = error instanceof ApiError && (error.status === 404 || error.status === 403);
    return (
      <div role="alert" className="max-w-prose">
        <h1 className="mb-3">{nao ? "Livro não encontrado" : "Não foi possível carregar o livro"}</h1>
        <p className="mb-4">{nao ? "Ele pode ter sido removido da sua estante." : error?.message}</p>
        {nao ? <Link to="/biblioteca" className={buttonClass()}>Voltar à biblioteca</Link> : <Button onClick={recarregar}>Tentar de novo</Button>}
      </div>
    );
  }

  async function excluir() {
    try { await api.removerLivro(livro!.id); aviso("ok", "Livro removido."); nav("/biblioteca", { replace: true }); } catch (e) { aviso("erro", (e as Error).message); }
  }

  return (
    <>
      <p className="rotulo mb-4"><Link to="/biblioteca" className="underline underline-offset-4">Biblioteca</Link> / <span className="text-fg">Livro</span></p>
      <header className="grid-12 mb-8 gap-y-4">
        <div className="col-span-4 md:col-span-3"><Cover src={livro.capaUrl} titulo={livro.titulo} className="w-28 md:w-full md:max-w-48" /></div>
        <div className="col-span-4 md:col-span-9">
          <Badge tom={livro.status === "READ" ? "accent" : livro.status === "READING" ? "primary" : "neutral"}>{ROTULO_STATUS[livro.status]}</Badge>
          <h1 className="mt-3 break-words">{livro.titulo}</h1>
          <p className="mt-1 text-muted">{livro.autores.join(", ") || "Autor não informado"}</p>
          {livro.generos.length > 0 && <p className="mt-2 text-small">{livro.generos.slice(0, 5).join(" · ")}</p>}
          <section aria-label="Descrição" className="mt-4 max-w-prose">
            {det === undefined ? null : det?.descricao ? <p className="whitespace-pre-line">{det.descricao}</p> : <p className="text-muted">Sem descrição disponível.</p>}
          </section>
        </div>
      </header>

      <div className="grid-12 gap-y-6">
        <div className="col-span-4 space-y-6 md:col-span-12 lg:col-span-7">
          <Progresso key={livro.id + livro.atualizadoEm} livro={livro} aoSalvar={recarregar} />
          <ReadingTimer livro={livro} aoSalvar={recarregar} />
          <ManualSession livro={livro} aoSalvar={recarregar} />
        </div>
        <div className="col-span-4 space-y-6 md:col-span-12 lg:col-span-5">
          <ReviewForm key={livro.id + (livro.review?.atualizadoEm ?? "nova")} livro={livro} aoSalvar={recarregar} />
          <BuyLinks isbn={livro.isbn} titulo={livro.titulo} />
          <Button variante="secondary" onClick={() => setRemover(true)}><Icon nome="trash" /> Remover da estante</Button>
        </div>
      </div>

      <Dialog aberto={remover} onFechar={() => setRemover(false)} titulo="Remover este livro?">
        <p className="mb-6">“{livro.titulo}” será removido da estante junto com a resenha e as sessões de leitura. Isso não pode ser desfeito.</p>
        <div className="flex justify-end gap-3"><Button variante="secondary" onClick={() => setRemover(false)}>Cancelar</Button><Button onClick={excluir}><Icon nome="trash" /> Remover</Button></div>
      </Dialog>
    </>
  );
}
