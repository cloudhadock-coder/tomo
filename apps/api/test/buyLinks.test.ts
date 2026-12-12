import { describe, expect, it } from "vitest";
import { buyLinks, slug } from "../src/buyLinks.js";

const lojas = (l: ReturnType<typeof buyLinks>) => Object.fromEntries(l.map((x) => [x.loja, x.url]));

describe("buyLinks", () => {
  it("com ISBN busca pelo ISBN", () => {
    const l = lojas(buyLinks({ isbn: "9788535914849", title: "1984" }, null, {}));
    expect(l["Amazon"]).toBe("https://www.amazon.com.br/s?k=9788535914849");
    expect(l["Shopee"]).toBe("https://shopee.com.br/search?keyword=9788535914849");
    expect(l["Mercado Livre"]).toBe("https://lista.mercadolivre.com.br/9788535914849");
    expect(l["Estante Virtual"]).toBe("https://www.estantevirtual.com.br/busca?q=9788535914849");
  });

  it("só título: Mercado Livre usa slug com hifens sem acentos", () => {
    const l = lojas(buyLinks({ title: "A Hora da Estrela" }, null, {}));
    expect(l["Amazon"]).toBe("https://www.amazon.com.br/s?k=A%20Hora%20da%20Estrela");
    expect(l["Mercado Livre"]).toBe("https://lista.mercadolivre.com.br/a-hora-da-estrela");
  });

  it("escapa acentos, &, #, espaços e aspas", () => {
    const t = 'João & "Maria" #1: Memórias';
    const l = lojas(buyLinks({ title: t }, null, {}));
    expect(l["Amazon"]).toBe("https://www.amazon.com.br/s?k=Jo%C3%A3o%20%26%20%22Maria%22%20%231%3A%20Mem%C3%B3rias");
    expect(l["Mercado Livre"]).toBe("https://lista.mercadolivre.com.br/joao-maria-1-memorias");
    for (const url of Object.values(l)) expect(new URL(url).protocol).toBe("https:");
    expect(new URL(l["Shopee"]).searchParams.get("keyword")).toBe(t);
  });

  it("título só com símbolos pula o Mercado Livre", () => {
    expect(lojas(buyLinks({ title: "#&" }, null, {}))["Mercado Livre"]).toBeUndefined();
    expect(slug("Ação & Reação")).toBe("acao-reacao");
  });

  it("Google Books vem primeiro; sem link ou link inseguro, não aparece", () => {
    const g = "https://play.google.com/store/books/details?id=abc&source=gbs_api";
    expect(buyLinks({ title: "x" }, g, {})[0]).toEqual({ loja: "Google Books", url: g });
    expect(buyLinks({ title: "x" }, null, {})[0].loja).toBe("Amazon");
    expect(buyLinks({ title: "x" }, "javascript:alert(1)", {}).some((l) => l.loja === "Google Books")).toBe(false);
  });

  it("sem isbn nem título devolve só o Google (se houver)", () => {
    expect(buyLinks({}, null, {})).toEqual([]);
  });

  it("afiliado só entra quando definido", () => {
    const sem = lojas(buyLinks({ title: "Dom Casmurro" }, null, {}));
    expect(sem["Amazon"]).not.toContain("tag=");
    const com = lojas(buyLinks({ title: "Dom Casmurro" }, null, { AMAZON_AFFILIATE_TAG: "tomo-20", SHOPEE_AFFILIATE_ID: "123", MERCADOLIVRE_AFFILIATE_ID: "ml 9" }));
    expect(com["Amazon"]).toBe("https://www.amazon.com.br/s?k=Dom%20Casmurro&tag=tomo-20");
    expect(com["Shopee"]).toBe("https://shopee.com.br/search?keyword=Dom%20Casmurro&af_id=123");
    expect(com["Mercado Livre"]).toBe("https://lista.mercadolivre.com.br/dom-casmurro?matt_word=ml%209");
    expect(com["Estante Virtual"]).toBe("https://www.estantevirtual.com.br/busca?q=Dom%20Casmurro");
  });
});
