import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { RequestCodeSchema, VerifyCodeSchema, OTP_TAMANHO, OTP_TTL_MIN } from "@tomo/shared";
import { api } from "../api";
import { useAuth } from "../auth";
import { Publico } from "../components/Publico";
import { useTitulo } from "../hooks";
import { Button, Field, Icon, Input } from "../ui";

const RECURSOS = [
  ["Estante", "Quero ler, lendo e lido, com progresso por página."],
  ["Cronômetro", "Inicie, pause e pare. O tempo vai direto ao painel."],
  ["Meta anual", "Quantos livros neste ano? Acompanhe mês a mês."],
];

export default function Landing() {
  useTitulo("Entrar");
  const { user, carregando, entrar } = useAuth();
  const nav = useNavigate();
  const [passo, setPasso] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [aceite, setAceite] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  if (!carregando && user) return <Navigate to="/painel" replace />;

  async function pedir(e: FormEvent) {
    e.preventDefault();
    if (!aceite) return setErro("Para continuar, aceite a Política de Privacidade.");
    const r = RequestCodeSchema.safeParse({ email, consent: aceite });
    if (!r.success) return setErro("Informe um e-mail válido.");
    setErro(null); setOcupado(true);
    try { await api.pedirCodigo(r.data); setEmail(r.data.email); setPasso(2); } catch (err) { setErro((err as Error).message); } finally { setOcupado(false); }
  }

  async function verificar(e: FormEvent) {
    e.preventDefault();
    const r = VerifyCodeSchema.safeParse({ email, code: codigo.trim() });
    if (!r.success) return setErro(`O código tem ${OTP_TAMANHO} dígitos.`);
    setErro(null); setOcupado(true);
    try { await entrar(await api.verificarCodigo(r.data)); nav("/painel", { replace: true }); } catch (err) { setErro((err as Error).message); setOcupado(false); }
  }

  return (
    <Publico>
      <div className="grid-12 gap-y-8 pt-4 md:pt-12">
        <section className="relative col-span-4 md:col-span-7" aria-labelledby="titulo">
          <p className="rotulo mb-4"><span className="text-fg">01</span> · Diário de leitura</p>
          <h1 id="titulo" className="text-display">Leia mais.<br /><span className="bg-accent px-2 text-on-accent">Termine</span> mais.</h1>
          <p className="mt-6 max-w-md text-h3 font-normal text-muted">Estante, cronômetro e meta anual num lugar só. Entre com o e-mail; sem senha para lembrar.</p>
        </section>

        <section className="col-span-4 md:col-span-5 md:col-start-8 md:row-span-2 md:row-start-1" aria-labelledby="entrar">
          <div className="glass border-t-8 p-6 shadow-block-lg">
            <p className="rotulo mb-1">Passo {passo} de 2</p>
            <h2 id="entrar" className="mb-5">{passo === 1 ? "Entrar ou criar conta" : "Digite o código"}</h2>
            {passo === 1 ? (
              <form onSubmit={pedir} noValidate className="space-y-4">
                <Field label="E-mail" erro={aceite ? erro : null}>
                  <Input type="email" autoComplete="email" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                </Field>
                <div>
                  <label className="flex min-h-11 cursor-pointer items-start gap-3">
                    <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} className="mt-1 h-6 w-6 shrink-0 accent-primary" aria-describedby={erro && !aceite ? "erro-aceite" : undefined} />
                    <span className="text-small">Li e aceito a <Link to="/privacidade" target="_blank" className="font-semibold text-link underline underline-offset-4">Política de Privacidade<span className="sr-only"> (abre em nova aba)</span></Link> e o tratamento do meu e-mail para entrar no Tomo.</span>
                  </label>
                  {erro && !aceite && <p id="erro-aceite" role="alert" className="mt-1 text-small font-semibold">{erro}</p>}
                </div>
                <Button type="submit" disabled={ocupado} className="w-full">{ocupado ? "Enviando…" : "Receber código"}<Icon nome="arrow" /></Button>
              </form>
            ) : (
              <form onSubmit={verificar} noValidate className="space-y-4">
                <p role="status">Enviamos um código de {OTP_TAMANHO} dígitos para <strong className="break-all">{email}</strong>. Vale {OTP_TTL_MIN} minutos.</p>
                <Field label="Código" erro={erro}>
                  <Input inputMode="numeric" autoComplete="one-time-code" maxLength={OTP_TAMANHO} value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))} className="text-center text-h2 tracking-[0.4em]" autoFocus />
                </Field>
                <Button type="submit" disabled={ocupado} className="w-full">{ocupado ? "Entrando…" : "Entrar"}<Icon nome="arrow" /></Button>
                <div className="flex flex-wrap justify-between">
                  <Button variante="ghost" onClick={() => { setPasso(1); setCodigo(""); setErro(null); }}>Trocar e-mail</Button>
                  <Button variante="ghost" disabled={ocupado} onClick={() => api.pedirCodigo({ email, consent: true }).then(() => setErro(null), (err) => setErro(err.message))}>Reenviar código</Button>
                </div>
              </form>
            )}
          </div>
        </section>

        <ol className="col-span-4 border-t-4 md:col-span-7">
          {RECURSOS.map(([t, d], i) => (
            <li key={t} className="flex gap-4 border-b py-3">
              <span className="rotulo w-8 pt-1 text-fg">0{i + 1}</span>
              <p><strong className="uppercase tracking-wider">{t}</strong><br /><span className="text-muted">{d}</span></p>
            </li>
          ))}
        </ol>
      </div>
    </Publico>
  );
}
