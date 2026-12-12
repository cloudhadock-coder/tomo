import { afterAll, beforeAll, describe, expect, it } from "vitest";

// env lido na importação do app: define antes, em arquivo próprio (módulos isolados por arquivo)
process.env.AUTH_RATE_MAX = "3";
process.env.TRUST_PROXY_HOPS = "1";

describe.skipIf(!process.env.DATABASE_URL)("rate limit de login por IP", () => {
  let app: Awaited<ReturnType<typeof import("../src/app.js").buildApp>>;
  beforeAll(async () => {
    app = await (await import("../src/app.js")).buildApp({ enviar: async () => {} });
  });
  afterAll(async () => {
    await app.close();
    await (await import("../src/db.js")).prisma.$disconnect();
  });

  const verify = (xff: string) =>
    app.inject({ method: "POST", url: "/auth/verify", remoteAddress: "10.0.0.1", headers: { origin: "http://localhost:5173", "x-forwarded-for": xff }, payload: { email: "ninguem@teste.dev", code: "000000" } });

  it("X-Forwarded-For forjado pelo cliente não ganha cota nova; outro IP real tem a sua", async () => {
    // o proxy confiável anexa o IP real ao fim da lista; o que vem antes é do cliente
    for (const falso of ["6.6.6.1", "6.6.6.2", "6.6.6.3"]) expect((await verify(`${falso}, 1.1.1.1`)).statusCode).toBe(401);
    expect((await verify("6.6.6.4, 1.1.1.1")).statusCode).toBe(429);
    expect((await verify("6.6.6.4, 2.2.2.2")).statusCode).toBe(401);
  });
});
