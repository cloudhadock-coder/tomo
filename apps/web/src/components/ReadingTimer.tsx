import { useState } from "react";
import { Link } from "react-router-dom";
import type { Book } from "@tomo/shared";
import { api } from "../api";
import { formatClock, formatMinutos } from "../lib/format";
import { decorrido, iniciar, paraSessao, pausar, retomar, salvarTimer, useAgora, useTimerState } from "../lib/timer";
import { Button, Card, Field, Icon, Input, useToast } from "../ui";

export function ReadingTimer({ livro, aoSalvar }: { livro: Book; aoSalvar: () => void }) {
  const aviso = useToast();
  const t = useTimerState();
  const meu = t?.bookId === livro.id ? t : null;
  const agora = useAgora(!!meu && meu.retomadoEm !== null);
  const [paginas, setPaginas] = useState("");
  const [enviando, setEnviando] = useState(false);
  const ms = meu ? decorrido(meu, agora) : 0;
  const rodando = !!meu && meu.retomadoEm !== null;
  // Anuncia só ao mudar de estado e a cada minuto completo; falar a cada segundo tornaria o leitor de tela inutilizável.
  const anuncio = !meu ? "Cronômetro parado." : `${rodando ? "Cronômetro em andamento" : "Cronômetro pausado"}: ${formatMinutos(Math.floor(ms / 60000))} de leitura.`;

  async function parar() {
    if (!meu) return;
    const fim = Date.now();
    const n = paginas.trim() === "" ? undefined : Number(paginas);
    if (n !== undefined && (!Number.isInteger(n) || n < 0)) return aviso("erro", "Páginas lidas deve ser um número inteiro, 0 ou mais.");
    setEnviando(true);
    try {
      const s = paraSessao(meu, fim);
      await api.registrarSessao(livro.id, { ...s, ...(n === undefined ? {} : { paginas: n }) });
      salvarTimer(null);
      setPaginas("");
      aviso("ok", `Sessão de ${formatMinutos(s.minutos)} registrada.`);
      aoSalvar();
    } catch (e) {
      aviso("erro", `${(e as Error).message} O cronômetro continua guardado; tente parar de novo.`);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Card titulo="Cronômetro de leitura" num="04">
      <p role="timer" aria-live="off" className="text-display tabular-nums">{formatClock(ms)}</p>
      <p role="status" className="sr-only">{anuncio}</p>
      {t && !meu ? (
        <p className="mt-3">Há uma sessão em andamento em <Link className="font-semibold text-link underline underline-offset-4" to={`/livro/${t.bookId}`}>{t.titulo}</Link>. Pare-a antes de iniciar outra.</p>
      ) : (
        <div className="mt-4 flex flex-wrap items-end gap-3">
          {!meu && <Button onClick={() => salvarTimer(iniciar(livro.id, livro.titulo, Date.now()))}><Icon nome="play" /> Iniciar</Button>}
          {meu && <Button variante="secondary" onClick={() => salvarTimer(rodando ? pausar(meu, Date.now()) : retomar(meu, Date.now()))}><Icon nome={rodando ? "pause" : "play"} />{rodando ? "Pausar" : "Retomar"}</Button>}
          {meu && (
            <>
              <Field label="Páginas lidas (opcional)" className="w-44"><Input inputMode="numeric" value={paginas} onChange={(e) => setPaginas(e.target.value)} /></Field>
              <Button variante="accent" onClick={parar} disabled={enviando}><Icon nome="stop" />{enviando ? "Salvando…" : "Parar e salvar"}</Button>
            </>
          )}
        </div>
      )}
    </Card>
  );
}
