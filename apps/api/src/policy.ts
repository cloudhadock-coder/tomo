import { readFileSync } from "node:fs";
import { POLITICA_VERSAO_ATUAL, type Policy } from "@tomo/shared";

// Texto em apps/api/policy/<versão>.md; ao publicar nova versão, criar o arquivo e atualizar POLITICA_VERSAO_ATUAL (shared) e a data abaixo.
const ATUALIZADA_EM = "2026-12-12T00:00:00.000Z";

export const politica = (): Policy => ({
  versao: POLITICA_VERSAO_ATUAL,
  atualizadaEm: ATUALIZADA_EM,
  texto: readFileSync(new URL(`../policy/${POLITICA_VERSAO_ATUAL}.md`, import.meta.url), "utf8"),
});
