import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { SearchQuerySchema } from "@tomo/shared";
import { prisma } from "../db.js";
import { naoEncontrado } from "../errors.js";
import { googleBooks, olBuscar, olPorId } from "../externas.js";
import { sugerir } from "../suggestions.js";

export const limite = { config: { rateLimit: { max: 30, timeWindow: "1 minute" } } };
const OlParams = z.object({ openLibraryId: z.string().regex(/^OL\d+W$/) });

export const searchRoutes: FastifyPluginAsync = async (app) => {
  app.addHook("preHandler", app.exigirLogin);

  app.get("/search/books", limite, async (req) => {
    const { q, limit } = SearchQuerySchema.parse(req.query);
    return olBuscar({ q }, limit);
  });

  app.get("/search/books/:openLibraryId", limite, async (req) => {
    const { openLibraryId } = OlParams.parse(req.params);
    const livro = await olPorId(openLibraryId);
    if (!livro) throw naoEncontrado();
    const g = await googleBooks(livro.isbn, livro.titulo, livro.autores[0]);
    return { ...livro, descricao: g.descricao };
  });

  app.get("/suggestions", limite, async (req) => {
    const meus = await prisma.book.findMany({ where: { userId: req.userId }, select: { titulo: true, autores: true, generos: true, openLibraryId: true, isbn: true } });
    return sugerir(meus);
  });
};
