# miguellzzz72-source.github.io

Portfólio de **João Lucas** ([@miguellzzz72-source](https://github.com/miguellzzz72-source)) — publicado pelo GitHub Pages em **https://miguellzzz72-source.github.io/**.

- `/` — versão em português (padrão)
- `/en/` — English version
- `/projetos/<slug>/` — páginas dos 5 projetos: **Aegon**, **CrawlOS**, **Vantor**, **Tract** e **wayline**
- `/en/projects/<slug>/` — as mesmas páginas em inglês

Recursos: tema claro por padrão + toggle escuro discreto no header, troca de idioma `PT | EN`, heatmap real de contribuições do GitHub, command palette (`Ctrl/⌘ + K`), 100% estático (HTML + CSS + JS puro, zero dependências).

## Estrutura do repositório

| Caminho | O que é |
| --- | --- |
| `index.html`, `en/`, `projetos/`, `assets/`, `404.html`, `favicon.svg`, `manifest.webmanifest`, `robots.txt`, `sitemap.xml`, `llms.txt`, `vercel.json` | Site gerado (é isso que o GitHub Pages serve) |
| `_source/` | Código-fonte do gerador: conteúdo em `_source/src/content.mjs`, estilos em `_source/src/styles.css`, interações em `_source/src/assets/js/app.js` |

## Como atualizar o site

Requer apenas Node.js 18+ (sem `npm install`).

```bash
cd _source
node build.mjs --out ..    # regenera o site na raiz do repositório
cd ..
git add -A
git commit -m "Atualiza o portfólio"
git push
```

O GitHub Pages republica sozinho em ~1 minuto.

Para pré-visualizar antes de publicar:

```bash
cd _source
node build.mjs --out ../_preview   # ou: node build.mjs (gera em _source/dist)
node serve.mjs                     # http://127.0.0.1:4180 (serve _source/dist)
```

> Dica: o `serve.mjs` serve a pasta `dist/` ao lado dele. Para pré-visualizar o build da raiz, rode `node build.mjs` (sem `--out`) e abra `_source/dist`.

## Editar conteúdo

- **Textos, projetos, stack, jornada, links** → `_source/src/content.mjs` (pt-BR em `copy.pt`, inglês em `copy.en`, projetos em `projects`)
- **Cores / tema claro e escuro / toggle** → `_source/src/styles.css` (`:root` e `[data-theme="dark"]`)
- **Interações** (tema, palette, heatmap, relógio, contagem) → `_source/src/assets/js/app.js`
- **Logo pixel, banner isométrico, skyline** → `_source/scripts/gen-art.mjs` → `node scripts/gen-art.mjs`
- **Avatar** → `_source/src/assets/img/avatar.jpg`

Depois de editar, rode `node build.mjs --out ..` a partir de `_source/`.

## Vercel

O `vercel.json` já está na raiz. Para publicar também na Vercel: [vercel.com/new](https://vercel.com/new) → importe este repositório → Framework **Other**, Build Command vazio, Output Directory `.` → Deploy.

## Créditos

- Design inspirado em [chanhdai.com](https://chanhdai.com) (Chánh Đại).
- Fontes Geist (Sans/Mono/Serif) e Dai Viet — licenças abertas (OFL).
- Avatar, contribuições e dados dos projetos: [GitHub](https://github.com/miguellzzz72-source).
