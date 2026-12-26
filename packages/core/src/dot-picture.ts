// p1 uses 10-bit coordinates and 4-bit radii. For fine highlights, p2 adds a
// fifth six-bit group to geometry (11 + 11 + 5 + 3). Both retain 24-bit RGB.
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const prefix = 'p1_'
const precise = 'p2_'
export const maxPictureDots = 20000
export const maxDotConfigLength = 1800000

const coordinate = (v: number, scale = 1) => Math.max(0, Math.min(1023 * scale, Math.round(v * scale)))
const pack = (n: number) =>
  alphabet.charAt((n >>> 18) & 63) +
  alphabet.charAt((n >>> 12) & 63) +
  alphabet.charAt((n >>> 6) & 63) +
  alphabet.charAt(n & 63)

const unpack = (data: string, i: number) =>
  (alphabet.indexOf(data.charAt(i)) << 18) +
  (alphabet.indexOf(data.charAt(i + 1)) << 12) +
  (alphabet.indexOf(data.charAt(i + 2)) << 6) +
  alphabet.indexOf(data.charAt(i + 3))

export const pictureCount = (data: string) => {
  const stride = data.startsWith(precise) ? 9 : 8
  const size = data.length - prefix.length
  return size > 0 && size <= maxPictureDots * stride && size % stride === 0 && /^p[12]_[\w-]+$/u.test(data)
    ? size / stride
    : 0
}

export interface PictureSample {
  x: number
  y: number
  radius: number
  rgb: number
  /** Relative intensity of the light at the center. Enables half-pixel positions. */
  glint?: number
}

/** Coordinates and radii are in a centered 1024-pixel square. No source file is stored. */
export const encodePicture = (points: PictureSample[]) => {
  if (!points.length || points.length > maxPictureDots) return ''
  const detailed = points.some(point => point.glint !== undefined)
  let data = detailed ? precise : prefix
  for (const { x, y, radius, rgb, glint } of points) {
    if (detailed) {
      const size = Math.max(0, Math.min(31, Math.round(radius * 4) - 1))
      const shine = Math.max(0, Math.min(7, Math.round((glint ?? 0) * 7)))
      const geometry = (coordinate(x, 2) << 19) + (coordinate(y, 2) << 8) + (size << 3) + shine
      data += alphabet.charAt(geometry >>> 24) + pack(geometry)
    } else {
      const size = Math.max(0, Math.min(15, Math.round((radius - 0.5) * 3)))
      data += pack((coordinate(x) << 14) + (coordinate(y) << 4) + size)
    }
    data += pack(Math.max(0, Math.min(0xffffff, Math.round(rgb))))
  }
  return data
}

export const pictureSample = (data: string, index: number): PictureSample => {
  if (data.startsWith(precise)) {
    const offset = precise.length + index * 9
    const n = (alphabet.indexOf(data.charAt(offset)) << 24) + unpack(data, offset + 1)
    return {
      x: Math.min(1023, (n >>> 19) / 2),
      y: Math.min(1023, ((n >>> 8) & 2047) / 2),
      radius: (((n >>> 3) & 31) + 1) / 4,
      glint: (n & 7) / 7,
      rgb: unpack(data, offset + 5)
    }
  }
  const offset = prefix.length + index * 8
  const n = unpack(data, offset)
  return { x: n >>> 14, y: (n >>> 4) & 1023, radius: 0.5 + (n & 15) / 3, rgb: unpack(data, offset + 4) }
}

// Use only the packed samples. Flood from the edges through cells that match
// the backdrop, so a similar color enclosed by a contrasting outline survives.
export const pictureMatte = (data: string, count: number, tolerance: number) => {
  const side = 64
  const bucket = (x: number, y: number) => (y >> 4) * side + (x >> 4)
  const cells = Array.from({ length: side * side }, () => ({ r: 0, g: 0, b: 0, count: 0 }))
  let left = side,
    right = 0,
    top = side
  for (let i = 0; i < count; i++) {
    const { x, y, rgb } = pictureSample(data, i)
    const cell = cells[bucket(x, y)]
    if (!cell) continue
    cell.r += rgb >>> 16
    cell.g += (rgb >>> 8) & 255
    cell.b += rgb & 255
    cell.count++
    left = Math.min(left, x >> 4)
    right = Math.max(right, x >> 4)
    top = Math.min(top, y >> 4)
  }
  // Ignore the lower edge where a portrait usually includes clothing.
  const edge = cells.filter(
    (cell, i) => cell.count && (i % side === left || i % side === right || Math.floor(i / side) === top)
  )
  const median = (channel: 'r' | 'g' | 'b') =>
    edge.map(cell => cell[channel] / cell.count).sort((a, b) => a - b)[Math.floor(edge.length / 2)] ?? 0
  const red = median('r'),
    green = median('g'),
    blue = median('b')
  const distance = (r: number, g: number, b: number) =>
    Math.max(Math.abs(red - r), Math.abs(green - g), Math.abs(blue - b))
  // Fine adjustments near zero matter most when the background is close to skin tones.
  const threshold = 255 * tolerance ** 2
  const reached = new Uint8Array(cells.length)
  const queue: number[] = []
  const visit = (i: number) => {
    const cell = cells[i]
    if (!cell || reached[i]) return
    reached[i] = 1
    const n = cell.count
    if (!n || distance(cell.r / n, cell.g / n, cell.b / n) <= threshold) queue.push(i)
  }
  for (let i = 0; i < side; i++) {
    visit(i)
    visit(cells.length - i - 1)
    visit(i * side)
    visit(i * side + side - 1)
  }
  for (const i of queue) {
    if (i % side) visit(i - 1)
    if (i % side !== side - 1) visit(i + 1)
    visit(i - side)
    visit(i + side)
  }
  return (x: number, y: number, r: number, g: number, b: number) => {
    if (!reached[bucket(x, y)]) return 1
    const fade = Math.max(4, threshold * 0.25)
    return Math.min(1, Math.max(0, (distance(r, g, b) - threshold) / fade))
  }
}
