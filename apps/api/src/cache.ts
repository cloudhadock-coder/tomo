import { prisma } from "./db.js";

// Cache em Postgres. Se a API externa falhar, devolve o valor vencido (se houver) ou null.
export async function comCache<T>(chave: string, ttlMs: number, buscar: () => Promise<T>): Promise<T | null> {
  const hit = await prisma.apiCache.findUnique({ where: { chave } });
  if (hit && hit.expiraEm > new Date()) return hit.json as T;
  try {
    const json = await buscar();
    const dados = { json: json as object, expiraEm: new Date(Date.now() + ttlMs) };
    await prisma.apiCache.upsert({ where: { chave }, create: { chave, ...dados }, update: dados });
    return json;
  } catch (e) {
    console.warn(`[tomo] API externa falhou (${chave.slice(0, 60)}): ${(e as Error).message}`);
    return (hit?.json as T) ?? null;
  }
}

export async function getJson(url: string): Promise<any> {
  const r = await fetch(url, { signal: AbortSignal.timeout(6000), headers: { "User-Agent": "Tomo/0.1 (app de leitura)", Accept: "application/json" } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}
