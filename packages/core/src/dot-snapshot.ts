import { drawingCells } from './dot-cells.js'
import { layoutDotPattern } from './dot-field-pattern.js'
import { clampDot, dotShapeGap, liftDotField, stillDotTime } from './dot-model.js'
import { type LumenDotTone, normalizeLumenDotTone } from './dot-options.js'

/**
 * A still, dependency-free SVG of a Dot Studio scene for social cards, print and downloads. The
 * output has no scripts, styles, links or bitmaps, so it is safe to serve, inline or rasterize.
 */

export const lumenDotSnapshotPatterns = ['spectrum', 'knot', 'orbit', 'wave'] as const
export type LumenDotSnapshotPattern = (typeof lumenDotSnapshotPatterns)[number]

export interface LumenDotSnapshotOptions {
  /** Field pattern drawn when neither `cells` nor `word` has content. Defaults to `spectrum`. */
  pattern?: LumenDotSnapshotPattern
  /** Theme color of the dots, using the Dot Studio's dark stage colors. Defaults to `brand`. */
  tone?: LumenDotTone
  /** A DotDrawing value on its 36 × 36 grid. Takes precedence over `word` and `pattern`. */
  cells?: string
  /** A short word drawn in dots. Takes precedence over `pattern`. Longer input is shortened. */
  word?: string
  /** Width in pixels, from 32 to 4096. Defaults to 1200. */
  width?: number
  /** Height in pixels, from 32 to 4096. Defaults to 630. */
  height?: number
  /** Paint the studio's dark gradient behind the dots. Defaults to `false`, a transparent card. */
  background?: boolean
  /** Accessible name of the image. Defaults to a description of the scene. */
  label?: string
}

/** Size bounds and text limits; larger input is clamped or shortened. */
export const lumenDotSnapshotLimits = { label: 160, maxSize: 4096, minSize: 32, word: 32 } as const

// The Dot Studio stage colors (apps/docs/src/pages/dots.astro) in hex, so every rasterizer reads them.
const stage = {
  accent: '#ff7ac6', // hsl(326 100% 74%)
  brand: '#a38fff', // hsl(251 100% 78%)
  inkMuted: '#969db6', // hsl(227 18% 65%)
  inkSoft: '#d9dde8', // hsl(222 24% 88%)
  success: '#4cf6f0' // hsl(178 90% 63%)
} as const

const toneColor: Record<LumenDotTone, string> = { accent: stage.accent, brand: stage.brand, neutral: stage.inkSoft }
const grid = 36
const turn = 2 * Math.PI
const fontFamily = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', 'Helvetica Neue', Arial, sans-serif"

/** Deterministic, compact numbers: two decimals, no exponent, no negative zero. */
const num = (value: number, digits = 2): string => {
  const scale = 10 ** digits
  const rounded = Math.round(value * scale) / scale

  return rounded === 0 ? '0' : String(rounded)
}

const escapeXml = (value: string): string => {
  let out = ''

  for (const char of value) {
    switch (char) {
      case '&':
        out += '&amp;'
        break
      case '<':
        out += '&lt;'
        break
      case '>':
        out += '&gt;'
        break
      case '"':
        out += '&quot;'
        break
      case "'":
        out += '&apos;'
        break
      default:
        out += char
    }
  }
  return out
}

const isCombining = (code: number): boolean =>
  (code >= 0x300 && code <= 0x36f) ||
  (code >= 0x1ab0 && code <= 0x1aff) ||
  (code >= 0x1dc0 && code <= 0x1dff) ||
  (code >= 0x20d0 && code <= 0x20ff) ||
  (code >= 0xfe00 && code <= 0xfe0f) ||
  (code >= 0xfe20 && code <= 0xfe2f) ||
  (code >= 0x1f3fb && code <= 0x1f3ff) ||
  (code >= 0xe0100 && code <= 0xe01ef) ||
  code === 0x200c ||
  code === 0x200d

const isWide = (code: number): boolean =>
  (code >= 0x1100 && code <= 0x115f) ||
  (code >= 0x2e80 && code <= 0xa4cf) ||
  (code >= 0xac00 && code <= 0xd7a3) ||
  (code >= 0xf900 && code <= 0xfaff) ||
  (code >= 0xfe30 && code <= 0xfe4f) ||
  (code >= 0xff00 && code <= 0xff60) ||
  (code >= 0xffe0 && code <= 0xffe6) ||
  (code >= 0x1f300 && code <= 0x1faff) ||
  (code >= 0x20000 && code <= 0x3fffd)

