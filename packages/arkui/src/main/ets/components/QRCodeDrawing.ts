// Geometry and colors match packages/core/src/qr-code.ts, so ArkUI draws the same whole-unit paths as web.

/** Opaque #RGB or #RRGGBB colors. Empty strings mean the option is absent. */
export class LumenQRCodeStyle {
  shape = 'square'
  corners = ''
  color = '#000000'
  background = '#ffffff'
  cornerColor = ''
  gradientColor = ''
  gradient = 'linear'
  logoSize = 0.2
}

/** SVG path data in drawing units. Fill `markers` with the even-odd rule. */
export interface LumenQRCodeDrawing {
  modules: string
  markers: string
  side: number
  /** Width of the cleared logo square in drawing units, 0 without a logo. */
  logo: number
  background: string
  color: string
  cornerColor: string
  gradientColor: string
  gradient: string
}

const unit = 40
const defaultColor = '#000000'
const defaultBackground = '#ffffff'
const hexDigits = '0123456789abcdefABCDEF'
const maxDimension = 177 + 64

/** Callers outside ArkTS can pass any value at runtime, so non-strings become empty. */
const text = (value: string): string => (typeof value === 'string' ? value : '')

/** Reads `values[index]`, or 0 when the index is out of range. */
const numberAt = (values: number[], index: number): number => {
  const value = values[index]
  return value ?? 0
}

/** Returns [red, green, blue], or an empty array for anything but an opaque hex color. */
const parseHex = (input: string): number[] => {
  const value = text(input)
  if ((value.length !== 4 && value.length !== 7) || !value.startsWith('#')) return []
  for (let i = 1; i < value.length; i += 1) if (!hexDigits.includes(value.charAt(i))) return []
  const step = value.length === 4 ? 1 : 2
  const channels: number[] = []
  for (let i = 0; i < 3; i += 1) {
    const digits = value.slice(1 + i * step, 1 + (i + 1) * step)
    channels.push(Number.parseInt(step === 1 ? digits + digits : digits, 16))
  }
  return channels
}

const linear = (channel: number): number => {
  const share = channel / 255
  return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
}

const luminance = (rgb: number[]): number =>
  0.2126 * linear(numberAt(rgb, 0)) + 0.7152 * linear(numberAt(rgb, 1)) + 0.0722 * linear(numberAt(rgb, 2))

/** Whether scanners can tell `color` from `background`: dark on light, at least 3:1. */
export const isLumenQRCodeColorReadable = (color: string, background: string): boolean => {
  const dark = parseHex(color)
  const light = parseHex(background)
  if (dark.length === 0 || light.length === 0) return false
  return (luminance(light) + 0.05) / (luminance(dark) + 0.05) >= 3
}

const oneOf = (options: string[], value: string, fallback: string): string => {
  const candidate = text(value)
  return options.includes(candidate) ? candidate : fallback
}

const shapes: string[] = ['square', 'rounded', 'dots', 'fluid', 'bars', 'leaf']
const cornerStyles: string[] = ['square', 'rounded', 'circle', 'leaf']

const matchingCorners = (shape: string): string => {
  if (shape === 'dots') return 'circle'
  if (shape === 'leaf') return 'leaf'
  if (shape === 'bars' || shape === 'rounded' || shape === 'fluid') return 'rounded'
  return 'square'
}

/** Radii of a marker's outer edge, inner edge and center. */
const markerRadii = (corners: string, finder: boolean): number[] => {
  if (corners === 'circle') return finder ? [140, 100, 60] : [100, 60, 20]
  if (corners === 'leaf') return finder ? [80, 44, 28] : [56, 24, 12]
  if (corners === 'rounded') return finder ? [88, 52, 32] : [56, 24, 12]
  return [0, 0, 0]
}

const arc = (radius: number, dx: number, dy: number): string =>
  radius > 0 ? `a${radius} ${radius} 0 0 1 ${dx * radius} ${dy * radius}` : ''

