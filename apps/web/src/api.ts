// Cliente fino da API. Base /api (Vite/nginx removem o prefixo). Toda resposta passa pelo schema de @tomo/shared.
// O navegador já envia Origin nas requisições não-GET; não o definimos à mão.
import { z } from "zod";
import {
  BookListSchema, BookSchema, ErroSchema, ExportSchema, PolicySchema, ProfileSchema, ReviewOutSchema, SearchBookDetailSchema, SearchBookSchema,
  SessionSchema, StatsSchema, UserSchema, BuyLinksSchema, PromocoesSchema,
  type BookCreateSchema, type BookUpdateSchema, type ProfileUpdateSchema, type RequestCodeSchema, type ReviewSchema, type SessionCreateSchema, type Status, type VerifyCodeSchema,
} from "@tomo/shared";

export type BookBody = z.input<typeof BookCreateSchema>;
export type BookPatch = z.input<typeof BookUpdateSchema>;

export class ApiError extends Error {
  constructor(public status: number, public erro: string, mensagem: string) {
    super(mensagem);
  }
}

let aoExpirar: (() => void) | undefined;
/** Chamado quando uma rota autenticada devolve 401 (sessão expirou). */
export const aoSessaoExpirar = (f: (() => void) | undefined) => { aoExpirar = f; };

const BASE = "/api";

async function chamar(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method, signal, credentials: "same-origin",
      headers: body === undefined ? { Accept: "application/json" } : { Accept: "application/json", "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new ApiError(0, "REDE", "Sem conexão com o servidor. Tente de novo.");
  }
  if (res.status === 204) return undefined;
  const dados: unknown = await res.json().catch(() => undefined);
  if (!res.ok) {
    const e = ErroSchema.safeParse(dados);
    if (res.status === 401 && !path.startsWith("/auth/") && path !== "/me") aoExpirar?.();
    throw new ApiError(res.status, e.success ? e.data.erro : "ERRO", e.success ? e.data.mensagem : `Erro ${res.status}`);
  }
  return dados;
}

async function json<S extends z.ZodTypeAny>(schema: S, method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<z.output<S>> {
  const dados = await chamar(method, path, body, signal);
  const r = schema.safeParse(dados);
  if (!r.success) throw new ApiError(502, "RESPOSTA_INVALIDA", "Resposta inesperada do servidor.");
  return r.data;
}
const qs = (o: Record<string, string | number | undefined>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(o)) if (v !== undefined && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
};

export const api = {
  pedirCodigo: (b: z.input<typeof RequestCodeSchema>) => chamar("POST", "/auth/request-code", b).then(() => undefined),
  verificarCodigo: (b: z.input<typeof VerifyCodeSchema>) => json(UserSchema, "POST", "/auth/verify", b),
  sair: () => chamar("POST", "/auth/logout").then(() => undefined),
  eu: () => json(UserSchema, "GET", "/me"),
  excluirConta: () => chamar("DELETE", "/me", { confirm: "EXCLUIR" }).then(() => undefined),
  exportar: () => json(ExportSchema, "GET", "/me/export"),
  perfil: () => json(ProfileSchema, "GET", "/me/profile"),
  atualizarPerfil: (b: z.input<typeof ProfileUpdateSchema>) => json(ProfileSchema, "PATCH", "/me/profile", b),
  politica: (signal?: AbortSignal) => json(PolicySchema, "GET", "/privacy/policy", undefined, signal),

  promocoes: (signal?: AbortSignal) => json(PromocoesSchema, "GET", "/promocoes", undefined, signal),
  marcarLida: (id: string) => chamar("POST", `/promocoes/${encodeURIComponent(id)}/lida`).then(() => undefined),
  marcarTodasLidas: () => chamar("POST", "/promocoes/lidas").then(() => undefined),

  livros: (q: { status?: Status; q?: string; limit?: number; offset?: number } = {}, signal?: AbortSignal) => json(BookListSchema, "GET", `/books${qs(q)}`, undefined, signal),
  livro: (id: string, signal?: AbortSignal) => json(BookSchema, "GET", `/books/${encodeURIComponent(id)}`, undefined, signal),
  criarLivro: (b: BookBody) => json(BookSchema, "POST", "/books", b),
  atualizarLivro: (id: string, b: BookPatch) => json(BookSchema, "PATCH", `/books/${encodeURIComponent(id)}`, b),
  removerLivro: (id: string) => chamar("DELETE", `/books/${encodeURIComponent(id)}`).then(() => undefined),
  salvarResenha: (id: string, b: z.input<typeof ReviewSchema>) => json(ReviewOutSchema, "PUT", `/books/${encodeURIComponent(id)}/review`, b),
  registrarSessao: (id: string, b: z.input<typeof SessionCreateSchema>) => json(SessionSchema, "POST", `/books/${encodeURIComponent(id)}/sessions`, b),
  ondeComprar: (q: { isbn?: string | null; title?: string }, signal?: AbortSignal) => json(BuyLinksSchema, "GET", `/books/buy-links${qs({ isbn: q.isbn ?? undefined, title: q.title })}`, undefined, signal),

  estatisticas: (year?: number, signal?: AbortSignal) => json(StatsSchema, "GET", `/stats${qs({ year })}`, undefined, signal),
  buscar: (q: string, signal?: AbortSignal) => json(z.array(SearchBookSchema), "GET", `/search/books${qs({ q, limit: 12 })}`, undefined, signal),
  detalheBusca: (openLibraryId: string, signal?: AbortSignal) => json(SearchBookDetailSchema, "GET", `/search/books/${encodeURIComponent(openLibraryId)}`, undefined, signal),
  sugestoes: (signal?: AbortSignal) => json(z.array(SearchBookSchema), "GET", "/suggestions", undefined, signal),
};
