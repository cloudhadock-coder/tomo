import type { Book, Promocao, ReadingSession, User } from "@tomo/shared";
import type { Book as BookRow, Consent, Profile, Promocao as PromocaoRow, ReadingSession as SessionRow, Review, User as UserRow } from "@prisma/client";
import { buyLinks } from "./buyLinks.js";

const iso = (d: Date | null) => (d ? d.toISOString() : null);

export const user = (u: UserRow & { consents: Consent[] }): User => {
  const c = u.consents.reduce((a, b) => (b.aceitoEm > a.aceitoEm ? b : a));
  return { id: u.id, email: u.email, criadoEm: u.criadoEm.toISOString(), consentimento: { aceitoEm: c.aceitoEm.toISOString(), versaoPolitica: c.versaoPolitica } };
};

export const consentimentos = (u: { consents: Consent[] }) =>
  [...u.consents].sort((a, b) => +a.aceitoEm - +b.aceitoEm).map((c) => ({ aceitoEm: c.aceitoEm.toISOString(), versaoPolitica: c.versaoPolitica }));

export const profile = ({ nome, avatarUrl, bio, metaAnual, tema, tutorialVisto, interessesGeneros, interessesAutores }: Profile) => ({ nome, avatarUrl, bio, metaAnual, tema, tutorialVisto, interessesGeneros, interessesAutores });

export const book = (b: BookRow & { review: Review | null }): Book => ({
  id: b.id, titulo: b.titulo, autores: b.autores, generos: b.generos, isbn: b.isbn, capaUrl: b.capaUrl, openLibraryId: b.openLibraryId,
  totalPaginas: b.totalPaginas, status: b.status, paginaAtual: b.paginaAtual, dataInicio: iso(b.dataInicio), dataFim: iso(b.dataFim),
  review: b.review ? { nota: b.review.nota, texto: b.review.texto, atualizadoEm: b.review.atualizadoEm.toISOString() } : null,
  criadoEm: b.criadoEm.toISOString(), atualizadoEm: b.atualizadoEm.toISOString(),
});

export const readingSession = (s: SessionRow): ReadingSession => ({
  id: s.id, bookId: s.bookId, inicio: s.inicio.toISOString(), fim: iso(s.fim), minutos: s.minutos, paginas: s.paginas,
});

export const promocao = ({ id, titulo, autor, generos, descricao, capaUrl, isbn, precoPromocional }: PromocaoRow, lida: boolean): Promocao => ({
  id, titulo, autor, generos, descricao, capaUrl, isbn, precoPromocional: precoPromocional?.toNumber() ?? null, lida, links: buyLinks({ isbn, title: titulo }),
});