/** Clockwise rectangle with radii for the top left, top right, bottom right and bottom left corners. */
const rectPath = (x: number, y: number, w: number, h: number, radii: number[]): string => {
  const topLeft = numberAt(radii, 0)
  const topRight = numberAt(radii, 1)
  const bottomRight = numberAt(radii, 2)
  const bottomLeft = numberAt(radii, 3)
  return (
    `M${x + topLeft} ${y}h${w - topLeft - topRight}` +
    arc(topRight, 1, 1) +
    `v${h - topRight - bottomRight}` +
    arc(bottomRight, -1, 1) +
    `h${bottomRight + bottomLeft - w}` +
    arc(bottomLeft, -1, -1) +
    `v${bottomLeft + topLeft - h}` +
    arc(topLeft, 1, -1) +
    'z'
  )
}

const even = (radius: number): number[] => [radius, radius, radius, radius]

class Grid {
  readonly n: number
  readonly cells: boolean[][] = []

  constructor(modules: boolean[][]) {
    this.n = modules.length
    for (let y = 0; y < this.n; y += 1) {
      const row: boolean[] = []
      const source = modules[y]
      for (let x = 0; x < this.n; x += 1) row.push(Array.isArray(source) && source[x] === true)
      this.cells.push(row)
    }
  }

  dark(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= this.n || y >= this.n) return false
    const row = this.cells[y]
    return row !== undefined && row[x] === true
  }

  clear(x: number, y: number, width: number): void {
    for (let row = Math.max(y, 0); row < Math.min(y + width, this.n); row += 1) {
      const line = this.cells[row]
      if (line === undefined) continue
      for (let col = Math.max(x, 0); col < Math.min(x + width, line.length); col += 1) line[col] = false
    }
  }
}

const outlinePath = (grid: Grid, r: number): string => {
  const n = grid.n
  const seen: boolean[] = new Array<boolean>(n * n).fill(false)
  const parts: string[] = []
  for (let j = 0; j < n; j += 1) {
    for (let i = 0; i < n; i += 1) {
      if (!grid.dark(i, j) || grid.dark(i, j - 1) || seen[j * n + i]) continue
      parts.push(`M${i * unit + r} ${j * unit}`)
      let x = i
      let y = j
      let dx = 1
      let dy = 0
      let length = 0
      do {
        if (dx === 1) seen[y * n + x] = true
        x += dx
        y += dy
        length += 1
        const cw = !grid.dark(dx === 1 || dy === -1 ? x : x - 1, dx === 1 || dy === 1 ? y : y - 1)
        if (cw || grid.dark(dx === 1 || dy === 1 ? x : x - 1, dx === -1 || dy === 1 ? y : y - 1)) {
          const d = length * unit - 2 * r
          if (d > 0) parts.push(dy === 0 ? `h${dx * d}` : `v${dy * d}`)
          const turn = cw ? 1 : -1
          const nx = -dy * turn
          const ny = dx * turn
          if (r > 0) parts.push(`a${r} ${r} 0 0 ${cw ? 1 : 0} ${(dx + nx) * r} ${(dy + ny) * r}`)
          dx = nx
          dy = ny
          length = 0
        }
      } while (x !== i || y !== j || dx !== 1)
      parts.push('z')
    }
  }
  return parts.join('')
}

const modulePath = (grid: Grid, shape: string): string => {
  const n = grid.n
  const parts: string[] = []
  if (shape === 'bars') {
    for (let x = 0; x < n; x += 1) {
      let y = 0
      while (y < n) {
        const first = y
        while (y < n && grid.dark(x, y)) y += 1
        if (y > first) parts.push(rectPath(x * unit + 2, first * unit + 1, 36, (y - first) * unit - 2, even(18)))
        y += 1
      }
    }
    return parts.join('')
  }
  if (shape === 'dots' || shape === 'leaf' || shape === 'rounded') {
    for (let y = 0; y < n; y += 1) {
      for (let x = 0; x < n; x += 1) {
        if (!grid.dark(x, y)) continue
        if (shape === 'dots') parts.push(rectPath(x * unit, y * unit, 40, 40, even(20)))
        else if (shape === 'leaf') parts.push(rectPath(x * unit + 1, y * unit + 1, 38, 38, [18, 0, 18, 0]))
        else parts.push(rectPath(x * unit + 1, y * unit + 1, 38, 38, even(12)))
      }
    }
    return parts.join('')
  }
  return outlinePath(grid, shape === 'fluid' ? 20 : 0)
}

