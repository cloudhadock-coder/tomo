import type { SearchBook, Status } from "@tomo/shared";
import type { BookBody } from "../api";

/** Livro da busca -> corpo de POST /books, com datas coerentes com o status escolhido. */
export function livroDaBusca(b: SearchBook, status: Status, agora = new Date()): BookBody {
  const iso = agora.toISOString();
  return {
    titulo: b.titulo, autores: b.autores, generos: b.generos, isbn: b.isbn, capaUrl: b.capaUrl, openLibraryId: b.openLibraryId,
    totalPaginas: b.paginas, status,
    paginaAtual: status === "READ" && b.paginas ? b.paginas : 0,
    dataInicio: status === "WANT" ? null : iso,
    dataFim: status === "READ" ? iso : null,
  };
}
