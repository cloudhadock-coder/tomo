import cookie from "@fastify/cookie";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import Fastify from "fastify";
import { env } from "./env.js";
import { prisma } from "./db.js";
import { tratarErro, HttpError } from "./errors.js";
import { sha256 } from "./session.js";
import { enviarCodigo, type EnviarCodigo } from "./mail.js";
import { authRoutes, COOKIE } from "./routes/auth.js";
import { meRoutes } from "./routes/me.js";
import { bookRoutes } from "./routes/books.js";
import { searchRoutes } from "./routes/search.js";
import { promocaoRoutes } from "./routes/promocoes.js";

declare module "fastify" {
  interface FastifyRequest { userId: string }
  interface FastifyInstance { exigirLogin: (req: import("fastify").FastifyRequest) => Promise<void>; enviar: EnviarCodigo }
}

const SEGUROS = new Set(["GET", "HEAD", "OPTIONS"]);

// Fastify 5 trata trustProxy numérico como "não confiar em ninguém"; por isso a função (salto 0 = socket).
export async function buildApp(opts: { enviar?: EnviarCodigo; logger?: boolean } = {}) {
  const app = Fastify({ logger: opts.logger ?? env.NODE_ENV !== "test", trustProxy: (_: string, salto: number) => salto < env.TRUST_PROXY_HOPS, bodyLimit: 64 * 1024 });
  app.setErrorHandler(tratarErro);
  app.setNotFoundHandler((_, reply) => reply.code(404).send({ erro: "NAO_ENCONTRADO", mensagem: "Rota não encontrada" }));

  await app.register(helmet);
  await app.register(cookie);
  // shortcut: contadores por IP em memória (uma instância), mover para o BD/Redis ao escalar
  await app.register(rateLimit, { max: 300, timeWindow: "1 minute" });

  // CSRF: método não seguro só passa com Origin explicitamente permitido (navegadores sempre enviam Origin nesses métodos).
  app.addHook("onRequest", async (req) => {
    if (!SEGUROS.has(req.method) && !env.ALLOWED_ORIGIN.includes(req.headers.origin ?? "")) throw new HttpError(403, "ORIGEM_INVALIDA", "Origem não permitida");
  });

  app.decorate("enviar", opts.enviar ?? enviarCodigo);
  app.decorateRequest("userId", "");
  app.decorate("exigirLogin", async (req) => {
    const token = req.cookies[COOKIE];
    const s = token ? await prisma.session.findUnique({ where: { tokenHash: sha256(token) } }) : null;
    if (!s || s.expiraEm <= new Date()) throw new HttpError(401, "NAO_AUTENTICADO", "Faça login");
    req.userId = s.userId;
  });

  app.register(authRoutes);
  app.register(meRoutes);
  app.register(bookRoutes);
  app.register(searchRoutes);
  app.register(promocaoRoutes);
  return app;
}
