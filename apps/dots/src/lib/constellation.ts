import { createDotRandom } from '@santi020k/lumen-core/dot-model'

import { landscape } from './dot-landscapes'
import { birdSpan, hummingbird } from './hummingbird'
import { mountainSky } from './mountain-sky'
import { samplePortrait } from './portrait-sampling'

const tau = Math.PI * 2
export const ease = (value: number) => {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}

export interface Point {
  x: number
  y: number
  size: number
  tone?: number
  wing?: number
  pupil?: boolean
  reach?: number
  sky?: number
  flap?: number
  sun?: boolean
  breeze?: number
}

const point = (x: number, y: number, size = 1): Point => ({ x, y, size })

/** Work that pauses at each `yield`, so a caller can spread it over several tasks. */
export type Steps<T> = Generator<void, T, void>

/** Run every remaining step at once. */
export const drain = <T>(steps: Steps<T>): T => {
  for (;;) {
    const step = steps.next()
    if (step.done) return step.value
  }
}

// Sample on a regular grid, then shuffle once to give each letter a mix of flight paths.
// Pauses after reading the pixels back and after measuring the inked area.
function* letteringSteps(lines: string[], width: number, height: number, count: number): Steps<Point[]> {
  const mask = document.createElement('canvas')
  mask.width = 1500
  mask.height = 900
  const ctx = mask.getContext('2d')
  if (!ctx) return []
  ctx.font = '800 360px "Lumen Geist", sans-serif'
  ctx.letterSpacing = '-18px'
  const metrics = lines.map(line => ctx.measureText(line))
  const widest = Math.max(1, ...metrics.map(m => m.width))
  const scale = Math.min(1400 / widest, 840 / (lines.length * 320))
  ctx.translate(750, 450)
  ctx.scale(scale, scale)
  for (const [i, line] of lines.entries()) {
    ctx.fillText(line, -((metrics[i]?.width ?? 0) + 18) / 2, (i - (lines.length - 1) / 2) * 318 + 125)
  }
  const pixels = ctx.getImageData(0, 0, 1500, 900).data
  yield
  const unit = Math.min(width / (widest * scale), height / (lines.length * 320 * scale))
  const dots: Point[] = []
  let area = 0
  for (let i = 3; i < pixels.length; i += 4) if ((pixels[i] ?? 0) > 128) area++
  yield
  const step = Math.max(1, Math.sqrt(area / count))
  const random = createDotRandom(17)
  for (let y = 0; y < 900; y += step) {
    for (let x = 0; x < 1500; x += step) {
      if ((pixels[(Math.floor(y) * 1500 + Math.floor(x)) * 4 + 3] ?? 0) < 128) continue
      const index = Math.floor(random() * (dots.length + 1))
      const dot = point((x - 750) * unit, (y - 450) * unit, Math.max(0.68, step * unit * 0.45))
      dots.push(dots[index] ?? dot)
      dots[index] = dot
    }
  }
  return dots
}

export const lettering = (lines: string[], width: number, height: number, count: number) =>
  drain(letteringSteps(lines, width, height, count))

export const portrait = (photo: HTMLImageElement, count: number) => {
  const mask = document.createElement('canvas')
  const side = 512
  mask.width = side
  mask.height = side
  const ctx = mask.getContext('2d')
  if (!ctx) return []
  ctx.drawImage(photo, 0, 0, side, side)
  const dots = samplePortrait(ctx.getImageData(0, 0, side, side).data, side, count)
  const random = createDotRandom(318)
  for (let i = dots.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const a = dots[i]
    const b = dots[j]
    if (a && b) {
      dots[i] = b
      dots[j] = a
    }
  }
  return dots
}

export const density = (width: number) => (width < 700 ? 8500 : 17800)

export interface Particle {
  u: number
  v: number
  z: number
  part: number
  star: Point
  stops: Point[]
}

/** Particles built between pauses. A slice stays well under a throttled phone frame budget. */
export const particleSlice = 1500

/**
 * Build the field in order, pausing inside the title lettering and after every
 * `particleSlice` particles. Particles draw from one seeded sequence, so the
 * result never depends on where the work paused.
 */
