/** Horizontal directions follow the visual axis; vertical directions loop within a fixed block size. */
export type LumenMarqueeDirection = 'down' | 'left' | 'right' | 'up'

/** Gap presets map to the shared spacing scale. */
export type LumenMarqueeGap = 'lg' | 'md' | 'sm' | 'xl'

/** Speed presets set the seconds needed for one complete loop of the track. */
export type LumenMarqueeSpeed = 'fast' | 'normal' | 'slow'

export interface LumenMarqueeClassOptions {
  direction?: unknown
  fade?: boolean | undefined
  gap?: unknown
  pauseOnHover?: boolean | undefined
}

/** Seconds per complete loop for each speed preset. */
export const lumenMarqueeSpeedSeconds = {
  fast: 20,
  normal: 36,
  slow: 60
} as const satisfies Record<LumenMarqueeSpeed, number>

/** Explicit durations are clamped so a loop is neither a flash nor effectively frozen. */
export const lumenMarqueeDurationBounds = { max: 600, min: 2 } as const

export const normalizeLumenMarqueeDirection = (value: unknown): LumenMarqueeDirection => (
  value === 'right' || value === 'up' || value === 'down' ? value : 'left'
)

export const normalizeLumenMarqueeGap = (value: unknown): LumenMarqueeGap => (
  value === 'sm' || value === 'lg' || value === 'xl' ? value : 'md'
)

export const normalizeLumenMarqueeSpeed = (value: unknown): LumenMarqueeSpeed => (
  value === 'fast' || value === 'slow' ? value : 'normal'
)

const durationNumber = (value: unknown): number => {
  if (typeof value === 'number') return value

  if (typeof value === 'string' && value.trim() !== '') return Number(value)

  return Number.NaN
}

/**
 * Resolves the seconds for one complete loop. A finite positive `duration` wins over the `speed`
 * preset and is clamped to {@link lumenMarqueeDurationBounds}; otherwise the preset applies.
 */
export const resolveLumenMarqueeDuration = (speed: unknown, duration?: unknown): number => {
  const seconds = durationNumber(duration)

  if (Number.isFinite(seconds) && seconds > 0) {
    return Math.min(lumenMarqueeDurationBounds.max, Math.max(lumenMarqueeDurationBounds.min, seconds))
  }

  return lumenMarqueeSpeedSeconds[normalizeLumenMarqueeSpeed(speed)]
}

/** CSS custom-property value for `--ui-marquee-duration`. */
export const formatLumenMarqueeDuration = (speed: unknown, duration?: unknown): string => `${resolveLumenMarqueeDuration(speed, duration)}s`

/** Modifier classes shared by every web adapter; `ui-marquee` is the root class. */
export const lumenMarqueeClassNames = ({
  direction, fade = false, gap, pauseOnHover = true
}: LumenMarqueeClassOptions = {}): string[] => {
  const resolvedDirection = normalizeLumenMarqueeDirection(direction)
  const axis = resolvedDirection === 'up' || resolvedDirection === 'down' ? 'vertical' : 'horizontal'

  return [
    'ui-marquee',
    `ui-marquee--${resolvedDirection}`,
    `ui-marquee--${axis}`,
    `ui-marquee--gap-${normalizeLumenMarqueeGap(gap)}`,
    ...(fade ? ['ui-marquee--fade'] : []),
    ...(pauseOnHover ? ['ui-marquee--pause-on-hover'] : [])
  ]
}
