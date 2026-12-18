// Renderizadores HTML (pt-BR e en) — usados por build.mjs.
// Recebem o snapshot `snap` (src/data/github.json, gerado por scripts/sync-github.mjs)
// para que números, projetos e repositórios fiquem sempre atualizados sozinhos.
import { profile, projects, copy } from './content.mjs';
import { ic } from './icons.mjs';
import { logoMark, isoBanner, skyline } from './art.mjs';

export const BASE = 'https://miguellzzz72-source.github.io';

export const paths = {
  home: (lang) => (lang === 'pt' ? '/' : '/en/'),
  project: (lang, slug) => (lang === 'pt' ? `/projetos/${slug}/` : `/en/projects/${slug}/`),
};

export const fmt = (n, locale) => new Intl.NumberFormat(locale).format(n);

export function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ---------------------------------------------------------------------------
// Datas (sempre em pt-BR/en, fuso de São Paulo quando há hora)
// ---------------------------------------------------------------------------
const MONTHS = {
  pt: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

/** "2025-12-14" → "14 dez 2025" */
export function fmtDay(iso, lang) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${MONTHS[lang][m - 1]} ${y}`;
}

/** "2026-12-17T17:03:43Z" → "dez 2026" */
export function fmtMonthYear(iso, lang) {
  const d = new Date(iso);
  return `${MONTHS[lang][d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** ISO → "18 dez 2026, 03:23" no fuso de São Paulo */
export function fmtDateTime(iso, lang) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date(iso));
  const get = (t) => parts.find((p) => p.type === t)?.value || '';
  const day = Number(get('day'));
  const month = Number(get('month'));
  return `${day} ${MONTHS[lang][month - 1]} ${get('year')}, ${get('hour')}:${get('minute')}`;
}

// ---------------------------------------------------------------------------
// Placeholders dinâmicos nos textos ({stars}, {repos}, {followers}, {contrib})
// ---------------------------------------------------------------------------
function interpolate(str, snap, locale) {
  return String(str)
    .replace(/\{stars\}/g, fmt(snap.totals.stars, locale))
    .replace(/\{repos\}/g, fmt(snap.profile.publicRepos, locale))
    .replace(/\{followers\}/g, fmt(snap.profile.followers, locale))
    .replace(/\{contrib\}/g, fmt(snap.totals.contributions, locale));
}

// Dados ao vivo dos projetos em destaque (com fallback para o conteúdo curado).
// O botão "Abrir site" usa o campo demo curado; se não houver, usa o homepage
// do GitHub automaticamente — desde que a URL não pertença a outro projeto
// (ex.: um homepage copiado por engano de outro repositório é ignorado).
function normalizeUrl(u) {
  return String(u || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/+$/, '');
}

function resolveLive(snap) {
  const featured = snap.featured || {};
  const out = {};
  const used = new Map();
  for (const p of projects) {
    const live = featured[p.slug] || {};
    out[p.slug] = {
      stars: live.stars ?? p.stars,
      license: live.license || p.license,
      language: live.language || p.lang,
      pushedAt: live.pushedAt || null,
      demo: p.demo || null,
      candidate: live.homepage || null,
    };
    if (p.demo) used.set(normalizeUrl(p.demo), p.slug);
  }
  for (const p of projects) {
    const o = out[p.slug];
    if (!o.demo && o.candidate) {
      const norm = normalizeUrl(o.candidate);
      if (!used.has(norm)) {
        o.demo = o.candidate;
        used.set(norm, p.slug);
      }
    }
    delete o.candidate;
  }
  return out;
}

function inkArrow() {
  return `<svg class="ink-arrow" viewBox="0 0 36 36" aria-hidden="true"><path d="M32 4C20 5 10 12 7 29"/><path d="M2 22l5 7 7-5"/></svg>`;
}

// ---------------------------------------------------------------------------
// <head>
// ---------------------------------------------------------------------------
function head({ lang, title, description, path, altPt, altEn, jsonLd }) {
  const c = copy[lang];
  const canonical = BASE + path;
  const ogImage = BASE + '/assets/img/og.png';
  return `<!doctype html>
<html lang="${c.htmlLang}" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="author" content="${profile.name}">
<meta name="theme-color" content="#ffffff">
<meta name="color-scheme" content="light dark">
<link rel="canonical" href="${canonical}">
<link rel="alternate" hreflang="pt-BR" href="${BASE + altPt}">
<link rel="alternate" hreflang="en" href="${BASE + altEn}">
<link rel="alternate" hreflang="x-default" href="${BASE + altPt}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/assets/img/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${profile.name}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="${c.ogLocale}">
<meta property="og:locale:alternate" content="${lang === 'pt' ? 'en_US' : 'pt_BR'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${ogImage}">
<meta name="twitter:creator" content="@${profile.xHandle}">
<link rel="preload" href="/assets/fonts/geist-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/geist-mono.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/styles.css">
<script>
/* Tema: claro por padrão (ignora o sistema). Escuro só se o visitante escolher. */
(function(){try{if(localStorage.getItem('jl-theme')==='dark'){document.documentElement.setAttribute('data-theme','dark');var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content','#09090b');}}catch(e){}document.documentElement.classList.add('js');})();
</script>
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : ''}
</head>`;
}

// ---------------------------------------------------------------------------
// Header
// ---------------------------------------------------------------------------
function header(lang, alt, snap) {
  const c = copy[lang];
  const home = paths.home(lang);
  const stars = snap.totals.stars;
  return `<a class="skip-link" href="#content">${c.skip}</a>
<header class="site-header">
  <div class="frame header-frame">
    <a class="logo" href="${home}" aria-label="${profile.name} — ${c.palette.cmds.home}">${logoMark}</a>
    <nav class="main-nav" aria-label="${c.navAria}">
      <a href="${home}#projects">${c.nav.projects}</a>
      <a href="${home}#stack">${c.nav.stack}</a>
      <a href="${home}#journey">${c.nav.journey}</a>
      <a href="${profile.github}" target="_blank" rel="noopener">${c.nav.github}</a>
    </nav>
    <div class="header-actions">
      <span class="header-sep" aria-hidden="true"></span>
      <button class="cmd-trigger" type="button" data-cmd-open aria-label="${c.searchAria}" aria-haspopup="dialog">
        ${ic('search')}<span>${c.search}</span><kbd data-kbd-mod>Ctrl</kbd><kbd>K</kbd>
      </button>
      <div class="lang-switch" role="group" aria-label="${c.langAria}">
        <a href="${alt.pt}" hreflang="pt-BR" lang="pt-BR"${lang === 'pt' ? ' aria-current="true"' : ''}>PT</a>
        <a href="${alt.en}" hreflang="en" lang="en"${lang === 'en' ? ' aria-current="true"' : ''}>EN</a>
      </div>
      <button class="theme-toggle" id="themeToggle" type="button" role="switch" aria-checked="false" aria-label="${c.themeAria}" title="${c.themeAria}">
        <span class="tt-track">${ic('sun', 'tt-sun')}${ic('moon', 'tt-moon')}<span class="tt-knob"></span></span>
      </button>
      <a class="gh-pill" href="${profile.github}" target="_blank" rel="noopener" aria-label="${c.ghPillAria}: ${stars}" title="${c.ghPillAria}">
        ${ic('github')}<span>${stars}</span>
      </a>
    </div>
  </div>
</header>`;
}

// ---------------------------------------------------------------------------
// Hero
// ---------------------------------------------------------------------------
function hero(lang) {
  const c = copy[lang];
  const cell = (icon, main, sub, href) => {
    const inner = `<span class="txt">${main}${sub ? `<small>${sub}</small>` : ''}</span>`;
    const box = `<span class="icon-box">${ic(icon)}</span>`;
    return href
      ? `<a class="info-cell" href="${href}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${box}${inner}</a>`
      : `<div class="info-cell">${box}${inner}</div>`;
  };
  return `<section class="hero" id="home" aria-label="${profile.name}">
  <i class="plus tl"></i><i class="plus tr"></i>
  <div class="hero-top">
    <div class="dim-top" aria-hidden="true"><i class="dim-arrow left"></i><i class="dim-line"></i><span>768</span><i class="dim-line"></i><i class="dim-arrow right"></i></div>
    <div class="hero-banner" id="heroBanner">
      ${isoBanner}
      <span class="handwritten banner-note">${c.bannerNote}${inkArrow()}</span>
    </div>
  </div>
  <div class="hero-id">
    <div class="avatar-wrap">
      <div class="dim-avatar" aria-hidden="true"><i class="dv-tick"></i><i class="dv-line"></i><span>Ø160</span><i class="dv-line"></i><i class="dv-tick"></i></div>
      <img class="avatar" src="${profile.avatar}" alt="${profile.name}" width="160" height="160" fetchpriority="high">
    </div>
    <div class="hero-title">
      <h1>${profile.name}</h1>
      <p class="tagline">${c.tagline}</p>
    </div>
  </div>
  <div class="hero-info">
    ${cell('code', c.role, c.roleSub)}
    ${cell('clock', `<span data-clock>--:--</span> <span class="mono">// ${profile.tzLabel}</span>`, c.locationSub)}
    ${cell('pin', c.location, '')}
    ${cell('calendar', c.since, c.sinceSub)}
    ${cell('mail', profile.email, c.emailSub, `mailto:${profile.email}`)}
    ${cell('globe', c.langsLabel, c.langsSub)}
  </div>
  <div class="hero-social" role="group" aria-label="${c.socialAria}">
    <a class="social-btn" href="${profile.github}" target="_blank" rel="noopener" aria-label="GitHub" title="GitHub">${ic('github', 'fill-icon')}</a>
    <a class="social-btn" href="${profile.x}" target="_blank" rel="noopener" aria-label="X (@${profile.xHandle})" title="X (@${profile.xHandle})">${ic('x', 'fill-icon')}</a>
    <a class="social-btn" href="mailto:${profile.email}" aria-label="E-mail" title="${profile.email}">${ic('mail')}</a>
    <span class="handwritten social-note"><span class="arrow">${inkArrow()}</span>${c.socialNote}</span>
  </div>
</section>`;
}

// ---------------------------------------------------------------------------
// Contribuições
// ---------------------------------------------------------------------------
function contrib(lang, snap) {
  const c = copy[lang];
  const total = fmt(snap.contributions.total, c.locale);
  const first = fmtDay(snap.contributions.first, lang);
  const last = fmtDay(snap.contributions.last, lang);
  const synced = fmtDateTime(snap.generatedAt, lang);
  const foot = c.contribFoot(total, first, last).replace('GitHub.', `<a href="${profile.github}" target="_blank" rel="noopener">GitHub</a>.`);
  return `<section class="contrib section" id="contributions">
  <i class="plus tl"></i><i class="plus tr"></i>
  <div class="contrib-head">
    <span class="contrib-label">${c.contribLabel}</span>
    <span class="contrib-total"><strong>${total}</strong> ${c.contribTotal}</span>
  </div>
  <div class="hm-scroll">
    <div class="hm-inner">
      <div class="hm-months" id="hmMonths" aria-hidden="true"></div>
      <div class="hm-grid" id="hmGrid" role="img" aria-label="${c.contribFoot(total, first, last)}"></div>
    </div>
  </div>
  <div class="hm-foot">
    <div class="hm-foot-text">
      <span>${foot}</span>
      <span class="hm-sync">${ic('sync', 'sync-icon')}<span>${c.contribSynced(synced)}</span></span>
    </div>
    <span class="hm-legend" aria-hidden="true"><span>${c.contribLegend[0]}</span><i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i><span>${c.contribLegend[1]}</span></span>
  </div>
</section>`;
}

// ---------------------------------------------------------------------------
// Sobre
// ---------------------------------------------------------------------------
function about(lang, snap) {
  const c = copy[lang];
  const home = paths.home(lang);
  return `<section class="section" id="about">
  <i class="plus tl"></i><i class="plus tr"></i>
  <h2 class="greeting" data-greeting>${c.greeting[1]}</h2>
  <ul class="about-list">
    ${c.about.map((b) => `<li>${interpolate(b, snap, c.locale)}</li>`).join('')}
  </ul>
  <div class="about-more">
    <a class="btn" href="${home}#projects">${ic('layers')} ${c.aboutMore}</a>
    <a class="btn btn--ghost" href="${profile.github}" target="_blank" rel="noopener">${ic('github')} ${c.aboutGithub}</a>
  </div>
</section>`;
}

// ---------------------------------------------------------------------------
// Estatísticas (números ao vivo do snapshot)
// ---------------------------------------------------------------------------
function stats(lang, snap) {
  const c = copy[lang];
  const values = [snap.totals.contributions, snap.totals.stars, snap.profile.publicRepos, snap.profile.followers];
  return `<section class="section stats" id="stats" aria-label="${c.statsLabel}">
  <i class="plus tl"></i><i class="plus tr"></i>
  <div class="stats-label"><span>${c.statsLabel}</span></div>
  <div class="stats-grid">
    ${values
      .map(
        (v, i) => `<div class="stat">
      <div class="stat-value" data-count="${v}">${fmt(v, c.locale)}</div>
      <div class="stat-label">${c.stats[i]}</div>
    </div>`
      )
      .join('')}
  </div>
</section>`;
}

// ---------------------------------------------------------------------------
// Projetos
// ---------------------------------------------------------------------------
function projectItem(lang, p, live, open) {
  const c = copy[lang];
  const t = p[lang];
  const href = paths.project(lang, p.slug);
  const feats = t.features
    .slice(0, 4)
    .map(([lead, text]) => `<li><strong>${lead}.</strong> ${text}</li>`)
    .join('');
  const liveMeta = `<div class="proj-live">
      <span class="proj-live-star">${ic('star')} ${live.stars}</span>
      <span class="sep-dot">·</span><span>${live.license}</span>
      ${live.pushedAt ? `<span class="sep-dot">·</span><span>${c.projectUpdated(fmtMonthYear(live.pushedAt, lang))}</span>` : ''}
    </div>`;
  return `<details class="proj-item reveal" id="proj-${p.slug}"${open ? ' open' : ''}>
  <summary class="proj-summary">
    <span class="icon-box proj-icon">${ic(p.icon)}</span>
    <span class="proj-head">
      <span class="proj-title-row"><span class="proj-title">${t.title}</span><span class="proj-lang">${live.language}</span></span>
      <span class="proj-sub">${p.year} · ${t.sub}</span>
    </span>
    ${ic('chevronDown', 'proj-chevron')}
  </summary>
  <div class="proj-body">
    ${liveMeta}
    <p class="proj-desc">${t.summary}</p>
    <ul class="proj-feats">${feats}</ul>
    <div class="tags">${t.stack.map((s) => `<span class="tag">${s}</span>`).join('')}</div>
    <div class="proj-actions">
      <a class="btn btn--primary" href="${href}">${c.projectPage} ${ic('arrowRight')}</a>
      <a class="btn" href="${p.repo}" target="_blank" rel="noopener">${ic('github')} ${c.projectGithub}</a>
      ${live.demo ? `<a class="btn" href="${live.demo}" target="_blank" rel="noopener">${ic('globe')} ${c.projectSite}</a>` : ''}
    </div>
  </div>
</details>`;
}

function projectsSection(lang, snap) {
  const c = copy[lang];
  const lives = resolveLive(snap);
  return `<section class="section" id="projects">
  <i class="plus tl"></i><i class="plus tr"></i>
  <div class="section-head">
    <h2 class="section-title">${c.projectsTitle} <sup class="count">(${projects.length})</sup></h2>
    <a class="meta-link" href="${profile.github}" target="_blank" rel="noopener">${c.projectsLink} ${ic('arrowUpRight')}</a>
  </div>
  <div class="proj-list">
    ${projects.map((p, i) => projectItem(lang, p, lives[p.slug], i === 0)).join('\n')}
  </div>
</section>`;
}

// ---------------------------------------------------------------------------
// Outros repositórios (lista 100% automática, direto do GitHub)
// ---------------------------------------------------------------------------
function moreReposSection(lang, snap) {
  const c = copy[lang];
  const repos = snap.otherRepos || [];
  if (!repos.length) return '';
  return `<section class="section" id="repos">
  <i class="plus tl"></i><i class="plus tr"></i>
  <div class="section-head">
    <h2 class="section-title">${c.moreReposTitle} <sup class="count">(${repos.length})</sup></h2>
    <a class="meta-link" href="${profile.github}?tab=repositories" target="_blank" rel="noopener">${c.moreReposLink} ${ic('arrowUpRight')}</a>
  </div>
  <div class="repos-list">
    ${repos
      .map(
        (r) => `<a class="repo-row reveal" href="${escapeHtml(r.url)}" target="_blank" rel="noopener">
      <span class="icon-box repo-icon">${ic('code')}</span>
      <span class="repo-main">
        <span class="repo-name-row">
          <span class="repo-name">${escapeHtml(r.name)}</span>
          ${r.language ? `<span class="proj-lang">${escapeHtml(r.language)}</span>` : ''}
          ${r.stars ? `<span class="repo-stars">${ic('star')} ${r.stars}</span>` : ''}
        </span>
        ${r.description ? `<span class="repo-desc">${escapeHtml(r.description)}</span>` : ''}
        ${r.pushedAt ? `<span class="repo-meta">${c.repoUpdated(fmtMonthYear(r.pushedAt, lang))}</span>` : ''}
      </span>
      ${ic('arrowUpRight', 'plr-arrow')}
    </a>`
      )
      .join('\n    ')}
  </div>
</section>`;
}

// ---------------------------------------------------------------------------
// Stack (com bloco automático de linguagens do GitHub)
// ---------------------------------------------------------------------------
function stackSection(lang, snap) {
  const c = copy[lang];
  const langs = snap.languages || [];
  const liveRow = langs.length
    ? `<div class="stack-row stack-row--live reveal">
      <div class="stack-key"><span class="stack-num">${ic('pulse')}</span><span class="stack-name">${c.stackLive}</span></div>
      <div class="lang-stats">
        ${langs
          .map(
            (l) => `<span class="lang-stat" title="${escapeHtml(l.name)}: ${l.pct}%">
          <span class="lang-name">${escapeHtml(l.name)}</span>
          <span class="lang-bar" aria-hidden="true"><i style="width:${Math.max(4, Math.round(l.pct))}%"></i></span>
          <span class="lang-pct">${String(l.pct).replace('.', lang === 'pt' ? ',' : '.')}%</span>
        </span>`
          )
          .join('')}
        <span class="lang-note">${c.stackLiveNote}</span>
      </div>
    </div>`
    : '';
  return `<section class="section" id="stack">
  <i class="plus tl"></i><i class="plus tr"></i>
  <div class="section-head">
    <h2 class="section-title">${c.stackTitle}</h2>
  </div>
  <div class="stack-list">
    ${c.stack
      .map(
        (g, i) => `<div class="stack-row reveal">
      <div class="stack-key"><span class="stack-num">${String(i + 1).padStart(2, '0')}</span><span class="stack-name">${g.name}</span></div>
      <div class="stack-chips">${g.items.map((it) => `<span class="tag">${it}</span>`).join('')}</div>
    </div>`
      )
      .join('\n')}
    ${liveRow}
  </div>
</section>`;
}

// ---------------------------------------------------------------------------
// Jornada / Educação
// ---------------------------------------------------------------------------
function timelineItem(j, snap, c) {
  return `<div class="journey-item reveal">
  <div class="journey-rail">
    <span class="icon-box">${ic(j.icon)}</span>
    <span class="journey-period">${j.period}</span>
  </div>
  <div class="journey-main">
    <h3>${j.title}</h3>
    <p class="journey-role">${j.role}</p>
    <p class="journey-desc">${interpolate(j.desc, snap, c.locale)}</p>
    <div class="tags">${j.tags.map((t) => `<span class="tag">${t}</span>`).join('')}</div>
  </div>
</div>`;
}

function journeySection(lang, snap) {
  const c = copy[lang];
  return `<section class="section" id="journey">
  <i class="plus tl"></i><i class="plus tr"></i>
  <div class="section-head">
    <h2 class="section-title">${c.journeyTitle} <sup class="count">(${c.journey.length})</sup></h2>
  </div>
  <div class="journey-list">${c.journey.map((j) => timelineItem(j, snap, c)).join('\n')}</div>
</section>`;
}

function educationSection(lang, snap) {
  const c = copy[lang];
  return `<section class="section" id="education">
  <i class="plus tl"></i><i class="plus tr"></i>
  <div class="section-head">
    <h2 class="section-title">${c.educationTitle}</h2>
  </div>
  <div class="journey-list">${timelineItem(c.education, snap, c)}</div>
</section>`;
}

// ---------------------------------------------------------------------------
// Contato
// ---------------------------------------------------------------------------
function contact(lang) {
  const c = copy[lang];
  return `<section class="section contact" id="contact">
  <i class="plus tl"></i><i class="plus tr"></i>
  <h2>${c.contactTitle}</h2>
  <p>${c.contactText}</p>
  <div class="contact-actions">
    <a class="btn btn--primary" href="mailto:${profile.email}">${ic('mail')} ${c.contactEmail}</a>
    <a class="btn" href="${profile.github}" target="_blank" rel="noopener">${ic('github')} ${c.contactGithub}</a>
    <a class="btn" href="${profile.x}" target="_blank" rel="noopener">${ic('x')} ${c.contactX}</a>
    <button class="btn" type="button" data-copy-email="${profile.email}">${ic('copy')} ${c.copyEmail}</button>
  </div>
  <div class="handwritten contact-note">${c.contactNote}</div>
</section>`;
}

// ---------------------------------------------------------------------------
// Rodapé
// ---------------------------------------------------------------------------
function footer(lang) {
  const c = copy[lang];
  return `<footer class="site-footer">
  <div class="frame footer-frame">
    <div class="footer-brand"><strong>${profile.name}</strong><span>${c.footerBrand}</span></div>
    <dl class="footer-meta">
      ${c.footerCells.map((cell) => `<div class="footer-cell"><dt>${cell.label}</dt><dd>${cell.html}</dd></div>`).join('\n      ')}
    </dl>
    <div class="footer-sky">
      <span class="handwritten">${c.footerNote}${inkArrow()}</span>
      ${skyline}
    </div>
    <div class="footer-bottom">
      <span>${c.footerCopy}</span>
      <span>${profile.name} · ${profile.handle}</span>
    </div>
  </div>
</footer>`;
}

// ---------------------------------------------------------------------------
// Command palette + scripts
// ---------------------------------------------------------------------------
function palette(lang, alt, extraCmds = []) {
  const c = copy[lang];
  const home = paths.home(lang);
  const g = c.palette.groups;
  const cmds = [
    { group: g.navigate, icon: 'home', label: c.palette.cmds.home, href: home },
    { group: g.navigate, icon: 'layers', label: c.palette.cmds.projects, href: home + '#projects' },
    { group: g.navigate, icon: 'map', label: c.palette.cmds.stack, href: home + '#stack' },
    { group: g.navigate, icon: 'terminal', label: c.palette.cmds.journey, href: home + '#journey' },
    { group: g.navigate, icon: 'book', label: c.palette.cmds.education, href: home + '#education' },
    { group: g.navigate, icon: 'mail', label: c.palette.cmds.contact, href: home + '#contact' },
    ...extraCmds,
    ...projects.map((p) => ({
      group: g.projects,
      icon: p.icon,
      label: `${p[lang].title} — ${p[lang].kicker}`,
      hint: p.lang,
      href: paths.project(lang, p.slug),
    })),
    { group: g.actions, icon: 'sun', label: c.palette.cmds.theme, action: 'theme', hint: 'T' },
    { group: g.actions, icon: 'globe', label: c.palette.cmds.lang, href: alt[lang === 'pt' ? 'en' : 'pt'], hint: lang === 'pt' ? 'EN' : 'PT' },
    { group: g.actions, icon: 'copy', label: c.palette.cmds.email, action: 'copy-email', hint: profile.email },
    { group: g.links, icon: 'github', label: c.palette.cmds.github, href: profile.github, external: true },
    { group: g.links, icon: 'x', label: c.palette.cmds.x, href: profile.x, external: true },
    { group: g.links, icon: 'code', label: c.palette.cmds.source, href: profile.repo, external: true },
  ];
  const iconNames = Array.from(new Set(cmds.map((cmd) => cmd.icon)));
  const iconMap = {};
  iconNames.forEach((n) => { iconMap[n] = ic(n); });
  const data = JSON.stringify({
    lang,
    locale: c.locale,
    tz: profile.timezone,
    greeting: c.greeting,
    contribTip: c.contribTip,
    copied: c.emailCopied,
    empty: c.palette.empty,
    email: profile.email,
    icons: iconMap,
    cmds,
  }).replace(/</g, '\\u003c');
  return `<button class="to-top" type="button" id="toTop" aria-label="${c.toTop}" title="${c.toTop}">${ic('arrowUp')}</button>
<div class="cmd-overlay" id="cmdOverlay" hidden>
  <div class="cmd-panel" role="dialog" aria-modal="true" aria-label="${c.searchAria}">
    <div class="cmd-input-row">
      ${ic('search')}
      <input class="cmd-input" id="cmdInput" type="text" placeholder="${c.palette.placeholder}" autocomplete="off" spellcheck="false" aria-controls="cmdList">
      <span class="cmd-esc">Esc</span>
    </div>
    <div class="cmd-list" id="cmdList" role="listbox"></div>
    <div class="cmd-foot">
      <span><kbd>↑</kbd><kbd>↓</kbd> ${c.palette.foot[0]}</span>
      <span><kbd>↵</kbd> ${c.palette.foot[1]}</span>
      <span><kbd>esc</kbd> ${c.palette.foot[2]}</span>
    </div>
  </div>
</div>
<script type="application/json" id="appData">${data}</script>
<script src="/assets/js/contributions.js"></script>
<script src="/assets/js/app.js"></script>`;
}

// ---------------------------------------------------------------------------
// Páginas
// ---------------------------------------------------------------------------
export function homePage(lang, snap) {
  const c = copy[lang];
  const alt = { pt: paths.home('pt'), en: paths.home('en') };
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': BASE + '/#person',
        name: profile.name,
        alternateName: profile.handle,
        url: BASE + '/',
        image: BASE + profile.avatar,
        jobTitle: lang === 'pt' ? 'Desenvolvedor de Software' : 'Software Developer',
        description: c.description,
        address: { '@type': 'PostalAddress', addressLocality: 'Conceição dos Ouros', addressRegion: 'MG', addressCountry: 'BR' },
        sameAs: [profile.github, profile.x],
      },
      {
        '@type': 'WebSite',
        '@id': BASE + '/#website',
        url: BASE + '/',
        name: `${profile.name} — ${c.role}`,
        inLanguage: ['pt-BR', 'en'],
        author: { '@id': BASE + '/#person' },
      },
    ],
  };
  return `${head({ lang, title: c.title, description: c.description, path: alt[lang], altPt: alt.pt, altEn: alt.en, jsonLd })}
<body>
${header(lang, alt, snap)}
<main id="content">
  <div class="frame">
    ${hero(lang)}
    ${contrib(lang, snap)}
    ${about(lang, snap)}
    ${stats(lang, snap)}
    ${projectsSection(lang, snap)}
    ${moreReposSection(lang, snap)}
    ${stackSection(lang, snap)}
    ${journeySection(lang, snap)}
    ${educationSection(lang, snap)}
    ${contact(lang)}
  </div>
</main>
${footer(lang)}
${palette(lang, alt)}
</body>
</html>
`;
}

export function projectPage(lang, p, idx, snap) {
  const c = copy[lang];
  const t = p[lang];
  const live = resolveLive(snap)[p.slug];
  const total = projects.length;
  const prev = projects[(idx - 1 + total) % total];
  const next = projects[(idx + 1) % total];
  const alt = { pt: paths.project('pt', p.slug), en: paths.project('en', p.slug) };
  const home = paths.home(lang);
  const title = `${t.title} — ${profile.name}`;
  const description = `${t.tagline} ${t.summary}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareSourceCode',
    name: t.title,
    description: t.summary,
    codeRepository: p.repo,
    programmingLanguage: live.language,
    license: live.license,
    author: { '@type': 'Person', name: profile.name, url: profile.github },
    keywords: t.stack.join(', '),
  };
  const extraCmds = [{ group: c.palette.groups.navigate, icon: 'layers', label: c.project.allProjects, href: home + '#projects' }];
  const updatedTag = live.pushedAt ? c.projectUpdated(fmtMonthYear(live.pushedAt, lang)) : c.project.coverDims;
  return `${head({ lang, title, description, path: alt[lang], altPt: alt.pt, altEn: alt.en, jsonLd })}
<body>
${header(lang, alt, snap)}
<main id="content">
  <div class="frame">
    <nav class="crumbs" aria-label="Breadcrumb">
      <a href="${home}#projects">${ic('chevronLeft')} ${c.project.back}</a>
      <span class="slash">/</span>
      <span>${t.title}</span>
    </nav>
    <header class="proj-hero">
      <div class="proj-kicker"><span>${t.kicker}</span></div>
      <h1><span class="icon-box proj-hero-icon">${ic(p.icon)}</span>${t.title}</h1>
      <p class="proj-hero-tagline">${t.tagline}</p>
      <div class="tags proj-hero-tags">${t.stack.map((s) => `<span class="tag">${s}</span>`).join('')}</div>
      <div class="proj-hero-actions">
        <a class="btn btn--primary" href="${p.repo}" target="_blank" rel="noopener">${ic('github')} ${c.project.viewGithub} ${ic('arrowUpRight')}</a>
        ${live.demo ? `<a class="btn" href="${live.demo}" target="_blank" rel="noopener">${ic('globe')} ${c.project.openSite} ${ic('arrowUpRight')}</a>` : ''}
      </div>
      <dl class="proj-meta">
        <div><dt>${c.project.metaLang}</dt><dd>${live.language}</dd></div>
        <div><dt>${c.project.metaLicense}</dt><dd>${live.license}</dd></div>
        <div><dt>${c.project.metaStars}</dt><dd>${live.stars}</dd></div>
        <div><dt>${c.project.metaYear}</dt><dd>${p.year}</dd></div>
      </dl>
    </header>
    <div class="proj-cover" aria-hidden="true">
      <span class="cv-tag cv-tl">${c.project.coverIndex(String(idx + 1).padStart(2, '0'), String(total).padStart(2, '0'))}</span>
      <span class="cv-tag cv-tr">${c.project.coverTag}</span>
      <span class="proj-cover-icon">${ic(p.icon)}</span>
      <span class="cv-tag cv-bl">${live.language} · ${live.license}</span>
      <span class="cv-tag cv-br">${updatedTag}</span>
    </div>
    <div class="proj-content">
      <section class="proj-block reveal">
        <h2>${c.project.overview}</h2>
        ${t.overview.map((x) => `<p>${x}</p>`).join('')}
      </section>
      <section class="proj-block reveal">
        <h2>${c.project.features}</h2>
        <ol class="feature-list">
          ${t.features.map(([lead, text], i) => `<li><span class="f-num">${String(i + 1).padStart(2, '0')}</span><p><strong>${lead}.</strong> ${text}</p></li>`).join('\n          ')}
        </ol>
      </section>
      <section class="proj-block reveal">
        <h2>${c.project.stack}</h2>
        <div class="tags" style="margin-top:0">${t.stack.map((s) => `<span class="tag">${s}</span>`).join('')}</div>
      </section>
      <section class="proj-block reveal">
        <h2>${c.project.links}</h2>
        <div class="proj-links">
          ${t.links
            .map(
              (l) => `<a class="proj-link-row" href="${l.url}" target="_blank" rel="noopener">
            <span class="icon-box plr-icon">${ic(l.kind === 'github' ? 'github' : 'globe')}</span>
            <span class="plr-main"><span class="plr-name">${l.label}</span><span class="plr-desc">${l.desc}</span></span>
            ${ic('arrowUpRight', 'plr-arrow')}
          </a>`
            )
            .join('\n          ')}
        </div>
      </section>
    </div>
    <nav class="proj-prevnext" aria-label="${c.project.allProjects}">
      <a class="pn-link" href="${paths.project(lang, prev.slug)}"><span class="pn-dir">← ${c.project.prev}</span><span class="pn-title">${prev[lang].title}</span></a>
      <a class="pn-link" href="${paths.project(lang, next.slug)}"><span class="pn-dir">${c.project.next} →</span><span class="pn-title">${next[lang].title}</span></a>
    </nav>
  </div>
</main>
${footer(lang)}
${palette(lang, alt, extraCmds)}
</body>
</html>
`;
}

export function notFoundPage(lang, snap) {
  const c = copy[lang];
  const alt = { pt: '/404.html', en: '/en/404.html' };
  return `${head({ lang, title: `404 — ${profile.name}`, description: c.notFound.text, path: alt[lang], altPt: alt.pt, altEn: alt.en })}
<body>
${header(lang, alt, snap)}
<main id="content">
  <div class="frame">
    <section class="nf">
      <span class="nf-code">${c.notFound.code}</span>
      <h1>${c.notFound.title}</h1>
      <p>${c.notFound.text}</p>
      <a class="btn btn--primary" href="${paths.home(lang)}">${ic('arrowRight')} ${c.notFound.back}</a>
    </section>
  </div>
</main>
${footer(lang)}
${palette(lang, alt)}
</body>
</html>
`;
}
