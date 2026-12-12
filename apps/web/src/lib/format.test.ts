import { describe, expect, it } from "vitest";
import { formatClock, formatHoras, formatMinutos, percentual } from "./format";

describe("formatação", () => {
  it("relógio HH:MM:SS", () => {
    expect(formatClock(0)).toBe("00:00:00");
    expect(formatClock(3_725_000)).toBe("01:02:05");
    expect(formatClock(-5)).toBe("00:00:00");
    expect(formatClock(100 * 3600_000)).toBe("100:00:00");
  });
  it("minutos legíveis", () => {
    expect(formatMinutos(45)).toBe("45 min");
    expect(formatMinutos(65)).toBe("1 h 05 min");
    expect(formatMinutos(120)).toBe("2 h");
  });
  it("horas em pt-BR", () => expect(formatHoras(12.5)).toBe("12,5 h"));
  it("percentual limita e evita divisão por zero", () => {
    expect(percentual(50, 200)).toBe(25);
    expect(percentual(300, 200)).toBe(100);
    expect(percentual(5, null)).toBe(0);
    expect(percentual(5, 0)).toBe(0);
  });
});
