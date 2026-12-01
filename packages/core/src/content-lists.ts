export const lumenStepsLayouts = ['list', 'rail'] as const

export type LumenStepsLayout = (typeof lumenStepsLayouts)[number]

export const lumenFeatureGridColumns = [2, 3, 4] as const

export type LumenFeatureGridColumns = (typeof lumenFeatureGridColumns)[number]

export const lumenFeatureGridVariants = ['plain', 'card'] as const

export type LumenFeatureGridVariant = (typeof lumenFeatureGridVariants)[number]

/** Largest absolute `start` accepted; larger values fall back to 1 so markers stay readable. */
const maxStepsStart = 1_000_000

const toFiniteNumber = (value: unknown): number | undefined => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined

  if (typeof value !== 'string') return undefined

  const trimmed = value.trim()

  if (trimmed.length === 0 || trimmed.length > 16) return undefined

  const parsed = Number(trimmed)

  return Number.isFinite(parsed) ? parsed : undefined
}

/**
 * Resolves the first number shown by Steps. Accepts integers and numeric
 * strings from markup, rounds fractions down, and falls back to 1 for
 * anything else, including values beyond one million in either direction.
 */
export const resolveLumenStepsStart = (value: unknown): number => {
  const parsed = toFiniteNumber(value)

  if (parsed === undefined) return 1

  const start = Math.floor(parsed)

  return Math.abs(start) > maxStepsStart ? 1 : start
}

/**
 * CSS counter offset for a Steps list, or undefined when the list starts at 1.
 * Adapters write it to `--ui-steps-offset` so numbering works without JavaScript.
 */
export const resolveLumenStepsCounterOffset = (value: unknown): number | undefined => {
  const start = resolveLumenStepsStart(value)

  return start === 1 ? undefined : start - 1
}

export const resolveLumenStepsLayout = (value: unknown): LumenStepsLayout =>
  lumenStepsLayouts.find(layout => layout === value) ?? 'list'

/**
 * Hides a Steps marker from assistive technology unless it carries its own
 * meaning. The list already announces each position, so the automatic number
 * and decorative markers would be read twice.
 */
export const isLumenStepsMarkerHidden = (options: { announceMarker?: boolean; hasMarker: boolean }): boolean =>
  !(options.hasMarker && options.announceMarker === true)

/** Resolves the maximum FeatureGrid column count. Out-of-range numbers clamp to 2-4; other values use 3. */
export const resolveLumenFeatureGridColumns = (value: unknown): LumenFeatureGridColumns => {
  const parsed = toFiniteNumber(value)

  if (parsed === undefined) return 3

  const clamped = Math.min(4, Math.max(2, Math.floor(parsed)))

  return lumenFeatureGridColumns.find(columns => columns === clamped) ?? 3
}

export const resolveLumenFeatureGridVariant = (value: unknown): LumenFeatureGridVariant =>
  lumenFeatureGridVariants.find(variant => variant === value) ?? 'plain'
