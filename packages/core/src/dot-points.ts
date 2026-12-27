import type { DotComposition } from './dot-composition.js'
import { clampDot, createDotRandom } from './dot-model.js'
import { pictureCount, pictureMatte, pictureSample } from './dot-picture.js'

export interface DotPoint {
  x: number
  y: number
  z: number
  color?: string
  radius?: number
  glint?: number
  wave?: (seconds: number) => { x: number; y: number }
}
export interface DotParticle extends DotPoint {
  fit: number
  a: number
  b: number
  c: number
  u: number
}
const tau = 2 * Math.PI
const { sin, cos } = Math
const outlines = {
  dashboard: 'M8 12H92V88H8ZM8 30H92M30 30V88M42 68L53 48L67 58L81 40',
  phone: 'M34 5H66Q74 5 74 13V87Q74 95 66 95H34Q26 95 26 87V13Q26 5 34 5ZM42 12H58M45 87H55M34 28H66V56H34ZM34 68H66',
  code: 'M32 24L5 50L32 76M68 24L95 50L68 76M60 10L40 90',
  palette:
    'M48 7C-6 6 -10 86 40 93C69 97 42 65 74 67C113 69 94 4 48 7ZM24 46A5 5 0 1 0 34 46A5 5 0 1 0 24 46M41 27A5 5 0 1 0 51 27A5 5 0 1 0 41 27M64 35A5 5 0 1 0 74 35A5 5 0 1 0 64 35',
  book: 'M50 24Q26 8 5 16V78Q30 72 50 86Q70 72 95 78V16Q74 8 50 24V86M16 36L38 41M16 48L38 53M62 41L84 36M62 53L84 48',
  layers: 'M5 32L50 9L95 32L50 55ZM5 50L50 73L95 50M5 68L50 91L95 68'
}
const raster = (art: DotComposition) => {
  const canvas = document.createElement('canvas')
  const drawing = canvas.getContext('2d', { willReadFrequently: true })
  const points: DotPoint[] = []
  if (!drawing) return points
  const outline = Object.entries(outlines).find(([key]) => key === art.pattern)?.[1]
  const lines = art.text.split('\n').slice(0, 4)
  canvas.height = outline ? 200 : 110 * lines.length
  canvas.width = outline ? 200 : 1000
  if (outline) {
    drawing.scale(2, 2)
    drawing.lineWidth = 2.6
    drawing.lineJoin = 'round'
    drawing.lineCap = 'round'
    drawing.stroke(new Path2D(outline))
  } else {
    drawing.font = `${art.weight} 100px ${art.pattern === 'signature' ? 'cursive' : art.font}`
    drawing.textAlign = art.align
    drawing.letterSpacing = `${art.spacing}px`
    const x = { left: 2, right: 998, center: 500 }[art.align]
    for (const [i, line] of lines.entries()) drawing.fillText(line, x, 87 + i * 110, 990)
  }
  const { data } = drawing.getImageData(0, 0, canvas.width, canvas.height)
  let left = canvas.width,
    right = 0,
    top = canvas.height,
    bottom = 0
  for (let j = 0; j < data.length; j += 4) {
    if ((data[j + 3] ?? 0) < 110) continue
    const x = (j / 4) % canvas.width,
      y = Math.floor(j / 4 / canvas.width)
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
    points.push({ x, y, z: 0 })
  }
  const span = Math.max(1, right - left, bottom - top)
  for (const point of points) {
    point.x = (2 * point.x - right - left) / span
    point.y = (2 * point.y - bottom - top) / span
  }
  return points
}

// Grade the sampled colors once, before animation. Keep the neutral path
// byte-for-byte identical for older saved scenes.
const saturate = (red: number, green: number, blue: number, amount: number) => {
  if (amount === 1) return (red << 16) + (green << 8) + blue
  const gray = 0.2126 * red + 0.7152 * green + 0.0722 * blue
  const channel = (v: number) => Math.min(255, Math.max(0, Math.round(gray + amount * (v - gray))))
  return (channel(red) << 16) + (channel(green) << 8) + channel(blue)
}

