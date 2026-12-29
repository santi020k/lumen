import { createDotRandom } from '@santi020k/lumen-core/dot-model'

const tau = Math.PI * 2
export const ease = (value: number) => {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}

export interface Point {
  x: number
  y: number
  size: number
}

const point = (x: number, y: number, size = 1) => ({ x, y, size })

// Sample on a regular grid, then shuffle once to give each letter a mix of flight paths.
export const lettering = (lines: string[], width: number, height: number, count: number) => {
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
  const unit = Math.min(width / (widest * scale), height / (lines.length * 320 * scale))
  const dots: Point[] = []
  let area = 0
  for (let i = 3; i < pixels.length; i += 4) if ((pixels[i] ?? 0) > 128) area++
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

export const portrait = (photo: HTMLImageElement) => {
  const mask = document.createElement('canvas')
  mask.width = 240
  mask.height = 240
  const ctx = mask.getContext('2d')
  if (!ctx) return []
  ctx.drawImage(photo, 0, 0, 240, 240)
  const pixels = ctx.getImageData(0, 0, 240, 240).data
  const dots: Point[] = []
  const random = createDotRandom(82)
  for (let i = 0; i < pixels.length; i += 4) {
    const x = ((i / 4) % 240) / 240 - 0.5
    const y = Math.floor(i / 960) / 240 - 0.5
    const warmth = (pixels[i] ?? 0) - (pixels[i + 2] ?? 0)
    const light = (pixels[i + 1] ?? 0) / 255
    if (warmth < 8 && light > 0.48) continue
    if (random() < 0.46 + light * 0.52) dots.push(point(x, y, 0.18 + light * 1.95))
  }
  return dots
}

export const particles = (width: number, height: number, face: Point[]) => {
  const mobile = width < 700
  const count = mobile ? 4400 : 10500
  const random = createDotRandom(941)
  const span = Math.min(width, height * 1.65)
  const scale = Math.min(width * 0.91, height * 0.69)
  const title = lettering(mobile ? ['Lumen', 'Dots'] : ['Lumen Dots'], span * 0.81, height * 0.46, count * 0.64)
  return Array.from({ length: count }, (_, i) => {
    const u = random()
    const v = random()
    const z = random()
    const a = u * tau
    const radius = v ** 0.77
    const angle = radius * 5 + ((i % 4) * tau) / 4 + (z - 0.5) * (i % 5 ? 0.42 : 3)
    const gx = radius * Math.cos(angle)
    const gy = radius * Math.sin(angle)
    const galaxy = point(
      gx * span * 0.49,
      gy * span * 0.21 - gx * span * 0.14 + (random() - 0.5) * scale * 0.09,
      0.55 + z
    )
    const sample = face[Math.floor(random() * face.length)]
    const head = sample ? point(sample.x * scale, sample.y * scale, sample.size) : galaxy
    // A swept wing with scalloped primary feathers and a narrow tail.
    const wing = Math.abs(2 * u - 1)
    const chord = (1 - wing ** 3) * (0.19 + 0.04 * Math.cos(wing * 44))
    const bird =
      i % 6
        ? point((u - 0.5) * scale, scale * (v * chord - 0.31 * Math.sin(wing * 2.2) - 0.03), 0.55 + z)
        : point(
            (v - 0.5) * scale * (u < 0.7 ? 0.1 * Math.sin(u * 4.2) : 0.31 * u ** 5),
            scale * (u * 0.54 - 0.17),
            0.65 + z
          )
    const x = u - 0.5
    const ridge =
      Math.abs(x + 0.12) * 0.58 + 0.085 * Math.sin(x * 17) + 0.019 * Math.cos(x * 49) + 0.008 * Math.sin(x * 124)
    const mountains = point(x * width, (ridge * (1 - v) + v * 0.54 - 0.29) * scale, 1.3 - v)
    const wave = point(x * width, (v - 0.5) * scale * 0.23, 0.5 + z)
    const orbitX = Math.cos(a) * (0.43 + 0.11 * v)
    const orbitY = Math.sin(a) * (0.22 + 0.04 * v) - orbitX * 0.17 + 0.036 * Math.sin(7 * a + v)
    const orbit = point(orbitX * span, orbitY * (mobile ? scale * 1.62 : span), (0.32 + z ** 4 * 1.45) * (0.6 + v))
    const star = point((u - 0.5) * width, (v - 0.5) * height, 0.22 + z ** 6)
    const start = title[i] ?? (i % 4 ? orbit : star)
    const end = point(Math.cos(a) * scale * (0.32 + 0.15 * v), Math.sin(a) * scale * (0.32 + 0.15 * v), 0.32 + z ** 4)
    return { u, v, z, star, stops: [start, galaxy, head, bird, mountains, wave, star, end] }
  })
}
