import { clampDot, createDotRandom } from './dot-model.js'
import { maxPictureDots, type PictureSample } from './dot-picture.js'

// Work on a compact lighting field. Positions stay continuous until packing.
// These buffers belong to the import. No source image travels with the scene.
const side = 256
const area = side * side
const field = () => new Float32Array(area)
const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < side && y < side
const cell = (x: number, y: number) => Math.floor(y) * side + Math.floor(x)

// Two separable running sums give both fine and broad lighting the same cost.
const soften = (source: Float32Array, radius: number) => {
  const pass = (input: Float32Array, step: number, stride: number) => {
    const result = field()
    for (let row = 0; row < side; row++) {
      const start = row * stride
      let sum = 0
      for (let x = -radius; x < side; x++) {
        if (x + radius < side) sum += input[start + (x + radius) * step] ?? 0
        if (x > radius) sum -= input[start + (x - radius - 1) * step] ?? 0
        if (x >= 0) result[start + x * step] = sum / (1 + Math.min(x, radius) + Math.min(side - 1 - x, radius))
      }
    }
    return result
  }
  return pass(pass(source, 1, side), side, 1)
}

const median = (values: number[]) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0

// Estimate a plain background from three sides, ignoring the shoulders at
// the bottom. Only remove matching pixels reachable from the outside.
const subject = (data: Uint8ClampedArray, scale: number) => {
  const red = field(),
    green = field(),
    blue = field(),
    light = field()
  const edges: number[] = []
  const mask = new Uint8Array(area)
  let minX = side,
    maxX = 0,
    minY = side,
    maxY = 0
  for (let y = 0; y < side; y++) {
    let left = -1,
      right = -1
    for (let x = 0; x < side; x++) {
      const i = y * side + x
      let r = 0,
        g = 0,
        b = 0,
        total = 0
      for (let dy = 0; dy < scale; dy++) {
        let j = ((y * scale + dy) * side + x) * scale * 4
        for (let dx = 0; dx < scale; dx++, j += 4) {
          const alpha = data[j + 3] ?? 0
          if (alpha < 40) continue
          r += (data[j] ?? 0) * alpha
          g += (data[j + 1] ?? 0) * alpha
          b += (data[j + 2] ?? 0) * alpha
          total += alpha
        }
      }
      if (!total) continue
      mask[i] = 1
      red[i] = r / total
      green[i] = g / total
      blue[i] = b / total
      light[i] = (0.28 * r + 0.6 * g + 0.12 * b) / (total * 255)
      if (left < 0) left = i
      right = i
      if (!y || !mask[i - side]) edges.push(i)
    }
    if (left >= 0) {
      minX = Math.min(minX, left % side)
      maxX = Math.max(maxX, right % side)
      minY = Math.min(minY, y)
      maxY = y
      if (y < side * 0.7) edges.push(left, right)
    }
  }
  const channel = (buffer: Float32Array) => median(edges.map(i => buffer[i] ?? 0))
  const r = channel(red),
    g = channel(green),
    b = channel(blue)
  const difference = (i: number) =>
    Math.max(Math.abs((red[i] ?? 0) - r), Math.abs((green[i] ?? 0) - g), Math.abs((blue[i] ?? 0) - b))
  const tolerance = Math.min(65, Math.max(24, median(edges.map(difference)) * 3 + 10))
  const foreground = mask.slice()
  const queue: number[] = []
  const visit = (i: number) => {
    if (!foreground[i] || difference(i) > tolerance) return
    const dr = (red[i] ?? 0) - r,
      dg = (green[i] ?? 0) - g,
      db = (blue[i] ?? 0) - b
    if (Math.max(dr, dg, db) - Math.min(dr, dg, db) > 11) return
    foreground[i] = 0
    queue.push(i)
  }
  // A padded rectangle is still a photo. A transparent cutout already has
  // an accurate silhouette, so do not key out its edge colors.
  const visible = mask.reduce((sum, v) => sum + v, 0)
  if (edges.length && visible >= (maxX - minX + 1) * (maxY - minY + 1) * 0.98) {
    for (const i of edges) visit(i)
    for (const i of queue) {
      if (i % side) visit(i - 1)
      if ((i + 1) % side) visit(i + 1)
      visit(i - side)
      visit(i + side)
    }
  }
  const active = queue.length > visible * 0.95 ? mask : foreground
  const levels: number[] = []
  let count = 0
  for (let i = 0; i < area; i++)
    if (active[i]) {
      count++
      if (i < area * 0.7) levels.push(light[i] ?? 0)
    }
  levels.sort((a, b) => a - b)
  const low = levels[Math.floor(levels.length * 0.02)] ?? 0
  const high = levels[Math.floor(levels.length * 0.98)] ?? 1
  for (let i = 0; i < area; i++) {
    const value = light[i] ?? 0
    light[i] = active[i] ? clampDot((value - low) / Math.max(0.16, high - low)) : 0
  }
  return { light, active, count, range: high - low }
}

