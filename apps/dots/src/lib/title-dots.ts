import { rampDot } from '@santi020k/lumen-core/dot-model'

import { lumenColors } from './wordmark'

const circle = Math.PI * 2
/** Opacity steps per flight. A step changes a dot's opacity by under half a percent. */
const levels = 32

/** One dot sampled from a heading, before packing. */
export interface HeadingDot {
  x: number
  y: number
  hue: string
  delay: number
  phase: number
  depth: number
  size: number
}

/** A heading's dots with their colors resolved to indexes into `colors`. */
export interface TitleDots {
  colors: string[]
  dots: Array<Omit<HeadingDot, 'hue'> & { hue: number; tint: number }>
}

/** Resolve each dot's settled and in-flight colors once, so a frame never parses a color string per dot. */
export const packTitleDots = (points: readonly HeadingDot[]): TitleDots => {
  const colors = [...lumenColors]
  const slots = new Map(colors.map((color, i) => [color, i]))
  const dots = points.map(({ hue, ...dot }) => {
    let slot = slots.get(hue)
    if (slot === undefined) {
      slot = colors.length
      colors.push(hue)
      slots.set(hue, slot)
    }
    const tint = Math.min(lumenColors.length - 1, Math.floor(dot.depth * lumenColors.length))
    return { ...dot, hue: slot, tint }
  })
  return { colors, dots }
}

/**
 * Draw the heading's dots as they fly in. Dots that share a color and opacity step are
 * filled as one path, so a frame costs a handful of fills instead of one per dot.
 *
 * @returns The number of fills issued.
 */
export const paintTitleDots = (
  ctx: Pick<CanvasRenderingContext2D, 'save' | 'restore' | 'fillStyle' | 'globalAlpha'> & { fill(path: Path2D): void },
  { colors, dots }: TitleDots,
  left: number,
  top: number,
  amount: number,
  width: number,
  height: number
): number => {
  const strength = (1 - rampDot(0.81, 1, amount)) * rampDot(0, 0.11, amount)
  if (strength <= 0) return 0
  const paths = new Map<number, Path2D>()
  for (const dot of dots) {
    const settle = rampDot(dot.delay, dot.delay + 0.46, amount)
    const flight = 1 - settle
    const arc = dot.phase + flight * 2.8
    const x = left + dot.x + flight * (Math.sin(arc) * 0.36 + 0.15 - dot.depth * 0.3) * width
    const y = top + dot.y + flight * (0.14 + 0.42 * Math.cos(arc) + 0.18 * dot.depth) * height
    if (x < 0 || x > width || y < 0 || y > height) continue
    const slot = settle > 0.72 ? dot.hue : dot.tint
    const key = slot * (levels + 1) + Math.round(settle * levels)
    let path = paths.get(key)
    if (!path) {
      path = new Path2D()
      paths.set(key, path)
    }
    const radius = dot.size * (0.6 + 0.4 * settle)
    path.moveTo(x + radius, y)
    path.arc(x, y, radius, 0, circle)
  }
  ctx.save()
  for (const [key, path] of paths) {
    ctx.globalAlpha = strength * (0.72 + ((key % (levels + 1)) / levels) * 0.28)
    ctx.fillStyle = colors[Math.floor(key / (levels + 1))] ?? '#4a2cdd'
    ctx.fill(path)
  }
  ctx.restore()
  return paths.size
}
