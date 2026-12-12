import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import { useAsync } from "../hooks";
import { contarNaoLidas } from "../lib/promocoes";
import { Badge, Button, Cover, Dialog, Icon } from "../ui";
import { ListaLojas } from "./BuyLinks";

const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function Sininho() {
  const { perfil } = useAuth();
  // recarrega quando os interesses mudam
  const { data, error, loading, recarregar } = useAsync((s) => api.promocoes(s), [perfil?.interessesGeneros.join(), perfil?.interessesAutores.join()]);
  const [aberto, setAberto] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [falha, setFalha] = useState<string | null>(null);
  const n = data ? contarNaoLidas(data) : 0;
  const fechar = () => { setAberto(false); setFalha(null); };

  async function marcar(acao: () => Promise<void>) {
    setOcupado(true); setFalha(null);
    try { await acao(); recarregar(); } catch (e) { setFalha((e as Error).message); } finally { setOcupado(false); }
  }

  return (
    <>
      <button
        type="button" aria-haspopup="dialog" aria-label={data ? `Promoções: ${n} ${n === 1 ? "não lida" : "não lidas"}` : "Promoções"}
        onClick={() => { setAberto(true); recarregar(); }}
        className="relative grid min-h-11 min-w-11 shrink-0 place-items-center"
      >
        <Icon nome="bell" className="h-6 w-6" />
        {n > 0 && <span aria-hidden="true" className="absolute right-0 top-0 min-w-5 border bg-primary px-1 text-center text-small font-extrabold tabular-nums text-on-primary">{n > 99 ? "99+" : n}</span>}
      </button>
      <Dialog aberto={aberto} onFechar={fechar} titulo="Promoções">
        {loading && !data && <p role="status">Carregando promoções…</p>}
        {error && <p role="alert">Não foi possível carregar as promoções. <button type="button" className="min-h-11 font-semibold underline" onClick={recarregar}>Tentar de novo</button></p>}
        {data && !data.length && (
          <p className="border-4 border-dashed p-4">Nenhuma promoção para os seus interesses agora. <Link to="/perfil" onClick={fechar} className="font-semibold text-link underline underline-offset-4">Definir interesses no Perfil</Link></p>
        )}
        {data && data.length > 0 && (
          <>
            {n > 0 && <Button variante="secondary" disabled={ocupado} onClick={() => marcar(api.marcarTodasLidas)} className="mb-4"><Icon nome="check" /> Marcar todas como lidas</Button>}
            <ul className="space-y-4">
              {data.map((p) => (
                <li key={p.id} className="border bg-surface p-3">
                  <div className="flex flex-wrap gap-3">
                    <Cover src={p.capaUrl} titulo={p.titulo} className="w-16 shrink-0 self-start" />
                    <div className="min-w-0 flex-1 basis-40 break-words">
                      <Badge tom={p.lida ? "neutral" : "accent"}>{p.lida ? "Lida" : "Nova"}</Badge>
                      <h3 className="mt-1">{p.titulo}</h3>
                      <p className="text-small text-muted">{p.autor}</p>
                      <p className="mt-1 text-small">{p.descricao}</p>
                      {p.precoPromocional !== null && <p className="mt-1 font-extrabold">{reais(p.precoPromocional)}</p>}
                    </div>
                  </div>
                  <ListaLojas links={p.links} className="mt-3" />
                  {!p.lida && <Button variante="ghost" disabled={ocupado} onClick={() => marcar(() => api.marcarLida(p.id))} className="mt-2" aria-label={`Marcar como lida: ${p.titulo}`}>Marcar como lida</Button>}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-small text-muted">Links podem conter afiliação.</p>
          </>
        )}
        {falha && <p role="alert" className="mt-3 text-small font-semibold">{falha}</p>}
        <div className="mt-4 flex justify-end"><Button variante="secondary" onClick={fechar}>Fechar</Button></div>
      </Dialog>
    </>
  );
}
