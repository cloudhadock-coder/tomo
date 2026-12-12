import { describe, expect, it } from "vitest";
import { ProfileUpdateSchema } from "@tomo/shared";

describe("interesses do perfil", () => {
  it("apara os itens e não inventa campo ausente", () => {
    expect(ProfileUpdateSchema.parse({ interessesGeneros: [" Romance "] })).toEqual({ interessesGeneros: ["Romance"] });
    expect(ProfileUpdateSchema.parse({ nome: "Ana" })).toEqual({ nome: "Ana" });
  });
  it.each([[["  "]], [["a".repeat(81)]], [Array(21).fill("a")], ["Romance"], [null]])("recusa %j", (v) => {
    expect(ProfileUpdateSchema.safeParse({ interessesAutores: v }).success).toBe(false);
  });
});
