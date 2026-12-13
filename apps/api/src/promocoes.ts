import { norm, top } from "./suggestions.js";

type Alvo = { autor: string; generos: string[] };
type Interesses = { interessesGeneros: string[]; interessesAutores: string[] };
type Estante = { generos: string[]; autores: string[] }[];

/** Interesses marcados no perfil + 3 gêneros e 3 autores mais frequentes da estante, sem acento/caixa. */
export function filtrar<P extends Alvo>(promos: P[], perfil: Interesses, estante: Estante): P[] {
  const uniao = (marcados: string[], daEstante: string[][]) => new Set([...marcados.map(norm), ...top(daEstante.map((l) => l.map(norm)), 3)]);
  const generos = uniao(perfil.interessesGeneros, estante.map((l) => l.generos));
  const autores = uniao(perfil.interessesAutores, estante.map((l) => l.autores));
  return promos.filter((p) => autores.has(norm(p.autor)) || p.generos.some((g) => generos.has(norm(g))));
}
