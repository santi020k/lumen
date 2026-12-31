import { createDotRandom } from '@santi020k/lumen-core/dot-model'
import type { Point } from './constellation'
import { skyDrift } from './sky-motion'

const flock = [
  { phase: 0.37, lift: 0, span: 1 },
  { phase: 0.311, lift: 0.034, span: 0.74 },
  { phase: 0.275, lift: -0.012, span: 0.82 },
  { phase: 0.205, lift: 0.014, span: 0.62 }
]
const banks = [
  { phase: 0.19, altitude: 0.3, span: 1, period: 168 },
  { phase: 0.54, altitude: 0.328, span: 0.65, period: 212 },
  { phase: 0.81, altitude: 0.294, span: 0.9, period: 143 }
]

// Sample the silhouettes once. The free particles come from hidden parts of the far ridge.
export const mountainSky = (width: number, height: number) => {
  const random = createDotRandom(428)
  const halfSpan = Math.min(24, Math.max(12, width * 0.02))
  const wingDots = halfSpan < 17 ? 13 : 21
  let slot = 0
  return (): Point => {
    const index = slot++
    const group = Math.floor(index / wingDots)
    const bird = flock[group]
    if (bird) {
      const across = ((index % wingDots) / (wingDots - 1)) * 2 - 1
      const reach = Math.abs(across)
      const span = halfSpan * bird.span
      return {
        sky: group,
        x: across * span,
        y: -span * (0.26 * Math.sin(Math.PI * reach) + 0.12 * reach),
        flap: span * reach ** 1.6,
        size: (1.34 - 0.56 * reach) * Math.sqrt(bird.span),
        tone: 0.04
      }
    }
    const bank = index % banks.length
    const span = Math.min(width * 0.33, height * 0.46) * (banks[bank]?.span ?? 1)
    const x = random() - 0.5
    const center = (bank - 1) * 0.13
    const top =
      0.82 * Math.exp(-((x - center) ** 2) * 52) +
      0.48 * Math.exp(-((x - 0.24) ** 2) * 90) +
      0.26 * Math.exp(-((x + 0.23) ** 2) * 120)
    const depth = random()
    return {
      sky: flock.length + bank,
      x: x * span,
      y: Math.min(60, span * 0.21) * (0.14 - depth * top) + random() * 4,
      size: (0.63 + random() * 0.77) * (1 - 1.9 * x * x),
      tone: depth < 0.18 ? 0.63 : 0.8
    }
  }
}

// Wrap each silhouette beyond the viewport. Wings alternate between flapping and gliding.
export const skyOffsets = (time: number, width: number, height: number) => {
  const sky = Math.min(height * 0.27, width * 0.32 + height * 0.1)
  const birds = flock.map(({ phase, lift }, i) => {
    const glide = Math.max(0, Math.sin(time * 1.3 + i * 2))
    return {
      x: skyDrift(time, phase, 34) * width * 1.14,
      y: -sky + height * (lift + 0.01 * Math.sin(time * 0.75 + i)),
      beat: 0.32 * Math.sin(time * (7 + i * 0.45) + i * 2) * (1 - glide)
    }
  })
  const clouds = banks.map(({ phase, altitude, period }) => ({
    x: skyDrift(time, phase, period) * width * 1.39,
    y: -height * altitude,
    beat: 0
  }))
  return [...birds, ...clouds]
}
