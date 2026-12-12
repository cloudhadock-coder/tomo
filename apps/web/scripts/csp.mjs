// Pós-build: troca __TEMA_HASH__ no snippet de segurança pelo sha256 do script inline do tema (CSP sem 'unsafe-inline').
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const m = readFileSync("dist/index.html", "utf8").match(/<script>([\s\S]*?)<\/script>/);
if (!m) throw new Error("script inline do tema não encontrado em dist/index.html");
// O parser HTML normaliza CRLF para LF antes do hash da CSP (checkout no Windows): normalizar aqui também.
const hash = createHash("sha256").update(m[1].replace(/\r\n?/g, "\n")).digest("base64");
const alvo = "snippets/seguranca.conf";
const conf = readFileSync(alvo, "utf8");
if (!conf.includes("__TEMA_HASH__")) throw new Error("placeholder ausente em " + alvo);
writeFileSync(alvo, conf.replaceAll("__TEMA_HASH__", hash));
console.log("CSP hash do tema:", hash);
