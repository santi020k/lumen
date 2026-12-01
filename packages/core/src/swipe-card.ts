/** Logical swipe outcome. `start` follows the reading direction: left in LTR, right in RTL. */
export type LumenSwipeCardDirection = 'end' | 'start'

/** Semantic tone of a swipe action's button and cue. */
export type LumenSwipeCardTone = 'brand' | 'danger' | 'neutral' | 'success' | 'warning'

export interface LumenSwipeCardAction {
  /** Text read after the action commits. Defaults to `label`. */
  announcement?: string
  /** Visible button label and cue text, for example `Skip` or `Save`. */
  label: string
  tone?: LumenSwipeCardTone
}

export const lumenSwipeCardDirections = ['start', 'end'] as const satisfies readonly LumenSwipeCardDirection[]

export const lumenSwipeCardTones = [
  'brand',
  'danger',
  'neutral',
  'success',
  'warning'
] as const satisfies readonly LumenSwipeCardTone[]

/** Share of the card width a drag must travel to commit. */
export const lumenSwipeCardDistanceRatio = 0.35

/** Smallest commit distance in pixels, so narrow cards still need a deliberate drag. */
export const lumenSwipeCardMinDistance = 48

/** Release speed in pixels per millisecond that commits a shorter flick. */
export const lumenSwipeCardVelocityThreshold = 0.5

/** Travel a flick needs before its velocity counts, in pixels. */
export const lumenSwipeCardFlickDistance = 24

/** Travel in pixels before a drag is locked to the horizontal or vertical axis. */
export const lumenSwipeCardAxisSlop = 8

export const isLumenSwipeCardDirection = (value: unknown): value is LumenSwipeCardDirection => (
  value === 'start' || value === 'end'
)

export const isLumenSwipeCardTone = (value: unknown): value is LumenSwipeCardTone => (
  typeof value === 'string' && (lumenSwipeCardTones as readonly string[]).includes(value)
)

/** Default tones: a quiet start (skip) and a branded end (save). */
export const resolveLumenSwipeCardTone = (
  direction: LumenSwipeCardDirection,
  tone: unknown
): LumenSwipeCardTone => {
  if (isLumenSwipeCardTone(tone)) return tone

  return direction === 'start' ? 'neutral' : 'brand'
}

const finite = (value: number): number => (Number.isFinite(value) ? value : 0)

/** Distance in pixels a drag must travel on a card of `width` to commit. */
export const getLumenSwipeCardCommitDistance = (
  width: number,
  ratio: number = lumenSwipeCardDistanceRatio
): number => Math.max(Math.max(finite(width), 0) * finite(ratio), lumenSwipeCardMinDistance)

/** Logical direction of a physical horizontal movement. Zero has no direction. */
export const resolveLumenSwipeCardDirection = (
  deltaX: number,
  rtl = false
): LumenSwipeCardDirection | undefined => {
  const delta = finite(deltaX)

  if (delta === 0) return undefined

  const towardLeft = delta < 0

  return towardLeft !== rtl ? 'start' : 'end'
}

/** Physical sign (-1 left, 1 right) a card travels when it leaves toward `direction`. */
export const getLumenSwipeCardPhysicalSign = (direction: LumenSwipeCardDirection, rtl = false): -1 | 1 => {
  const towardLeft = (direction === 'start') !== rtl

  return towardLeft ? -1 : 1
}

/** Maps ArrowLeft and ArrowRight to the logical action on that side of the card. */
export const resolveLumenSwipeCardKeyDirection = (
  key: string,
  rtl = false
): LumenSwipeCardDirection | undefined => {
  if (key === 'ArrowLeft') return rtl ? 'end' : 'start'

  if (key === 'ArrowRight') return rtl ? 'start' : 'end'

  return undefined
}

/**
 * Locks a drag to one axis once it travels past the slop. Vertical drags are left to the page so a
 * card never hijacks scrolling; ties resolve to vertical for the same reason.
 */
