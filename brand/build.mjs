import sharp from 'sharp';
import { writeFileSync } from 'node:fs';
const R = '#D42A1A', Y = '#FFCF24', K = '#14110F', P = '#FBF6EC'; // red.500, yellow.400, ink.900, paper
const out = (f, s) => writeFileSync(new URL(f, import.meta.url), s);
const svg = (vb, inner, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"${extra}>${inner}</svg>\n`;

// Simbolo em grade 64x64: lombada vermelha, marcador amarelo com entalhe em V, cunha preta diagonal (base).
const BOOK = (r, y, k) => `<rect x="12" y="6" width="40" height="52" fill="${r}"/><path d="M28 6h14v26l-7-6-7 6z" fill="${y}"/><path d="M12 46 52 38v20H12z" fill="${k}"/>`;
const symbol = BOOK(R, Y, K);
// Letras T O M O como formas (altura 40, traco 9), sem fonte.
const T = `<path d="M0 0h32v9H20.5v31h-9V9H0z"/>`;
const O = (x) => `<circle cx="${x}" cy="20" r="15.5" fill="none" stroke="${K}" stroke-width="9"/>`;
const M = `<path d="M0 40V0h9.5L22 20 34.5 0H44v40h-9V16L22 37 9 16v24z"/>`;
const word = `<g fill="${K}" transform="translate(84 12)">${T}${O(58)}<g transform="translate(84 0)">${M}</g>${O(154)}</g>`;
// T 0-32, O 38-78, M 84-128, O 134-174
const wmViewBox = '0 0 262 64';
out('logo.svg', svg('0 0 64 64', symbol, ' role="img" aria-label="Tomo"'));
out('logo-wordmark.svg', svg(wmViewBox, `<g transform="translate(0 0)">${symbol}</g>${word}`, ' role="img" aria-label="Tomo"'));
// Mono: corpo em ink com marcador e cunha vazados (mascara), uma cor so.
out('logo-mono.svg', svg('0 0 64 64', `<mask id="m"><rect width="64" height="64" fill="#fff"/><path d="M28 6h14v26l-7-6-7 6z"/><path d="M12 43.4 52 35.4v3.2L12 46.6z"/></mask><rect x="12" y="6" width="40" height="52" fill="${K}" mask="url(#m)"/>`, ' role="img" aria-label="Tomo"'));
const tile = (rx, s) => svg('0 0 64 64', `<rect width="64" height="64" rx="${rx}" fill="${P}"/><g transform="translate(${32 - 32 * s} ${32 - 32 * s}) scale(${s})">${symbol}</g>`);
out('favicon.svg', tile(12, 0.95));
const icon = (s) => Buffer.from(tile(0, s)); // cheio, sem cantos (SO/launcher mascara); 0.72 deixa area segura
const png = (b, n) => sharp(b).resize(n, n).png().toBuffer();
const fav = Buffer.from(tile(12, 0.95));
const files = { 'icon-192.png': [icon(0.72), 192], 'icon-512.png': [icon(0.72), 512], 'apple-touch-icon.png': [icon(0.72), 180] };
for (const [f, [b, n]] of Object.entries(files)) out(f, await png(b, n));
// ICO com PNGs embutidos (16/32/48)
const sizes = [16, 32, 48], pngs = await Promise.all(sizes.map(n => png(fav, n)));
const head = Buffer.alloc(6); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let off = 6 + 16 * sizes.length;
const dir = sizes.map((n, i) => { const e = Buffer.alloc(16); e[0] = n; e[1] = n; e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(pngs[i].length, 8); e.writeUInt32LE(off, 12); off += pngs[i].length; return e; });
out('favicon.ico', Buffer.concat([head, ...dir, ...pngs]));
// previews para inspecao visual
for (const n of [16, 32]) out(`out/fav-${n}.png`, await png(fav, n));
out('out/fav-16-x8.png', await sharp(await png(fav, 16)).resize(128, 128, { kernel: 'nearest' }).png().toBuffer());
out('out/wordmark.png', await sharp(Buffer.from(svg(wmViewBox, `<rect width="262" height="64" fill="${P}"/><g>${symbol}</g>${word}`)), { density: 300 }).png().toBuffer());
out('out/mono.png', await sharp(new URL('./logo-mono.svg', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'), { density: 600 }).flatten({ background: P }).png().toBuffer());
console.log('ok');