// Nearby samples share a wave. The same bands can move together in SVG
// without duplicating thousands of paths for every animation frame.
const imageWind = (art: DotComposition) => {
  const angle = (((art.flowDirection ?? 0) % 360) / 360) * tau
  const dx = cos(angle),
    dy = sin(angle)
  const strength = art.flow ?? 0
  const rate = (tau * Math.max(1, Math.round((art.seconds * art.speed) / 4))) / art.seconds
  const bands = Array.from({ length: strength ? 97 : 0 }, (_, i) => {
    const depth = i / 96
    const phase = 9 * depth
    const amplitude = strength * depth ** 2 * 0.16
    const forward = amplitude * 0.42
    const lateral = amplitude * (0.78 + 0.22 * cos(phase))
    const x = dx * forward - dy * lateral
    const y = dy * forward + dx * lateral
    const start = sin(phase)
    // All samples in this wind band move together. Cache just the last requested time.
    let last = Number.NaN
    let offset = { x: 0, y: 0 }
    return (seconds: number) => {
      if (seconds !== last) {
        const shift = sin(phase - seconds * rate) - start
        offset = { x: x * shift, y: y * shift }
        last = seconds
      }
      return offset
    }
  })
  return { dx, dy, bands }
}

const picturePoint = (
  art: DotComposition,
  index: number,
  palette: string[],
  wind: ReturnType<typeof imageWind>,
  matte?: ReturnType<typeof pictureMatte>
): DotPoint => {
  const { x, y, radius, rgb, glint } = pictureSample(art.pixels, index)
  const red = rgb >>> 16,
    green = (rgb >>> 8) & 255,
    blue = rgb & 255
  const light = Math.max(red, green, blue) / 255
  const tint = art.tint ?? 0
  // Warm and violet Afterglow samples can both have a full color channel.
  // Their packed highlights preserve detail across the whole palette.
  const tone = art.imageStyle === 'afterglow' && glint !== undefined ? 0.76 * glint + 0.24 * light : light
  const mapping = palette[Math.round(tone * 100)] ?? '#ffffff'
  const grade = (v: number, offset: number) => {
    const target = tint ? Number.parseInt(mapping.slice(offset, offset + 2), 16) * light : 0
    const value = (v * (1 - tint) + target * tint) / 255
    return Math.round(255 * clampDot(((value - 0.5) * (art.contrast ?? 1) + 0.5) * (art.exposure ?? 1)))
  }
  const color = saturate(grade(red, 1), grade(green, 3), grade(blue, 5), art.saturation ?? 1)
  const mask = light < (art.cutoff ?? 0) ? 0 : (matte?.(x, y, red, green, blue) ?? 1)
  // The same sample keeps its position as density changes. Most dots stay
  // close to the image and a few trail off downwind.
  const { dx, dy, bands } = wind
  const along = 511.5 + (x - 511.5) * dx + (y - 511.5) * dy
  const wave = bands[Math.round(clampDot((along - 145) / 878) * 96)]
  let spread = 0
  if (art.dispersion) {
    const drift = ((Math.imul(index + 1, 2654435761) >>> 0) / 4294967296) ** 6
    spread = art.dispersion ** 2 * drift * clampDot((along - 380) / 420) ** 2
  }
  const rise = spread ? spread * (Math.sin(index * 37) * 0.22 - 0.14) : 0
  return {
    x: x / 511.5 - 1 + dx * spread - dy * rise,
    y: y / 511.5 - 1 + dy * spread + dx * rise,
    ...(wave ? { wave } : {}),
    z: 0,
    radius: radius * mask * (1 - 0.65 * spread),
    glint: (glint ?? light) * (art.brilliance ?? 0),
    color: `#${color.toString(16).padStart(6, '0')}`
  }
}

export const sampleDotParticles = (art: DotComposition, count: number, palette: string[] = []) => {
  const random = createDotRandom(7567)
  let source: DotPoint[] = []
  const detail = art.pattern === 'image' ? pictureCount(art.pixels) : 0
  const wind = detail ? imageWind(art) : undefined
  const matte = detail && art.backdrop ? pictureMatte(art.pixels, detail, art.backdrop) : undefined
  if (!detail && (art.pattern === 'image' || art.pattern === 'icon' || art.pattern === 'signature')) {
    for (let j = 0; j < art.pixels.length; j += 10) {
      const point = {
        x: Number.parseInt(art.pixels.slice(j, j + 2), 16) / 127.5 - 1,
        y: Number.parseInt(art.pixels.slice(j + 2, j + 4), 16) / 127.5 - 1,
        z: 0
      }
      source.push(art.pattern === 'image' ? { ...point, color: `#${art.pixels.slice(j + 4, j + 10)}` } : point)
    }
  }
  if (art.pattern === 'draw' || art.pattern === 'svg') {
    for (let i = 0; i < art.cells.length; i += 2) {
      const x = Number.parseInt(art.cells.charAt(i), 36),
        y = Number.parseInt(art.cells.charAt(i + 1), 36)
      source.push({ x: (x - 17.5) / 18, y: (y - 17.5) / 18, z: 0 })
    }
  }
  if (
    !source.length &&
    (['text', 'magnet', 'liquid', 'signature'].includes(art.pattern) || Object.hasOwn(outlines, art.pattern))
  )
    source = raster(art)
  const height = source.reduce((h, p) => Math.max(h, Math.abs(p.y)), 0.01)
  return Array.from({ length: count }, (_, i): DotParticle => {
    const u = i / count,
      a = random(),
      b = random(),
      c = random()
    const original = wind
      ? picturePoint(art, Math.floor(((i + a) * detail) / count), palette, wind, matte)
      : source[Math.floor(((i + a) * source.length) / count)]
    return { x: 0, y: 0, z: 0, ...original, fit: 1 / height, u, a, b, c }
  })
}

