import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { UserBadge } from "../components/UserBadge";
import { useAsync, useProfile, useTitulo } from "../hooks";
import { formatClock, formatHoras, MESES } from "../lib/format";
import { decorrido, useAgora, useTimerState } from "../lib/timer";
import { BarChart, buttonClass, Card, Icon, Progress, Stat, Tabs } from "../ui";

const METRICAS = [
  { id: "livros", rotulo: "Livros" },
  { id: "paginas", rotulo: "Páginas" },
  { id: "horas", rotulo: "Horas" },
] as const;

function EmAndamento() {
  const t = useTimerState();
  const agora = useAgora(!!t && t.retomadoEm !== null);
  if (!t) return null;
  return (
    <section aria-label="Sessão em andamento" className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-4 border-fg bg-accent p-4 text-on-accent shadow-block-lg">
      <Icon nome="clock" className="h-8 w-8" />
      <div className="min-w-0 flex-1">
        <p className="rotulo !text-on-accent">Sessão em andamento{t.retomadoEm === null ? " (pausada)" : ""}</p>
        <p className="break-words font-extrabold">{t.titulo}</p>
      </div>
      <p className="text-h2 tabular-nums">{formatClock(decorrido(t, agora))}</p>
      <Link to={`/livro/${t.bookId}`} className={buttonClass("secondary")}>Abrir livro</Link>
    </section>
  );
}

export default function Painel() {
  useTitulo("Painel");
  const { nome } = useProfile();
  const { data, error, loading, recarregar } = useAsync((s) => api.estatisticas(undefined, s), []);
  const [metrica, setMetrica] = useState<(typeof METRICAS)[number]["id"]>("livros");

  return (
    <>
      <header className="mb-8 flex flex-wrap items-center gap-4">
        <UserBadge grande semNome />
        <div className="min-w-0">
          <p className="rotulo mb-2"><span className="text-fg">01</span> · Painel{data ? ` ${data.ano}` : ""}</p>
          <h1 className="break-words">Olá, {nome ?? "leitor"}.</h1>
        </div>
      </header>
      <EmAndamento />
      {loading && !data && <p role="status">Carregando seu painel…</p>}
      {error && <p role="alert">Não foi possível carregar o painel. <button className="font-semibold underline" onClick={recarregar}>Tentar de novo</button></p>}
      {data && (
        <div className="grid-12 gap-y-6">
          <div className="col-span-4 md:col-span-4"><Stat num="02" rotulo="Livros lidos" valor={data.livrosLidos} /></div>
          <div className="col-span-4 md:col-span-4"><Stat num="03" rotulo="Páginas" valor={data.paginasLidas.toLocaleString("pt-BR")} /></div>
          <div className="col-span-4 md:col-span-4"><Stat num="04" rotulo="Tempo de leitura" valor={formatHoras(data.horasLidas)} /></div>

          <Card titulo="Meta anual" num="05" className="col-span-4 md:col-span-12 lg:col-span-5">
            {data.metaAnual > 0 ? (
              <>
                <p className="mb-3 text-h2 tabular-nums">{data.livrosLidos} <span className="text-muted">de {data.metaAnual}</span></p>
                <Progress valor={data.livrosLidos} max={data.metaAnual} rotulo="Progresso da meta anual de livros" />
                <p className="mt-3 text-small text-muted">{data.livrosLidos >= data.metaAnual ? "Meta cumprida." : `Faltam ${data.metaAnual - data.livrosLidos} livros para a meta.`}</p>
              </>
            ) : (
              <p>Você ainda não definiu uma meta. <Link to="/perfil" className="font-semibold text-link underline underline-offset-4">Definir no perfil</Link></p>
            )}
          </Card>

          <Card titulo="Por mês" num="06" className="col-span-4 md:col-span-12 lg:col-span-7">
            <Tabs itens={[...METRICAS]} valor={metrica} onChange={setMetrica} rotulo="Métrica do gráfico">
              <BarChart
                titulo={`${METRICAS.find((m) => m.id === metrica)!.rotulo} por mês`}
                dados={data.porMes.map((m) => ({ rotulo: MESES[m.mes - 1], valor: m[metrica] }))}
              />
            </Tabs>
          </Card>
        </div>
      )}
    </>
  );
}
