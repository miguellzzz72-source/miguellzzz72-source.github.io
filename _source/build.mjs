// ============================================================================
// Gerador estático do portfólio — sem dependências externas.
// Uso: node build.mjs [--out dist]
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { profile, projects, copy } from './src/content.mjs';
import { homePage, projectPage, notFoundPage, paths, BASE, fmt } from './src/render.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const argOut = process.argv.indexOf('--out');
const OUT = argOut > -1 ? path.resolve(process.cwd(), process.argv[argOut + 1]) : path.resolve(ROOT, 'dist');
const SRC = path.join(ROOT, 'src');
const ASSETS = path.join(SRC, 'assets');

// Snapshot do GitHub (gerado por scripts/sync-github.mjs — roda sozinho no Actions)
const SNAP_PATH = path.join(SRC, 'data', 'github.json');
if (!fs.existsSync(SNAP_PATH)) {
  throw new Error('Falta src/data/github.json — rode: node scripts/sync-github.mjs');
}
const snap = JSON.parse(fs.readFileSync(SNAP_PATH, 'utf8'));
const totalContrib = snap.contributions.total;
const firstDate = snap.contributions.first;
const lastDate = snap.contributions.last;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function rmrf(p) {
  fs.rmSync(p, { recursive: true, force: true });
}
function write(rel, content) {
  const dest = path.join(BUILD, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, content);
  return dest;
}
function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const s = path.join(from, entry.name);
    const d = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}
function walk(dir, base = dir) {
  let out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out = out.concat(walk(p, base));
    else out.push(path.relative(base, p).split(path.sep).join('/'));
  }
  return out;
}

// ---------------------------------------------------------------------------
// Build
// ---------------------------------------------------------------------------
// O build sempre acontece numa pasta temporária própria. Só depois os arquivos
// são copiados para o destino — assim `--out <pasta>` nunca apaga nada que já
// exista no destino (ex.: `node build.mjs --out ..` dentro de `_source/`).
if (path.resolve(OUT) === path.resolve(ROOT)) {
  throw new Error('--out não pode apontar para a própria pasta do gerador.');
}
if (path.resolve(OUT) === path.parse(path.resolve(OUT)).root) {
  throw new Error('--out não pode apontar para a raiz do disco.');
}
const DEFAULT_OUT = path.resolve(ROOT, 'dist');
const BUILD = path.join(ROOT, '.build-tmp');
rmrf(BUILD);
fs.mkdirSync(BUILD, { recursive: true });

// 1) assets estáticos
copyDir(ASSETS, path.join(BUILD, 'assets'));
write('assets/css/styles.css', fs.readFileSync(path.join(SRC, 'styles.css'), 'utf8'));

// 2) dados das contribuições para o heatmap
write(
  'assets/js/contributions.js',
  `/* Gerado por build.mjs — dados públicos do GitHub (${firstDate} a ${lastDate}). */\nwindow.__CONTRIB__=${JSON.stringify({
    total: totalContrib,
    first: firstDate,
    last: lastDate,
    days: snap.contributions.days,
  })};\n`
);

// 3) páginas
const pages = [];
pages.push(['index.html', homePage('pt', snap)]);
pages.push(['en/index.html', homePage('en', snap)]);
projects.forEach((p, i) => {
  pages.push([`projetos/${p.slug}/index.html`, projectPage('pt', p, i, snap)]);
  pages.push([`en/projects/${p.slug}/index.html`, projectPage('en', p, i, snap)]);
});
pages.push(['404.html', notFoundPage('pt', snap)]);
pages.push(['en/404.html', notFoundPage('en', snap)]);
pages.forEach(([rel, html]) => write(rel, html));

// 4) favicon SVG + manifest + robots + sitemap + llms.txt
const favSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#09090b"/>
  <g fill="#fafafa" transform="translate(10.4 20) scale(0.1)">
    <rect x="48" y="0" width="48" height="48"/><rect x="96" y="0" width="48" height="48"/><rect x="144" y="0" width="48" height="48"/>
    <rect x="144" y="48" width="48" height="48"/><rect x="144" y="96" width="48" height="48"/>
    <rect x="0" y="144" width="48" height="48"/><rect x="144" y="144" width="48" height="48"/>
    <rect x="48" y="192" width="48" height="48"/><rect x="96" y="192" width="48" height="48"/>
    <rect x="240" y="0" width="48" height="48"/><rect x="240" y="48" width="48" height="48"/><rect x="240" y="96" width="48" height="48"/>
    <rect x="240" y="144" width="48" height="48"/><rect x="240" y="192" width="48" height="48"/>
    <rect x="288" y="192" width="48" height="48"/><rect x="336" y="192" width="48" height="48"/><rect x="384" y="192" width="48" height="48"/>
  </g>
