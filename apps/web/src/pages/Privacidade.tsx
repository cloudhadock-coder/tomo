import { Publico } from "../components/Publico";
import { api } from "../api";
import { formatData } from "../lib/format";
import { useAsync, useTitulo } from "../hooks";

export default function Privacidade() {
  useTitulo("Política de Privacidade");
  const { data, error, loading, recarregar } = useAsync((s) => api.politica(s), []);
  return (
    <Publico>
      <article className="grid-12 pt-6">
        <h1 className="col-span-4 mb-2 md:col-span-12">Política de Privacidade</h1>
        {data && <p className="rotulo col-span-4 mb-6 md:col-span-12">Versão {data.versao} · atualizada em {formatData(data.atualizadaEm)}</p>}
        <div className="col-span-4 md:col-span-9 md:col-start-1">
          {loading && !data && <p role="status">Carregando…</p>}
          {error && <p role="alert">Não foi possível carregar a política. <button className="underline" onClick={recarregar}>Tentar de novo</button></p>}
          {/* Texto simples do servidor: React escapa tudo; quebras de linha preservadas. */}
          {data && <div className="max-w-prose whitespace-pre-line leading-7">{data.texto}</div>}
        </div>
      </article>
    </Publico>
  );
}
