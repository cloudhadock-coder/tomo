// Fonte de validação (Zod). docs/openapi.yaml é a documentação do mesmo contrato.
import { z } from "zod";

export const STATUS = ["WANT", "READING", "READ"] as const;
export const TEMAS = ["light", "dark", "system"] as const;
export const POLITICA_VERSAO_ATUAL = "2026-01"; // shortcut: versão fixa em código, mover para o banco ao ter mais de uma política
export const OTP_TAMANHO = 6;
export const OTP_TTL_MIN = 10;
export const OTP_MAX_TENTATIVAS = 5;
export const CONFIRM_EXCLUSAO = "EXCLUIR";

export const StatusSchema = z.enum(STATUS);
export const TemaSchema = z.enum(TEMAS);
const id = z.string().min(1);
const isoDate = z.string().datetime({ offset: true });
const urlHttp = z.string().max(2048).url().refine((u) => /^https?:\/\//i.test(u), "só http(s)");
const email = z.string().trim().toLowerCase().email().max(254);

// Erro padrão de todas as respostas 4xx
export const ErroSchema = z.object({
  erro: z.string(),
  mensagem: z.string(),
  detalhes: z.unknown().optional(),
});

// Auth
export const RequestCodeSchema = z.object({ email, consent: z.literal(true) });
export const VerifyCodeSchema = z.object({ email, code: z.string().regex(/^\d{6}$/) });
export const UserSchema = z.object({
  id,
  email: z.string().email(),
  criadoEm: isoDate,
  consentimento: z.object({ aceitoEm: isoDate, versaoPolitica: z.string() }),
});

// Perfil
const interesses = z.array(z.string().trim().min(1).max(80)).max(20);
export const ProfileSchema = z.object({
  nome: z.string().max(80).nullable(),
  avatarUrl: urlHttp.nullable(),
  bio: z.string().max(500).nullable(),
  metaAnual: z.number().int().min(0).max(1000),
  tema: TemaSchema,
  tutorialVisto: z.boolean(),
  interessesGeneros: interesses,
  interessesAutores: interesses,
});
export const ProfileUpdateSchema = ProfileSchema.partial().refine((o) => Object.keys(o).length > 0, "vazio");

// Livros
const livroBase = z.object({
  titulo: z.string().trim().min(1).max(300),
  autores: z.array(z.string().min(1)).max(20).default([]),
  generos: z.array(z.string().min(1)).max(20).default([]),
  isbn: z.string().regex(/^(\d{10}|\d{13})$/).nullable().optional(),
  capaUrl: urlHttp.nullable().optional(),
  openLibraryId: z.string().nullable().optional(),
  totalPaginas: z.number().int().positive().nullable().optional(),
  status: StatusSchema.default("WANT"),
  paginaAtual: z.number().int().min(0).default(0),
  dataInicio: isoDate.nullable().optional(),
  dataFim: isoDate.nullable().optional(),
});
const fimDepoisInicio = (o: { dataInicio?: string | null; dataFim?: string | null }) => !o.dataInicio || !o.dataFim || Date.parse(o.dataFim) >= Date.parse(o.dataInicio);
export const BookCreateSchema = livroBase.refine(fimDepoisInicio, "dataFim antes de dataInicio");
export const BookUpdateSchema = livroBase.partial().refine((o) => Object.keys(o).length > 0, "vazio").refine(fimDepoisInicio, "dataFim antes de dataInicio");

export const ReviewSchema = z.object({ nota: z.number().int().min(1).max(5), texto: z.string().max(5000).default("") });
export const ReviewOutSchema = ReviewSchema.extend({ atualizadoEm: isoDate });

export const BookSchema = livroBase.extend({
  id,
  isbn: z.string().nullable(),
  capaUrl: z.string().nullable(),
  openLibraryId: z.string().nullable(),
  totalPaginas: z.number().int().nullable(),
  dataInicio: isoDate.nullable(),
  dataFim: isoDate.nullable(),
  review: ReviewOutSchema.nullable(),
  criadoEm: isoDate,
  atualizadoEm: isoDate,
});
export const BookListQuerySchema = z.object({
  status: StatusSchema.optional(),
  q: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
export const BookListSchema = z.object({ itens: z.array(BookSchema), total: z.number().int() });

// Sessões
export const SessionCreateSchema = z
  .object({
    inicio: isoDate,
    fim: isoDate.optional(),
    minutos: z.number().int().min(1).max(1440),
    paginas: z.number().int().min(0).optional(),
  })
  .refine((s) => !s.fim || Date.parse(s.fim) >= Date.parse(s.inicio), "fim antes do início");
export const SessionSchema = z.object({
  id,
  bookId: id,
  inicio: isoDate,
  fim: isoDate.nullable(),
  minutos: z.number().int(),
  paginas: z.number().int().nullable(),
});

// Painel
export const StatsQuerySchema = z.object({ year: z.coerce.number().int().min(1900).max(2200).optional() });
export const StatsSchema = z.object({
  ano: z.number().int(),
  livrosLidos: z.number().int(),
  paginasLidas: z.number().int(),
  horasLidas: z.number(),
  metaAnual: z.number().int(),
  porMes: z.array(z.object({ mes: z.number().int().min(1).max(12), livros: z.number().int(), paginas: z.number().int(), horas: z.number() })).length(12),
});

// Busca
export const SearchQuerySchema = z.object({ q: z.string().trim().min(2).max(200), limit: z.coerce.number().int().min(1).max(40).default(10) });
export const SearchBookSchema = z.object({
  openLibraryId: z.string(),
  isbn: z.string().nullable(),
  titulo: z.string(),
  autores: z.array(z.string()),
  generos: z.array(z.string()),
  capaUrl: urlHttp.nullable(),
  paginas: z.number().int().nullable(),
});
export const SearchBookDetailSchema = SearchBookSchema.extend({ descricao: z.string().nullable() });

// Sugestões e onde comprar
export const SuggestionsSchema = z.array(SearchBookSchema);
export const BuyLinksQuerySchema = z
  .object({ isbn: z.string().regex(/^(\d{10}|\d{13})$/).optional(), title: z.string().max(200).optional() })
  .refine((q) => q.isbn || q.title, "informe isbn ou title");
export const BuyLinkSchema = z.object({ loja: z.string(), url: urlHttp });
export const BuyLinksSchema = z.array(BuyLinkSchema);

// Promoções
export const PromocaoSchema = z.object({
  id,
  titulo: z.string(),
  autor: z.string(),
  generos: z.array(z.string()),
  descricao: z.string(),
  capaUrl: urlHttp.nullable(),
  isbn: z.string().nullable(),
  precoPromocional: z.number().positive().nullable(), // em reais
  lida: z.boolean(),
  links: BuyLinksSchema,
});
export const PromocoesSchema = z.array(PromocaoSchema);

// LGPD
export const PolicySchema = z.object({ versao: z.string(), atualizadaEm: isoDate, texto: z.string() });
export const ExportSchema = z.object({
  geradoEm: isoDate,
  user: UserSchema,
  profile: ProfileSchema,
  books: z.array(BookSchema),
  sessions: z.array(SessionSchema),
  consentimentos: z.array(UserSchema.shape.consentimento),
  promocoesLidas: z.array(z.object({ promocaoId: id, titulo: z.string(), autor: z.string(), lidaEm: isoDate })),
});
export const DeleteAccountSchema = z.object({ confirm: z.literal(CONFIRM_EXCLUSAO) });

export type Status = z.infer<typeof StatusSchema>;
export type Tema = z.infer<typeof TemaSchema>;
export type Erro = z.infer<typeof ErroSchema>;
export type RequestCode = z.infer<typeof RequestCodeSchema>;
export type VerifyCode = z.infer<typeof VerifyCodeSchema>;
export type User = z.infer<typeof UserSchema>;
export type Profile = z.infer<typeof ProfileSchema>;
export type ProfileUpdate = z.infer<typeof ProfileUpdateSchema>;
export type BookCreate = z.infer<typeof BookCreateSchema>;
export type BookUpdate = z.infer<typeof BookUpdateSchema>;
export type Book = z.infer<typeof BookSchema>;
export type BookList = z.infer<typeof BookListSchema>;
export type Review = z.infer<typeof ReviewSchema>;
export type SessionCreate = z.infer<typeof SessionCreateSchema>;
export type ReadingSession = z.infer<typeof SessionSchema>;
export type Stats = z.infer<typeof StatsSchema>;
export type SearchBook = z.infer<typeof SearchBookSchema>;
export type SearchBookDetail = z.infer<typeof SearchBookDetailSchema>;
export type BuyLink = z.infer<typeof BuyLinkSchema>;
export type Promocao = z.infer<typeof PromocaoSchema>;
export type Policy = z.infer<typeof PolicySchema>;
export type ExportData = z.infer<typeof ExportSchema>;
