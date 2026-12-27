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
  const deviation = median(edges.map(difference))
  const tolerance = Math.min(65, Math.max(24, deviation * 3 + 10))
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
  const bounds = (maxX - minX + 1) * (maxY - minY + 1)
  const cutout = visible < bounds * 0.98
  // A bright sky or a desk is part of the composition. Only key out a
  // reasonably uniform edge when it encloses a distinct foreground.
  if (edges.length && !cutout && deviation <= 20) {
    for (const i of edges) visit(i)
    for (const i of queue) {
      if (i % side) visit(i - 1)
      if ((i + 1) % side) visit(i + 1)
      visit(i - side)
      visit(i + side)
    }
  }
  const isolated = cutout || (queue.length > visible * 0.14 && queue.length < visible * 0.95)
  const active = isolated ? foreground : mask
  // Preserve red accents that a luminance-only map would treat as shadow.
  const warmth = field()
  const levels: number[] = []
  let count = 0
  for (let i = 0; i < area; i++)
    if (active[i]) {
      count++
      levels.push(light[i] ?? 0)
    }
  levels.sort((a, b) => a - b)
  const low = levels[Math.floor(levels.length * 0.02)] ?? 0
  const high = levels[Math.floor(levels.length * 0.995)] ?? 1
  for (let i = 0; i < area; i++) {
    const value = light[i] ?? 0
    const chroma = (red[i] ?? 0) - (green[i] ?? 0)
    warmth[i] = clampDot((chroma - 14) / 52) * clampDot(1 - ((green[i] ?? 0) - (blue[i] ?? 0)) / 28)
    light[i] = active[i] ? clampDot((value - low) / Math.max(0.16, high - low)) : 0
  }
  return { light, active, count, warmth, isolated, range: high - low }
}

