/** Channels in 0–255 sRGB, alpha in 0–1. */
export interface Rgba {
  r: number
  g: number
  b: number
  a: number
}

const transparent: Rgba = { r: 0, g: 0, b: 0, a: 0 }
const colorFunctions = new Set(['rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'color'])
const segmentSteps = 32

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value))

const parseChannel = (token: string | undefined, scale: number): number => {
  if (token === undefined) return Number.NaN
  if (token === 'none') return 0
  if (token.endsWith('%')) return (Number.parseFloat(token) * scale) / 100
  return Number.parseFloat(token)
}

const parseHex = (hex: string): Rgba | null => {
  const digits = hex.length <= 4 ? hex.replaceAll(/[a-f0-9]/gu, '$&$&') : hex
  if (!/^[\da-f]{6}(?:[\da-f]{2})?$/.test(digits)) return null
  const channel = (index: number) => Number.parseInt(digits.slice(index, index + 2), 16)
  return { r: channel(0), g: channel(2), b: channel(4), a: digits.length === 8 ? channel(6) / 255 : 1 }
}

const finite = (color: Rgba): Rgba | null =>
  [color.r, color.g, color.b, color.a].every(Number.isFinite)
    ? { r: clamp(color.r, 255), g: clamp(color.g, 255), b: clamp(color.b, 255), a: clamp(color.a, 1) }
    : null

/** Parses `transparent`, hex, `rgb()`/`rgba()` and `color(srgb …)` without the DOM. */
export const parseColor = (value: string): Rgba | null => {
  const text = value.trim().toLowerCase()
  if (text === 'transparent') return { ...transparent }
  if (text.startsWith('#')) return parseHex(text.slice(1))
  const open = text.indexOf('(')
  if (open < 0 || !text.endsWith(')')) return null
  const name = text.slice(0, open)
  const tokens = text
    .slice(open + 1, -1)
    .split(/[\s,/]+/)
    .filter(Boolean)
  if (name === 'rgb' || name === 'rgba') {
    if (tokens.length < 3 || tokens.length > 4) return null
    return finite({
      r: parseChannel(tokens[0], 255),
      g: parseChannel(tokens[1], 255),
      b: parseChannel(tokens[2], 255),
      a: tokens[3] === undefined ? 1 : parseChannel(tokens[3], 1)
    })
  }
  if (name === 'color' && tokens[0] === 'srgb') {
    if (tokens.length < 4 || tokens.length > 5) return null
    return finite({
      r: parseChannel(tokens[1], 1) * 255,
      g: parseChannel(tokens[2], 1) * 255,
      b: parseChannel(tokens[3], 1) * 255,
      a: tokens[4] === undefined ? 1 : parseChannel(tokens[4], 1)
    })
  }
  return null
}

let context: CanvasRenderingContext2D | null | undefined

/** Lets the browser convert any CSS color (oklab, oklch, lab, hsl…) to sRGB. */
const canvasColor = (value: string): Rgba | null => {
  if (typeof document === 'undefined') return null
  if (context === undefined) {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    context = canvas.getContext('2d', { willReadFrequently: true })
  }
  if (!context) return null
  const accepts = (sentinel: string) => {
    if (!context) return false
    context.fillStyle = sentinel
    const before = context.fillStyle
    context.fillStyle = value
    return context.fillStyle !== before
  }
  if (!accepts('#010203') && !accepts('#040506')) return null
  context.clearRect(0, 0, 1, 1)
  context.fillRect(0, 0, 1, 1)
  const [r = 0, g = 0, b = 0, a = 0] = context.getImageData(0, 0, 1, 1).data
  return { r, g, b, a: a / 255 }
}

export const resolveColor = (value: string): Rgba | null => (value ? (parseColor(value) ?? canvasColor(value)) : null)