export function* particleSteps(width: number, height: number): Steps<Particle[]> {
  const mobile = width < 700
  const count = density(width)
  const random = createDotRandom(941)
  const span = Math.min(width, height * 1.65)
  const scale = Math.min(width * 0.91, height * 0.69)
  const title = yield* letteringSteps(
    mobile ? ['Lumen', 'Dots'] : ['Lumen Dots'],
    span * 0.81,
    height * 0.46,
    count * 0.58
  )
  yield
  const field: Particle[] = []
  for (let i = 0; i < count; i++) {
    if (i > 0 && i % particleSlice === 0) yield
    const u = random()
    const v = random()
    const z = random()
    const a = u * tau
    const part = random()
    const radius = v ** 0.93
    const haze = part < 0.28
    const arm = ((i % 3) * tau) / 3
    const angle = arm + Math.log(1 + radius * 6) * 3.35 + (random() - 0.5) * (haze ? 4 : 0.38)
    const gx = radius * Math.cos(angle)
    const gy = radius * Math.sin(angle)
    const galaxy = {
      x: gx * span * 0.48,
      y: gy * span * 0.235 - gx * span * 0.135 + (random() - 0.5) * scale * (haze ? 0.19 : 0.038),
      size: (haze ? 0.32 : 0.56) + random() ** 5 * 1.44,
      tone: radius < 0.12 ? 0.53 : 0.45 + 0.42 * Math.sin(arm + radius * 2.8)
    }
    const wave = point((u - 0.5) * width, 0, 0.52 + random() ** 3 * 0.85)
    const thread = Math.floor(v * 16) / 16
    const orbitX = Math.cos(a) * (0.43 + 0.11 * thread)
    const orbitY = Math.sin(a) * (0.22 + 0.04 * thread) - orbitX * 0.17 + 0.036 * Math.sin(7 * a + thread * 2.2)
    const orbit = point(orbitX * span, orbitY * (mobile ? scale * 1.62 : span), (0.32 + z ** 4 * 1.45) * (0.6 + v))
    const star = point((u - 0.5) * width, (v - 0.5) * height, 0.22 + z ** 6)
    const start = title[i] ?? (i % 4 ? orbit : star)
    const loop = thread * tau
    const ring = scale * (0.365 + 0.072 * Math.cos(a * 7 + loop) + 0.046 * Math.cos(a * 3 - loop))
    const end = point(Math.cos(a) * ring, Math.sin(a) * ring, 0.4 + 0.64 * (1 + Math.sin(a * 7 + loop)) * 0.5)
    const stops: Point[] = [start, galaxy, galaxy, star, star, wave, star, end]
    field.push({ u, v, z, part, star, stops })
  }
  return field
}

export const particles = (width: number, height: number) => drain(particleSteps(width, height))

/**
 * Whether the field may be built across later tasks. Only the very start of a
 * moving opening qualifies: its first frames draw just the center light.
 * Reduced motion, deep links and resizes after the opening need it at once.
 */
export const buildsGradually = (
  { reduced, intro, progress }: { reduced: boolean; intro: number; progress: number },
  displayed: number
) => !reduced && intro === 0 && Math.max(displayed, progress) === 0

type Field = Particle[]

// The first transition only uses the title and galaxy. Fill later poses in place
// so loading the portrait never rebuilds the field or changes flight paths.
export const setPortrait = (field: Field, face: Point[], scale: number) => {
  const count = field.length
  for (const [i, particle] of field.entries()) {
    const sample = face[i]
    const fallback = face.length ? point(0, 0, 0) : particle.stops[1]
    const head = sample
      ? {
          ...sample,
          // Only loose strands behind the ear move. Keep the face, jaw and neckline fixed.
          breeze:
            ease((sample.x - 0.13) / 0.3) * ease((0.5 - sample.y) / 0.16) * ease((sample.y + 0.47) / 0.18) * scale,
          x: sample.x * scale,
          y: sample.y * scale,
          size: sample.size * scale * Math.sqrt(0.84 / count)
        }
      : fallback
    if (head) particle.stops[2] = head
  }
}

export const setBird = (field: Field, width: number, height: number) => {
  const bird = hummingbird(birdSpan(width, height), field.length)
  for (const [i, particle] of field.entries()) particle.stops[3] = bird[i] ?? point(0, 0, 0)
}

export const setTerrain = (field: Field, width: number, height: number) => {
  const skyDot = mountainSky(width, height)
  const scale = Math.min(width * 0.91, height * 0.69)
  for (const { u, v, part, stops } of field) {
    const terrain = landscape(u, v, part, width, scale)
    stops[4] = terrain.size ? terrain : skyDot()
  }
}
