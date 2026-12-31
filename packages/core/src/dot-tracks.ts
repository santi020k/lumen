import type { DotInk } from './dot-renderer.js'

/** Values per track: x / width, y / height, radius in canvas pixels, alpha, red, green and blue. */
const stride = 7
/** The most tracks a single call returns. */
const maxTracks = 24000
/** Limit the input scan and sort to the first 65,536 entries. */
const maxSource = 65536
/** Hilbert grid cells per axis (16 bits). */
const side = 65536
/** Fields per valid source point: x, y, radius, alpha, rgb, curve position. */
const fields = 6
/** Sort by curve position, then break ties with the point's own values so input order never matters. */
const ranking = [0, 1, 2, 3, 4]

const nibble = (code: number) => {
  if (code >= 48 && code <= 57) return code - 48
  const lower = code | 32
  return lower >= 97 && lower <= 102 ? lower - 87 : -1
}

/** Reads `#rrggbb`, as emitted by the renderer, without a regular expression. Returns -1 otherwise. */
const readPaint = (paint: unknown) => {
  if (typeof paint !== 'string' || paint.length !== 7 || paint.charCodeAt(0) !== 35) return -1
  let rgb = 0
  for (let i = 1; i < 7; i++) {
    const value = nibble(paint.charCodeAt(i))
    if (value < 0) return -1
    rgb = rgb * 16 + value
  }
  return rgb
}

/** Position along a Hilbert curve that fills the square grid. Consecutive positions are adjacent cells. */
const hilbert = (column: number, row: number) => {
  let x = column
  let y = row
  let position = 0
  for (let s = side / 2; s >= 1; s /= 2) {
    const rx = (x & s) === 0 ? 0 : 1
    const ry = (y & s) === 0 ? 0 : 1
    position += s * s * ((3 * rx) ^ ry)
    if (ry === 0) {
      if (rx === 1) {
        x = side - 1 - x
        y = side - 1 - y
      }
      const swap = x
      x = y
      y = swap
    }
  }
  return position
}

/**
 * Ranks the visible dots of a rendered frame along a space-filling curve and returns exactly `count`
 * tracks, so track `i` of one artwork can travel to track `i` of another. Nearby tracks stay nearby in
 * every artwork, so a morph moves in coherent streams instead of crossing the screen at random.
 *
 * Each track holds `[x / width, y / height, radius, alpha, red, green, blue]`, with the radius in the
 * original canvas pixels and color channels from 0 to 255. With fewer tracks than dots, the tracks take
 * evenly spaced dots along the curve. With more, every dot is represented once at full alpha and the
 * extra tracks sit on the same dot with zero alpha, so an assembled artwork never gets brighter.
 *
 * Returns an empty array for invalid dimensions or a count below one, and caps `count` at 24,000.
 * Scans up to 65,536 entries. Skips non-finite positions, missing radii, zero alpha and invalid colors.
 * When no point is visible, every track rests at the center with zero radius and alpha.
 */
export const createDotTracks = (ink: readonly DotInk[], width: number, height: number, count: number): Float32Array => {
  if (!(Number.isFinite(width) && Number.isFinite(height) && Number.isFinite(count)) || width <= 0 || height <= 0)
    return new Float32Array(0)
  const total = Math.min(maxTracks, Math.floor(count))
  if (total < 1) return new Float32Array(0)
  const tracks = new Float32Array(total * stride)
  // Keep the curve square in pixels so a wide canvas does not stretch neighborhoods.
  const extent = Math.max(width, height)
  const cell = (value: number) => Math.min(side - 1, Math.max(0, Math.floor((value / extent) * side)))
  const data = new Float64Array(Math.min(ink.length, maxSource) * fields)
  let length = 0
  for (let index = 0; index < Math.min(ink.length, maxSource); index++) {
    const dot = ink[index]
    if (!dot) continue
    const { x, y, radius, alpha } = dot
    if (!(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(radius)) || !(radius > 0) || !(alpha > 0))
      continue
    const rgb = readPaint(dot.paint)
    if (rgb < 0) continue
    const offset = length * fields
    data[offset] = x
    data[offset + 1] = y
    data[offset + 2] = radius
    data[offset + 3] = Math.min(1, alpha)
    data[offset + 4] = rgb
    data[offset + 5] = hilbert(cell(x), cell(y))
    length++
  }
  if (length === 0) {
    for (let i = 0; i < total; i++) {
      tracks[i * stride] = 0.5
      tracks[i * stride + 1] = 0.5
    }
    return tracks
  }
  const field = (point: number, key: number) => data[point * fields + key] ?? 0
  const order = new Uint32Array(length)
  for (let i = 0; i < length; i++) order[i] = i
  order.sort((a, b) => {
    const distance = field(a, 5) - field(b, 5)
    if (distance !== 0) return distance
    for (const key of ranking) {
      const difference = field(a, key) - field(b, key)
      if (difference !== 0) return difference
    }
    return 0
  })
  const spread = total <= length
  for (let i = 0; i < total; i++) {
    // Sample the middle of each stratum when shrinking. When growing, consecutive tracks share a dot
    // and only the first of them is visible.
    const at = spread ? Math.floor(((i + 0.5) * length) / total) : Math.floor((i * length) / total)
    const visible = spread || i === 0 || Math.floor(((i - 1) * length) / total) !== at
    const point = order[at] ?? 0
    const rgb = field(point, 4)
    const offset = i * stride
    tracks[offset] = field(point, 0) / width
    tracks[offset + 1] = field(point, 1) / height
    tracks[offset + 2] = field(point, 2)
    tracks[offset + 3] = visible ? field(point, 3) : 0
    tracks[offset + 4] = (rgb >>> 16) & 255
    tracks[offset + 5] = (rgb >>> 8) & 255
    tracks[offset + 6] = rgb & 255
  }
  return tracks
}
