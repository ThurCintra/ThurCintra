// Gera o topo do README do perfil, nas versões clara e escura:
//   assets/topo-claro.svg  e  assets/topo-escuro.svg
//
// Mesma identidade do portfólio ("Detectado"): o nome em Archivo larga e a selfie com as
// caixas de detecção no estilo do YOLOv8 (pessoa 0.97, celular 0.91).
//
// O GitHub mostra SVGs dentro de <img>, onde fontes da web e arquivos externos não carregam.
// Por isso todo texto vira contorno (<path>) da Archivo Variable e a selfie (assets/avatar.jpg)
// entra no próprio SVG como data URI.
//
// Uso:
//   npm install          instala fontkit, wawoff2 e @fontsource-variable/archivo (package.json)
//   node gerar-svgs.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import * as fontkit from 'fontkit'
import wawoff2 from 'wawoff2'

const raiz = (caminho) => new URL(caminho, import.meta.url)

/* ------------------------------------------------------------------ */
/* Conteúdo                                                            */
/* ------------------------------------------------------------------ */
const NOME = ['Arthur', 'Cintra']
// Uma frase só, quebrada em duas linhas para continuar legível no celular.
const FRASE = ['Desenvolvedor em formação,', 'com foco em IA e cibersegurança.']
// Caixas na selfie (pixels da imagem de 320×320; bordas externas da linha).
const DETECCOES = [
  { classe: 'pessoa', confianca: '0.97', caixa: [88, 48, 306, 320], cor: 'deteccao' },
  { classe: 'celular', confianca: '0.91', caixa: [197, 88, 259, 208], cor: 'celular' },
]

/* ------------------------------------------------------------------ */
/* Cores do DESIGN.md do portfólio                                     */
/* ------------------------------------------------------------------ */
const TEMAS = {
  claro: {
    tinta: '#15171A',
    grafite: '#5A5F67',
    deteccao: '#D7262B',
    textoDeteccao: '#FFFFFF',
    celular: '#3DDB86',
    textoCelular: '#15171A',
  },
  escuro: {
    tinta: '#EDEEF0',
    grafite: '#A0A5AD',
    deteccao: '#FF5C5C',
    textoDeteccao: '#131416',
    celular: '#3DDB86',
    textoCelular: '#131416',
  },
}

/* ------------------------------------------------------------------ */
/* Tipografia: Archivo Variable, a largura (wdth) faz a hierarquia     */
/* ------------------------------------------------------------------ */
const ESTILOS = {
  display: { wdth: 125, wght: 800, tamanho: 120, tracking: -0.02, entrelinha: 0.9 },
  leitura: { wdth: 100, wght: 400, tamanho: 30, tracking: 0, entrelinha: 1.3 },
  rotulo: { wdth: 87.5, wght: 600, tamanho: 15, tracking: 0, tnum: true },
}

// fontkit não aplica os eixos variáveis nos contornos de um WOFF2; depois de
// descomprimido para TTF (wawoff2), aplica normalmente.
const woff2 = readFileSync(raiz('./node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2'))
const archivo = fontkit.create(Buffer.from(await wawoff2.decompress(woff2)))
const instancias = new Map()
const instancia = ({ wdth, wght }) => {
  const chave = `${wdth}/${wght}`
  if (!instancias.has(chave)) instancias.set(chave, archivo.getVariation({ wdth, wght }))
  return instancias.get(chave)
}

const num = (v) => String(Math.round(v * 100) / 100)

// Converte uma linha de texto em um único path, com a linha de base em (x, y).
// alinhar: 'tinta' encosta o primeiro traço visível em x (alinhamento óptico à esquerda).
function linha(texto, estilo, x, y, { alinhar = 'tinta' } = {}) {
  const fonte = instancia(estilo)
  const upm = fonte.unitsPerEm
  const s = estilo.tamanho / upm
  const run = fonte.layout(texto, estilo.tnum ? ['tnum'] : [])
  const glifos = []
  let pen = 0
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  run.glyphs.forEach((g, i) => {
    const p = run.positions[i]
    const ox = pen + p.xOffset
    const oy = p.yOffset
    const bb = g.path.bbox
    if (g.path.commands.length) {
      minX = Math.min(minX, ox + bb.minX)
      maxX = Math.max(maxX, ox + bb.maxX)
      minY = Math.min(minY, oy + bb.minY)
      maxY = Math.max(maxY, oy + bb.maxY)
      glifos.push({ g, ox, oy })
    }
    pen += p.xAdvance + (i < run.glyphs.length - 1 ? estilo.tracking * upm : 0)
  })
  const dx = alinhar === 'tinta' ? x - minX * s : x
  const px = (vx, ox) => num(dx + (ox + vx) * s)
  const py = (vy, oy) => num(y - (oy + vy) * s)
  let d = ''
  for (const { g, ox, oy } of glifos) {
    for (const { command, args } of g.path.commands) {
      if (command === 'moveTo') d += `M${px(args[0], ox)} ${py(args[1], oy)}`
      else if (command === 'lineTo') d += `L${px(args[0], ox)} ${py(args[1], oy)}`
      else if (command === 'quadraticCurveTo') d += `Q${px(args[0], ox)} ${py(args[1], oy)} ${px(args[2], ox)} ${py(args[3], oy)}`
      else if (command === 'bezierCurveTo') d += `C${px(args[0], ox)} ${py(args[1], oy)} ${px(args[2], ox)} ${py(args[3], oy)} ${px(args[4], ox)} ${py(args[5], oy)}`
      else if (command === 'closePath') d += 'Z'
    }
  }
  return {
    d,
    avanco: pen * s,
    tinta: { esquerda: dx + minX * s, direita: dx + maxX * s, topo: y - maxY * s, base: y - minY * s },
  }
}

