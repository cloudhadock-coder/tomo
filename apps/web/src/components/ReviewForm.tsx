import { useState, type FormEvent } from "react";
import { ReviewSchema, type Book } from "@tomo/shared";
import { api } from "../api";
import { Button, Card, Field, Icon, Textarea, useToast } from "../ui";
import { UserBadge } from "./UserBadge";

export function ReviewForm({ livro, aoSalvar }: { livro: Book; aoSalvar: () => void }) {
  const aviso = useToast();
  const [nota, setNota] = useState(livro.review?.nota ?? 0);
  const [texto, setTexto] = useState(livro.review?.texto ?? "");
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const r = ReviewSchema.safeParse({ nota, texto });
    if (!r.success) return setErro(nota === 0 ? "Escolha uma nota de 1 a 5." : "A resenha pode ter até 5000 caracteres.");
    setErro(null);
    try {
      await api.salvarResenha(livro.id, r.data);
      aviso("ok", "Resenha salva.");
      aoSalvar();
    } catch (err) {
      aviso("erro", (err as Error).message);
    }
  }

  return (
    <Card titulo="Resenha" num="03">
      <form onSubmit={enviar} noValidate className="space-y-4">
        <UserBadge />
        <fieldset className="min-w-0">
          <legend className="mb-1 text-small font-extrabold uppercase tracking-wider">Nota</legend>
          <div className="flex flex-wrap">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="relative grid min-h-11 min-w-11 cursor-pointer place-items-center">
                <input type="radio" name="nota" value={n} checked={nota === n} onChange={() => setNota(n)} className="peer absolute inset-0 opacity-0" aria-label={`${n} de 5`} />
                <span className="grid place-items-center peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2"><Icon nome="star" cheio={n <= nota} className="h-8 w-8" /></span>
              </label>
            ))}
          </div>
          {erro && <p role="alert" className="mt-1 text-small font-semibold">{erro}</p>}
        </fieldset>
        <Field label="Texto"><Textarea rows={5} maxLength={5000} value={texto} onChange={(e) => setTexto(e.target.value)} /></Field>
        <Button type="submit">Salvar resenha</Button>
      </form>
    </Card>
  );
}
