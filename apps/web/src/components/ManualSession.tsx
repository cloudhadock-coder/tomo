import { useState, type FormEvent } from "react";
import { SessionCreateSchema, type Book } from "@tomo/shared";
import { api } from "../api";
import { formatMinutos } from "../lib/format";
import { Button, Card, Field, Icon, Input, useToast } from "../ui";

/** shortcut: o registro manual termina agora (fim = agora, início = agora − minutos); aceitar data/hora passadas quando houver pedido. */
export function ManualSession({ livro, aoSalvar }: { livro: Book; aoSalvar: () => void }) {
  const aviso = useToast();
  const [minutos, setMinutos] = useState("");
  const [paginas, setPaginas] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const fim = new Date();
    const min = Number(minutos);
    const r = SessionCreateSchema.safeParse({
      inicio: new Date(fim.getTime() - min * 60000).toISOString(), fim: fim.toISOString(), minutos: min,
      ...(paginas.trim() === "" ? {} : { paginas: Number(paginas) }),
    });
    if (!r.success) return setErro("Informe minutos de 1 a 1440 e, se quiser, as páginas lidas (inteiro, 0 ou mais).");
    setErro(null);
    try {
      await api.registrarSessao(livro.id, r.data);
      setMinutos(""); setPaginas("");
      aviso("ok", `${formatMinutos(r.data.minutos)} registrados.`);
      aoSalvar();
    } catch (err) {
      aviso("erro", (err as Error).message);
    }
  }

  return (
    <Card titulo="Registrar tempo manualmente" num="05">
      <form onSubmit={enviar} noValidate className="flex flex-wrap items-start gap-3">
        <Field label="Minutos" erro={erro} className="w-36"><Input inputMode="numeric" value={minutos} onChange={(e) => setMinutos(e.target.value)} /></Field>
        <Field label="Páginas (opcional)" className="w-44"><Input inputMode="numeric" value={paginas} onChange={(e) => setPaginas(e.target.value)} /></Field>
        <Button type="submit" variante="secondary" className="mt-6"><Icon nome="plus" /> Registrar</Button>
      </form>
    </Card>
  );
}