// Frame a single subject when the upper silhouette is separate from the
// background. Leave full-bleed or off-center photos in their original frame.
const framing = (active: Uint8Array) => {
  const rows = Array.from({ length: side }, (_, y) => {
    let left = side,
      right = -1
    for (let x = 0; x < side; x++)
      if (active[y * side + x]) {
        left = Math.min(left, x)
        right = x
      }
    return { left, right }
  })
  const top = Math.max(
    0,
    rows.findIndex(row => row.right - row.left > side * 0.09)
  )
  const band = rows.slice(top + 16, top + 128).filter(row => row.right > row.left)
  const left = median(band.map(row => row.left))
  const right = median(band.map(row => row.right))
  const width = (right - left) / side
  const frame = width > 0.28 && width < 0.75 && left > 4 && right < side - 4
  const zoom = frame ? Math.min(1.42, 0.89 / width) : 1
  const offsetX = frame ? Math.max(0.46, (width * zoom) / 2 + 0.035) * side - ((left + right) * zoom) / 2 : 0
  const offsetY = frame ? side * 0.027 - top * zoom : 0
  return { zoom, offsetX, offsetY }
}

// Average double angles so opposing gradients agree on the tangent to an
// eyelid, curl or jaw. This is the 2D structure tensor of the light field.
const contours = (light: Float32Array, active: Uint8Array, frame: ReturnType<typeof framing>) => {
  const fine = soften(light, 1),
    medium = soften(light, 4),
    broad = soften(light, 15)
  const horizontal = field(),
    vertical = field(),
    detail = field(),
    tone = field()
  const diff = (a: Float32Array, i: number, d: number) => (a[i + d] ?? 0) - (a[i - d] ?? 0)
  const silhouette = soften(Float32Array.from(active), 2)
  for (let i = 0; i < area; i++) {
    if (!active[i]) continue
    const x = i % side,
      y = Math.floor(i / side)
    const slope = (d: number) =>
      diff(fine, i, d) + 1.35 * diff(medium, i, d) + 2 * diff(broad, i, d) + 0.65 * diff(silhouette, i, d)
    const gx = x > 0 && x < side - 1 ? slope(1) : 0,
      gy = slope(side)
    const ridge = Math.hypot(gx, gy)
    horizontal[i] = gy * gy - gx * gx
    vertical[i] = -2 * gx * gy
    detail[i] = ridge
    const value = light[i] ?? 0
    const relief = (value - (medium[i] ?? 0)) * 0.62 + (value - (broad[i] ?? 0)) * 0.35
    const rim = clampDot((1 - (silhouette[i] ?? 1)) * 1.7)
    const height = (y * frame.zoom + frame.offsetY) / side
    const key = 1.14 - (0.46 * x) / side + (0.17 * y) / side
    const shade = value ** 1.93 * key + relief * 0.33 + rim * 0.42
    const texture = clampDot(((fine[i] ?? 0) - (broad[i] ?? 0)) * 2.6)
    const edge = 0.085 + Math.min(0.36, ridge * 0.38) + rim * 0.32 + texture * 0.51
    const fade = 1 - clampDot((height - 0.72) / 0.28) ** 1.65
    const backgroundSide = (x * frame.zoom + frame.offsetX) / side
    const falloff = 1 - 0.7 * clampDot((backgroundSide - 0.7) / 0.27)
    tone[i] = clampDot(Math.max(shade, edge) * fade * falloff)
  }
  const a = soften(soften(horizontal, 4), 3),
    b = soften(soften(vertical, 4), 3)
  const dx = field(),
    dy = field()
  for (let i = 0; i < area; i++) {
    // Where the gradient has no dominant direction, hold a broad sweep
    // instead of following noise on smooth skin.
    const sweep = (1.4 * (i % side)) / side - 0.85
    const angle = Math.atan2((b[i] ?? 0) + 0.005 * Math.sin(2 * sweep), (a[i] ?? 0) + 0.005 * Math.cos(2 * sweep)) * 0.5
    dx[i] = Math.cos(angle)
    dy[i] = Math.sin(angle)
  }
  return { dx, dy, tone, detail }
}

