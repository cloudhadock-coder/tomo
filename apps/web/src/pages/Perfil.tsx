import { useState, type FormEvent } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { CONFIRM_EXCLUSAO, DeleteAccountSchema, ProfileUpdateSchema, TEMAS, type Tema } from "@tomo/shared";
import { api } from "../api";
import { useAuth } from "../auth";
import { useTitulo } from "../hooks";
import { FONTES, lerContraste, lerFonte, salvarContraste, salvarFonte, type Fonte } from "../prefs";
import type { ShellCtx } from "../Shell";
import { Badge, Button, Card, Dialog, Field, Icon, Input, Select, Textarea, useToast } from "../ui";

const ROTULO_TEMA: Record<Tema, string> = { system: "Seguir o sistema", light: "Claro", dark: "Escuro" };

function Avatar({ url, nome }: { url: string | null; nome: string }) {
  const [falhou, setFalhou] = useState(false);
  return url && /^https?:\/\//i.test(url) && !falhou ? (
    <img src={url} alt="" width={96} height={96} loading="lazy" referrerPolicy="no-referrer" onError={() => setFalhou(true)} className="h-24 w-24 border object-cover" />
  ) : (
    <span aria-hidden="true" className="grid h-24 w-24 place-items-center border bg-primary text-h1 text-on-primary">{(nome.trim()[0] ?? "T").toUpperCase()}</span>
  );
}

function Dados() {
  const { perfil, atualizarPerfil } = useAuth();
  const aviso = useToast();
  const [f, setF] = useState({ nome: perfil?.nome ?? "", avatarUrl: perfil?.avatarUrl ?? "", bio: perfil?.bio ?? "", metaAnual: String(perfil?.metaAnual ?? 0) });
  const [erros, setErros] = useState<Record<string, string>>({});
  const campo = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });

  async function salvar(e: FormEvent) {
    e.preventDefault();
    const r = ProfileUpdateSchema.safeParse({ nome: f.nome.trim() || null, avatarUrl: f.avatarUrl.trim() || null, bio: f.bio.trim() || null, metaAnual: f.metaAnual === "" ? NaN : Number(f.metaAnual) });
    if (!r.success) {
      const msg: Record<string, string> = { nome: "Até 80 caracteres.", avatarUrl: "Informe uma URL completa, começando com https://.", bio: "Até 500 caracteres.", metaAnual: "Informe um número inteiro de 0 a 1000." };
      return setErros(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), msg[String(i.path[0])] ?? i.message])));
    }
    setErros({});
    try { await atualizarPerfil(r.data); aviso("ok", "Perfil salvo."); } catch (err) { aviso("erro", (err as Error).message); }
  }

  return (
    <Card titulo="Seus dados" num="01">
      <form onSubmit={salvar} noValidate className="space-y-4">
        <div className="flex items-center gap-4"><Avatar url={f.avatarUrl.trim() || null} nome={f.nome || perfil?.nome || ""} /><Field label="URL do avatar" erro={erros.avatarUrl} className="flex-1"><Input type="url" inputMode="url" {...campo("avatarUrl")} /></Field></div>
        <Field label="Nome" erro={erros.nome}><Input autoComplete="name" maxLength={80} {...campo("nome")} /></Field>
        <Field label="Bio" erro={erros.bio} dica="Até 500 caracteres."><Textarea rows={3} maxLength={500} {...campo("bio")} /></Field>
        <Field label="Meta anual (livros)" erro={erros.metaAnual} className="max-w-48"><Input inputMode="numeric" {...campo("metaAnual")} /></Field>
        <Button type="submit">Salvar perfil</Button>
      </form>
    </Card>
  );
}

