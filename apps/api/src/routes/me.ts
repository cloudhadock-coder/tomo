import type { FastifyPluginAsync } from "fastify";
import { DeleteAccountSchema, ProfileUpdateSchema, StatsQuerySchema } from "@tomo/shared";
import { prisma } from "../db.js";
import * as ser from "../serialize.js";
import { calcularStats } from "../stats.js";
import { cookieOpts, COOKIE } from "./auth.js";

export const meRoutes: FastifyPluginAsync = async (app) => {
  app.addHook("preHandler", app.exigirLogin);

  const usuario = (id: string) => prisma.user.findUniqueOrThrow({ where: { id }, include: { consents: true } });
  const perfil = (userId: string) => prisma.profile.findUniqueOrThrow({ where: { userId } });

  app.get("/me", async (req) => ser.user(await usuario(req.userId)));

  app.get("/me/profile", async (req) => ser.profile(await perfil(req.userId)));

  app.patch("/me/profile", async (req) => {
    const data = ProfileUpdateSchema.parse(req.body);
    return ser.profile(await prisma.profile.update({ where: { userId: req.userId }, data }));
  });

  app.get("/me/export", { config: { rateLimit: { max: 5, timeWindow: "1 minute" } } }, async (req) => {
    const [user, profile, books, sessions, lidas] = await Promise.all([
      usuario(req.userId),
      perfil(req.userId),
      prisma.book.findMany({ where: { userId: req.userId }, include: { review: true }, orderBy: { criadoEm: "asc" } }),
      prisma.readingSession.findMany({ where: { userId: req.userId }, orderBy: { inicio: "asc" } }),
      prisma.promocaoLida.findMany({ where: { userId: req.userId }, include: { promocao: true }, orderBy: { lidaEm: "asc" } }),
    ]);
    return { geradoEm: new Date().toISOString(), user: ser.user(user), profile: ser.profile(profile), books: books.map(ser.book), sessions: sessions.map(ser.readingSession), consentimentos: ser.consentimentos(user), promocoesLidas: lidas.map((l) => ({ promocaoId: l.promocaoId, titulo: l.promocao.titulo, autor: l.promocao.autor, lidaEm: l.lidaEm.toISOString() })) };
  });

  app.delete("/me", async (req, reply) => {
    DeleteAccountSchema.parse(req.body);
    const { email } = await usuario(req.userId);
    // cascata remove perfil, consentimentos, sessões de login, livros, resenhas, sessões de leitura e promoções lidas
    await prisma.$transaction([prisma.user.delete({ where: { id: req.userId } }), prisma.otpCode.deleteMany({ where: { email } })]);
    return reply.clearCookie(COOKIE, cookieOpts).code(204).send();
  });

  app.get("/stats", async (req) => {
    const { year = new Date().getUTCFullYear() } = StatsQuerySchema.parse(req.query);
    const [{ metaAnual }, livros, sessoes] = await Promise.all([
      perfil(req.userId),
      prisma.book.findMany({ where: { userId: req.userId, status: { in: ["READ", "READING"] } }, select: { status: true, totalPaginas: true, paginaAtual: true, dataFim: true, atualizadoEm: true } }),
      prisma.readingSession.findMany({ where: { userId: req.userId, inicio: { gte: new Date(Date.UTC(year, 0, 1)), lt: new Date(Date.UTC(year + 1, 0, 1)) } }, select: { inicio: true, minutos: true } }),
    ]);
    return calcularStats(year, metaAnual, livros, sessoes);
  });
};
