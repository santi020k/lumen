/**
 * Geometry for the starter's interface motion. These helpers are pure, so the theme reveal, shared
 * element morphs and the add-to-bag flight compute the same values in the browser and in tests.
 */

export interface MotionRect {
  height: number
  left: number
  top: number
  width: number
}

export interface MotionViewport {
  height: number
  width: number
}

export interface RevealCircle {
  radius: number
  x: number
  y: number
}

const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max)

const isUsableRect = (rect: MotionRect): boolean =>
  [rect.left, rect.top, rect.width, rect.height].every(Number.isFinite) && rect.width > 0 && rect.height > 0

/**
 * A circle centered on a control that grows until it covers the farthest corner of the viewport.
 * Returns `undefined` for a hidden control or an empty viewport, so the caller can fall back to a fade.
 */
export const revealCircle = (rect: MotionRect, viewport: MotionViewport): RevealCircle | undefined => {
  if (!isUsableRect(rect) || !(viewport.width > 0 && viewport.height > 0)) return undefined

  const x = Math.round(clamp(rect.left + rect.width / 2, 0, viewport.width))
  const y = Math.round(clamp(rect.top + rect.height / 2, 0, viewport.height))
  const radius = Math.ceil(Math.hypot(Math.max(x, viewport.width - x), Math.max(y, viewport.height - y)))

  return { radius, x, y }
}

/** A `view-transition-name` must be a CSS identifier; anything else in an id becomes a hyphen. */
export const motionName = (prefix: string, key: string, part: string): string =>
  [prefix, key, part].map(value => value.replaceAll(/[^\w-]/gu, '-')).join('-')

const centerOf = (rect: MotionRect): { x: number; y: number } => ({
  x: rect.left + rect.width / 2,
  y: rect.top + rect.height / 2
})

/** Number of points sampled along the flight arc; enough for a smooth curve with linear keyframes. */
const flightSteps = 8

/**
 * Keyframes for a token that flies from the center of `from` to the center of `to` along an arc
 * that rises above both ends, shrinking as it lands. Translations are relative to the start center.
 */
export const flightKeyframes = (from: MotionRect, to: MotionRect): Keyframe[] => {
  if (!isUsableRect(from) || !isUsableRect(to)) return []

  const start = centerOf(from)
  const end = centerOf(to)
  const dx = end.x - start.x
  const dy = end.y - start.y
  const lift = clamp(Math.hypot(dx, dy) * 0.3, 48, 180)
  // Quadratic Bézier control point: halfway across, lifted above the higher end.
  const control = { x: dx / 2, y: Math.min(0, dy) - lift }

  return Array.from({ length: flightSteps + 1 }, (_, step) => {
    const t = step / flightSteps
    const inverse = 1 - t
    const x = 2 * inverse * t * control.x + t * t * dx
    const y = 2 * inverse * t * control.y + t * t * dy
    const scale = 1 - 0.6 * t

    return {
      offset: t,
      opacity: t < 0.8 ? 1 : 1 - (t - 0.8) * 3.5,
      transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale.toFixed(3)})`
    }
  })
}
