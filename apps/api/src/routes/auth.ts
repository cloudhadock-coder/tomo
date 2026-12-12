import { randomBytes } from "node:crypto";
import type { FastifyPluginAsync } from "fastify";
import { OTP_MAX_TENTATIVAS, OTP_TTL_MIN, POLITICA_VERSAO_ATUAL, RequestCodeSchema, VerifyCodeSchema } from "@tomo/shared";
import { prisma } from "../db.js";
import { env } from "../env.js";
import { HttpError } from "../errors.js";
import { avaliarOtp, gerarCodigo, hashCodigo } from "../otp.js";
import { politica } from "../policy.js";
import { sha256 } from "../session.js";
import * as ser from "../serialize.js";

export const COOKIE = "tomo_session";
const SESSAO_DIAS = 30;
const MAX_CODIGOS_POR_JANELA = 5; // por e-mail, na janela do OTP
const porIp = { config: { rateLimit: { max: env.AUTH_RATE_MAX, timeWindow: "1 minute" } } };

export const cookieOpts = { path: "/", httpOnly: true, sameSite: "lax" as const, secure: env.prod };

const invalido = () => new HttpError(401, "CODIGO_INVALIDO", "Código inválido, expirado ou já usado");

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.get("/privacy/policy", async () => politica());

  app.post("/auth/request-code", porIp, async (req, reply) => {
    const { email } = RequestCodeSchema.parse(req.body);
    const agora = new Date();
    const recentes = await prisma.otpCode.count({ where: { email, criadoEm: { gt: new Date(+agora - OTP_TTL_MIN * 60_000) } } });
    if (recentes >= MAX_CODIGOS_POR_JANELA) throw new HttpError(429, "LIMITE_EXCEDIDO", "Muitos códigos solicitados, aguarde alguns minutos.", { "Retry-After": String(OTP_TTL_MIN * 60) });

    const code = gerarCodigo();
    await prisma.$transaction([
      prisma.otpCode.updateMany({ where: { email, usadoEm: null }, data: { usadoEm: agora } }), // só o último código vale
      prisma.otpCode.create({
        data: { email, codeHash: hashCodigo(email, code, env.OTP_PEPPER), expiraEm: new Date(+agora + OTP_TTL_MIN * 60_000), versaoPolitica: POLITICA_VERSAO_ATUAL, consentidoEm: agora },
      }),
    ]);
    // Sem await: o tempo da resposta não diferencia e-mails; falha de envio só é logada (resposta continua 204).
    app.enviar(email, code).catch((e) => req.log.error(e, "falha ao enviar código"));
    return reply.code(204).send();
  });

  app.post("/auth/verify", porIp, async (req, reply) => {
    const { email, code } = VerifyCodeSchema.parse(req.body);
    const agora = new Date();
    const otp = await prisma.otpCode.findFirst({ where: { email, usadoEm: null }, orderBy: { criadoEm: "desc" } });
    if (!otp) throw invalido();
    // conta a tentativa antes de comparar, de forma atômica (requisições paralelas não furam o limite)
    const conta = await prisma.otpCode.updateMany({ where: { id: otp.id, usadoEm: null, tentativas: { lt: OTP_MAX_TENTATIVAS } }, data: { tentativas: { increment: 1 } } });
    if (!conta.count || avaliarOtp(otp, email, code, agora, env.OTP_PEPPER) !== "ok") throw invalido();
    if (!(await prisma.otpCode.updateMany({ where: { id: otp.id, usadoEm: null }, data: { usadoEm: agora } })).count) throw invalido();

    const u = await prisma.user.upsert({
      where: { email },
      update: {},
      create: { email, profile: { create: {} } },
      include: { consents: true },
    });
    if (!u.consents.some((c) => c.versaoPolitica === otp.versaoPolitica)) {
      u.consents.push(await prisma.consent.create({ data: { userId: u.id, versaoPolitica: otp.versaoPolitica, aceitoEm: otp.consentidoEm } }));
    }
    const token = randomBytes(32).toString("base64url");
    await prisma.session.create({ data: { tokenHash: sha256(token), userId: u.id, expiraEm: new Date(+agora + SESSAO_DIAS * 86_400_000) } });
    return reply.setCookie(COOKIE, token, { ...cookieOpts, maxAge: SESSAO_DIAS * 86_400 }).send(ser.user(u));
  });

  app.post("/auth/logout", { preHandler: app.exigirLogin }, async (req, reply) => {
    await prisma.session.deleteMany({ where: { tokenHash: sha256(req.cookies[COOKIE]!) } });
    return reply.clearCookie(COOKIE, cookieOpts).code(204).send();
  });
};
