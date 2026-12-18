# Portfólio — João Lucas

Portfólio pessoal de **João Lucas** ([@miguellzzz72-source](https://github.com/miguellzzz72-source)), inspirado no design de [@iamncdai](https://x.com/iamncdai) (`C:\Users\davif\chanhdai-clone`) e reconstruído do zero como site **100% estático**, sem framework e sem dependências — com **atualização automática a partir do GitHub**.

- **Bilíngue**: português (padrão, em `/`) e inglês (em `/en/`), com troca pelo botão `PT | EN` no header.
- **Tema**: claro por padrão (branco) e escuro opcional, no botão discreto de toggle no header; a escolha fica salva no `localStorage` (`jl-theme`).
- **Projetos**: Aegon, CrawlOS, Vantor, Tract e wayline — cada um com página própria (`/projetos/<slug>/` e `/en/projects/<slug>/`), com estrelas, licença, linguagem e data de atualização puxadas ao vivo do GitHub.
- **Atualiza sozinho**: uma GitHub Action diária sincroniza perfil, estrelas, seguidores, contribuições (heatmap), repositórios novos, linguagens e avatar — sem ninguém precisar editar nada.
- **Detalhes**: logo pixel "JL", banner isométrico em SVG, skyline no rodapé, anotações à mão, command palette (`Ctrl/⌘ + K`), relógio local, saudação por horário, contagem animada e reveal ao rolar.

## Atualização automática (GitHub Actions)

O arquivo `.github/workflows/sync-github.yml` roda **todo dia às 03:23 (Brasília)**, a cada push em arquivos-fonte e pelo botão **Run workflow** na aba *Actions* do repositório. Ele executa:

1. `node _source/scripts/sync-github.mjs` → consulta a API do GitHub e regrava `_source/src/data/github.json`:
   - **perfil**: seguidores, seguindo, repositórios públicos;
   - **totais**: estrelas, forks e contribuições dos últimos 12 meses (via GraphQL oficial; se falhar, usa a API pública de contribuições como fallback) — o heatmap é recalculado com níveis por percentil;
   - **projetos em destaque** (`FEATURED` no script): estrelas, forks, licença, linguagem, homepage/demo, `pushedAt`;
   - **outros repositórios**: todo repositório público seu que não seja fork, arquivado, o perfil ou o repo do site entra sozinho nessa lista (ordenado por estrelas e atividade) — e some sozinho se for apagado/ficar privado;
   - **linguagens**: percentual por bytes de código somando o endpoint `/languages` de cada repositório;
   - **avatar**: só baixa de novo quando a foto do GitHub muda.
2. `node _source/build.mjs --out .` → regera o site na raiz do repositório.
3. Faz commit e push **somente se algo mudou** (o GitHub Pages republica em seguida).

Os textos continuam sendo seus (em `_source/src/content.mjs`); o script só atualiza **fatos**. Os textos podem usar placeholders `{stars}`, `{repos}`, `{followers}` e `{contrib}`, preenchidos com os números atuais no build.

Para rodar na sua máquina:

```bash
cd portfolio-joao
GITHUB_TOKEN=seu_token node scripts/sync-github.mjs   # sem token também funciona (rate limit menor)
node build.mjs
```

## Estrutura

```
portfolio-joao/
├─ .github/workflows/sync-github.yml   Action diária que sincroniza o GitHub e republica o site
├─ build.mjs                           gera dist/ (HTML pt-BR + en, assets, sitemap, robots, llms.txt, manifest…)
├─ serve.mjs                           servidor local de pré-visualização (porta 4180)
├─ scripts/
│  ├─ sync-github.mjs                  ⭐ sincroniza GitHub → src/data/github.json (perfil, contribuições, repos, linguagens, avatar)
│  └─ gen-art.mjs                      gera src/art.mjs (logo pixel, banner isométrico, skyline)
└─ src/
   ├─ content.mjs                      ⭐ conteúdo editorial do site (perfil, projetos, textos pt/en, stack, jornada…)
   ├─ render.mjs                       templates HTML (home, página de projeto, 404, header, footer, palette)
   ├─ icons.mjs                        ícones SVG inline
   ├─ art.mjs                          SVGs gerados (não editar à mão — rode `npm run art`)
   ├─ styles.css                       design system (tokens de cor, tema claro/escuro, componentes)
   ├─ data/github.json                 snapshot gerado pelo sync (não editar à mão)
   └─ assets/                          fontes (Geist, Geist Mono, Geist Serif, Dai Viet), avatar, og.png, ícones, app.js
```

## Rodar localmente

Requer apenas Node.js 18+ (sem `npm install`).

```bash
cd portfolio-joao
node build.mjs        # gera dist/ a partir de src/data/github.json
node serve.mjs        # abre em http://127.0.0.1:4180
```

## Como editar

| O que mudar | Onde |
| --- | --- |
| Nome, bio, e-mail, links | `src/content.mjs` → `profile` |
| Projetos em destaque (textos pt/en, tags, links, features) | `src/content.mjs` → `projects` |
| Textos da interface (pt-BR e en) | `src/content.mjs` → `copy.pt` / `copy.en` |
| Quais repos são destaque / o que é ignorado no sync | `scripts/sync-github.mjs` → `FEATURED` e `IGNORE` |
| Cores, fontes, espaçamentos, toggle de tema | `src/styles.css` (variáveis no `:root` e `[data-theme="dark"]`) |
| Interações (tema, palette, heatmap, relógio…) | `src/assets/js/app.js` |
| Logo / banner / skyline | `scripts/gen-art.mjs` → rode `node scripts/gen-art.mjs` |

Depois de qualquer edição, rode `node build.mjs`.

### Adicionar um projeto em destaque

1. Adicione um objeto em `projects` no `src/content.mjs` (use um dos 5 existentes como modelo: `slug`, `icon`, `year`, `lang`, `license`, `stars`, `repo`, `demo`, `pt` e `en`).
2. Registre o repositório no mapa `FEATURED` de `scripts/sync-github.mjs` (`NomeDoRepoNoGitHub: 'slug'`).
3. Ícones disponíveis em `src/icons.mjs` (ex.: `robot`, `layers`, `pulse`, `ledger`, `network`, `code`, `terminal`, `sparkles`, `rocket`, `book`).
4. Rode `node scripts/sync-github.mjs && node build.mjs` — a página `/projetos/<slug>/` e `/en/projects/<slug>/` são criadas automaticamente.

### Botão "Abrir site" / demo

O botão usa o campo `demo` do projeto; se estiver vazio (`null`), o build usa automaticamente o **homepage** cadastrado no repositório do GitHub — desde que a URL não pertença a outro projeto (um homepage copiado por engano é ignorado).

## Publicação

O site é estático: **qualquer host** serve o conteúdo de `dist/`.

### GitHub Pages (usado em produção)

O repositório `miguellzzz72-source/miguellzzz72-source.github.io` contém o site na raiz (mais `_source/` com este código-fonte e `.github/workflows/`). O GitHub Pages publica em:

**https://miguellzzz72-source.github.io/**

O dia a dia é automático (Action diária). Para atualizar manualmente agora: rode `node build.mjs`, copie o conteúdo de `dist/` para a raiz do repositório (e `src/`, `scripts/`, `build.mjs`… para `_source/`) e faça commit/push — ou dispare a Action em **Actions → Sync GitHub → Run workflow**.

### Vercel

O repositório já inclui `vercel.json` (cache longo para `/assets/*`). Para publicar:

1. Acesse [vercel.com/new](https://vercel.com/new) e importe o repositório `miguellzzz72-source.github.io`.
2. Framework: **Other** · Build Command: *(vazio)* · Output Directory: `.`
3. Deploy. (A CLI `vercel` exige login interativo; o import pelo painel resolve em 3 cliques.)

## Créditos

- Design inspirado em [@iamncdai](https://x.com/iamncdai) (Chánh Đại) — estrutura, tipografia e estética "blueprint" reinterpretadas com conteúdo e artes próprios.
- Fontes: [Geist](https://vercel.com/font) (Sans, Mono, Serif) e Dai Viet (anotações à mão), licenças abertas (OFL).
- Avatar e dados: [GitHub](https://github.com/miguellzzz72-source).
