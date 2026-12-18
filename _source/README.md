# Portfólio — João Lucas

Portfólio pessoal de **João Lucas** ([@miguellzzz72-source](https://github.com/miguellzzz72-source)), adaptado a partir do clone do design do [chanhdai.com](https://chanhdai.com) (`C:\Users\davif\chanhdai-clone`) e reconstruído do zero como site **100% estático**, sem framework e sem dependências.

- **Bilíngue**: português (padrão, em `/`) e inglês (em `/en/`), com troca pelo botão `PT | EN` no header.
- **Tema**: claro por padrão (branco) e escuro opcional, no botão discreto de toggle no header; a escolha fica salva no `localStorage` (`jl-theme`).
- **Projetos**: Aegon, CrawlOS, Vantor, Tract e wayline — cada um com página própria (`/projetos/<slug>/` e `/en/projects/<slug>/`).
- **Dados reais do GitHub**: avatar, heatmap de contribuições (9.439 nos últimos 12 meses), estrelas, seguidores e repositórios.
- **Detalhes**: logo pixel "JL", banner isométrico em SVG, skyline no rodapé, anotações à mão, command palette (`Ctrl/⌘ + K`), relógio local, saudação por horário, contagem animada e reveal ao rolar.

## Estrutura

```
portfolio-joao/
├─ build.mjs              gera dist/ (HTML pt-BR + en, assets, sitemap, robots, llms.txt, manifest…)
├─ serve.mjs              servidor local de pré-visualização (porta 4180)
├─ scripts/gen-art.mjs    gera src/art.mjs (logo pixel, banner isométrico, skyline)
└─ src/
   ├─ content.mjs         ⭐ TODO o conteúdo do site (perfil, projetos, textos pt/en, stack, jornada…)
   ├─ render.mjs          templates HTML (home, página de projeto, 404, header, footer, palette)
   ├─ icons.mjs           ícones SVG inline
   ├─ art.mjs             SVGs gerados (não editar à mão — rode `npm run art`)
   ├─ styles.css          design system (tokens de cor, tema claro/escuro, componentes)
   ├─ data/contributions.json   dados públicos do GitHub (heatmap)
   └─ assets/             fontes (Geist, Geist Mono, Geist Serif, Dai Viet), avatar, og.png, ícones, app.js
```

## Rodar localmente

Requer apenas Node.js 18+ (sem `npm install`).

```bash
cd portfolio-joao
node build.mjs        # gera dist/
node serve.mjs        # abre em http://127.0.0.1:4180
```

## Como editar

| O que mudar | Onde |
| --- | --- |
| Nome, bio, e-mail, links, estatísticas | `src/content.mjs` → `profile` |
| Projetos (textos pt/en, tags, links, features) | `src/content.mjs` → `projects` |
| Textos da interface (pt-BR e en) | `src/content.mjs` → `copy.pt` / `copy.en` |
| Cores, fontes, espaçamentos, toggle de tema | `src/styles.css` (variáveis no `:root` e `[data-theme="dark"]`) |
| Interações (tema, palette, heatmap, relógio…) | `src/assets/js/app.js` |
| Logo / banner / skyline | `scripts/gen-art.mjs` → rode `node scripts/gen-art.mjs` |
| Avatar | substitua `src/assets/img/avatar.jpg` (e `avatar-120.jpg`) |

Depois de qualquer edição, rode `node build.mjs`.

### Adicionar um projeto

1. Adicione um objeto em `projects` no `src/content.mjs` (use um dos 5 existentes como modelo: `slug`, `icon`, `year`, `lang`, `license`, `stars`, `repo`, `demo`, `pt` e `en`).
2. Ícones disponíveis em `src/icons.mjs` (ex.: `robot`, `layers`, `pulse`, `ledger`, `network`, `code`, `terminal`, `sparkles`, `rocket`, `book`).
3. Rode `node build.mjs` — a página `/projetos/<slug>/` e `/en/projects/<slug>/` são criadas automaticamente, junto com o item na home e na command palette.

## Publicação

O site é estático: **qualquer host** serve o conteúdo de `dist/`.

### GitHub Pages (usado em produção)

O repositório `miguellzzz72-source/miguellzzz72-source.github.io` contém o `dist/` na raiz (mais `_source/` com este código-fonte). O GitHub Pages publica automaticamente em:

**https://miguellzzz72-source.github.io/**

Para atualizar: rode `node build.mjs`, copie o conteúdo de `dist/` para a raiz do repositório e faça commit/push.

### Vercel

O repositório já inclui `vercel.json` (cache longo para `/assets/*`). Para publicar:

1. Acesse [vercel.com/new](https://vercel.com/new) e importe o repositório `miguellzzz72-source.github.io`.
2. Framework: **Other** · Build Command: *(vazio)* · Output Directory: `.`
3. Deploy. (A CLI `vercel` exige login interativo; o import pelo painel resolve em 3 cliques.)

## Créditos

- Design inspirado em [chanhdai.com](https://chanhdai.com) (Chánh Đại) — estrutura, tipografia e estética "blueprint" reinterpretadas com conteúdo e artes próprios.
- Fontes: [Geist](https://vercel.com/font) (Sans, Mono, Serif) e Dai Viet (anotações à mão), licenças abertas (OFL).
- Avatar e dados: [GitHub](https://github.com/miguellzzz72-source).