type DotShape = (p: DotParticle, index: number) => void
type DotProjector = (p: DotParticle, index: number) => DotPoint

const latCos = new Float64Array(17),
  latSin = new Float64Array(17)
for (let i = 0; i < 17; i++) {
  const lat = (i / 16 - 0.5) * Math.PI
  latCos[i] = cos(lat)
  latSin[i] = sin(lat)
}
const ringCos = new Float64Array(5),
  ringSin = new Float64Array(5)
for (let i = 0; i < 5; i++) {
  const ring = (i * tau) / 5
  ringCos[i] = cos(ring)
  ringSin[i] = sin(ring)
}

const cameraPatterns = new Set(['knot', 'torus', 'galaxy', 'black-hole', 'sphere', 'globe', 'breathing'])

/**
 * Prepare the shape, camera and grid once per frame. Keep the order of
 * floating-point operations stable for snapshots and exported animations.
 */
export const createDotProjector = (art: DotComposition, n: number, time: number, aspect: number): DotProjector => {
  const t = time * art.speed,
    angle = t * art.rotation
  const wave = art.amplitude
  const { scale, turbulence, gravity, pattern } = art
  const still = !turbulence && !gravity
  // Reuse the three coordinates while projecting one point at a time.
  let x = 0,
    y = 0,
    z = 0

  const shapeFor = (): DotShape | undefined => {
    switch (pattern) {
      case 'text':
      case 'magnet':
      case 'liquid':
      case 'signature': {
        const liquid = pattern === 'liquid',
          t2 = t * 2
        const signature = pattern === 'signature' && t > 0,
          reveal = Math.min(1, (t % 5) * 0.55 + 0.02)
        return p => {
          const fit = Math.min(aspect, p.fit)
          x *= fit
          y *= fit
          if (liquid) y += 0.12 * sin(5 * x + t2) * wave
          if (signature && p.u > reveal) z = -2
        }
      }
      case 'sphere':
      case 'breathing': {
        const expansion = pattern === 'breathing' ? 0.88 + sin(t * 1.8) * 0.12 : 1
        return (p, index) => {
          const v = 1 - 2 * p.u,
            r = Math.sqrt(1 - v * v),
            lon = index * 2.399963 + angle
          x = cos(lon) * r * expansion
          y = v * expansion
          z = sin(lon) * r * expansion
        }
      }
      case 'globe': {
        return (p, index) => {
          const k = index % 17,
            turn = tau * p.u + angle,
            lc = latCos[k] ?? 0
          x = lc * cos(turn)
          y = latSin[k] ?? 0
          z = lc * sin(turn)
        }
      }
      case 'heart':
        return p => {
          const phi = tau * p.u
          x = sin(phi) ** 3 * (0.82 + 0.18 * p.b)
          y = (-(13 * cos(phi) - 5 * cos(2 * phi) - 2 * cos(3 * phi) - cos(4 * phi)) / 17) * (0.82 + 0.18 * p.b)
        }
      case 'knot':
        return p => {
          const phi = tau * p.u
          const path = phi * 2 + angle
          const r = 0.65 + 0.29 * cos(3 * phi) + 0.09 * (p.a - 0.5)
          x = r * cos(path)
          y = r * sin(path)
          z = 0.42 * sin(3 * phi) + 0.09 * (p.b - 0.5)
        }
      case 'torus':
        return (p, index) => {
          const path = tau * p.u + angle
          const r = 0.69 + 0.27 * cos(index * 2.4)
          x = r * cos(path)
          y = r * sin(path)
          z = 0.27 * sin(index * 2.4)
        }
      case 'helix': {
        const spin = angle * 2
        return (p, index) => {
          const phase = tau * p.u * 2.7 + spin
          const strand = index % 2 ? 0.54 : -0.54
          const r = index % 5 === 0 ? (p.b - 0.5) * 1.1 : strand
          x = (p.u - 0.5) * 2 * aspect
          y = r * cos(phase)
          z = r * sin(phase)
        }
      }
      case 'galaxy':
      case 'black-hole': {
        const black = pattern === 'black-hole'
        return (p, index) => {
          const r = Math.sqrt(p.a)
          const arm = ((index % 4) * tau) / 4 + 8 * r + angle / (0.3 + r) + p.b * 0.5
          const radius = black ? 0.32 + r * 0.92 : r * 1.32
          x = cos(arm) * radius
          y = sin(arm) * radius
          z = (p.c - 0.5) * 0.13
        }
      }
      case 'orbit': {
        return (p, index) => {
          const turn = tau * p.u + angle
          const tc = cos(turn),
            ts = sin(turn),
            rc = ringCos[index % 5] ?? 0,
            rs = ringSin[index % 5] ?? 0
          x = tc * rc - ts * 0.38 * rs
          y = tc * rs + ts * 0.38 * rc
          z = ts
        }
      }
      case 'ribbon': {
        // Traverse the folds in rows, with a slower traveling wave across the width.
        // Outer strands shed individual sparks instead of ending in a hard edge.
        const cols = Math.max(2, Math.round(Math.sqrt(n * aspect * 3.45)))
        const rowSpan = Math.max(1, Math.ceil(n / cols) - 1),
          colSpan = cols - 1
        const sway = 0.34 * sin(t * 0.8),
          twist = 0.85 * sin(angle)
        // Consecutive samples usually share a row, even when density skips some indices.
        let row = -1,
          v = 0,
          edgePower = 0,
          rowDepth = 0
        return (p, index) => {
          const nextRow = Math.floor(index / cols)
          if (row !== nextRow) {
            row = nextRow
            v = row / rowSpan
            edgePower = Math.abs(v * 2 - 1) ** 12
            rowDepth = 0.32 * sin(v * tau * 3 + t)
          }
          const spray = edgePower * (0.22 + p.c * 1.6)
          const s = (index % cols) / colSpan + (p.a - 0.5) * (0.001 + spray * 0.15)
          const turn = 6.6 * s + 1.85 * v + sway
          const fold = 11 * s - 4.1 * v + 1.12 + twist
          x = (s - 0.5) * 2.62 * aspect
          y =
            wave * (0.5 * sin(turn - 2.42) + 0.26 * sin(fold - 0.6) + 0.13 * cos(3 * turn - 3.8 * v + t)) +
            (v - 0.5) * 1.21 +
            (p.b - 0.5) * (0.008 + spray * 1.95)
          z = 0.48 * cos(turn - 2.42) - 0.49 * cos(fold) + rowDepth - spray * 0.44
        }
      }
      case 'terrain':
      case 'spectrum':
      case 'wave':
      case 'aurora': {
        const cols = Math.ceil(Math.sqrt(n * aspect * 2.2))
        const colSpan = cols - 1,
          rows = Math.ceil(n / cols)
        let col = 0,
          row = 0
        const place = (index: number) => {
          col = (index % cols) / colSpan
          row = Math.floor(index / cols) / rows
          x = (col * 2 - 1) * aspect * 1.09
          z = (row - 0.5) * 1.6
        }
        if (pattern === 'terrain') {
          const drift = t * 0.48
          return (_, index) => {
            place(index)
            y = 0.3 * wave * sin(3 * x + t) * cos(4 * z + drift) + z * 0.76
          }
        }
        if (pattern === 'aurora')
          return (_, index) => {
            place(index)
            y = (row - 0.5) * 1.6 + wave * 0.38 * sin(x * 3 + row * 3 + t) + 0.19 * cos(t + x * 7)
          }
        const shimmer = t * 0.7
        return (_, index) => {
          place(index)
          y = (row - 0.5) * 0.9 + wave * (0.55 * sin(col * 6.4 + row * 2.7 - t) + 0.23 * cos(col * 4.8 + shimmer))
        }
      }
      case 'fingerprint': {
        const swirl = 0.2 * sin(t)
        return p => {
          const r = 0.14 + 0.86 * p.a,
            turn = tau * p.u * 18 + swirl
          x = r * cos(turn)
          y = r * sin(turn) + 0.15 * sin(x * 5)
          x = Math.round(x * 23) / 23
        }
      }
      case 'rain':
        return p => {
          x = (Math.floor(p.a * 45) / 22 - 1) * aspect
          y = ((p.b + t * (0.19 + 0.3 * p.c)) % 1) * 2.7 - 1.35
          z = p.c - 0.6
        }
      case 'fireworks': {
        const baseX = new Float64Array(5),
          baseY = new Float64Array(5),
          bloom = new Float64Array(5),
          lift = new Float64Array(5),
          depth = new Float64Array(5)
        for (let group = 0; group < 5; group++) {
          const age = (t * 0.62 + group * 0.22) % 1
          baseX[group] = sin(group * 7) * aspect * 0.62
          baseY[group] = cos(group * 3) * 0.42
          bloom[group] = 1 - (1 - age) ** 3
          lift[group] = age * age * 0.47
          depth[group] = 0.8 - age * 1.8
        }
        return (p, index) => {
          const group = index % 5
          const r = (bloom[group] ?? 0) * p.c
          x = (baseX[group] ?? 0) + r * cos(p.a * tau)
          y = (baseY[group] ?? 0) + r * sin(p.a * tau) + (lift[group] ?? 0)
          z = depth[group] ?? 0
        }
      }
      case 'starfield':
      case 'fireflies':
      case 'network': {
        const starfield = pattern === 'starfield',
          rush = t * 0.28,
          flicker = t * 2
        return p => {
          const { a, b, c } = p
          const zoom = starfield ? 1 + ((rush + c) % 1) ** 2 : 1
          const phase = t * (0.35 + c)
          x = ((a - 0.5) * 2.4 + 0.12 * sin(phase)) * aspect * zoom
          y = ((b - 0.5) * 2.4 + 0.13 * cos(phase + c * 4)) * zoom
          z = 0.78 * sin(c * 66 + flicker)
        }
      }
      case 'audio': {
        const progress = time / art.seconds,
          { levels } = art,
          pulse = t * 2
        return p => {
          x = (2 * p.u - 1) * aspect
          const level =
            levels[Math.floor(((progress + p.u * 0.13) % 1) * levels.length)] ?? 0.45 + 0.34 * sin(t + x * 4)
          y = (p.b - 0.5) * 2 * wave * level
          z = 0.58 * cos(x * 8 + pulse)
        }
      }
      default:
        return undefined
    }
  }
  const shape = shapeFor()

  const camera = cameraPatterns.has(pattern)
  const tilt = pattern === 'black-hole' ? 1.27 : 0.65 + 0.32 * sin(angle)
  const tiltCos = cos(tilt),
    tiltSin = sin(tilt)

  const noise = turbulence * 0.15
  const shakeX = 4 * t,
    shakeY = 3 * t,
    hop = t * 2

  return (p, index) => {
    const drift = p.wave?.(time)
    const startX = p.x + (drift?.x ?? 0),
      startY = p.y + (drift?.y ?? 0)
    if (p.radius !== undefined && still) return { x: scale * startX, y: scale * startY, z: 0 }
    x = startX
    y = startY
    z = 0
    shape?.(p, index)
    if (camera) {
      const depth = z * tiltCos - y * tiltSin
      y = y * tiltCos + z * tiltSin
      z = depth
      const perspective = 3.8 / (3.8 - z)
      x *= perspective
      y *= perspective
    }
    // Disabled effects add a signed zero; only a zero coordinate can observe its sign.
    let outX = x,
      outY = y
    if (noise !== 0 || x === 0) outX = x + noise * sin(shakeX + p.b * 45)
    if (noise !== 0 || y === 0) outY = y + noise * cos(shakeY + p.c * 57)
    if (gravity !== 0 || outY === 0) outY += gravity * (0.45 + 0.25 * sin(hop + p.a * tau))
    return { x: scale * outX, y: scale * outY, z: clampDot(z, -2, 1) }
  }
}

/** Positions are centered on the stage. The z axis projects toward the viewer. */
export const projectDot = (
  art: DotComposition,
  p: DotParticle,
  index: number,
  n: number,
  time: number,
  aspect: number
): DotPoint => createDotProjector(art, n, time, aspect)(p, index)
