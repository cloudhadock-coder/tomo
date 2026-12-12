import type { BuyLink } from "@tomo/shared";
import { env as envApp } from "./env.js";

// Só monta URLs de busca. Nenhuma chamada de rede, scraping ou API de loja.
// Para adicionar loja: nova entrada aqui. `busca`: "param" = ?param=termo; "slug" = termo vira /slug-com-hifens.
// `afiliado`: [variável de ambiente, parâmetro da URL], só entra se a variável existir.
type Afiliados = Partial<Record<"AMAZON_AFFILIATE_TAG" | "MERCADOLIVRE_AFFILIATE_ID" | "SHOPEE_AFFILIATE_ID", string>>;
type Loja = { loja: string; base: string; busca: { param: string } | "slug"; afiliado?: [keyof Afiliados, string] };

export const LOJAS: Loja[] = [
  { loja: "Amazon", base: "https://www.amazon.com.br/s", busca: { param: "k" }, afiliado: ["AMAZON_AFFILIATE_TAG", "tag"] },
  { loja: "Mercado Livre", base: "https://lista.mercadolivre.com.br/", busca: "slug", afiliado: ["MERCADOLIVRE_AFFILIATE_ID", "matt_word"] },
  { loja: "Shopee", base: "https://shopee.com.br/search", busca: { param: "keyword" }, afiliado: ["SHOPEE_AFFILIATE_ID", "af_id"] },
  { loja: "Estante Virtual", base: "https://www.estantevirtual.com.br/busca", busca: { param: "q" } },
];

export const slug = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export function buyLinks(
  { isbn, title }: { isbn?: string | null; title?: string | null },
  googleLink?: string | null,
  env: Afiliados = envApp,
): BuyLink[] {
  const termo = (isbn || title || "").trim();
  const links: BuyLink[] = [];
  if (googleLink && /^https:\/\//.test(googleLink)) links.push({ loja: "Google Books", url: googleLink });
  if (!termo) return links;

  for (const l of LOJAS) {
    if (l.busca === "slug" && !slug(termo)) continue; // termo só com símbolos
    let url = l.busca === "slug" ? l.base + encodeURIComponent(slug(termo)) : `${l.base}?${l.busca.param}=${encodeURIComponent(termo)}`;
    const id = l.afiliado && env[l.afiliado[0]];
    if (l.afiliado && id) url += `${url.includes("?") ? "&" : "?"}${l.afiliado[1]}=${encodeURIComponent(id)}`;
    links.push({ loja: l.loja, url });
  }
  return links;
}
