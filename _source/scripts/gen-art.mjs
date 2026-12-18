// Gera as artes vetoriais do portfólio (logo pixel "JL", banner isométrico e skyline do rodapé).
// Uso: node scripts/gen-art.mjs  -> escreve src/art.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// ---------------------------------------------------------------------------
// Pixel grid do monograma "JL" (9 colunas x 5 linhas)
// ---------------------------------------------------------------------------
const COLS = 9;
const ROWS = 5;
const CELL = 48;
const PIXELS = [
  // J
  [1, 0], [2, 0], [3, 0],
  [3, 1], [3, 2],
  [0, 3], [3, 3],
  [1, 4], [2, 4],
  // L
  [5, 0], [5, 1], [5, 2], [5, 3], [5, 4],
  [6, 4], [7, 4], [8, 4],
];

function logoMark() {
  const rects = PIXELS.map(([c, r]) => `<rect x="${c * CELL}" y="${r * CELL}" width="${CELL}" height="${CELL}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${COLS * CELL} ${ROWS * CELL}" fill="currentColor" aria-hidden="true" focusable="false">${rects}</svg>`;
}

// ---------------------------------------------------------------------------
// Banner isométrico: o monograma "JL" extrudado em blocos, com hachura
// ---------------------------------------------------------------------------
function isoBanner() {
  const S = 46; // tamanho da célula no plano
  const H = 46; // altura da extrusão
  const COS = Math.cos(Math.PI / 6);
  const SIN = 0.5;
  const raw = (x, y, z = 0) => [(x - y) * COS * S, (x + y) * SIN * S - z];

  // caixa delimitadora de todos os vértices visíveis
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [c, r] of PIXELS) {
    for (const [x, y, z] of [
      [c, r, H], [c + 1, r, H], [c + 1, r + 1, H], [c, r + 1, H],
      [c + 1, r, 0], [c + 1, r + 1, 0], [c, r + 1, 0],
    ]) {
      const [px, py] = raw(x, y, z);
      minX = Math.min(minX, px); maxX = Math.max(maxX, px);
      minY = Math.min(minY, py); maxY = Math.max(maxY, py);
    }
  }
  const W = 760;
  const Hh = 430;
  const OX = (W - (maxX - minX)) / 2 - minX + 14;
  const OY = (Hh - (maxY - minY)) / 2 - minY + 4;
  const proj = (x, y, z = 0) => {
    const [px, py] = raw(x, y, z);
    return [OX + px, OY + py];
  };
  const pts = (arr) => arr.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');

  const cells = [...PIXELS].sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]) || a[0] - b[0]);

  const parts = [];
  for (const [c, r] of cells) {
    const top = [proj(c, r, H), proj(c + 1, r, H), proj(c + 1, r + 1, H), proj(c, r + 1, H)];
    const right = [proj(c + 1, r, H), proj(c + 1, r + 1, H), proj(c + 1, r + 1, 0), proj(c + 1, r, 0)];
    const left = [proj(c, r + 1, H), proj(c + 1, r + 1, H), proj(c + 1, r + 1, 0), proj(c, r + 1, 0)];
    parts.push(`<polygon class="iso-side iso-right" points="${pts(right)}"/>`);
    parts.push(`<polygon class="iso-side iso-left" points="${pts(left)}"/>`);
    parts.push(`<polygon class="iso-top" points="${pts(top)}"/>`);
  }

  // Anotação de ângulo 30° colada no canto superior direito do monograma
  const [vx, vy] = proj(4, 0, H);
  const len = 58;
  const r = 24;
  const a1 = [vx + len * Math.cos(Math.PI / 6), vy + len * Math.sin(Math.PI / 6)];
  const a2 = [vx + len * Math.cos(Math.PI / 6), vy - len * Math.sin(Math.PI / 6)];
  const arc = `M ${(vx + r * Math.cos(Math.PI / 6)).toFixed(2)} ${(vy + r * Math.sin(Math.PI / 6)).toFixed(2)} A ${r} ${r} 0 0 0 ${(vx + r * Math.cos(Math.PI / 6)).toFixed(2)} ${(vy - r * Math.sin(Math.PI / 6)).toFixed(2)}`;

  return `<svg class="iso-banner" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Monograma JL em blocos isométricos">
  <defs>
    <pattern id="isoHatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="7" height="7" class="iso-hatch-bg"/>
      <line x1="0" y1="0" x2="0" y2="7" class="iso-hatch-line"/>
    </pattern>
  </defs>
  <g class="iso-blocks">
    ${parts.join('\n    ')}
  </g>
  <g class="iso-note">
    <line x1="${vx.toFixed(2)}" y1="${vy.toFixed(2)}" x2="${a1[0].toFixed(2)}" y2="${a1[1].toFixed(2)}"/>
    <line x1="${vx.toFixed(2)}" y1="${vy.toFixed(2)}" x2="${a2[0].toFixed(2)}" y2="${a2[1].toFixed(2)}"/>
    <path d="${arc}"/>
    <text x="${(vx + 30).toFixed(2)}" y="${(vy - 2).toFixed(2)}">30°</text>
  </g>
</svg>`;
}

