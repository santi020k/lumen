/**
 * Options for the dot components, normalized the same way by every adapter so server-rendered
 * markup carries the attributes that `@santi020k/lumen-core/dots` reads in the browser.
 */

export const lumenDotTones = ['brand', 'accent', 'neutral'] as const
export type LumenDotTone = (typeof lumenDotTones)[number]

export const lumenDotDensities = ['low', 'medium', 'high'] as const
export type LumenDotDensity = (typeof lumenDotDensities)[number]

export const lumenDotFieldPatterns = ['lattice', 'knot', 'orbit', 'wave'] as const
export type LumenDotFieldPattern = (typeof lumenDotFieldPatterns)[number]

export const lumenDotSurfaceStatuses = ['pending', 'ready', 'error'] as const

/** `pending` scatters the surface, `ready` settles it into its content, `error` settles it in the danger color. */
export type LumenDotSurfaceStatus = (typeof lumenDotSurfaceStatuses)[number]

/** Exact dot counts outside these bounds are clamped, so untrusted input can't request unbounded work. */
export const lumenDotShapeCountBounds = { max: 5000, min: 40 } as const

const oneOf = <Value extends string>(values: readonly Value[], value: unknown, fallback: Value): Value =>
  values.find(candidate => candidate === value) ?? fallback

export const normalizeLumenDotTone = (value: unknown): LumenDotTone => oneOf(lumenDotTones, value, 'brand')

export const normalizeLumenDotDensity = (value: unknown): LumenDotDensity => oneOf(lumenDotDensities, value, 'medium')

export const normalizeLumenDotFieldPattern = (value: unknown): LumenDotFieldPattern =>
  oneOf(lumenDotFieldPatterns, value, 'lattice')

export const normalizeLumenDotSurfaceStatus = (value: unknown): LumenDotSurfaceStatus =>
  oneOf(lumenDotSurfaceStatuses, value, 'pending')

/** An exact number of dots for a DotShape, or `undefined` to let the text size decide. */
export const normalizeLumenDotCount = (value: unknown): number | undefined => {
  const parsed = typeof value === 'string' && value.trim() !== '' ? Number(value) : value

  if (typeof parsed !== 'number' || !Number.isFinite(parsed) || parsed <= 0) return undefined

  return Math.min(lumenDotShapeCountBounds.max, Math.max(lumenDotShapeCountBounds.min, Math.round(parsed)))
}
