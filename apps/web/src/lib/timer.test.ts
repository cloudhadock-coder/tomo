import { describe, expect, it } from "vitest";
import { SessionCreateSchema } from "@tomo/shared";
import { decorrido, iniciar, paraSessao, pausar, retomar } from "./timer";

const T0 = Date.UTC(2026, 0, 1, 10, 0, 0);

describe("cronômetro", () => {
  it("conta só enquanto roda (pausa congela, retomar continua)", () => {
    let s = iniciar("b1", "Livro", T0);
    expect(decorrido(s, T0 + 60_000)).toBe(60_000);
    s = pausar(s, T0 + 60_000);
    expect(decorrido(s, T0 + 600_000)).toBe(60_000);
    s = retomar(s, T0 + 600_000);
    expect(decorrido(s, T0 + 630_000)).toBe(90_000);
  });
  it("pausar/retomar repetidos são idempotentes", () => {
    const s = iniciar("b1", "L", T0);
    expect(retomar(s, T0 + 5)).toBe(s);
    const p = pausar(s, T0 + 1000);
    expect(pausar(p, T0 + 9000)).toBe(p);
  });
  it("sessão: arredonda minutos, mínimo 1, máximo 1440 e passa no schema da API", () => {
    const s = iniciar("b1", "L", T0);
    expect(paraSessao(s, T0 + 10_000).minutos).toBe(1);
    expect(paraSessao(s, T0 + 89 * 60_000).minutos).toBe(89);
    expect(paraSessao(s, T0 + 30 * 3600_000).minutos).toBe(1440);
    expect(SessionCreateSchema.safeParse(paraSessao(s, T0 + 25 * 60_000)).success).toBe(true);
  });
});