// ---------------------------------------------------------------------------
// Skyline do rodapé: prédios em blueprint com hachura + linha de dimensão 1280
// ---------------------------------------------------------------------------
function skyline() {
  // PRNG determinístico (mulberry32)
  let seed = 20261218;
  const rnd = () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const W = 1280;
  const baseY = 150;
  const topPad = 12;
  const blocks = [];
  let x = 36;
  while (x < W - 110) {
    const bw = 30 + Math.floor(rnd() * 44);
    const maxH = 96 + Math.floor(rnd() * 44);
    let h = 30 + Math.floor(rnd() * maxH);
    // cada prédio é uma pilha de 2-4 blocos com larguras ligeiramente diferentes
    let y = baseY;
    let left = x;
    let width = bw;
    let remaining = h;
    while (remaining > 8) {
      const bh = Math.max(8, Math.min(remaining, 14 + Math.floor(rnd() * 34)));
      const inset = rnd() < 0.55 ? Math.floor(rnd() * 12) : 0;
      const lw = Math.max(14, width - inset * 2);
      blocks.push({ x: left + inset, y: y - bh, w: lw, h: bh });
      y -= bh;
      remaining -= bh;
      left = x + Math.floor(rnd() * 6);
      width = Math.max(18, bw - Math.floor(rnd() * 14));
    }
    x += bw + 10 + Math.floor(rnd() * 24);
  }
  const rects = blocks.map((b, i) => {
    const hatched = i % 3 !== 1;
    return `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" class="sky-block${hatched ? ' is-hatched' : ''}"/>`;
  }).join('\n    ');
  const dimY = baseY + 30;
  return `<svg class="skyline" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 210" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
  <defs>
    <pattern id="skyHatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="6" height="6" class="sky-hatch-bg"/>
      <line x1="0" y1="0" x2="0" y2="6" class="sky-hatch-line"/>
    </pattern>
  </defs>
  <line x1="0" y1="${baseY}" x2="${W}" y2="${baseY}" class="sky-ground"/>
  <g class="sky-buildings">
    ${rects}
  </g>
  <g class="sky-dim">
    <line x1="20" y1="${dimY}" x2="${W - 20}" y2="${dimY}"/>
    <line x1="20" y1="${dimY - 5}" x2="20" y2="${dimY + 5}"/>
    <line x1="${W - 20}" y1="${dimY - 5}" x2="${W - 20}" y2="${dimY + 5}"/>
    <text x="${W / 2}" y="${dimY + 4}">1280</text>
  </g>
</svg>`;
}

const out = `// Arquivo gerado por scripts/gen-art.mjs — não edite à mão.\nexport const logoMark = ${JSON.stringify(logoMark())};\nexport const isoBanner = ${JSON.stringify(isoBanner())};\nexport const skyline = ${JSON.stringify(skyline())};\n`;
fs.writeFileSync(path.join(ROOT, 'src', 'art.mjs'), out);
console.log('src/art.mjs gerado:', out.length, 'bytes');
