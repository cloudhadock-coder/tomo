import { useState, type FormEvent } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { CONFIRM_EXCLUSAO, DeleteAccountSchema, ProfileUpdateSchema, TEMAS, type Tema } from "@tomo/shared";
import { api } from "../api";
import { useAuth } from "../auth";
import { useTitulo } from "../hooks";
import { prepararFoto, TIPOS_FOTO } from "../lib/foto";
import { separarLista } from "../lib/promocoes";
import { FONTES, lerContraste, lerFonte, salvarContraste, salvarFonte, type Fonte } from "../prefs";
import type { ShellCtx } from "../Shell";
import { Avatar, Badge, Button, Card, Dialog, Field, Icon, Input, Select, Textarea, useToast } from "../ui";

const ROTULO_TEMA: Record<Tema, string> = { system: "Seguir o sistema", light: "Claro", dark: "Escuro" };

type Envio = { fase: "parado" | "salvando" | "salvo" } | { fase: "erro"; msg: string };

/** Estado visível de um salvamento, mostrado junto do controle que o disparou. */
function useEnvio() {
  const [envio, setEnvio] = useState<Envio>({ fase: "parado" });
  return {
    envio,
    salvando: envio.fase === "salvando",
    reiniciar: () => setEnvio({ fase: "parado" }),
    falhar: (msg: string) => setEnvio({ fase: "erro", msg }),
    async enviar(f: () => Promise<void>) {
      setEnvio({ fase: "salvando" });
      try { await f(); setEnvio({ fase: "salvo" }); } catch (e) { setEnvio({ fase: "erro", msg: (e as Error).message }); }
    },
  };
}

function Situacao({ envio, salvo }: { envio: Envio; salvo: string }) {
  return (
    <>
      <p role="status" className="text-small font-semibold">{envio.fase === "salvando" ? "Salvando…" : envio.fase === "salvo" ? salvo : ""}</p>
      {envio.fase === "erro" && <p role="alert" className="flex items-start gap-2 text-small font-semibold"><Icon nome="alert" />{envio.msg}</p>}
    </>
  );
}

function Foto() {
  const { perfil, foto, definirFoto } = useAuth();
  const [erro, setErro] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  async function escolher(campo: HTMLInputElement) {
    const arquivo = campo.files?.[0];
    campo.value = ""; // permite escolher o mesmo arquivo de novo
    if (!arquivo) return;
    setErro(null); setStatus("Preparando a foto…");
    try { definirFoto(await prepararFoto(arquivo)); setStatus("Foto atualizada."); } catch (e) { setStatus(""); setErro((e as Error).message); }
  }

  return (
    <div className="mb-6 flex flex-wrap items-center gap-4">
      <Avatar src={foto} nome={perfil?.nome ?? null} className="h-24 w-24 text-h1" />
      <div className="min-w-0 flex-1 basis-56 space-y-2">
        <Field label="Foto" erro={erro} dica="Sua foto fica só nesta sessão do navegador. JPG, PNG ou WEBP, até 5 MB.">
          <Input type="file" accept={TIPOS_FOTO.join(",")} onChange={(e) => escolher(e.target)} />
        </Field>
        {foto && <Button variante="secondary" onClick={() => { definirFoto(null); setErro(null); setStatus("Foto removida."); }}><Icon nome="trash" /> Remover foto</Button>}
        <p role="status" className="text-small font-semibold">{status}</p>
      </div>
    </div>
  );
}

function Dados() {
  const { perfil, atualizarPerfil } = useAuth();
  const { envio, salvando, reiniciar, falhar, enviar } = useEnvio();
  const [f, setF] = useState({ nome: perfil?.nome ?? "", bio: perfil?.bio ?? "", metaAnual: String(perfil?.metaAnual ?? 0), generos: perfil?.interessesGeneros.join(", ") ?? "", autores: perfil?.interessesAutores.join(", ") ?? "" });
  const [erros, setErros] = useState<Record<string, string>>({});
  const campo = (k: keyof typeof f) => ({ value: f[k], readOnly: salvando, onChange: (e: { target: { value: string } }) => { setF({ ...f, [k]: e.target.value }); reiniciar(); } });

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (salvando) return;
    const r = ProfileUpdateSchema.safeParse({ nome: f.nome.trim() || null, bio: f.bio.trim() || null, metaAnual: f.metaAnual === "" ? NaN : Number(f.metaAnual), interessesGeneros: separarLista(f.generos), interessesAutores: separarLista(f.autores) });
    if (!r.success) {
      const msg: Record<string, string> = { nome: "Até 80 caracteres.", bio: "Até 500 caracteres.", metaAnual: "Informe um número inteiro de 0 a 1000.", interessesGeneros: "Até 20 gêneros, de até 80 caracteres cada.", interessesAutores: "Até 20 autores, de até 80 caracteres cada." };
      falhar("Nada foi salvo. Corrija os campos marcados.");
      return setErros(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), msg[String(i.path[0])] ?? i.message])));
    }
    setErros({});
    await enviar(() => atualizarPerfil(r.data));
  }

  return (
    <Card titulo="Seus dados" num="01">
      <Foto />
      <form onSubmit={salvar} noValidate className="space-y-4">
        <Field label="Nome" erro={erros.nome}><Input autoComplete="name" maxLength={80} {...campo("nome")} /></Field>
        <Field label="Bio" erro={erros.bio} dica="Até 500 caracteres."><Textarea rows={3} maxLength={500} {...campo("bio")} /></Field>
        <Field label="Meta anual (livros)" erro={erros.metaAnual} className="max-w-48"><Input inputMode="numeric" {...campo("metaAnual")} /></Field>
        <Field label="Gêneros de interesse" erro={erros.interessesGeneros} dica="Separe por vírgula. Usados para escolher as promoções."><Input {...campo("generos")} /></Field>
        <Field label="Autores de interesse" erro={erros.interessesAutores} dica="Separe por vírgula."><Input {...campo("autores")} /></Field>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button type="submit" aria-disabled={salvando}>Salvar perfil</Button>
          <Situacao envio={envio} salvo="Perfil salvo." />
        </div>
      </form>
    </Card>
  );
}

function Aparencia() {
  const { perfil, atualizarPerfil } = useAuth();
  const { envio, salvando, enviar } = useEnvio();
  const [fonte, setFonte] = useState<Fonte>(lerFonte);
  const [contraste, setContraste] = useState(lerContraste);
  return (
    <Card titulo="Aparência e acessibilidade" num="02">
      <div className="space-y-4">
        <Field label="Tema"><Select value={perfil?.tema ?? "system"} onChange={(e) => { if (salvando) return; const tema = e.target.value as Tema; enviar(() => atualizarPerfil({ tema })); }}>{TEMAS.map((t) => <option key={t} value={t}>{ROTULO_TEMA[t]}</option>)}</Select></Field>
        <Situacao envio={envio} salvo="Tema salvo." />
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
