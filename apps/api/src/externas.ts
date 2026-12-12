import type { SearchBook } from "@tomo/shared";
import { comCache, getJson } from "./cache.js";
import { env } from "./env.js";

const H = 3600_000;
const OL = "https://openlibrary.org/search.json";
const CAMPOS = "key,title,author_name,subject,isbn,cover_i,number_of_pages_median";

function paraLivro(d: any): SearchBook {
  const isbns: string[] = d.isbn ?? [];
  return {
    openLibraryId: String(d.key).replace("/works/", ""),
    isbn: isbns.find((i) => i.length === 13) ?? isbns.find((i) => i.length === 10) ?? null,
    titulo: d.title,
    autores: d.author_name ?? [],
    generos: (d.subject ?? []).slice(0, 5),
    capaUrl: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : null,
    paginas: d.number_of_pages_median ?? null,
  };
}

// Busca no Open Library. Falha externa sem cache vira lista vazia.
export async function olBuscar(params: Record<string, string>, limit: number): Promise<SearchBook[]> {
  const qs = new URLSearchParams({ ...params, limit: String(limit), fields: CAMPOS });
  const r = await comCache(`ol:${qs}`, 24 * H, async () => {
    const j = await getJson(`${OL}?${qs}`);
    return (j.docs as any[]).filter((d) => d.key && d.title).map(paraLivro);
  });
  return r ?? [];
}

export const olPorId = async (id: string) => (await olBuscar({ q: `key:/works/${id}` }, 1))[0] ?? null;

type Google = { descricao: string | null; buyLink: string | null };

// Google Books: descrição e link de compra. Chave opcional; sem resposta devolve vazio.
export async function googleBooks(isbn: string | null, titulo: string, autor?: string): Promise<Google> {
  const q = isbn ? `isbn:${isbn}` : `intitle:${titulo}${autor ? `+inauthor:${autor}` : ""}`;
  const qs = new URLSearchParams({ q, maxResults: "1", fields: "items(volumeInfo(description),saleInfo(buyLink))" });
  if (env.GOOGLE_BOOKS_API_KEY) qs.set("key", env.GOOGLE_BOOKS_API_KEY);
  const r = await comCache<Google>(`gb:${q}`, 7 * 24 * H, async () => {
    const it = (await getJson(`https://www.googleapis.com/books/v1/volumes?${qs}`)).items?.[0];
    const d: string | undefined = it?.volumeInfo?.description;
    return { descricao: d ? d.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() : null, buyLink: it?.saleInfo?.buyLink ?? null };
  });
  return r ?? { descricao: null, buyLink: null };
}
