import { api } from "../api";
import { BookResult } from "../components/BookResult";
import { useAsync, useTitulo } from "../hooks";

export default function Sugestoes() {
  useTitulo("Sugestões");
  const { data, error, loading, recarregar } = useAsync((s) => api.sugestoes(s), []);
  return (
    <>
      <header className="mb-6"><p className="rotulo mb-2"><span className="text-fg">04</span> · Sugestões</p><h1>Para ler em seguida</h1><p className="mt-2 max-w-prose text-muted">Baseadas nos gêneros e autores que você mais lê. Livros que já estão na estante ficam de fora.</p></header>
      {loading && !data && <p role="status">Procurando sugestões…</p>}
      {error && <p role="alert">Não foi possível carregar as sugestões. <button className="font-semibold underline" onClick={recarregar}>Tentar de novo</button></p>}
      {data && (data.length ? <ul className="grid gap-4 lg:grid-cols-2">{data.map((l) => <BookResult key={l.openLibraryId} livro={l} />)}</ul> : <p className="border-4 border-dashed p-8">Ainda não há sugestões. Marque alguns livros como lidos e volte aqui.</p>)}
    </>
  );
}
