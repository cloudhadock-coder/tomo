import { afterEach, describe, expect, it, vi } from "vitest";
import { api, ApiError, aoSessaoExpirar } from "./api";

const resp = (status: number, corpo?: unknown) => new Response(corpo === undefined ? null : JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });
const user = { id: "u1", email: "a@b.co", criadoEm: "2026-01-01T00:00:00Z", consentimento: { aceitoEm: "2026-01-01T00:00:00Z", versaoPolitica: "2026-01" } };

afterEach(() => { vi.restoreAllMocks(); aoSessaoExpirar(undefined); });

describe("cliente HTTP", () => {
  it("usa base /api, cookies same-origin e valida a resposta", async () => {
    const f = vi.spyOn(globalThis, "fetch").mockResolvedValue(resp(200, user));
    await expect(api.eu()).resolves.toMatchObject({ id: "u1" });
    expect(f).toHaveBeenCalledWith("/api/me", expect.objectContaining({ method: "GET", credentials: "same-origin" }));
  });
  it("envia JSON no corpo e aceita 204", async () => {
    const f = vi.spyOn(globalThis, "fetch").mockResolvedValue(resp(204));
    await api.pedirCodigo({ email: "a@b.co", consent: true });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe("/api/auth/request-code");
    expect(init?.body).toBe(JSON.stringify({ email: "a@b.co", consent: true }));
    expect((init?.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
  });
  it("erro 4xx vira ApiError com a mensagem do servidor", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(resp(401, { erro: "CODIGO_INVALIDO", mensagem: "Código inválido." }));
    await expect(api.verificarCodigo({ email: "a@b.co", code: "123456" })).rejects.toMatchObject({ status: 401, erro: "CODIGO_INVALIDO", message: "Código inválido." });
  });
  it("resposta fora do contrato é rejeitada", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(resp(200, { id: 1 }));
    await expect(api.eu()).rejects.toMatchObject({ erro: "RESPOSTA_INVALIDA" });
  });
  it("falha de rede vira ApiError amigável; abort propaga o original", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new TypeError("fail"));
    await expect(api.eu()).rejects.toBeInstanceOf(ApiError);
    const c = new AbortController(); c.abort();
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new DOMException("abort", "AbortError"));
    await expect(api.buscar("dom", c.signal)).rejects.toMatchObject({ name: "AbortError" });
  });
  it("401 em rota autenticada avisa a sessão expirada; em /me não", async () => {
    const aviso = vi.fn(); aoSessaoExpirar(aviso);
    vi.spyOn(globalThis, "fetch").mockResolvedValue(resp(401, { erro: "NAO_AUTENTICADO", mensagem: "x" }));
    await expect(api.estatisticas()).rejects.toBeInstanceOf(ApiError);
    expect(aviso).toHaveBeenCalledTimes(1);
    await expect(api.eu()).rejects.toBeInstanceOf(ApiError);
    expect(aviso).toHaveBeenCalledTimes(1);
  });
  it("monta query string só com valores presentes", async () => {
    const f = vi.spyOn(globalThis, "fetch").mockResolvedValue(resp(200, { itens: [], total: 0 }));
    await api.livros({ status: "READ", limit: 100 });
    expect(f.mock.calls[0][0]).toBe("/api/books?status=READ&limit=100");
  });
});
