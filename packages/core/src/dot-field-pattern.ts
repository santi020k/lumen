import { dotDetailWeight } from './dot-clock.js'
import { clampDot, type DotFieldDot, type DotRect, distanceToDotRects, easeDot, rampDot } from './dot-model.js'
import type { LumenDotDensity, LumenDotFieldPattern } from './dot-options.js'

type Pattern = Exclude<LumenDotFieldPattern, 'lattice'>

interface Point {
  x: number
  y: number
  z: number
}

interface ProjectedDot extends DotFieldDot {
  depth: number
  fromX: number
  fromY: number
  normal: Point
  point: Point
}

const turn = 2 * Math.PI

/** Sample a closed curve. The trefoil crosses itself in projection, at three different depths. */
const center = (pattern: Pattern, angle: number): Point => {
  const knot = pattern === 'knot'
  const radius = knot ? 0.68 + 0.32 * Math.cos(3 * angle) : 0.72
  const phase = knot ? 2 * angle - 0.32 : angle

  return {
    x: radius * Math.cos(phase),
    y: radius * Math.sin(phase),
    z: knot ? 0.4 * Math.sin(3 * angle) : 0.18 * Math.sin(2 * angle)
  }
}

/** A ring perpendicular to the path, with one axis in the xy plane and the other along its cross product. */
const section = (pattern: Pattern, u: number, origin: Point): ((v: number) => Point) => {
  const angle = turn * u

  if (pattern === 'wave') {
    return v => ({
      x: 2 * u - 1,
      y: 0.32 * Math.sin(angle * 1.25 + v * 3.5) + (v - 0.5) * 0.58,
      z: 0.5 * Math.cos(angle + v * 3) + (v - 0.5) * 0.52
    })
  }

  const next = center(pattern, angle + 0.001)
  const dx = next.x - origin.x
  const dy = next.y - origin.y
  const dz = next.z - origin.z
  const flat = Math.hypot(dx, dy)
  const length = Math.hypot(flat, dz)
  const radius = pattern === 'knot' ? 0.245 : 0.31

  return v => {
    const around = turn * v + 2 * angle
    const a = radius * Math.cos(around)
    const b = radius * Math.sin(around)

    return {
      x: origin.x + (dy * a + (dx * b * dz) / length) / flat,
      y: origin.y + (-dx * a + (dy * b * dz) / length) / flat,
      z: origin.z - (flat * b) / length
    }
  }
}

const spacing: Record<LumenDotDensity, number> = { high: 2.9, low: 5.5, medium: 4 }

/** Cache geometry on layout. All three views share the same sampling order, so a change of pattern
 * can start exactly where the previous frame stopped, even partway through a transition. */
export const layoutDotPattern = (
  pattern: Pattern,
  width: number,
  height: number,
  density: LumenDotDensity,
  quiet: readonly DotRect[],
  previous: readonly DotFieldDot[] = []
) => {
  const wave = pattern === 'wave'
  const samples = Math.round(clampDot(Math.min(width, height * 1.25) / spacing[density], 64, 192))
  // On wide banners fill in the gaps along the wave without making the dots smaller.
  const columns = wave ? Math.round(clampDot(width / (spacing[density] * 2), samples, 192)) : samples
  const rows = Math.round(samples / 6)
  const dots: ProjectedDot[] = []
  const scale = Math.min(width, height) * (pattern === 'knot' ? 0.374 : 0.407)
  const gap = clampDot((scale * 4.5) / samples, 2, 13)

  for (let column = 0; column < columns; column += 1) {
    const u = column / (wave ? columns - 1 : columns)
    const origin = center(pattern, u * turn)
    const sample = section(pattern, u, origin)

    for (let row = 0; row < rows; row += 1) {
      const from = previous[Math.floor((dots.length * previous.length) / (columns * rows))]
      const point = sample(row / (wave ? rows - 1 : rows))

      dots.push({
        depth: 0,
        fromX: from?.x ?? 0,
        fromY: from?.y ?? 0,
        normal: { x: point.x - origin.x, y: point.y - origin.y, z: point.z - origin.z },
        point,
        presence: 1,
        pushX: from?.pushX ?? 0,
        pushY: from?.pushY ?? 0,
        x: 0,
        y: 0
      })
    }
  }

  // The quiet ramp is fully opaque beyond 64px. Avoid distance checks outside its bounds.
  let left = Number.POSITIVE_INFINITY
  let right = Number.NEGATIVE_INFINITY
  let top = Number.POSITIVE_INFINITY
  let bottom = Number.NEGATIVE_INFINITY
  for (const rect of quiet) {
    left = Math.min(left, rect.left - 64)
    right = Math.max(right, rect.right + 64)
    top = Math.min(top, rect.top - 64)
    bottom = Math.max(bottom, rect.bottom + 64)
  }

  const first = quiet[0]
  let progress = previous.length > 0 ? 0 : 1

  let lastTime = 0
  let partial = false
  const project = (elapsed: number, time: number, still: boolean, detail = 1): void => {
    lastTime = time
    partial = !still && detail < 1
    progress = still ? 1 : Math.min(1, progress + elapsed / 0.72)

    const mix = easeDot(progress)
    const turnY = (wave ? 0 : 0.38) * Math.sin(time * 0.53)
    const turnX = (pattern === 'orbit' ? 0.83 : 0.1) + 0.38 * Math.cos(time * 0.58)
    const spin = wave ? 0 : 0.36 * Math.sin(time * 0.44)
    const sinY = Math.sin(turnY)
    const cosY = Math.cos(turnY)
    const sinX = Math.sin(turnX)
    const cosX = Math.cos(turnX)
    const sinZ = Math.sin(spin)
    const cosZ = Math.cos(spin)

    let index = 0
    for (const dot of dots) {
      if (partial && !dotDetailWeight(detail, index++)) continue
      const { x, y, z } = dot.point
      const horizontal = x * cosY + z * sinY
      const depth = z * cosY - x * sinY
      const vertical = y * cosX - depth * sinX
      const screenX = width / 2 + (horizontal * cosZ - vertical * sinZ) * (wave ? width / 2 : scale)
      const screenY = height / 2 + (horizontal * sinZ + vertical * cosZ) * (wave ? height * 0.59 : scale)

      dot.x = dot.fromX + (screenX - dot.fromX) * mix
      dot.y = dot.fromY + (screenY - dot.fromY) * mix
      dot.depth = clampDot(0.5 + 0.57 * (depth * cosX + y * sinX))
      dot.presence = 1
      if (first && dot.x > left && dot.x < right && dot.y > top && dot.y < bottom) {
        // On a narrow screen the content can cover most of the pattern.
        const inside = dot.x >= first.left && dot.x <= first.right && dot.y >= first.top && dot.y <= first.bottom
        dot.presence = inside ? 0 : rampDot(16, 64, distanceToDotRects(quiet, dot.x, dot.y))
      }

      if (wave) {
        dot.presence *= rampDot(0, width * 0.14, Math.min(dot.x, width - dot.x))
      } else {
        // Soften the far side of each tube to keep overlapping strands distinct.
        const normal = dot.normal
        const facing = (normal.z * cosY - normal.x * sinY) * cosX + normal.y * sinX

        dot.presence *= 0.2 + 0.8 * rampDot(-0.12, 0.07, facing)
      }
    }
  }

  // A change of density can map a visible particle to a previously hidden sample.
  const transitionDots = () => {
    if (partial) project(0, lastTime, false)
    return dots
  }

  return { dots, gap, pattern, project, transitionDots }
}