const isRtl = (code: number): boolean =>
  (code >= 0x590 && code <= 0x8ff) || (code >= 0xfb1d && code <= 0xfdff) || (code >= 0xfe70 && code <= 0xfeff)

/** Characters XML 1.0 forbids, plus bidirectional overrides that could reorder the visible text. */
const isDropped = (code: number): boolean =>
  code < 0x20 ||
  (code >= 0x7f && code <= 0x9f) ||
  (code >= 0xd800 && code <= 0xdfff) ||
  (code >= 0x202a && code <= 0x202e) ||
  (code >= 0x2066 && code <= 0x2069) ||
  code === 0xfffe ||
  code === 0xffff

/** A rough bold advance in em. Wide scripts and emoji take a full em. */
const advance = (char: string, code: number): number => {
  if (isWide(code)) return 1
  if ("iIl.,:;'|!".includes(char)) return 0.3
  if ('mwMW'.includes(char)) return 0.92
  if (char >= 'A' && char <= 'Z') return 0.7
  return 0.6
}

interface CleanText {
  /** Estimated advance in em at a bold weight; `textLength` corrects the remainder. */
  ems: number
  rtl: boolean
  text: string
}

/**
 * One linear pass: drops unsafe characters, collapses whitespace and keeps at most `limit`
 * characters without splitting a combining mark or emoji sequence from its base.
 */
const cleanText = (value: unknown, limit: number): CleanText => {
  const source = typeof value === 'string' ? value.slice(0, limit * 16) : ''
  let text = ''
  let ems = 0
  let count = 0
  let space = false
  let joined = false
  let rtl: boolean | undefined

  for (const char of source) {
    const code = char.codePointAt(0) ?? 0
    const blank = code === 0x20 || code === 0x09 || code === 0x0a || code === 0x0d || code === 0xa0 || code === 0x3000

    if (blank) {
      space = text.length > 0
      continue
    }
    if (isDropped(code)) continue

    const attached = joined || isCombining(code)

    joined = code === 0x200d
    if (attached) {
      if (count === 0 || space) continue
      text += char
      continue
    }
    if (count + (space ? 1 : 0) >= limit) break
    if (space) {
      text += ' '
      ems += 0.28
      count += 1
      space = false
    }
    text += char
    count += 1
    ems += advance(char, code)
    if (rtl === undefined && (isRtl(code) || /\p{L}/u.test(char))) rtl = isRtl(code)
  }
  return { ems, rtl: rtl === true, text }
}

const size = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.round(clampDot(value, lumenDotSnapshotLimits.minSize, lumenDotSnapshotLimits.maxSize))
    : fallback

const hex = (color: string): [number, number, number] => [
  Number.parseInt(color.slice(1, 3), 16),
  Number.parseInt(color.slice(3, 5), 16),
  Number.parseInt(color.slice(5, 7), 16)
]

/** `color-mix(in srgb, to weight%, from)`, as DotSpectrum paints it. */
const mix = (from: string, to: string, weight: number): string => {
  const a = hex(from)
  const b = hex(to)

  return `#${a
    .map((channel, i) =>
      Math.round(channel + ((b[i] ?? channel) - channel) * weight)
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`
}

/** A short, stable id prefix so several snapshots can share one HTML page. */
const hash = (value: string): string => {
  let h = 0x811c9dc5

  for (let i = 0; i < value.length; i++) h = Math.imul(h ^ value.charCodeAt(i), 0x01000193)
  return (h >>> 0).toString(36)
}

