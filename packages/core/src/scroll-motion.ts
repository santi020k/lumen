/**
 * Prop normalization for the CSS-only scroll-linked components, Parallax and ViewProgress,
 * shared by the Astro, React, and Web Component adapters. The motion itself is a CSS
 * scroll-driven animation, so these helpers only clamp untrusted input into safe values.
 */

export const lumenViewProgressRanges = ['cover', 'contain', 'entry', 'exit'] as const

export type LumenViewProgressRange = (typeof lumenViewProgressRanges)[number]

export const lumenParallaxDefaultFrom = -6
export const lumenParallaxDefaultTo = 6
/** Offsets are percentages of each moving child's own height. */
export const lumenParallaxMaxOffset = 50
export const lumenParallaxMaxZoom = 1.5

export interface LumenParallaxOptions {
  from?: unknown
  to?: unknown
  zoom?: unknown
}

export interface LumenParallaxModel {
  from: number
  to: number
  zoom: number
}

const readNumber = (value: unknown): number | undefined => {
  const parsed = typeof value === 'string' && value.trim() !== '' ? Number(value) : value

  return typeof parsed === 'number' && Number.isFinite(parsed) ? parsed : undefined
}

const clamp = (value: number, minimum: number, maximum: number): number => Math.min(maximum, Math.max(minimum, value))
/** Keeps two decimals so inline styles stay short and deterministic across adapters. */
const round = (value: number): number => Math.round(value * 100) / 100

export const normalizeLumenParallaxOffset = (value: unknown, fallback: number): number => {
  const parsed = readNumber(value)

  return parsed === undefined ? fallback : round(clamp(parsed, -lumenParallaxMaxOffset, lumenParallaxMaxOffset))
}

export const normalizeLumenParallaxZoom = (value: unknown): number => {
  const parsed = readNumber(value)

  return parsed === undefined ? 1 : round(clamp(parsed, 1, lumenParallaxMaxZoom))
}

export const resolveLumenParallax = (options: LumenParallaxOptions = {}): LumenParallaxModel => ({
  from: normalizeLumenParallaxOffset(options.from, lumenParallaxDefaultFrom),
  to: normalizeLumenParallaxOffset(options.to, lumenParallaxDefaultTo),
  zoom: normalizeLumenParallaxZoom(options.zoom)
})

/**
 * Custom properties the adapters set on the Parallax root. Zoom is omitted at 1 so resting
 * children keep `scale: none` and do not become stacking contexts or containing blocks.
 */
export const lumenParallaxStyleProperties = (model: LumenParallaxModel): Record<`--ui-parallax-${string}`, string> => ({
  '--ui-parallax-from': `${model.from}%`,
  '--ui-parallax-to': `${model.to}%`,
  ...(model.zoom === 1 ? {} : { '--ui-parallax-zoom': String(model.zoom) })
})

export const normalizeLumenViewProgressRange = (value: unknown): LumenViewProgressRange =>
  lumenViewProgressRanges.find(range => range === value) ?? 'cover'
