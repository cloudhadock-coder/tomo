import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ExportSchema, PromocoesSchema } from "@tomo/shared";
import { filtrar } from "../src/promocoes.js";

const vazio = { interessesGeneros: [], interessesAutores: [] };

describe("filtrar promoções", () => {
  const p = (autor: string, ...generos: string[]) => ({ autor, generos });
  const promos = [p("Machado de Assis", "Romance"), p("Clarice Lispector", "Ficção"), p("Outro", "Terror")];

  it("sem interesse nem estante, lista vazia", () => expect(filtrar(promos, vazio, [])).toEqual([]));
  it("interesse marcado casa sem acento e sem caixa", () => {
    expect(filtrar(promos, { interessesGeneros: ["FICCAO"], interessesAutores: ["machado de assis"] }, [])).toEqual(promos.slice(0, 2));
  });
  it("da estante valem só os 3 mais frequentes, somando grafias diferentes", () => {
    const l = (g: string) => ({ generos: [g], autores: [] });
    const estante = ["a", "a", "b", "b", "c", "c", "terror", "Romance", "romance", "ROMANCE"].map(l);
    expect(filtrar(promos, vazio, estante)).toEqual([promos[0]]);
  });
  it("autor frequente da estante entra mesmo sem nada marcado no perfil", () => {
    expect(filtrar(promos, vazio, [{ generos: [], autores: ["clarice lispector"] }])).toEqual([promos[1]]);
  });
});

describe.skipIf(!process.env.DATABASE_URL)("rotas de promoções (Postgres)", () => {
  let app: Awaited<ReturnType<typeof import("../src/app.js").buildApp>>;
  let prisma: typeof import("../src/db.js").prisma;
  const ORIGIN = { origin: "http://localhost:5173" };
  const codigos = new Map<string, string>();
  const emails = ["promo-a@teste.dev", "promo-b@teste.dev"];
  const ids = ["teste-promo-1", "teste-promo-2"];
  let a: string, b: string;

  const req = (cookie: string, method: string, url: string, payload?: unknown) =>
    app.inject({ method: method as "GET", url, headers: { cookie, ...ORIGIN }, payload: payload as object });
  const lista = async (cookie: string) => PromocoesSchema.parse((await req(cookie, "GET", "/promocoes")).json()).filter((p) => ids.includes(p.id));

  async function login(email: string) {
    await app.inject({ method: "POST", url: "/auth/request-code", headers: ORIGIN, payload: { email, consent: true } });
    await vi.waitFor(() => expect(codigos.has(email)).toBe(true));
    const v = await app.inject({ method: "POST", url: "/auth/verify", headers: ORIGIN, payload: { email, code: codigos.get(email) } });
    return `tomo_session=${v.cookies[0].value}`;
  }
  const limpar = async () => {
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
    await prisma.otpCode.deleteMany({ where: { email: { in: emails } } });
    await prisma.promocao.deleteMany({ where: { id: { in: ids } } });
  };

  beforeAll(async () => {
    const { buildApp } = await import("../src/app.js");
    prisma = (await import("../src/db.js")).prisma;
    app = await buildApp({ enviar: async (e, c) => void codigos.set(e, c) });
    await limpar();
    await prisma.promocao.createMany({
      data: [
        { id: ids[0], titulo: "Livro Um", autor: "Autora Teste", generos: ["Gênero Único"], descricao: "d", precoPromocional: 19.9 },
        { id: ids[1], titulo: "Livro Dois", autor: "Autor Teste Dois", generos: [], descricao: "d" },
      ],
    });
    a = await login(emails[0]);
    b = await login(emails[1]);
  });
  afterAll(async () => {
    await limpar();
    await app.close();
    await prisma.$disconnect();
  });

  it("exige sessão e Origin", async () => {
    expect((await app.inject({ url: "/promocoes" })).statusCode).toBe(401);
    expect((await app.inject({ method: "POST", url: "/promocoes/lidas", headers: { cookie: a } })).statusCode).toBe(403);
  });

  it("interesses inválidos são 400 e não alteram o perfil", async () => {
    expect((await req(a, "PATCH", "/me/profile", { interessesGeneros: [" "] })).statusCode).toBe(400);
    expect((await req(a, "PATCH", "/me/profile", { interessesAutores: Array(21).fill("x") })).statusCode).toBe(400);
    expect((await req(a, "GET", "/me/profile")).json()).toMatchObject(vazio);
    expect(await lista(a)).toEqual([]);
  });

  it("filtra pelos interesses e o estado de lida é de cada usuário", async () => {
    const perfil = { interessesGeneros: ["genero unico"], interessesAutores: [" autor teste dois "] };
    for (const c of [a, b]) expect((await req(c, "PATCH", "/me/profile", perfil)).statusCode).toBe(200);
    const antes = await lista(a);
    expect(antes.map((p) => p.lida)).toEqual([false, false]);
    expect(antes[0]).toMatchObject({ precoPromocional: 19.9, capaUrl: null });
    expect(antes[0].links.length).toBeGreaterThan(0);
    expect(antes[1].precoPromocional).toBeNull();

    for (let i = 0; i < 2; i++) expect((await req(a, "POST", `/promocoes/${ids[0]}/lida`)).statusCode).toBe(204);
    expect((await lista(a)).map((p) => p.lida)).toEqual([true, false]);
    expect((await lista(b)).map((p) => p.lida)).toEqual([false, false]);

    expect((await req(a, "POST", "/promocoes/lidas")).statusCode).toBe(204);
    expect((await lista(a)).map((p) => p.lida)).toEqual([true, true]);
    expect((await lista(b)).map((p) => p.lida)).toEqual([false, false]);
  });

  it("promoção inexistente é 404 e id longo demais é 400", async () => {
    expect((await req(a, "POST", "/promocoes/nao-existe/lida")).statusCode).toBe(404);
    expect((await req(a, "POST", `/promocoes/${"x".repeat(65)}/lida`)).statusCode).toBe(400);
  });

  it("export leva interesses e lidas; excluir a conta apaga as lidas e mantém a promoção", async () => {
    const exp = ExportSchema.parse((await req(a, "GET", "/me/export")).json());
    expect(exp.profile.interessesAutores).toEqual(["autor teste dois"]);
    expect(exp.promocoesLidas.map((l) => l.promocaoId).sort()).toEqual(ids);
    expect(ExportSchema.parse((await req(b, "GET", "/me/export")).json()).promocoesLidas).toEqual([]);

    expect((await req(a, "DELETE", "/me", { confirm: "EXCLUIR" })).statusCode).toBe(204);
    expect(await prisma.promocaoLida.count({ where: { promocaoId: { in: ids } } })).toBe(0);
    expect(await prisma.promocao.count({ where: { id: { in: ids } } })).toBe(2);
  });
});
