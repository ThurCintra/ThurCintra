// Gera preview.html: mostra o README como ele aparece no perfil do GitHub,
// no tema claro ou escuro conforme o sistema (o mesmo critério do <picture> do topo).
// Usa a API de Markdown do GitHub, o mesmo renderizador do site.
// Uso:  node preview.mjs   e abra preview.html no navegador.
import { readFileSync, writeFileSync } from 'node:fs'

const md = readFileSync('README.md', 'utf8')
const res = await fetch('https://api.github.com/markdown', {
  method: 'POST',
  headers: { Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
  // mode "markdown" = mesmo modo dos arquivos README (o "gfm" é o de comentários)
  body: JSON.stringify({ text: md, mode: 'markdown' }),
})
if (!res.ok) throw new Error(`A API de Markdown do GitHub respondeu ${res.status}`)
// A API embrulha o <img> do <picture> num link; no site, o elemento <themed-picture> do GitHub
// escolhe a versão clara ou escura. Aqui o link sai para o navegador escolher sozinho.
const html = (await res.text()).replace(/<picture>[\s\S]*?<\/picture>/g, (p) => p.replace(/<a [^>]*>(<img [^>]*>)<\/a>/g, '$1'))

const page = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>Prévia do perfil: ThurCintra</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/github-markdown-css@5.8.1/github-markdown.css">
<style>
:root{--bg:#fff;--fg:#1f2328;--muted:#59636e;--line:#d1d9e0;--top:#f6f8fa}
@media (prefers-color-scheme:dark){:root{--bg:#0d1117;--fg:#f0f6fc;--muted:#9198a1;--line:#3d444d;--top:#010409}}
body{margin:0;background:var(--bg);color:var(--fg);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans",Helvetica,Arial,sans-serif}
.top{background:var(--top);border-bottom:1px solid var(--line);padding:16px 32px;font-size:14px;color:var(--muted)}
.wrap{max-width:1280px;margin:0 auto;padding:24px 32px;display:grid;grid-template-columns:296px minmax(0,1fr);gap:24px;box-sizing:border-box}
.side img{width:296px;height:296px;border-radius:50%;border:1px solid var(--line)}
.side h1{margin:16px 0 0;font-size:24px;line-height:1.25}.side p{color:var(--muted);font-size:20px;font-weight:300;margin:0}
.box{border:1px solid var(--line);border-radius:6px;padding:24px;min-width:0}
.box .head{font-size:12px;color:var(--muted);margin-bottom:16px;font-family:ui-monospace,SFMono-Regular,Consolas,monospace}
.markdown-body{background:transparent!important}
@media (max-width:1011px){.wrap{grid-template-columns:minmax(0,1fr);padding:16px}.side{display:flex;gap:16px;align-items:center}.side img{width:64px;height:64px}.side h1{margin:0}.box{padding:16px}}
</style></head><body>
<div class="top">Prévia local de <b>github.com/ThurCintra</b> (README do repositório ThurCintra/ThurCintra)</div>
<div class="wrap"><aside class="side"><img src="https://avatars.githubusercontent.com/u/211813042?v=4" alt=""><div><h1>Arthur Cintra</h1><p>ThurCintra</p></div></aside>
<main class="box"><div class="head">ThurCintra / README.md</div><article class="markdown-body">${html}</article></main></div>
</body></html>`

writeFileSync('preview.html', page)
console.log('preview.html gerado')
