import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { BookCreateSchema, BookListQuerySchema, BookUpdateSchema, BuyLinksQuerySchema, ReviewSchema, SessionCreateSchema } from "@tomo/shared";
import { prisma } from "../db.js";
import { buyLinks } from "../buyLinks.js";
import { HttpError, naoEncontrado } from "../errors.js";
import { googleBooks } from "../externas.js";
import { aplicarProgresso } from "../progress.js";
import * as ser from "../serialize.js";
import { limite } from "./search.js";

export const IdParams = z.object({ id: z.string().min(1).max(64) });
const data = (s: string | null | undefined): Date | null | undefined => (s == null ? s : new Date(s));

export const bookRoutes: FastifyPluginAsync = async (app) => {
  app.addHook("preHandler", app.exigirLogin);

  // 404 se o livro não existe, 403 se é de outro usuário
  async function meuLivro(userId: string, id: string) {
    const b = await prisma.book.findUnique({ where: { id }, include: { review: true } });
    if (!b) throw naoEncontrado();
    if (b.userId !== userId) throw new HttpError(403, "PROIBIDO", "Este livro não é seu");
    return b;
  }

  app.get("/books", async (req) => {
    const { status, q, limit, offset } = BookListQuerySchema.parse(req.query);
    // shortcut: autor só casa exato (campo é array de texto, sem SQL cru); usar índice de busca (pg_trgm) se precisar de parcial
    const where = { userId: req.userId, ...(status && { status }), ...(q && { OR: [{ titulo: { contains: q, mode: "insensitive" as const } }, { autores: { has: q } }] }) };
    const [itens, total] = await Promise.all([
      prisma.book.findMany({ where, include: { review: true }, orderBy: { criadoEm: "desc" }, take: limit, skip: offset }),
      prisma.book.count({ where }),
    ]);
    return { itens: itens.map(ser.book), total };
  });

  app.post("/books", async (req, reply) => {
    const b = BookCreateSchema.parse(req.body);
    const p = aplicarProgresso({ status: "WANT", paginaAtual: 0, totalPaginas: null, dataInicio: null, dataFim: null }, {
      status: b.status, paginaAtual: b.paginaAtual, totalPaginas: b.totalPaginas ?? null, dataInicio: data(b.dataInicio), dataFim: data(b.dataFim),
    }, new Date());
    const row = await prisma.book.create({
      data: { userId: req.userId, titulo: b.titulo, autores: b.autores, generos: b.generos, isbn: b.isbn ?? null, capaUrl: b.capaUrl ?? null, openLibraryId: b.openLibraryId ?? null, ...p },
      include: { review: true },
    });
    return reply.code(201).send(ser.book(row));
  });

  // antes de /books/:id (rota estática tem prioridade, mantido aqui por leitura)
  app.get("/books/buy-links", limite, async (req) => {
    const { isbn, title } = BuyLinksQuerySchema.parse(req.query);
    const g = await googleBooks(isbn ?? null, title ?? "");
    return buyLinks({ isbn, title }, g.buyLink);
  });

  app.get("/books/:id", async (req) => ser.book(await meuLivro(req.userId, IdParams.parse(req.params).id)));

  app.patch("/books/:id", async (req) => {
    const { id } = IdParams.parse(req.params);
    const atual = await meuLivro(req.userId, id);
    const { dataInicio, dataFim, status, paginaAtual, totalPaginas, ...resto } = BookUpdateSchema.parse(req.body);
    const p = aplicarProgresso(atual, { status, paginaAtual, totalPaginas, dataInicio: data(dataInicio), dataFim: data(dataFim) }, new Date());
    return ser.book(await prisma.book.update({ where: { id }, data: { ...resto, ...p }, include: { review: true } }));
  });

  app.delete("/books/:id", async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    await meuLivro(req.userId, id);
    await prisma.book.delete({ where: { id } });
    return reply.code(204).send();
  });

  app.put("/books/:id/review", async (req) => {
    const { id } = IdParams.parse(req.params);
    await meuLivro(req.userId, id);
    const r = ReviewSchema.parse(req.body);
    const out = await prisma.review.upsert({ where: { bookId: id }, create: { bookId: id, ...r }, update: r });
    return { nota: out.nota, texto: out.texto, atualizadoEm: out.atualizadoEm.toISOString() };
  });

  app.post("/books/:id/sessions", async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    await meuLivro(req.userId, id);
    const s = SessionCreateSchema.parse(req.body);
    const row = await prisma.readingSession.create({
      data: { userId: req.userId, bookId: id, inicio: new Date(s.inicio), fim: s.fim ? new Date(s.fim) : null, minutos: s.minutos, paginas: s.paginas ?? null },
    });
    return reply.code(201).send(ser.readingSession(row));
  });
};