const pigment = (heat: number, energy: number) => {
  const warm = clampDot(heat)
  const red = clampDot(0.45 + warm * 1.1 + energy * 0.45)
  const green = clampDot(0.036 + energy ** 5.1 * 0.63 + warm ** 4 * 0.108)
  const blue = clampDot(Math.max(0.025, 1.05 - warm * 1.37) + energy ** 6 * 0.53)
  const channel = (v: number) => Math.round(v * 255 * (0.48 + 0.52 * clampDot(energy * 2.6)))
  return (channel(red) << 16) + (channel(green) << 8) + channel(blue)
}

// Ease apart neighboring rows where two contours meet. The short vertical
// window limits each pass to the points near the current scan line.
const separate = (points: PictureSample[], spacing: number) => {
  for (let pass = 0; pass < 3; pass++) {
    points.sort((a, b) => a.y - b.y)
    for (const [index, point] of points.entries()) {
      for (let next = index + 1; next < points.length; next++) {
        const neighbor = points[next]
        if (!neighbor || neighbor.y - point.y > spacing * 1.3) break
        const dx = neighbor.x - point.x
        if (Math.abs(dx) > spacing) continue
        const dy = neighbor.y - point.y
        const distance = Math.hypot(dx, dy)
        if (!distance || distance >= spacing) continue
        const push = ((spacing - distance) * 0.32) / distance
        point.x -= dx * push
        point.y -= dy * push
        neighbor.x += dx * push
        neighbor.y += dy * push
      }
    }
  }
}