function Aparencia() {
  const { perfil, atualizarPerfil } = useAuth();
  const aviso = useToast();
  const [fonte, setFonte] = useState<Fonte>(lerFonte);
  const [contraste, setContraste] = useState(lerContraste);
  return (
    <Card titulo="Aparência e acessibilidade" num="02">
      <div className="space-y-4">
        <Field label="Tema"><Select value={perfil?.tema ?? "system"} onChange={(e) => atualizarPerfil({ tema: e.target.value as Tema }).catch((err) => aviso("erro", err.message))}>{TEMAS.map((t) => <option key={t} value={t}>{ROTULO_TEMA[t]}</option>)}</Select></Field>
        <Field label="Tamanho da fonte"><Select value={fonte} onChange={(e) => { const v = e.target.value as Fonte; setFonte(v); salvarFonte(v); }}>{FONTES.map((f) => <option key={f.valor} value={f.valor}>{f.rotulo}</option>)}</Select></Field>
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input type="checkbox" checked={contraste} onChange={(e) => { setContraste(e.target.checked); salvarContraste(e.target.checked); }} className="h-6 w-6 accent-primary" />
          <span className="font-semibold">Alto contraste</span>
        </label>
      </div>
    </Card>
  );
}

function Conta() {
  const { user, sair, limpar } = useAuth();
  const { abrirTutorial } = useOutletContext<ShellCtx>();
  const aviso = useToast();
  const nav = useNavigate();
  const [excluir, setExcluir] = useState(false);
  const [conf, setConf] = useState("");

  async function exportar() {
    try {
      const d = await api.exportar();
      const url = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: "application/json" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: `tomo-dados-${d.geradoEm.slice(0, 10)}.json` });
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) { aviso("erro", (e as Error).message); }
  }
  async function apagar() {
    if (!DeleteAccountSchema.safeParse({ confirm: conf }).success) return;
    try { await api.excluirConta(); limpar(); nav("/", { replace: true }); } catch (e) { aviso("erro", (e as Error).message); }
  }

  return (
    <Card titulo="Conta e privacidade" num="03">
      <p className="mb-4 text-small text-muted">Conectado como <strong className="break-all text-fg">{user?.email}</strong></p>
      <div className="flex flex-wrap gap-3">
        <Button variante="secondary" onClick={abrirTutorial}><Icon nome="help" /> Rever tutorial</Button>
        <Button variante="secondary" onClick={exportar}><Icon nome="download" /> Exportar meus dados</Button>
        <Button variante="secondary" onClick={() => sair().then(() => nav("/", { replace: true }))}><Icon nome="logout" /> Sair</Button>
      </div>
      <p className="mt-4"><Link to="/privacidade" className="font-semibold text-link underline underline-offset-4">Política de Privacidade</Link></p>
      <div className="mt-6 border-4 border-dashed p-4">
        <p className="mb-1"><Badge tom="ink"><Icon nome="alert" className="h-4 w-4" /> Irreversível</Badge></p>
        <p className="mb-3 text-small">Excluir a conta apaga seu perfil, estante, resenhas e sessões de leitura.</p>
        <Button onClick={() => setExcluir(true)}><Icon nome="trash" /> Excluir minha conta</Button>
      </div>
      <Dialog aberto={excluir} onFechar={() => { setExcluir(false); setConf(""); }} titulo="Excluir conta?">
        <p className="mb-4">Todos os seus dados serão apagados e não poderão ser recuperados. Exporte antes, se quiser guardar uma cópia.</p>
        <Field label={`Digite ${CONFIRM_EXCLUSAO} para confirmar`}><Input value={conf} onChange={(e) => setConf(e.target.value)} autoComplete="off" /></Field>
        <div className="mt-6 flex justify-end gap-3">
          <Button variante="secondary" onClick={() => { setExcluir(false); setConf(""); }}>Cancelar</Button>
          <Button onClick={apagar} disabled={conf !== CONFIRM_EXCLUSAO}><Icon nome="trash" /> Excluir para sempre</Button>
        </div>
      </Dialog>
    </Card>
  );
}

export default function Perfil() {
  useTitulo("Perfil");
  const { perfil } = useAuth();
  return (
    <>
      <header className="mb-6"><p className="rotulo mb-2"><span className="text-fg">05</span> · Perfil</p><h1>Você e o Tomo</h1></header>
      {perfil && (
        <div className="grid-12 gap-y-6">
          <div className="col-span-4 md:col-span-12 lg:col-span-7"><Dados /></div>
          <div className="col-span-4 space-y-6 md:col-span-12 lg:col-span-5"><Aparencia /><Conta /></div>
        </div>
      )}
    </>
  );
}