/** DotSpectrum at rest: its `still` frame uses time 0. */
const spectrum = (width: number, height: number, tone: string): string => {
  const columns = Math.min(156, Math.max(24, Math.round(width / 7)))
  const rows = Math.min(28, Math.max(8, Math.round(height / 13)))
  const tones = [tone, stage.accent, stage.success]
  const out: string[] = []

  for (let row = 0; row < rows; row++) {
    const v = row / (rows - 1)
    const radius = num(0.85 + v * 1.7)
    let line = `<g fill-opacity="${num(0.34 + v * 0.64, 3)}">`

    for (let col = 0; col < columns; col++) {
      const x = col / (columns - 1)
      const phase = x * turn * 1.26 + v * 2.8
      const y = 0.5 + Math.sin(phase) * 0.21 + Math.cos(phase * 0.68) * 0.09 + (v - 0.5) * 0.32
      const stop = (x + 0.15 * Math.sin(phase)) * 2
      const index = Math.min(1, Math.floor(Math.max(0, stop)))
      const weight = Math.round(clampDot(stop - index) * 10) / 10
      const fill = mix(tones[index] ?? tone, tones[index + 1] ?? tone, weight)

      line += `<circle cx="${num(4 + x * (width - 8))}" cy="${num(y * height)}" r="${radius}" fill="${fill}"/>`
    }
    out.push(`${line}</g>`)
  }
  return out.join('')
}

/** A DotField pattern at rest, with the studio's `high` density and the engine's still time. */
const field = (pattern: Exclude<LumenDotSnapshotPattern, 'spectrum'>, width: number, height: number, tone: string) => {
  const { dots, gap, project } = layoutDotPattern(pattern, width, height, 'high', [])
  let out = `<g fill="${tone}">`

  project(0, stillDotTime, true)
  for (const dot of dots) {
    const lift = liftDotField(dot.x, dot.y, stillDotTime, [])
    const radius = dot.presence * gap * (0.15 + dot.depth * 0.35 + lift * 0.15)

    if (radius < 0.05) continue
    out += `<circle cx="${num(dot.x)}" cy="${num(dot.y)}" r="${num(radius)}" fill-opacity="${num(0.12 + dot.depth * 0.88, 3)}"/>`
  }
  return `${out}</g>`
}

/** A DotDrawing at rest. The faint empty grid only shows on the dark background. */
const drawing = (cells: Set<string>, width: number, height: number, tone: string, background: boolean): string => {
  const side = (Math.min(width, height) * 0.86) / grid
  const left = (width - side * grid) / 2
  const top = (height - side * grid) / 2
  let empty = ''
  let filled = ''

  for (let j = 0; j < grid; j++) {
    for (let i = 0; i < grid; i++) {
      const cx = num(left + (i + 0.5) * side)
      const cy = num(top + (j + 0.5) * side)

      if (cells.has(i.toString(grid) + j.toString(grid)))
        filled += `<circle cx="${cx}" cy="${cy}" r="${num(side * 0.44)}"/>`
      else if (background) empty += `<circle cx="${cx}" cy="${cy}" r="${num(Math.min(1.2, side * 0.15))}"/>`
    }
  }
  return `${empty ? `<g fill="${stage.inkMuted}" fill-opacity="0.32">${empty}</g>` : ''}<g fill="${tone}">${filled}</g>`
}

/** A word filled with a dot pattern and stretched to an exact width with `textLength`. */
const word = (clean: CleanText, width: number, height: number, tone: string, id: string): [string, string] => {
  const room = width * 0.84
  const ems = Math.max(clean.ems, 0.6)
  const fontSize = Math.min(height * 0.46, room / ems)
  const length = Math.min(room, ems * fontSize)
  const gap = dotShapeGap(fontSize)
  const offsetX = (width / 2) % gap
  const offsetY = (height / 2) % gap
  const defs =
    `<pattern id="${id}-word" patternUnits="userSpaceOnUse" x="${num(offsetX)}" y="${num(offsetY)}" width="${num(gap)}" height="${num(gap)}">` +
    `<circle cx="${num(gap / 2)}" cy="${num(gap / 2)}" r="${num(gap * 0.4)}" fill="${tone}"/></pattern>`
  const body =
    `<text x="${num(width / 2)}" y="${num(height / 2 + fontSize * 0.35)}" text-anchor="middle"${clean.rtl ? ' direction="rtl"' : ''} ` +
    `font-family="${escapeXml(fontFamily)}" font-size="${num(fontSize)}" font-weight="800" ` +
    `textLength="${num(length)}" lengthAdjust="spacingAndGlyphs" fill="url(#${id}-word)">${escapeXml(clean.text)}</text>`

  return [defs, body]
}

