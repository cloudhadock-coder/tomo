import { describe, expect, it } from "vitest";
import { avaliarOtp, gerarCodigo, hashCodigo, type OtpEstado } from "../src/otp.js";

const P = "pepper";
const agora = new Date("2026-01-01T12:00:00Z");
const base = (o: Partial<OtpEstado> = {}): OtpEstado => ({ codeHash: hashCodigo("a@b.com", "123456", P), expiraEm: new Date(+agora + 600_000), tentativas: 0, usadoEm: null, ...o });

describe("otp", () => {
  it("gera 6 dígitos", () => {
    for (let i = 0; i < 200; i++) expect(gerarCodigo()).toMatch(/^\d{6}$/);
  });
  it("aceita código certo", () => expect(avaliarOtp(base(), "a@b.com", "123456", agora, P)).toBe("ok"));
  it("rejeita código errado, e-mail trocado e pepper trocado", () => {
    expect(avaliarOtp(base(), "a@b.com", "000000", agora, P)).toBe("invalido");
    expect(avaliarOtp(base(), "x@b.com", "123456", agora, P)).toBe("invalido");
    expect(avaliarOtp(base(), "a@b.com", "123456", agora, "outro")).toBe("invalido");
  });
  it("expira em 10 minutos", () => {
    expect(avaliarOtp(base(), "a@b.com", "123456", new Date(+agora + 599_000), P)).toBe("ok");
    expect(avaliarOtp(base(), "a@b.com", "123456", new Date(+agora + 600_000), P)).toBe("expirado");
  });
  it("bloqueia após 5 tentativas mesmo com código certo", () => {
    expect(avaliarOtp(base({ tentativas: 4 }), "a@b.com", "123456", agora, P)).toBe("ok");
    expect(avaliarOtp(base({ tentativas: 5 }), "a@b.com", "123456", agora, P)).toBe("tentativas");
  });
  it("uso único", () => expect(avaliarOtp(base({ usadoEm: agora }), "a@b.com", "123456", agora, P)).toBe("usado"));
});
