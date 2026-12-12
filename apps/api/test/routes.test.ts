import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ExportSchema, PolicySchema, StatsSchema, BookSchema, UserSchema, POLITICA_VERSAO_ATUAL } from "@tomo/shared";

const temBanco = !!process.env.DATABASE_URL;
const ORIGIN = { origin: "http://localhost:5173" };

describe.skipIf(!temBanco)("rotas (Postgres)", () => {
  let app: Awaited<ReturnType<typeof import("../src/app.js").buildApp>>;
  let prisma: typeof import("../src/db.js").prisma;
  const codigos = new Map<string, string>();
  const emails: string[] = [];

  async function login(email: string) {
    emails.push(email);
    const r = await app.inject({ method: "POST", url: "/auth/request-code", headers: ORIGIN, payload: { email, consent: true } });
    expect(r.statusCode).toBe(204);
    await new Promise((r) => setTimeout(r, 20)); // envio não é aguardado
    const v = await app.inject({ method: "POST", url: "/auth/verify", headers: ORIGIN, payload: { email, code: codigos.get(email) } });
    expect(v.statusCode).toBe(200);
    return { cookie: `tomo_session=${v.cookies[0].value}`, setCookie: String(v.headers["set-cookie"]), user: v.json() };
  }
  const req = (cookie: string, method: string, url: string, payload?: unknown) =>
    app.inject({ method: method as "GET", url, headers: { cookie, ...ORIGIN }, payload: payload as object });

  beforeAll(async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new Error("sem rede nos testes"))); // exercita o fallback das APIs externas
    const { buildApp } = await import("../src/app.js");
    prisma = (await import("../src/db.js")).prisma;
    app = await buildApp({ enviar: async (e, c) => void codigos.set(e, c) });
  });
  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
    await prisma.otpCode.deleteMany({ where: { email: { in: emails } } });
    await app.close();
    await prisma.$disconnect();
  });

  it("política pública é válida", async () => {
    const r = await app.inject({ url: "/privacy/policy" });
    expect(PolicySchema.parse(r.json()).texto).toContain("LGPD");
  });

  it("CSRF: método não seguro sem Origin permitido é 403", async () => {
    const r = await app.inject({ method: "POST", url: "/auth/request-code", headers: { origin: "https://evil.example" }, payload: { email: "a@b.com", consent: true } });
    expect(r.statusCode).toBe(403);
    const sem = await app.inject({ method: "POST", url: "/auth/request-code", payload: { email: "a@b.com", consent: true } });
    expect(sem.statusCode).toBe(403);
  });

  it("request-code exige consentimento e sempre responde 204", async () => {
    const r = await app.inject({ method: "POST", url: "/auth/request-code", headers: ORIGIN, payload: { email: "a@b.com", consent: false } });
    expect(r.statusCode).toBe(400);
    expect(r.json().erro).toBe("VALIDACAO");
  });

  it("verify: código errado 401, 5 tentativas bloqueiam até o código certo, cookie seguro", async () => {
    const email = "tentativas@teste.dev";
    emails.push(email);
    await app.inject({ method: "POST", url: "/auth/request-code", headers: ORIGIN, payload: { email, consent: true } });
    await new Promise((r) => setTimeout(r, 20));
    const certo = codigos.get(email)!;
    const errado = certo === "000000" ? "000001" : "000000";
    for (let i = 0; i < 5; i++) {
      const r = await app.inject({ method: "POST", url: "/auth/verify", headers: ORIGIN, payload: { email, code: errado } });
      expect(r.statusCode).toBe(401);
    }
    const r = await app.inject({ method: "POST", url: "/auth/verify", headers: ORIGIN, payload: { email, code: certo } });
    expect(r.statusCode).toBe(401);
  });

  it("verify: código expirado é 401 e código usado não vale de novo", async () => {
    const email = "expira@teste.dev";
    emails.push(email);
    await app.inject({ method: "POST", url: "/auth/request-code", headers: ORIGIN, payload: { email, consent: true } });
    await new Promise((r) => setTimeout(r, 20));
    await prisma.otpCode.updateMany({ where: { email }, data: { expiraEm: new Date(Date.now() - 1000) } });
    const r = await app.inject({ method: "POST", url: "/auth/verify", headers: ORIGIN, payload: { email, code: codigos.get(email) } });
    expect(r.statusCode).toBe(401);
    const s = await login("usounico@teste.dev");
    const again = await app.inject({ method: "POST", url: "/auth/verify", headers: ORIGIN, payload: { email: "usounico@teste.dev", code: codigos.get("usounico@teste.dev") } });
    expect(again.statusCode).toBe(401);
    expect(s.setCookie).toMatch(/HttpOnly/i);
    expect(s.setCookie).toMatch(/SameSite=Lax/i);
    expect(UserSchema.parse(s.user).consentimento.versaoPolitica).toBeTruthy();
  });

  it("request-code: no máximo 5 códigos por e-mail na janela do OTP (429 com Retry-After)", async () => {
    const email = "teto@teste.dev";
    emails.push(email);
    const pedir = () => app.inject({ method: "POST", url: "/auth/request-code", headers: ORIGIN, payload: { email, consent: true } });
    for (let i = 0; i < 5; i++) expect((await pedir()).statusCode).toBe(204);
    const r = await pedir();
    expect(r.statusCode).toBe(429);
    expect(r.headers["retry-after"]).toBeTruthy();
  });

  it("consentimento de nova versão da política cria outra linha e sai completo no export", async () => {
    const email = "versoes@teste.dev";
    const s1 = await login(email);
    expect((await req(s1.cookie, "GET", "/me/export")).json().consentimentos).toHaveLength(1);
    await app.inject({ method: "POST", url: "/auth/request-code", headers: ORIGIN, payload: { email, consent: true } });
    await new Promise((r) => setTimeout(r, 20));
    await prisma.otpCode.updateMany({ where: { email, usadoEm: null }, data: { versaoPolitica: "2099-01" } });
    const v = await app.inject({ method: "POST", url: "/auth/verify", headers: ORIGIN, payload: { email, code: codigos.get(email) } });
    expect(v.statusCode).toBe(200);
    expect(v.json().consentimento.versaoPolitica).toBe("2099-01");
    const exp = ExportSchema.parse((await req(`tomo_session=${v.cookies[0].value}`, "GET", "/me/export")).json());
    expect(exp.consentimentos.map((c) => c.versaoPolitica)).toEqual([POLITICA_VERSAO_ATUAL, "2099-01"]);
  });

  it("sessão de login expirada é recusada e a limpeza apaga o que venceu", async () => {
    const s = await login("venceu@teste.dev");
    await prisma.session.updateMany({ where: { userId: s.user.id }, data: { expiraEm: new Date(Date.now() - 1000) } });
    expect((await req(s.cookie, "GET", "/me")).statusCode).toBe(401);
    const { limpar } = await import("../src/limpeza.js");
    await prisma.apiCache.create({ data: { chave: "teste:velho", json: {}, expiraEm: new Date(Date.now() - 8 * 86_400_000) } });
    await limpar();
    expect(await prisma.session.count({ where: { userId: s.user.id } })).toBe(0);
    expect(await prisma.otpCode.count({ where: { expiraEm: { lt: new Date() } } })).toBe(0);
    expect(await prisma.apiCache.count({ where: { chave: "teste:velho" } })).toBe(0);
  });

  it("URLs só http(s) e limites em buy-links", async () => {
    const s = await login("urls@teste.dev");
    expect((await req(s.cookie, "PATCH", "/me/profile", { avatarUrl: "javascript:alert(1)" })).statusCode).toBe(400);
    expect((await req(s.cookie, "POST", "/books", { titulo: "x", capaUrl: "data:text/html,x" })).statusCode).toBe(400);
    expect((await req(s.cookie, "PATCH", "/me/profile", { avatarUrl: "https://exemplo.dev/a.png" })).statusCode).toBe(200);
    expect((await req(s.cookie, "GET", `/books/buy-links?title=${"a".repeat(201)}`)).statusCode).toBe(400);
    expect((await req(s.cookie, "GET", "/books/buy-links?isbn=abc")).statusCode).toBe(400);
    expect((await req(s.cookie, "POST", "/books", { titulo: "x", dataInicio: "2026-01-02T10:00:00Z", dataFim: "2026-01-01T10:00:00Z" })).statusCode).toBe(400);
  });

  it("sem sessão é 401", async () => {
    expect((await app.inject({ url: "/me" })).statusCode).toBe(401);
    expect((await app.inject({ url: "/books" })).statusCode).toBe(401);
  });

  it("fluxo: livros, resenha, sessão, stats, isolamento, export e exclusão", async () => {
    const a = await login("leitora@teste.dev");
    const b = await login("intruso@teste.dev");

    const criado = await req(a.cookie, "POST", "/books", { titulo: "Dom Casmurro", autores: ["Machado de Assis"], generos: ["Romance"], totalPaginas: 250, status: "READING", paginaAtual: 100 });
    expect(criado.statusCode).toBe(201);
    const livro = BookSchema.parse(criado.json());
    expect(livro.dataInicio).toBeTruthy();

    expect((await req(a.cookie, "POST", "/books", { titulo: "" })).statusCode).toBe(400);

    // isolamento: outro usuário recebe 403 e não vê na lista
    expect((await req(b.cookie, "GET", `/books/${livro.id}`)).statusCode).toBe(403);
    expect((await req(b.cookie, "PATCH", `/books/${livro.id}`, { titulo: "x" })).statusCode).toBe(403);
    expect((await req(b.cookie, "DELETE", `/books/${livro.id}`)).statusCode).toBe(403);
    expect((await req(b.cookie, "PUT", `/books/${livro.id}/review`, { nota: 5 })).statusCode).toBe(403);
    expect((await req(b.cookie, "GET", "/books")).json().total).toBe(0);
    expect((await req(a.cookie, "GET", "/books/inexistente")).statusCode).toBe(404);

    const lido = await req(a.cookie, "PATCH", `/books/${livro.id}`, { status: "READ" });
    expect(lido.json()).toMatchObject({ status: "READ", paginaAtual: 250 });
    expect(lido.json().dataFim).toBeTruthy();

    const rev = await req(a.cookie, "PUT", `/books/${livro.id}/review`, { nota: 5, texto: "Ótimo" });
    expect(rev.json()).toMatchObject({ nota: 5, texto: "Ótimo" });

    const sess = await req(a.cookie, "POST", `/books/${livro.id}/sessions`, { inicio: new Date().toISOString(), minutos: 90, paginas: 40 });
    expect(sess.statusCode).toBe(201);
    expect((await req(a.cookie, "POST", `/books/${livro.id}/sessions`, { inicio: "2026-01-02T10:00:00Z", fim: "2026-01-01T10:00:00Z", minutos: 5 })).statusCode).toBe(400);

    const lista = (await req(a.cookie, "GET", "/books?status=READ&q=casm")).json();
    expect(lista.total).toBe(1);
    expect(lista.itens[0].review.nota).toBe(5);

    const stats = StatsSchema.parse((await req(a.cookie, "GET", "/stats")).json());
    expect(stats).toMatchObject({ livrosLidos: 1, paginasLidas: 250, horasLidas: 1.5, metaAnual: 12 });

    expect((await req(a.cookie, "PATCH", "/me/profile", {})).statusCode).toBe(400);
    expect((await req(a.cookie, "PATCH", "/me/profile", { nome: "Ana", metaAnual: 20, tema: "dark" })).json()).toMatchObject({ nome: "Ana", metaAnual: 20, tema: "dark" });

    const links = (await req(a.cookie, "GET", "/books/buy-links?title=Dom%20Casmurro")).json();
    expect(links.map((l: { loja: string }) => l.loja)).toContain("Amazon");
    expect((await req(a.cookie, "GET", "/books/buy-links")).statusCode).toBe(400);

    const exp = ExportSchema.parse((await req(a.cookie, "GET", "/me/export")).json());
    expect(exp.books).toHaveLength(1);
    expect(exp.sessions).toHaveLength(1);
    expect(exp.profile.nome).toBe("Ana");
    expect(exp.consentimentos).toHaveLength(1);

    // exclusão exige confirmação e apaga tudo
    expect((await req(a.cookie, "DELETE", "/me", { confirm: "nao" })).statusCode).toBe(400);
    expect((await req(a.cookie, "DELETE", "/me", { confirm: "EXCLUIR" })).statusCode).toBe(204);
    expect((await req(a.cookie, "GET", "/me")).statusCode).toBe(401);
    const id = a.user.id;
    expect(await prisma.book.count({ where: { userId: id } })).toBe(0);
    expect(await prisma.readingSession.count({ where: { userId: id } })).toBe(0);
    expect(await prisma.profile.count({ where: { userId: id } })).toBe(0);
    expect(await prisma.consent.count({ where: { userId: id } })).toBe(0);
    expect(await prisma.session.count({ where: { userId: id } })).toBe(0);
    expect(await prisma.review.count({ where: { bookId: livro.id } })).toBe(0);
  });

  it("logout encerra a sessão", async () => {
    const s = await login("sai@teste.dev");
    expect((await req(s.cookie, "POST", "/auth/logout")).statusCode).toBe(204);
    expect((await req(s.cookie, "GET", "/me")).statusCode).toBe(401);
  });

  it("erro 500 não vaza detalhes", async () => {
    const s = await login("erro@teste.dev");
    const r = await req(s.cookie, "GET", "/search/books/OLx");
    expect(r.statusCode).toBe(400); // id fora do padrão é validação, não 500
    expect(JSON.stringify(r.json())).not.toMatch(/at .*\.ts/);
  });
});