/** The Dot Studio stage: two radial glows over a near-black base, with a faint dot grid. */
const backdrop = (width: number, height: number, id: string): [string, string] => {
  // CSS `ellipse at x y` reaches the farthest corner; the ellipse keeps that corner's aspect.
  const glow = (name: string, color: string, x: number, y: number, end: number): string => {
    const rx = Math.max(x, 1 - x) * width * Math.SQRT2
    const ry = Math.max(y, 1 - y) * height * Math.SQRT2
    const cx = num(x * width)
    const cy = num(y * height)

    return (
      `<radialGradient id="${id}-${name}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${num(rx)}" ` +
      `gradientTransform="translate(${cx} ${cy}) scale(1 ${num(ry / rx, 4)}) translate(-${cx} -${cy})">` +
      `<stop offset="0" stop-color="${color}"/><stop offset="${end}" stop-color="${color}" stop-opacity="0"/></radialGradient>`
    )
  }
  const tile = 22
  const defs =
    glow('glow-a', '#211945', 0.3, 0.58, 0.6) +
    glow('glow-b', '#142540', 0.84, 0.3, 0.62) +
    `<pattern id="${id}-grid" patternUnits="userSpaceOnUse" x="${num((width / 2 - tile / 2) % tile)}" y="${num((height / 2 - tile / 2) % tile)}" width="${tile}" height="${tile}">` +
    `<circle cx="11" cy="11" r="1.1" fill="#e6e7fa" fill-opacity="0.125"/></pattern>` +
    `<linearGradient id="${id}-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/>` +
    `<stop offset="0.3" stop-color="#fff"/><stop offset="0.75" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<mask id="${id}-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}">` +
    `<rect width="${width}" height="${height}" fill="url(#${id}-fade)"/></mask>`
  const body =
    `<rect width="${width}" height="${height}" fill="#0a0a16"/>` +
    `<rect width="${width}" height="${height}" fill="url(#${id}-glow-b)"/>` +
    `<rect width="${width}" height="${height}" fill="url(#${id}-glow-a)"/>` +
    `<rect width="${width}" height="${height}" fill="url(#${id}-grid)" mask="url(#${id}-mask)"/>`

  return [defs, body]
}

/**
 * Renders a deterministic, standalone SVG document of a Dot Studio scene. Content precedence is
 * `cells`, then `word`, then `pattern`. Untrusted input is validated, shortened and escaped, and
 * the number of dots is bounded (about 6,200 at most).
 */
export const renderLumenDotSnapshot = (options: LumenDotSnapshotOptions = {}): string => {
  const width = size(options.width, 1200)
  const height = size(options.height, 630)
  const tone = normalizeLumenDotTone(options.tone)
  const pattern = lumenDotSnapshotPatterns.find(candidate => candidate === options.pattern) ?? 'spectrum'
  const background = options.background === true
  const cells = typeof options.cells === 'string' ? drawingCells(options.cells) : new Set<string>()
  const text = cells.size ? cleanText('', 0) : cleanText(options.word, lumenDotSnapshotLimits.word)
  const color = toneColor[tone]
  let scene: LumenDotSnapshotPattern | 'word' | 'drawing' = pattern
  if (cells.size) scene = 'drawing'
  else if (text.text) scene = 'word'
  let label = cleanText(options.label, lumenDotSnapshotLimits.label).text

  if (!label && scene === 'drawing') label = 'Dot drawing'
  else if (!label) label = scene === 'word' ? text.text : `Dot ${scene} pattern`
  const id = `lumen-dots-${hash([width, height, tone, scene, background, [...cells].join(''), text.text, label].join('|'))}`
  const defs: string[] = []
  const body: string[] = []

  if (background) {
    const [backDefs, backBody] = backdrop(width, height, id)

    defs.push(backDefs)
    body.push(backBody)
  }

  if (scene === 'drawing') body.push(drawing(cells, width, height, color, background))
  else if (scene === 'word') {
    const [wordDefs, wordBody] = word(text, width, height, color, id)

    defs.push(wordDefs)
    body.push(wordBody)
  } else if (scene === 'spectrum') body.push(spectrum(width, height, color))
  else body.push(field(scene, width, height, color))

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" ` +
    `role="img" aria-labelledby="${id}-title"><title id="${id}-title">${escapeXml(label)}</title>` +
    `${defs.length ? `<defs>${defs.join('')}</defs>` : ''}${body.join('')}</svg>`
  )
}
