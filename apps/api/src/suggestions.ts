import type { SearchBook } from "@tomo/shared";
import { olBuscar } from "./externas.js";

type Livro = { titulo: string; autores: string[]; generos: string[]; openLibraryId: string | null; isbn: string | null };

export const top = (itens: string[][], n: number) => {
  const c = new Map<string, number>();
  for (const i of itens.flat()) c.set(i, (c.get(i) ?? 0) + 1);
  return [...c].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);
};
export const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

// Sugere a partir dos 2 gêneros e 2 autores mais frequentes; sem histórico (ou sem resultado) cai nos populares.
export async function sugerir(meus: Livro[], max = 12): Promise<SearchBook[]> {
  const buscas = [
    ...top(meus.map((l) => l.generos), 2).map((g) => ({ subject: g })),
    ...top(meus.map((l) => l.autores), 2).map((a) => ({ author: a })),
  ];
  if (!buscas.length) buscas.push({ subject: "fiction" }); // shortcut: popular = melhores notas em "fiction", trocar por lista curada se houver
  const jaTenho = new Set(meus.flatMap((l) => [l.openLibraryId, l.isbn, norm(l.titulo)]).filter(Boolean));
  const vistos = new Set<string>();
  const out: SearchBook[] = [];
  for (const lista of await Promise.all(buscas.map((b) => olBuscar({ ...b, sort: "rating" }, 15)))) {
    for (const l of lista) {
      if (jaTenho.has(l.openLibraryId) || (l.isbn && jaTenho.has(l.isbn)) || jaTenho.has(norm(l.titulo)) || vistos.has(l.openLibraryId)) continue;
      vistos.add(l.openLibraryId);
      out.push(l);
    }
  }
  return out.slice(0, max);
}
