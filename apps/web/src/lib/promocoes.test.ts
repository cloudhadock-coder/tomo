import { describe, expect, it } from "vitest";
import { contarNaoLidas, separarLista } from "./promocoes";

describe("promoções", () => {
  it("conta só as não lidas", () => {
    expect(contarNaoLidas([])).toBe(0);
    expect(contarNaoLidas([{ lida: false }, { lida: true }, { lida: false }])).toBe(2);
  });
  it("separa interesses por vírgula, sem vazios nem repetidos", () => {
    expect(separarLista(" Fantasia, romance,, Fantasia ,")).toEqual(["Fantasia", "romance"]);
    expect(separarLista("  ")).toEqual([]);
  });
});
