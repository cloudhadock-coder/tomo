import { readFileSync, writeFileSync } from 'node:fs';
const t = JSON.parse(readFileSync(new URL('./tokens.json', import.meta.url)));
const get = (p) => p.split('.').reduce((o, k) => o[k], t.color);
const lum = (h) => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
// [texto/primeiro plano, fundo, minimo, uso]  (4.5 = texto normal, 3 = texto grande/UI/grafico)
const pairs = [
  ['ink.900', 'neutral.paper', 4.5, 'texto principal em fundo claro'],
  ['ink.900', 'neutral.white', 4.5, 'texto principal em branco'],
  ['ink.700', 'neutral.paper', 4.5, 'texto secundario'],
  ['ink.500', 'neutral.paper', 4.5, 'texto discreto/legenda'],
  ['red.600', 'neutral.paper', 4.5, 'link / texto vermelho em fundo claro'],
  ['red.500', 'neutral.paper', 3, 'icone/borda/botao grande (nao texto pequeno)'],
  ['neutral.white', 'red.600', 4.5, 'texto em botao primario'],
  ['neutral.white', 'red.500', 4.5, 'texto em botao primario (tom marca)'],
  ['neutral.paper', 'red.700', 4.5, 'texto em bloco vermelho escuro'],
  ['ink.900', 'yellow.500', 4.5, 'texto sobre destaque amarelo'],
  ['ink.900', 'yellow.400', 4.5, 'texto sobre amarelo claro'],
  ['yellow.800', 'neutral.paper', 4.5, 'texto amarelo escuro em fundo claro (aviso)'],
  ['neutral.paper', 'ink.900', 4.5, 'texto em modo escuro'],
  ['ink.200', 'ink.900', 4.5, 'texto secundario em modo escuro'],
  ['yellow.500', 'ink.900', 4.5, 'texto/acento amarelo em modo escuro'],
  ['red.400', 'ink.900', 4.5, 'texto vermelho em modo escuro'],
  ['red.500', 'ink.900', 3, 'vermelho em modo escuro: so UI/icone'],
  ['yellow.400', 'red.500', 3, 'marcador amarelo sobre bloco vermelho (logo)'],
];
let md = '# Contraste WCAG 2.x (gerado por contrast.mjs)\n\nMinimo 4.5 = texto normal AA; 3 = texto grande (>=24px ou 18.66px bold) e componentes de UI/graficos.\n\n| Texto/FG | Fundo/BG | Hex | Razao | Minimo | Status | Uso |\n|---|---|---|---|---|---|---|\n';
let fail = 0;
for (const [f, b, min, uso] of pairs) {
  const r = ratio(get(f), get(b)), ok = r >= min; if (!ok) fail++;
  md += `| ${f} | ${b} | ${get(f)} / ${get(b)} | ${r.toFixed(2)} | ${min} | ${ok ? 'OK' : 'FALHA'} | ${uso} |\n`;
}
writeFileSync(new URL('./CONTRASTE.md', import.meta.url), md);
console.log(md);
if (fail) { console.error(fail + ' par(es) reprovado(s)'); process.exit(1); }