/** A square matrix of a real QR version (21 to 177 modules) inside the quiet zone. */
const validMatrix = (modules: boolean[][], quiet: number): boolean => {
  const n = modules.length
  const size = n - quiet * 2
  return (
    Number.isInteger(quiet) &&
    quiet >= 0 &&
    n <= maxDimension &&
    size >= 21 &&
    size <= 177 &&
    (size - 17) % 4 === 0 &&
    modules.every(row => Array.isArray(row) && row.length === n)
  )
}

/**
 * Describes the styled drawing of an encoded matrix that includes its quiet zone. Unknown shapes and
 * corners fall back like web, colors scanners can't read fall back to black on white, and a malformed
 * matrix draws nothing.
 */
export function lumenQRCodeDrawing(
  modules: boolean[][],
  quietZone: number,
  style: LumenQRCodeStyle,
  logo: boolean
): LumenQRCodeDrawing {
  const requested = text(style.background)
  const background = isLumenQRCodeColorReadable(defaultColor, requested) ? requested : defaultBackground
  const readable = (value: string): string => {
    const candidate = text(value)
    return isLumenQRCodeColorReadable(candidate, background) ? candidate : ''
  }
  const color = readable(style.color)
  const drawing: LumenQRCodeDrawing = {
    background,
    color: color.length > 0 ? color : defaultColor,
    cornerColor: readable(style.cornerColor),
    gradient: oneOf(['linear', 'radial'], style.gradient, 'linear'),
    gradientColor: readable(style.gradientColor),
    logo: 0,
    markers: '',
    modules: '',
    side: Array.isArray(modules) ? modules.length * unit : 0
  }
  if (!Array.isArray(modules) || !validMatrix(modules, quietZone)) return drawing

  const grid = new Grid(modules)
  const n = grid.n
  const quiet = quietZone
  const size = n - quiet * 2
  const shape = oneOf(shapes, style.shape, 'square')
  const corners = oneOf(cornerStyles, style.corners, matchingCorners(shape))

  let span = 0
  if (logo) {
    const share = Number.isFinite(style.logoSize) ? Math.min(0.22, Math.max(0.1, style.logoSize)) : 0.2
    const wanted = Math.ceil(size * share + 1)
    span = wanted % 2 === 0 ? wanted + 1 : wanted
  }
  drawing.logo = Math.max(span - 1, 0) * unit
  const start = (n - span) / 2
  const end = start + span
  if (span > 0) grid.clear(start, start, span)

  const markers: string[] = []
  // A mark the logo cuts into stays as ordinary modules, so what is left of it still helps.
  const marker = (x: number, y: number, width: number, sharp: number): void => {
    if (span > 0 && x < end && y < end && x + width > start && y + width > start) return
    grid.clear(x, y, width)
    const radii = markerRadii(corners, width === 7)
    for (let i = 0; i < 3; i += 1) {
      const w = (width - i * 2) * unit
      const r = numberAt(radii, i)
      const at: number[] = []
      for (let corner = 0; corner < 4; corner += 1) at.push(corners === 'leaf' && corner === sharp ? 0 : r)
      markers.push(rectPath((x + i) * unit, (y + i) * unit, w, w, at))
    }
  }
  marker(quiet, quiet, 7, 2)
  marker(n - quiet - 7, quiet, 7, 3)
  marker(quiet, n - quiet - 7, 7, 1)
  const version = (size - 17) / 4
  if (version > 1) {
    const count = Math.floor(version / 7) + 2
    const step = version === 32 ? 26 : 2 * Math.ceil((version * 2 + 2) / (count - 1))
    const centers: number[] = []
    for (let i = 0; i < count; i += 1) centers.push(i === 0 ? 6 : size - 7 - (count - 1 - i) * step)
    for (const y of centers) {
      for (const x of centers) {
        if ((x === 6 && (y === 6 || y === size - 7)) || (y === 6 && x === size - 7)) continue
        // Leaf alignment marks keep their top left corner sharp.
        marker(x + quiet - 2, y + quiet - 2, 5, 0)
      }
    }
  }
  drawing.markers = markers.join('')
  drawing.modules = modulePath(grid, shape)
  return drawing
}
