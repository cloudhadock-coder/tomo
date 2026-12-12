import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "../db.js";
import { naoEncontrado } from "../errors.js";
import { filtrar } from "../promocoes.js";
import * as ser from "../serialize.js";

const IdParams = z.object({ id: z.string().min(1).max(64) });

export const promocaoRoutes: FastifyPluginAsync = async (app) => {
  app.addHook("preHandler", app.exigirLogin);

  // shortcut: filtra em memória a tabela inteira (curadoria pequena); filtrar no SQL e expirar ofertas quando crescer
  async function doUsuario(userId: string) {
    const [promos, perfil, estante] = await Promise.all([
      prisma.promocao.findMany({ include: { lidas: { where: { userId } } }, orderBy: [{ criadoEm: "desc" }, { id: "asc" }] }),
      prisma.profile.findUniqueOrThrow({ where: { userId } }),
      prisma.book.findMany({ where: { userId }, select: { generos: true, autores: true } }),
    ]);
    return filtrar(promos, perfil, estante);
  }
  const marcar = (userId: string, ids: string[]) => prisma.promocaoLida.createMany({ data: ids.map((promocaoId) => ({ userId, promocaoId })), skipDuplicates: true });

  app.get("/promocoes", async (req) => (await doUsuario(req.userId)).map((p) => ser.promocao(p, p.lidas.length > 0)));

  app.post("/promocoes/lidas", async (req, reply) => {
    await marcar(req.userId, (await doUsuario(req.userId)).map((p) => p.id));
    return reply.code(204).send();
  });

  app.post("/promocoes/:id/lida", async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    if (!(await prisma.promocao.findUnique({ where: { id }, select: { id: true } }))) throw naoEncontrado();
    await marcar(req.userId, [id]);
    return reply.code(204).send();
  });
};
