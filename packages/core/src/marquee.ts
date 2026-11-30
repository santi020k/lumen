/** Inline directions drift along the text axis; vertical directions loop within a fixed block size. */
export type LumenMarqueeDirection = 'start' | 'end' | 'up' | 'down'

/** Gap presets map to the shared spacing scale; omit the gap to keep the responsive default. */
export type LumenMarqueeGap = 'sm' | 'md' | 'lg' | 'xl'

/** Explicit durations are clamped so a loop is neither a flash nor effectively frozen. */
export const lumenMarqueeDurationBounds = { max: 600, min: 2 } as const

export const normalizeLumenMarqueeDirection = (value: unknown): LumenMarqueeDirection => (
  value === 'end' || value === 'up' || value === 'down' ? value : 'start'
)

export const normalizeLumenMarqueeGap = (value: unknown): LumenMarqueeGap | undefined => (
  value === 'sm' || value === 'md' || value === 'lg' || value === 'xl' ? value : undefined
)

const durationNumber = (value: unknown): number => {
  if (typeof value === 'number') return value

  if (typeof value === 'string' && value.trim() !== '') return Number(value)

  return Number.NaN
}

/**
 * Returns the `--ui-marquee-duration` value for an explicit loop duration in seconds, clamped to
 * {@link lumenMarqueeDurationBounds}, or `undefined` when the value is not a finite positive number
 * so the `speed` preset applies.
 */
export const resolveLumenMarqueeDuration = (value: unknown): `${number}s` | undefined => {
  const seconds = durationNumber(value)

  if (!Number.isFinite(seconds) || seconds <= 0) return undefined

  return `${Math.min(lumenMarqueeDurationBounds.max, Math.max(lumenMarqueeDurationBounds.min, seconds))}s`
}