// Medidas de um texto sem posicionar (para calcular o layout antes de desenhar).
const medir = (texto, estilo) => linha(texto, estilo, 0, 0)

/* ------------------------------------------------------------------ */
/* Layout (1 unidade ≈ 1 px com o README na largura do desktop)        */
/* ------------------------------------------------------------------ */
const W = 880
const FOTO = 320
const LINHA_CAIXA = 3
const ABA = { altura: 22, folga: 7 }

const { display, leitura, rotulo } = ESTILOS
const capDisplay = (archivo.capHeight / archivo.unitsPerEm) * display.tamanho
const topoTinta = Math.max(...NOME.map((t) => -medir(t, display).tinta.topo))

// O topo das maiúsculas do nome alinha com o topo da foto; a linha de base da frase, com a base.
const fotoY = Math.ceil(topoTinta - capDisplay)
const fotoX = W - FOTO
const base1 = fotoY + capDisplay
const base2 = base1 + display.tamanho * display.entrelinha
const baseFrase = fotoY + FOTO
// Folga embaixo para o texto do README não colar na frase (o <img> não tem margem própria).
const H = Math.ceil(baseFrase + 32)

const desenhoNome = NOME.map((t, i) => linha(t, display, 0, i === 0 ? base1 : base2))
const desenhoFrase = FRASE.map((t, i) => linha(t, leitura, 0, baseFrase - (FRASE.length - 1 - i) * leitura.tamanho * leitura.entrelinha))

const larguraTexto = Math.max(...desenhoNome.map((l) => l.tinta.direita), ...desenhoFrase.map((l) => l.tinta.direita))
if (larguraTexto > fotoX - 32) throw new Error(`O texto (${larguraTexto.toFixed(0)}px) encosta na foto (${fotoX}px).`)

function deteccao({ classe, confianca, caixa: [x1, y1, x2, y2], cor }, tema) {
  const ox = fotoX
  const oy = fotoY
  const meia = LINHA_CAIXA / 2
  const texto = `${classe} ${confianca}`
  const m = medir(texto, rotulo)
  const abaL = Math.ceil(m.avanco + ABA.folga * 2)
  const abaX = ox + x1
  const abaY = oy + y1 - ABA.altura
  const capRotulo = (archivo.capHeight / archivo.unitsPerEm) * rotulo.tamanho
  const baseRotulo = abaY + (ABA.altura + capRotulo) / 2
  const r = linha(texto, rotulo, abaX + ABA.folga, baseRotulo, { alinhar: 'avanco' })
  const corCaixa = tema[cor]
  const corTexto = cor === 'celular' ? tema.textoCelular : tema.textoDeteccao
  return `
  <g class="alvo ${classe}">
    <rect class="caixa" x="${ox + x1 + meia}" y="${oy + y1 + meia}" width="${x2 - x1 - LINHA_CAIXA}" height="${y2 - y1 - LINHA_CAIXA}" fill="none" stroke="${corCaixa}" stroke-width="${LINHA_CAIXA}" />
    <g class="aba">
      <rect x="${abaX}" y="${abaY}" width="${abaL}" height="${ABA.altura + LINHA_CAIXA}" fill="${corCaixa}" />
      <path fill="${corTexto}" d="${r.d}" />
    </g>
  </g>`
}

const avatar = readFileSync(raiz('./assets/avatar.jpg')).toString('base64')

function topo(tema) {
  const t = TEMAS[tema]
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="titulo descricao">
  <title id="titulo">Arthur Cintra</title>
  <desc id="descricao">${FRASE.join(' ')} Selfie com caixas de detecção no estilo do YOLOv8: pessoa 0.97 e celular 0.91.</desc>
  <style>
    /* Uma animação só: as caixas travam no alvo e depois aparece a aba com classe e confiança. */
    .caixa { transform-box: fill-box; transform-origin: center; animation: trava .8s cubic-bezier(.2, .8, .2, 1) both; }
    .aba { animation: surge .2s .75s both; }
    .celular .caixa { animation-delay: .3s; }
    .celular .aba { animation-delay: 1.05s; }
    @keyframes trava {
      from { opacity: 0; transform: scale(1.3); }
      40% { opacity: 1; }
      70% { transform: scale(.97); }
      to { opacity: 1; transform: none; }
    }
    @keyframes surge { from { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .caixa, .aba { animation: none; } }
  </style>
  <clipPath id="foto"><rect x="${fotoX}" y="${fotoY}" width="${FOTO}" height="${FOTO}" /></clipPath>
  <path fill="${t.tinta}" d="${desenhoNome.map((l) => l.d).join('')}" />
  <path fill="${t.grafite}" d="${desenhoFrase.map((l) => l.d).join('')}" />
  <image x="${fotoX}" y="${fotoY}" width="${FOTO}" height="${FOTO}" xlink:href="data:image/jpeg;base64,${avatar}" />
  <g clip-path="url(#foto)">${DETECCOES.map((d) => deteccao(d, t)).join('')}
  </g>
</svg>
`
}

for (const tema of Object.keys(TEMAS)) {
  const arquivo = `assets/topo-${tema}.svg`
  const svg = topo(tema)
  writeFileSync(raiz(`./${arquivo}`), svg)
  console.log(`${arquivo}  ${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB`)
}