// Frame a single subject when the upper silhouette is separate from the
// background. Leave full-bleed or off-center photos in their original frame.
const framing = (active: Uint8Array, isolated: boolean) => {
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
  const frame = isolated && width > 0.28 && width < 0.75 && left > 4 && right < side - 4
  const zoom = frame ? Math.min(1.42, 0.89 / width) : 1
  const offsetX = frame ? Math.max(0.46, (width * zoom) / 2 + 0.035) * side - ((left + right) * zoom) / 2 : 0
  const offsetY = frame ? side * 0.027 - top * zoom : 0
  return { zoom, offsetX, offsetY, isolated }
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
  const diff = (a: Float32Array, i: number, d: number) => {
    if (d === 1 && (i % side === 0 || i % side === side - 1)) return 0
    return (a[i + d] ?? 0) - (a[i - d] ?? 0)
  }
  const mask = Float32Array.from(active)
  const silhouette = soften(mask, 2)
  const coverage = soften(mask, 15)
  const soft = soften(medium, 3)
  const outline = soften(soften(mask, 6), 4)
  for (let i = 0; i < area; i++) {
    if (!active[i]) continue
    const x = i % side,
      y = Math.floor(i / side)
    const slope = (d: number) =>
      diff(fine, i, d) + 1.35 * diff(medium, i, d) + 2 * diff(broad, i, d) + 0.65 * diff(silhouette, i, d)
    const gx = slope(1),
      gy = slope(side)
    const ridge = Math.hypot(gx, gy)
    horizontal[i] = gy * gy - gx * gx
    vertical[i] = -2 * gx * gy
    detail[i] = ridge
    const value = light[i] ?? 0
    const height = (y * frame.zoom + frame.offsetY) / side
    const across = (x * frame.zoom + frame.offsetX) / side
    const mid = medium[i] ?? 0
    // Exclude the background from the local exposure near the silhouette.
    const ambient = (broad[i] ?? 0) / Math.max(0.3, coverage[i] ?? 0)
    const smooth = fine[i] ?? 0
    const base = value * 0.28 + smooth * 0.46 + mid * 0.26
    // Light from the upper left. Broad changes in slope give cheeks their
    // highlights. The finer gradients keep eyelids and other folds in shadow.
    const facing = clampDot(0.5 + 2.3 * diff(soft, i, side) + 1.2 * diff(soft, i, 1)) - 0.5
    const rim = clampDot((1 - (silhouette[i] ?? 1)) * 2)
    const wrap = clampDot((1 - (outline[i] ?? 1)) * 2.2)
    const key = clampDot(1.14 - across * 0.96)
    const relief = base - ambient
    const highlight = base ** 2.67 * (0.675 + key * 0.199) + relief * 0.45 + facing * 0.62
    const shade = base ** 1.63 * 0.73 + relief * 0.42 + (value - smooth) * 0.58
    const fiber = clampDot((smooth - mid) / Math.max(0.05, mid))
    const edge = 0.093 + Math.min(0.31, ridge * 0.35) + fiber * 0.48
    const diffuse = Math.max(shade, highlight, edge)
    // Limit reflected light to the remaining headroom so bright areas
    // retain their gradients instead of clipping to a single color.
    const glancing = clampDot((0.6 * diff(fine, i, side) + 0.4 * diff(fine, i, 1)) * 2.8)
    const sculpt = clampDot((smooth - mid) * 4.2)
    const specular = clampDot((mid - ambient) * 4.7 + facing * 1.45)
    const lit =
      diffuse +
      wrap * (key * 0.52 - 0.14) * base +
      rim * (0.11 + key * 0.27) +
      (1 - diffuse) * (glancing * 0.43 + sculpt * 0.47 + specular * 0.3)
    if (!frame.isolated) {
      // In a full scene preserve the complete tonal range and all four edges.
      tone[i] = clampDot(0.08 + base * 0.76 + (value - smooth) * 0.46 + relief * 0.36 + Math.min(0.18, ridge * 0.32))
      continue
    }
    const fade = 1 - clampDot((height - 0.83) / 0.17) ** 1.7
    const falloff = 1 - 0.98 * clampDot((across - 0.51) / 0.3) ** 1.25
    tone[i] = clampDot((lit - clampDot((mid - value) * 2.7) * 0.21 * (1 - rim)) * fade * falloff)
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
  return { dx, dy, tone, detail, soft }
}

const pigment = (heat: number, energy: number) => {
  const warm = clampDot(heat)
  const red = clampDot(0.45 + warm * 1.1 + energy * 0.45)
  const green = clampDot(0.118 + energy ** 4.6 * 0.67 + warm ** 5 * 0.143)
  const blue = clampDot(Math.max(0.091, 0.92 - warm * 1.22) + energy ** 5.4 * 0.583)
  const channel = (v: number) => Math.round(v * 255 * (0.48 + 0.52 * clampDot(energy * 2.6)))
  return (channel(red) << 16) + (channel(green) << 8) + channel(blue)
}

interface ContourPoint extends PictureSample {
  spacing: number
}

// Ease apart neighboring rows where two contours meet. The short vertical
// window limits each pass to the points near the current scan line.
const separate = (points: ContourPoint[], limit: number) => {
  for (let pass = 0; pass < 3; pass++) {
    points.sort((a, b) => a.y - b.y)
    for (const [index, point] of points.entries()) {
      for (let next = index + 1; next < points.length; next++) {
        const neighbor = points[next]
        if (!neighbor || neighbor.y - point.y > limit * 1.3) break
        const spacing = (point.spacing + neighbor.spacing) * 0.585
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

// Trace a handful of curled ribbons from dark ridges. A group of nearby
// strands shares the bend of its root and opens up towards its loose ends.
const sparks = (
  light: Float32Array,
  active: Uint8Array,
  frame: ReturnType<typeof framing>,
  flow: ReturnType<typeof contours>,
  imageSide: number
) => {
  const rows = createDotRandom(7019)
  const { zoom, offsetX, offsetY } = frame
  const trails: PictureSample[] = []
  for (let v = 0.041; v < 0.92; v += 0.054 + 0.028 * rows()) {
    const random = createDotRandom(Math.round(v * 65536))
    // Follow the center of light on this scan line. Start each trail on
    // a nearby shadow ridge rather than at a predetermined height or column.
    const row = Math.floor((v * side - offsetY) / zoom)
    if (row < 0 || row >= side) continue
    let mass = 0,
      moment = 0
    for (let x = 0; x < side; x++) {
      const i = row * side + x
      if (!active[i]) continue
      const weight = (flow.soft[i] ?? 0) ** 2 + 0.005
      mass += weight
      moment += x * weight
    }
    if (!mass) continue
    const from = Math.floor(moment / mass)
    let root = -1,
      best = 0
    for (let y = Math.max(row - 4, 0); y <= row + 4 && y < side; y++) {
      for (let x = from; x < side; x++) {
        const i = y * side + x
        if (!active[i] || (light[i] ?? 1) > 0.3 || (flow.soft[i] ?? 1) > 0.29) continue
        const score =
          ((0.19 + Math.min(0.18, flow.detail[i] ?? 0)) * (1 - (light[i] ?? 0))) /
          (1 + 0.066 * (x - from) + 0.1 * Math.abs(y - row))
        if (score > best) {
          best = score
          root = i
        }
      }
    }
    if (root < 0) continue
    const start = ((root % side) * zoom + offsetX) / side
    const top = (Math.floor(root / side) * zoom + offsetY) / side
    if (start > 0.805) continue
    const slope = (flow.dy[root] ?? 0) * 0.65
    const phase = -1.42 + random() * 2.5
    const width = 0.029 + 0.027 * random()
    const arc = 0.055 + 0.17 * v
    const frequency = 8.3 + random() * 3
    const length = (1 - start) * (0.94 + random() * 0.27) * clampDot(0.5 + v * 3.6)
    const count = frame.isolated ? 5 + Math.floor(random() * 3) : 2
    for (let j = 0; j < count; j++) {
      const offset = (j % 2 ? 1 : -1) * j
      const span = length * (1 - 0.24 * random() + (j === 0 ? 0.09 : 0))
      const spread = (random() - 0.5) * 0.17
      const brightness = (j === 0 ? 0.98 : 0.54 + random() * 0.28) * (1 - 0.71 * v)
      for (let d = 0; d < span; d += 0.0057 + random() * 0.0037 + d * 0.002) {
        const t = d / length
        const x = start + d
        const wave = Math.sin(phase + frequency * t + offset * (0.1 + 0.17 * t))
        const y =
          top + offset * 0.006 + arc * t + slope * d * (1 - t) ** 3 + spread * t ** 3 + width * wave * Math.sin(t * 2.5)
        if (x >= 1 || y < 0 || y >= 1 || random() < 0.57 * t ** 2) continue
        // Fade a strand crossing a lit feature, then let it emerge again.
        const sourceX = (x * side - offsetX) / zoom,
          sourceY = (y * side - offsetY) / zoom
        const surface = inside(sourceX, sourceY) ? (flow.soft[cell(sourceX, sourceY)] ?? 0) : 0
        const sparkle = random()
        const energy =
          clampDot(brightness * (0.76 + 0.33 * sparkle) * (1 - 0.21 * t * t) * Math.min(1, 0.44 + d * 14)) *
          clampDot(1.5 - surface * 3.5)
        const scatter = 0.002 + t ** 3 * (0.087 + 0.083 * random())
        const px = (x + (random() - 0.5) * scatter) * imageSide
        const py = (y + (random() - 0.5) * scatter) * imageSide
        if (energy < 0.14 || px < 0 || py < 0 || px >= imageSide || py >= imageSide) continue
        trails.push({
          x: px,
          y: py,
          radius: 0.68 + (2.08 + 3.26 * sparkle ** 3) * energy,
          rgb: pigment(1.49 - v * 1.91 - 0.59 * t, energy),
          glint: clampDot(energy * 1.25)
        })
      }
    }
  }
  return trails
}

export const portraitDots = (data: Uint8ClampedArray, imageSide: number) => {
  const scale = imageSide / side
  const { light, active, count, range, warmth, isolated } = subject(data, scale)
  if (count < 256 || range < 0.03) return []
  const frame = framing(active, isolated)
  const { zoom, offsetX, offsetY } = frame
  const flow = contours(light, active, frame)
  const { dx, dy, tone, detail } = flow
  const random = createDotRandom(3181)
  // Allocate more of the sample budget to highlights. Spacing scales with
  // the inverse square root of density since it controls both axes.
  const gaps = soften(tone, 4)
  let weight = 0
  for (let i = 0; i < area; i++) {
    const x = (i % side) * zoom + offsetX
    const y = Math.floor(i / side) * zoom + offsetY
    if (!active[i] || (tone[i] ?? 0) < 0.05 || !inside(x, y)) {
      gaps[i] = 0
      continue
    }
    const share = 0.43 + 0.68 * (gaps[i] ?? 0)
    weight += share
    gaps[i] = 1 / Math.sqrt(share)
  }
  // Leave room for loose hair and sparks before the final sampling cap.
  const spacing = Math.max(0.82, Math.sqrt(weight / (maxPictureDots * 0.88)))
  const points: ContourPoint[] = []
  const occupied = new Uint8Array(imageSide * imageSide)
  const gap = (i: number) => spacing * (gaps[i] ?? 0)
  const put = (x: number, y: number) => {
    if (!inside(x, y)) return false
    const i = cell(x, y)
    if (!gaps[i]) return false
    const tx = x * zoom + offsetX,
      ty = y * zoom + offsetY
    if (!inside(tx, ty)) return false
    const px = Math.floor(tx * scale),
      py = Math.floor(ty * scale)
    if (occupied[py * imageSide + px]) return false
    const level = tone[i] ?? 0
    const accent = warmth[i] ?? 0
    const energy = clampDot((level + accent * level * (1 - level) * 0.92) * (0.97 + 0.06 * random()))
    const pitch = gap(i) * scale * zoom
    const clearance = pitch * 0.79
    const step = Math.ceil(clearance)
    const heat = 0.79 - (1.39 * tx) / side + energy * 0.56 + accent * 0.08 + 0.29 * clampDot(1 - (ty / side) * 3.1)
    const radius = pitch * (0.083 + 0.537 * energy) * (0.838 + 0.324 * random())
    points.push({
      spacing: pitch,
      x: tx * scale,
      y: ty * scale,
      radius,
      rgb: pigment(heat, energy),
      glint: clampDot(energy * 1.41 - 0.215)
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
        const distance = gap(i) / Math.max(0.1, Math.hypot(vx, vy))
        x += vx * distance
        y += vy * distance
        if (!put(x, y)) break
      }
    }
  }

  separate(points, spacing * scale * zoom * 2.3)
  // Loosen shadows without breaking the fine rows in the highlights.
  for (const point of points) {
    const jitter = point.spacing * 0.38 * (1 - (point.glint ?? 0) * 0.76)
    point.x += jitter * (random() - 0.5)
    point.y += jitter * (random() - 0.5)
  }
  return [...points, ...sparks(light, active, frame, flow, imageSide)]
}