export const resolveLumenSwipeCardAxis = (
  deltaX: number,
  deltaY: number,
  slop: number = lumenSwipeCardAxisSlop
): 'horizontal' | 'vertical' | undefined => {
  const x = Math.abs(finite(deltaX))
  const y = Math.abs(finite(deltaY))

  if (Math.max(x, y) < slop) return undefined

  return x > y ? 'horizontal' : 'vertical'
}

export interface LumenSwipeCardReleaseInput {
  /** Horizontal travel in pixels since the drag started; negative is left. */
  deltaX: number
  distanceRatio?: number
  rtl?: boolean
  /** Horizontal release velocity in pixels per millisecond; negative is left. */
  velocityX?: number
  velocityThreshold?: number
  width: number
}

/**
 * Decides whether a released drag commits. It commits past the distance threshold, or on a flick
 * moving the same way as the drag. Anything else springs back and returns `undefined`.
 */
export const resolveLumenSwipeCardRelease = ({
  deltaX,
  distanceRatio = lumenSwipeCardDistanceRatio,
  rtl = false,
  velocityThreshold = lumenSwipeCardVelocityThreshold,
  velocityX = 0,
  width
}: LumenSwipeCardReleaseInput): LumenSwipeCardDirection | undefined => {
  const delta = finite(deltaX)
  const velocity = finite(velocityX)
  const direction = resolveLumenSwipeCardDirection(delta, rtl)

  if (direction === undefined) return undefined

  if (Math.abs(delta) >= getLumenSwipeCardCommitDistance(width, distanceRatio)) return direction

  const flick = Math.abs(delta) >= lumenSwipeCardFlickDistance &&
    Math.sign(velocity) === Math.sign(delta) &&
    Math.abs(velocity) >= Math.max(finite(velocityThreshold), 0)

  return flick ? direction : undefined
}

/** Signed drag progress from -1 (fully left) to 1 (fully right), relative to the commit distance. */
export const getLumenSwipeCardProgress = (
  deltaX: number,
  width: number,
  distanceRatio: number = lumenSwipeCardDistanceRatio
): number => {
  const progress = finite(deltaX) / getLumenSwipeCardCommitDistance(width, distanceRatio)

  return Math.min(Math.max(progress, -1), 1)
}

/** Opacity of each cue overlay: the cue on the side the card moves toward fades in with progress. */
export const getLumenSwipeCardCueOpacity = (
  deltaX: number,
  width: number,
  rtl = false,
  distanceRatio: number = lumenSwipeCardDistanceRatio
): Readonly<Record<LumenSwipeCardDirection, number>> => {
  const progress = getLumenSwipeCardProgress(deltaX, width, distanceRatio)
  const direction = resolveLumenSwipeCardDirection(progress, rtl)
  const amount = Math.abs(progress)

  return {
    end: direction === 'end' ? amount : 0,
    start: direction === 'start' ? amount : 0
  }
}

/** Visual tilt in degrees while dragging, capped so content stays legible. */
export const getLumenSwipeCardRotation = (deltaX: number, width: number, maxDegrees = 8): number => (
  getLumenSwipeCardProgress(deltaX, width) * maxDegrees
)

interface VelocitySample {
  time: number
  x: number
}

/** Tracks recent pointer samples to estimate release velocity in pixels per millisecond. */
export const createLumenSwipeCardVelocityTracker = (windowMs = 100) => {
  let samples: VelocitySample[] = []

  return {
    add: (x: number, time: number): void => {
      if (!Number.isFinite(x) || !Number.isFinite(time)) return

      samples.push({ time, x })

      const cutoff = time - windowMs
      const firstRecent = samples.findIndex(sample => sample.time >= cutoff)

      // Keep one sample older than the window so a slow, steady drag still has a baseline.
      if (firstRecent > 1) samples = samples.slice(firstRecent - 1)
    },
    reset: (): void => {
      samples = []
    },
    velocity: (): number => {
      const first = samples.at(0)
      const last = samples.at(-1)

      if (!first || !last || last.time <= first.time) return 0

      return (last.x - first.x) / (last.time - first.time)
    }
  }
}