/** Collects color stops from a computed `background-image` with a linear scan. */
export const gradientStops = (image: string): string[] => {
  const text = image.toLowerCase()
  const stops: string[] = []
  let index = 0
  while (index < text.length) {
    const char = text[index] ?? ''
    if (char === '#') {
      let end = index + 1
      while (end < text.length && /[\da-f]/.test(text[end] ?? '')) end++
      stops.push(text.slice(index, end))
      index = end
    } else if (/[a-z]/.test(char)) {
      let end = index
      while (end < text.length && /[a-z\d-]/.test(text[end] ?? '')) end++
      const name = text.slice(index, end)
      if (text[end] === '(' && colorFunctions.has(name)) {
        let depth = 0
        let close = end
        for (; close < text.length; close++) {
          if (text[close] === '(') depth++
          else if (text[close] === ')' && --depth === 0) break
        }
        stops.push(text.slice(index, close + 1))
        index = close + 1
      } else {
        if (name === 'transparent') stops.push(name)
        index = text[end] === '(' ? end + 1 : end
      }
    } else index++
  }
  return stops
}

/** Source-over compositing of `top` onto `bottom`. */
export const composite = (top: Rgba, bottom: Rgba): Rgba => {
  const a = top.a + bottom.a * (1 - top.a)
  if (a === 0) return { ...transparent }
  const channel = (key: 'r' | 'g' | 'b') => (top[key] * top.a + bottom[key] * bottom.a * (1 - top.a)) / a
  return { r: channel('r'), g: channel('g'), b: channel('b'), a }
}

/** Premultiplied sRGB interpolation, as CSS gradients use by default. */
export const mixColors = (from: Rgba, to: Rgba, t: number): Rgba => {
  const a = from.a * (1 - t) + to.a * t
  if (a === 0) return { ...transparent }
  const channel = (key: 'r' | 'g' | 'b') => (from[key] * from.a * (1 - t) + to[key] * to.a * t) / a
  return { r: channel('r'), g: channel('g'), b: channel('b'), a }
}

const linear = (channel: number) => {
  const value = channel / 255
  return value <= 0.040_45 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

export const relativeLuminance = (color: Rgba): number =>
  0.2126 * linear(color.r) + 0.7152 * linear(color.g) + 0.0722 * linear(color.b)

export const contrastRatio = (first: Rgba, second: Rgba): number => {
  const a = relativeLuminance(first)
  const b = relativeLuminance(second)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

/** Lowest text contrast across the gradient (or solid base) after compositing onto `base`. */
export const worstContrast = (text: Rgba, stops: Rgba[], base: Rgba): number => {
  const samples: Rgba[] = []
  if (stops.length === 0) samples.push(base)
  for (const [index, stop] of stops.entries()) {
    const next = stops[index + 1]
    if (!next) {
      samples.push(composite(stop, base))
      break
    }
    for (let step = 0; step < segmentSteps; step++)
      samples.push(composite(mixColors(stop, next, step / segmentSteps), base))
  }
  let worst = Number.POSITIVE_INFINITY
  for (const sample of samples) worst = Math.min(worst, contrastRatio(composite(text, sample), sample))
  return Number.isFinite(worst) ? worst : 0
}

const stageCanvas = (button: HTMLElement): Rgba | null => {
  const stage = button.closest<HTMLElement>('[data-theme]')
  if (!stage) return null
  const style = getComputedStyle(stage)
  const background = resolveColor(style.backgroundColor)
  if (background?.a === 1) return background
  const token = resolveColor(style.getPropertyValue('--ui-color-canvas').trim())
  if (token?.a !== 1) return null
  return background ? composite(background, token) : token
}

/** Unrounded WCAG contrast of the button text against its worst background point, or 0 when unknown. */
export const measureContrast = (button: HTMLElement): number => {
  if (typeof getComputedStyle !== 'function') return 0
  const style = getComputedStyle(button)
  const text = resolveColor(style.color)
  const canvas = stageCanvas(button)
  const fill = resolveColor(style.backgroundColor)
  if (!text || !canvas || !fill) return 0
  const image = style.backgroundImage.trim()
  const stops: Rgba[] = []
  if (image && image !== 'none') {
    const values = gradientStops(image)
    if (values.length === 0) return 0
    for (const value of values) {
      const stop = resolveColor(value)
      if (!stop) return 0
      stops.push(stop)
    }
  }
  return worstContrast(text, stops, composite(fill, canvas))
}
