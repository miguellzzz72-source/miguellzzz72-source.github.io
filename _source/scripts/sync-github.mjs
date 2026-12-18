// ============================================================================
// Sincroniza dados públicos do GitHub → src/data/github.json
// (perfil, estrelas, seguidores, contribuições, projetos em destaque,
//  outros repositórios, linguagens e avatar).
//
// Uso: node scripts/sync-github.mjs
//   GITHUB_TOKEN (opcional, recomendado): token com acesso à API GraphQL.
//   Sem token, usa as APIs públicas (rate limit menor) e o fallback de
//   contribuições via github-contributions-api.jogruber.de.
//
// Roda sozinho no GitHub Actions (.github/workflows/sync-github.yml).
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'src', 'data', 'github.json');
const AVATAR = path.join(ROOT, 'src', 'assets', 'img', 'avatar.jpg');

const LOGIN = process.env.GH_LOGIN || 'miguellzzz72-source';
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
const UA = `${LOGIN}-portfolio-sync`;

// Repositórios que nunca entram na lista automática
const IGNORE = new Set(['miguellzzz72-source', `${LOGIN}.github.io`]);

// Projetos em destaque (nome do repo no GitHub → slug da página no site)
const FEATURED = {
  Aegon: 'aegon',
  CrawlOS: 'crawlos',
  vantor: 'vantor',
  Tract: 'tract',
  wayline: 'wayline',
};

// ---------------------------------------------------------------------------
// HTTP helpers
// ---------------------------------------------------------------------------
async function api(url) {
  const res = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': UA,
      ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
    },
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status} em ${url}`);
  return res.json();
}

// ---------------------------------------------------------------------------
// Contribuições (últimos 12 meses)
// ---------------------------------------------------------------------------
const LEVEL = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

async function contributionsGraphQL() {
  if (!TOKEN) throw new Error('sem token');
  const now = new Date();
  const from = new Date(Date.UTC(now.getUTCFullYear() - 1, now.getUTCMonth(), now.getUTCDate()));
  from.setUTCDate(from.getUTCDate() - from.getUTCDay()); // domingo da semana → calendário de 53 semanas
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59));
  const query = `query($login:String!,$from:DateTime!,$to:DateTime!){
    user(login:$login){
      contributionsCollection(from:$from,to:$to){
        contributionCalendar{
          totalContributions
          weeks{ contributionDays{ date contributionCount contributionLevel } }
        }
      }
    }
  }`;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json', 'User-Agent': UA },
    body: JSON.stringify({ query, variables: { login: LOGIN, from: from.toISOString(), to: to.toISOString() } }),
  });
  if (!res.ok) throw new Error(`GraphQL ${res.status}`);
  const json = await res.json();
  const cal = json?.data?.user?.contributionsCollection?.contributionCalendar;
  if (!cal || !cal.weeks?.length) throw new Error('GraphQL sem calendário de contribuições');
  const days = [];
  for (const week of cal.weeks) {
    for (const d of week.contributionDays) {
      days.push([d.date, d.contributionCount, LEVEL[d.contributionLevel] ?? 0]);
    }
  }
  days.sort((a, b) => a[0].localeCompare(b[0]));
  return { total: cal.totalContributions, days, source: 'graphql' };
}

async function contributionsFallback() {
  const res = await fetch(`https://github-contributions-api.jogruber.de/v4/${LOGIN}?y=last`, {
    headers: { 'User-Agent': UA },
  });
  if (!res.ok) throw new Error(`fallback contribuições ${res.status}`);
  const json = await res.json();
  const days = (json.contributions || []).map((d) => [d.date, d.count, d.level]);
  if (!days.length) throw new Error('fallback contribuições vazio');
  return { total: days.reduce((a, d) => a + d[1], 0), days, source: 'jogruber' };
}

// Níveis 1–4 calculados por percentil (o heatmap fica com bom contraste
// mesmo quando o GitHub classifica quase tudo como 1º quartil).
function computeLevels(days) {
  const positive = days.map((d) => d[1]).filter((c) => c > 0).sort((a, b) => a - b);
  if (!positive.length) return days;
  const at = (p) => positive[Math.min(positive.length - 1, Math.floor(positive.length * p))];
  const t1 = at(0.5); // metade dos dias ativos
  const t2 = at(0.75);
  const t3 = at(0.9);
  return days.map(([date, count]) => {
    let level = 0;
    if (count > 0) level = count <= t1 ? 1 : count <= t2 ? 2 : count <= t3 ? 3 : 4;
    return [date, count, level];
  });
}

