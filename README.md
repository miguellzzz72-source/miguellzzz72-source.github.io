# miguellzzz72-source.github.io

Portfólio de **João Lucas** ([@miguellzzz72-source](https://github.com/miguellzzz72-source)) — publicado pelo GitHub Pages em **https://miguellzzz72-source.github.io/** e **atualizado automaticamente a partir do GitHub**.

- `/` — versão em português (padrão)
- `/en/` — English version
- `/projetos/<slug>/` — páginas dos 5 projetos em destaque: **Aegon**, **CrawlOS**, **Vantor**, **Tract** e **wayline**
- `/en/projects/<slug>/` — as mesmas páginas em inglês

Recursos: tema claro por padrão + toggle escuro discreto no header, troca de idioma `PT | EN`, heatmap real de contribuições do GitHub, command palette (`Ctrl/⌘ + K`), 100% estático (HTML + CSS + JS puro, zero dependências).

## Atualização automática (não precisa fazer nada)

A GitHub Action [`.github/workflows/sync-github.yml`](.github/workflows/sync-github.yml) roda **todo dia às 03:23 (Brasília)**, a cada push em arquivos-fonte e pelo botão **Run workflow** (aba *Actions*). Ela:

1. Roda `_source/scripts/sync-github.mjs` → consulta a API do GitHub e regrava `_source/src/data/github.json`:
   - seguidores, repositórios públicos, estrelas e forks;
   - contribuições dos últimos 12 meses (GraphQL oficial, com fallback público) → heatmap;
   - projetos em destaque: estrelas, licença, linguagem, homepage/demo e data de atualização;
   - **outros repositórios**: qualquer repo público novo (que não seja fork/arquivado/perfil/site) aparece sozinho na seção "Outros repositórios"; se for apagado ou ficar privado, some sozinho;
   - **linguagens** por bytes de código (seção Stack → "No GitHub agora");
   - **avatar**, apenas quando a foto do GitHub muda.
2. Roda `_source/build.mjs --out .` → regera o site na raiz.
3. Faz commit e push **somente se algo mudou** → o GitHub Pages republica sozinho.

Os textos editoriais continuam em `_source/src/content.mjs` (o sync só atualiza fatos). O rodapé e a seção de contribuições mostram quando foi a última sincronização.

## Estrutura do repositório

| Caminho | O que é |
| --- | --- |
| `index.html`, `en/`, `projetos/`, `assets/`, `404.html`, `favicon.svg`, `manifest.webmanifest`, `robots.txt`, `sitemap.xml`, `llms.txt`, `vercel.json` | Site gerado (é isso que o GitHub Pages serve) |
| `_source/` | Código-fonte do gerador: conteúdo em `_source/src/content.mjs`, estilos em `_source/src/styles.css`, interações em `_source/src/assets/js/app.js`, sync em `_source/scripts/sync-github.mjs` |
| `.github/workflows/sync-github.yml` | Action que mantém tudo atualizado |

## Como atualizar manualmente (se precisar)

Requer apenas Node.js 18+ (sem `npm install`).

```bash
cd _source
node build.mjs --out ..    # regenera o site na raiz do repositório
cd ..
git add -A && git commit -m "Atualiza o portfólio" && git push
```

Para sincronizar os dados do GitHub na hora (sem esperar a Action):

```bash
cd _source
GITHUB_TOKEN=seu_token node scripts/sync-github.mjs   # sem token também funciona
node build.mjs --out ..
```

Ou dispare pela web: **Actions → Sync GitHub → Run workflow**.

Para pré-visualizar antes de publicar: `cd _source && node build.mjs && node serve.mjs` (http://127.0.0.1:4180, serve `_source/dist`).

## Editar conteúdo

- **Textos, projetos, stack, jornada, links** → `_source/src/content.mjs` (pt-BR em `copy.pt`, inglês em `copy.en`, projetos em `projects`). Placeholders `{stars}`, `{repos}`, `{followers}` e `{contrib}` são preenchidos com os números atuais no build.
- **Quais repos são destaque** → mapa `FEATURED` em `_source/scripts/sync-github.mjs`
- **Cores / tema claro e escuro / toggle** → `_source/src/styles.css`
- **Interações** → `_source/src/assets/js/app.js`
- **Logo pixel, banner isométrico, skyline** → `_source/scripts/gen-art.mjs`

Depois de editar, rode `node build.mjs --out ..` a partir de `_source/` (ou faça push — a Action também regera).

## Vercel

O `vercel.json` já está na raiz. Para publicar também na Vercel: [vercel.com/new](https://vercel.com/new) → importe este repositório → Framework **Other**, Build Command vazio, Output Directory `.` → Deploy.

## Créditos

- Design inspirado em [@iamncdai](https://x.com/iamncdai) (Chánh Đại).
- Fontes Geist (Sans/Mono/Serif) e Dai Viet — licenças abertas (OFL).
- Avatar, contribuições e dados dos projetos: [GitHub](https://github.com/miguellzzz72-source).