export const portraitDots = (data: Uint8ClampedArray, imageSide: number) => {
  const scale = imageSide / side
  const { light, active, count, range } = subject(data, scale)
  if (count < 256 || range < 0.03) return []
  const frame = framing(active)
  const { zoom, offsetX, offsetY } = frame
  const { dx, dy, tone, detail } = contours(light, active, frame)
  const random = createDotRandom(3181)
  const spacing = Math.max(0.7, Math.sqrt(count / (maxPictureDots * 0.98 * zoom)))
  const points: PictureSample[] = []
  const occupied = new Uint8Array(area * scale * scale)
  const clearance = spacing * scale * zoom * 0.79
  const step = Math.ceil(clearance)
  const put = (x: number, y: number) => {
    if (!inside(x, y) || !active[cell(x, y)]) return false
    const tx = x * zoom + offsetX,
      ty = y * zoom + offsetY
    if (!inside(tx, ty)) return false
    const px = Math.floor(tx * scale),
      py = Math.floor(ty * scale)
    if (occupied[py * imageSide + px]) return false
    const energy = clampDot((tone[cell(x, y)] ?? 0) * (0.92 + 0.14 * random()))
    if (energy < 0.04) return false
    const heat = 0.78 - (1.04 * tx) / side + energy * 0.45
    const radius = spacing * scale * zoom * (0.088 + 0.465 * energy) * (0.825 + 0.35 * random())
    points.push({
      x: tx * scale,
      y: ty * scale,
      radius,
      rgb: pigment(heat, energy),
      glint: clampDot(energy * 1.4 - 0.29)
    })
    for (let oy = -step; oy <= step; oy++) {
      if (py + oy < 0 || py + oy >= imageSide) continue
      for (let ox = -step; ox <= step; ox++) {
        if (px + ox >= 0 && px + ox < imageSide && ox * ox + oy * oy < clearance * clearance)
          occupied[(py + oy) * imageSide + px + ox] = 1
      }
    }
    return true
  }

  // Lay down long, curving rows at the strongest edges first, then fill the
  // open areas. Both directions follow the same line through each seed.
  const seeds: number[] = []
  for (let i = 0; i < area; i++) if (active[i]) seeds.push(i)
  seeds.sort((a, b) => (detail[b] ?? 0) - (detail[a] ?? 0))
  for (const seed of seeds) {
    const startX = (seed % side) + random(),
      startY = Math.floor(seed / side) + random()
    if (!put(startX, startY)) continue
    for (const sign of [-1, 1]) {
      let x = startX,
        y = startY
      let vx = sign * (dx[seed] ?? 0),
        vy = sign * (dy[seed] ?? 0)
      for (let n = 0; n < side; n++) {
        const i = cell(x, y)
        const ux = dx[i] ?? 0,
          uy = dy[i] ?? 0
        const direction = ux * vx + uy * vy < 0 ? -1 : 1
        vx = vx * 0.4 + ux * direction * 0.6
        vy = vy * 0.4 + uy * direction * 0.6
        const distance = spacing / Math.max(0.1, Math.hypot(vx, vy))
        x += vx * distance
        y += vy * distance
        if (!put(x, y)) break
      }
    }
  }

  separate(points, spacing * scale * zoom * 1.2)

  // Carry the image's dark ridges out into loose strands of sparks. Seed
  // each strand at a real shadow and start in its local tangent direction.
  for (let row = 0; row < side; row += 3 + Math.floor(random() * 6)) {
    const v = (row * zoom + offsetY) / side
    if (v < 0.045 || v > 0.71) continue
    let root = -1
    const origin = v < 0.26 ? 0.22 + 0.16 * random() : 0.55 + 0.1 * random()
    for (let col = Math.max(0, Math.floor((side * origin - offsetX) / zoom)); col < side; col++) {
      const index = row * side + col
      if (active[index] && (light[index] ?? 1) < 0.18 && (tone[index] ?? 0) > 0.085) {
        root = index
        break
      }
    }
    if (root < 0) continue
    const start = ((root % side) * zoom + offsetX) / side
    if (start > 0.79) continue
    const slope = (dy[root] ?? 0) * 0.54
    const phase = random() * Math.PI * 2
    const height = 0.024 + 0.042 * random()
    const lift = -0.08 + random() * 0.2
    const strands = 1 + Math.floor(random() * 2.4)
    for (let j = 0; j < strands; j++) {
      const wave = phase + j * 0.25
      const length = (1 - start) * (0.55 + random() * 0.65)
      const drift = 0.05 * (random() - 0.5)
      for (let d = 0; d < length; d += 0.0045 + 0.004 * random()) {
        const t = d / length
        const x = start + d
        const y =
          v +
          j * 0.007 +
          (slope * d + drift * t) * (1 - t) -
          lift * t * t +
          height * (Math.sin(wave + 7 * t) - Math.sin(wave)) * t
        if (x >= 1 || y < 0 || y >= 1 || random() < t * t * 0.5) continue
        const intensity = (0.44 + random() * 0.56) * (1 - 0.55 * v) * (1 - 0.3 * t * t) * Math.min(1, t * 7)
        const fuzz = (0.002 + t * t * 0.036) * imageSide
        const px = x * imageSide + (random() - 0.5) * fuzz
        const py = y * imageSide + (random() - 0.5) * fuzz
        if (px < 0 || py < 0 || px >= imageSide || py >= imageSide) continue
        points.push({
          x: px,
          y: py,
          radius: 0.45 + intensity * 2.9,
          rgb: pigment(1.25 - v * 1.78 - 0.38 * t, intensity),
          glint: intensity
        })
      }
    }
  }
  return points
}