</svg>
`;
write('favicon.svg', favSvg);

write(
  'manifest.webmanifest',
  JSON.stringify(
    {
      name: `${profile.name} — ${copy.pt.role}`,
      short_name: profile.name,
      description: copy.pt.description,
      start_url: '/',
      display: 'standalone',
      background_color: '#ffffff',
      theme_color: '#ffffff',
      lang: 'pt-BR',
      icons: [
        { src: '/assets/img/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/assets/img/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
      ],
    },
    null,
    2
  )
);

write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`);
write('.nojekyll', '');

const urls = [
  { loc: '/', pt: '/', en: '/en/', priority: '1.0' },
  { loc: '/en/', pt: '/', en: '/en/', priority: '0.9' },
  ...projects.flatMap((p) => [
    { loc: paths.project('pt', p.slug), pt: paths.project('pt', p.slug), en: paths.project('en', p.slug), priority: '0.8' },
    { loc: paths.project('en', p.slug), pt: paths.project('pt', p.slug), en: paths.project('en', p.slug), priority: '0.7' },
  ]),
];
const today = new Date().toISOString().slice(0, 10);
write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls
  .map(
    (u) => `  <url>
    <loc>${BASE}${u.loc}</loc>
    <lastmod>${today}</lastmod>
    <xhtml:link rel="alternate" hreflang="pt-BR" href="${BASE}${u.pt}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${BASE}${u.en}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${BASE}${u.pt}"/>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`
);

write(
  'llms.txt',
  `# ${profile.name} — ${copy.pt.role}

> ${copy.en.description}

## Páginas / Pages

- [Início (pt-BR)](${BASE}/): portfólio em português — projetos, stack, jornada e contato.
- [Home (en)](${BASE}/en/): English version of the portfolio — projects, stack, journey and contact.

## Projetos / Projects

${projects
  .map((p) => `- [${p.pt.title}](${BASE}${paths.project('pt', p.slug)}): ${p.pt.tagline} (${p.lang}, ${p.license}) — ${p.repo}`)
  .join('\n')}

## Outros repositórios / More repositories (sincronizados automaticamente)

${(snap.otherRepos || []).map((r) => `- [${r.name}](${r.url})${r.description ? `: ${r.description}` : ''}${r.language ? ` (${r.language})` : ''}`).join('\n') || '- (nenhum)'}

## GitHub (atualizado automaticamente em ${snap.generatedAt})

- Estrelas: ${snap.totals.stars} · Repositórios públicos: ${snap.profile.publicRepos} · Seguidores: ${snap.profile.followers}
- Contribuições (últimos 12 meses, ${firstDate} a ${lastDate}): ${totalContrib}
- Linguagens por bytes de código: ${(snap.languages || []).map((l) => `${l.name} ${l.pct}%`).join(', ')}

## Links

- GitHub: ${profile.github}
- X / Twitter: ${profile.x}
- E-mail: ${profile.email}
- Código do site: ${profile.repo}
`
);

write(
  'vercel.json',
  JSON.stringify(
    {
      $schema: 'https://openapi.vercel.sh/vercel.json',
      headers: [
        {
          source: '/assets/(.*)',
          headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
        },
      ],
    },
    null,
    2
  )
);

// ---------------------------------------------------------------------------
// Publicação no destino final
// ---------------------------------------------------------------------------
const files = walk(BUILD);
let bytes = 0;
for (const f of files) bytes += fs.statSync(path.join(BUILD, f)).size;

if (path.resolve(OUT) === DEFAULT_OUT) {
  // destino padrão (dist/): pode ser recriado do zero com segurança
  rmrf(OUT);
}
copyDir(BUILD, OUT);
rmrf(BUILD);

// ---------------------------------------------------------------------------
// Relatório
// ---------------------------------------------------------------------------
console.log(`site gerado em ${OUT}`);
console.log(`  ${files.length} arquivos, ${(bytes / 1024).toFixed(1)} KB`);
console.log(`  github: ${fmt(snap.totals.stars, 'pt-BR')} estrelas · ${snap.profile.publicRepos} repos · ${fmt(totalContrib, 'pt-BR')} contribuições (${firstDate} → ${lastDate})`);
console.log(`  sincronizado em: ${snap.generatedAt}`);
console.log(`  páginas: ${pages.length}`);
