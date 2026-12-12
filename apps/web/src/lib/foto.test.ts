import { beforeEach, describe, expect, it, vi } from "vitest";
import { apagarFotos, gravarFoto, lerFoto, LIMITE_FOTO, recorte, removerFoto, validarFoto } from "./foto";

beforeEach(() => sessionStorage.clear());

describe("validarFoto", () => {
  it("aceita JPG, PNG e WEBP até 5 MB", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp"]) expect(validarFoto({ type, size: LIMITE_FOTO })).toBeNull();
  });
  it("recusa outro tipo, vazio e acima do limite", () => {
    expect(validarFoto({ type: "image/svg+xml", size: 10 })).toMatch(/JPG/);
    expect(validarFoto({ type: "image/png", size: 0 })).toMatch(/vazio/);
    expect(validarFoto({ type: "image/png", size: LIMITE_FOTO + 1 })).toMatch(/5 MB/);
  });
});

describe("recorte", () => {
  it("corta o quadrado central e limita a 256 sem ampliar", () => {
    expect(recorte(1000, 500)).toEqual({ x: 250, y: 0, lado: 500, destino: 256 });
    expect(recorte(100, 120)).toEqual({ x: 0, y: 10, lado: 100, destino: 100 });
  });
});

describe("armazenamento", () => {
  it("grava por usuário, ignora o que não é imagem e apaga", () => {
    gravarFoto("u1", "data:image/jpeg;base64,AA");
    gravarFoto("u2", "https://exemplo.com/x.jpg");
    expect(lerFoto("u1")).toBe("data:image/jpeg;base64,AA");
    expect(lerFoto("u2")).toBeNull();
    removerFoto("u1");
    expect(lerFoto("u1")).toBeNull();
    gravarFoto("u1", "data:image/png;base64,AA");
    sessionStorage.setItem("outra", "1");
    apagarFotos();
    expect(lerFoto("u1")).toBeNull();
    expect(sessionStorage.getItem("outra")).toBe("1");
  });
  it("cota estourada vira mensagem clara", () => {
    const espiao = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("cheio", "QuotaExceededError"); });
    expect(() => gravarFoto("u1", "data:image/jpeg;base64,AA")).toThrow(/espaço/);
    espiao.mockRestore();
  });
});
