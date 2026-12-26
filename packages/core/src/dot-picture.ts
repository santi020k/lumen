// Each point occupies two 24-bit words. The first holds x/y (10 bits each)
// and a 4-bit radius. The second carries the original RGB color.
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const prefix = 'p1_'
export const maxPictureDots = 20000
export const maxDotConfigLength = 1800000

const coordinate = (v: number) => Math.max(0, Math.min(1023, Math.round(v)))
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

export const pictureCount = (data: string) =>
  data.startsWith(prefix) &&
  data.length <= maxPictureDots * 8 + prefix.length &&
  (data.length - prefix.length) % 8 === 0 &&
  /^p1_[\w-]+$/u.test(data)
    ? (data.length - prefix.length) / 8
    : 0

export interface PictureSample {
  x: number
  y: number
  radius: number
  rgb: number
}

/** Coordinates and radii are in a centered 1024-pixel square. No source file is stored. */
export const encodePicture = (points: PictureSample[]) => {
  if (!points.length || points.length > maxPictureDots) return ''
  let data = prefix
  for (const { x, y, radius, rgb } of points) {
    const size = Math.max(0, Math.min(15, Math.round((radius - 0.5) * 3)))
    data +=
      pack((coordinate(x) << 14) + (coordinate(y) << 4) + size) + pack(Math.max(0, Math.min(0xffffff, Math.round(rgb))))
  }
  return data
}

export const pictureSample = (data: string, index: number): PictureSample => {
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