// ---------------------------------------------------------------------------
// Avatar (atualiza sozinho se a foto do GitHub mudar)
// ---------------------------------------------------------------------------
async function syncAvatar(avatarUrl, previous) {
  // Só baixa de novo quando a foto do GitHub muda (a URL muda junto) ou se o arquivo sumiu.
  if (previous && previous.profile && previous.profile.avatarUrl === avatarUrl && fs.existsSync(AVATAR)) {
    return false;
  }
  try {
    const res = await fetch(avatarUrl, { headers: { 'User-Agent': UA } });
    if (!res.ok) return false;
    const buf = Buffer.from(await res.arrayBuffer());
    const current = fs.existsSync(AVATAR) ? fs.readFileSync(AVATAR) : null;
    if (current && crypto.createHash('sha1').update(current).digest('hex') === crypto.createHash('sha1').update(buf).digest('hex')) {
      return false;
    }
    fs.writeFileSync(AVATAR, buf);
    return true;
  } catch (e) {
    console.warn('avatar: não foi possível atualizar —', e.message);
    return false;
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
function isoDay(date) {
  return date.toISOString().slice(0, 10);
}

async function main() {
  console.log(`→ Sincronizando github.com/${LOGIN}${TOKEN ? ' (autenticado)' : ' (anônimo)'}`);

  const [profile, repos] = await Promise.all([
    api(`https://api.github.com/users/${LOGIN}`),
    (async () => {
      const all = [];
      for (let page = 1; page <= 5; page++) {
        const batch = await api(`https://api.github.com/users/${LOGIN}/repos?per_page=100&sort=pushed&page=${page}`);
        all.push(...batch);
        if (batch.length < 100) break;
      }
      return all;
    })(),
  ]);

  // Contribuições: GraphQL (oficial) com fallback público
  let contributions;
  try {
    contributions = await contributionsGraphQL();
  } catch (e) {
    console.warn(`contribuições: GraphQL falhou (${e.message}); usando fallback público`);
    contributions = await contributionsFallback();
  }
  contributions.days = computeLevels(contributions.days);
  contributions.total = contributions.days.reduce((a, d) => a + d[1], 0);
  contributions.first = contributions.days[0][0];
  contributions.last = contributions.days[contributions.days.length - 1][0];

  // Repositórios próprios (sem forks, sem o perfil e sem o repo do site)
  const own = repos.filter((r) => !r.fork && !IGNORE.has(r.name));
  const featuredByRepo = new Map(Object.entries(FEATURED).map(([repo, slug]) => [repo.toLowerCase(), slug]));

  // Projetos em destaque: fatos ao vivo do GitHub (estrelas, licença, linguagem, demo…)
  const featured = {};
  for (const r of own) {
    const slug = featuredByRepo.get(r.name.toLowerCase());
    if (!slug) continue;
    featured[slug] = {
      repo: r.name,
      stars: r.stargazers_count,
      forks: r.forks_count,
      language: r.language || null,
      license: r.license?.spdx_id && r.license.spdx_id !== 'NOASSERTION' ? r.license.spdx_id : null,
      homepage: r.homepage || '',
      description: r.description || '',
      topics: r.topics || [],
      pushedAt: r.pushed_at,
      updatedAt: r.updated_at,
      archived: !!r.archived,
    };
  }

  // Outros repositórios (aparecem sozinhos no site; ordenados por estrelas e atividade)
  const otherRepos = own
    .filter((r) => !featuredByRepo.has(r.name.toLowerCase()) && !r.archived)
    .sort((a, b) => b.stargazers_count - a.stargazers_count || String(b.pushed_at).localeCompare(String(a.pushed_at)))
    .map((r) => ({
      name: r.name,
      description: r.description || '',
      language: r.language || null,
      stars: r.stargazers_count,
      forks: r.forks_count,
      url: r.html_url,
      homepage: r.homepage || '',
      pushedAt: r.pushed_at,
      topics: r.topics || [],
    }));

  // Linguagens: soma de bytes de código por linguagem (via /languages de cada repo)
  const bytesByLang = {};
  for (const r of own) {
    try {
      const langs = await api(`https://api.github.com/repos/${LOGIN}/${r.name}/languages`);
      for (const [lang, bytes] of Object.entries(langs)) bytesByLang[lang] = (bytesByLang[lang] || 0) + bytes;
    } catch (e) {
      console.warn(`linguagens de ${r.name}: ${e.message}`);
    }
  }
  const totalBytes = Object.values(bytesByLang).reduce((a, b) => a + b, 0) || 1;
  const languages = Object.entries(bytesByLang)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, bytes]) => ({ name, pct: Math.round((bytes / totalBytes) * 1000) / 10 }));

  const totals = {
    stars: own.reduce((a, r) => a + r.stargazers_count, 0),
    forks: own.reduce((a, r) => a + r.forks_count, 0),
    contributions: contributions.total,
  };

  const snapshot = {
    generatedAt: new Date().toISOString(),
    login: LOGIN,
    source: contributions.source,
    profile: {
      login: profile.login,
      name: profile.name || null,
      bio: profile.bio || null,
      avatarUrl: profile.avatar_url,
      followers: profile.followers,
      following: profile.following,
      publicRepos: profile.public_repos,
      createdAt: profile.created_at,
    },
    totals,
    contributions: {
      total: contributions.total,
      first: contributions.first,
      last: contributions.last,
      days: contributions.days,
    },
    featured,
    otherRepos,
    languages,
  };

  // -------------------------------------------------------------------------
  // Grava só se algo mudou (ou se o carimbo de sincronização está velho)
  // -------------------------------------------------------------------------
  let previous = null;
  try {
    previous = JSON.parse(fs.readFileSync(OUT, 'utf8'));
  } catch {}

  const stable = (s) => JSON.stringify({ ...s, generatedAt: '' });
  const changed = !previous || stable(previous) !== stable(snapshot);
  const staleHours = previous ? (Date.now() - new Date(previous.generatedAt).getTime()) / 36e5 : Infinity;

  if (previous && !changed && staleHours < 20) {
    console.log('✓ Nada mudou desde a última sincronização — arquivo mantido.');
  } else {
    const pretty = JSON.stringify(
      { ...snapshot, contributions: { ...snapshot.contributions, days: '__DAYS__' } },
      null,
      2
    );
    const daysJson = '[\n' + snapshot.contributions.days.map((d) => '      ' + JSON.stringify(d)).join(',\n') + '\n    ]';
    const text = pretty.replace('"__DAYS__"', daysJson) + '\n';
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, text);
    console.log(changed ? '✓ Dados atualizados (mudanças detectadas).' : '✓ Carimbo de sincronização renovado.');
  }

  // Avatar (atualiza sozinho quando a foto do GitHub muda)
  const avatarChanged = await syncAvatar(snapshot.profile.avatarUrl, previous);
  if (avatarChanged) console.log('✓ Avatar atualizado a partir do GitHub.');

  // -------------------------------------------------------------------------
  // Relatório legível do que mudou
  // -------------------------------------------------------------------------
  const nf = new Intl.NumberFormat('pt-BR');
  console.log('  perfil     :', `${profile.followers} seguidores · ${profile.public_repos} repos públicos · ${profile.following} seguindo`);
  console.log('  totais     :', `${nf.format(totals.stars)} estrelas · ${nf.format(totals.forks)} forks · ${nf.format(totals.contributions)} contribuições (${contributions.source})`);
  console.log('  destaques  :', Object.entries(featured).map(([s, f]) => `${s}★${f.stars}`).join(' · ') || '(nenhum)');
  console.log('  outros     :', otherRepos.map((r) => r.name).join(', ') || '(nenhum)');
  console.log('  linguagens :', languages.map((l) => `${l.name} ${l.pct}%`).join(' · ') || '(nenhuma)');
  if (previous) {
    const dStars = totals.stars - previous.totals.stars;
    const dFollowers = profile.followers - previous.profile.followers;
    const dContrib = totals.contributions - previous.totals.contributions;
    const before = new Set((previous.otherRepos || []).map((r) => r.name));
    const after = new Set(otherRepos.map((r) => r.name));
    const added = [...after].filter((n) => !before.has(n));
    const removed = [...before].filter((n) => !after.has(n));
    const bits = [];
    if (dStars) bits.push(`${dStars > 0 ? '+' : ''}${dStars} estrelas`);
    if (dFollowers) bits.push(`${dFollowers > 0 ? '+' : ''}${dFollowers} seguidores`);
    if (dContrib) bits.push(`${dContrib > 0 ? '+' : ''}${dContrib} contribuições`);
    if (added.length) bits.push(`novos repos: ${added.join(', ')}`);
    if (removed.length) bits.push(`saíram: ${removed.join(', ')}`);
    console.log('  mudanças   :', bits.length ? bits.join(' · ') : 'nenhuma (além do carimbo de data)');
  }
}

main().catch((e) => {
  console.error('ERRO na sincronização:', e.message);
  process.exit(1);
});
