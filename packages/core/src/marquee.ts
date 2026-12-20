import { hasReducedMotionScope } from './motion-scope.js'

/** Inline directions drift along the text axis; vertical directions loop within a fixed block size. */
export type LumenMarqueeDirection = 'start' | 'end' | 'up' | 'down'

/** Gap presets map to the shared spacing scale; omit the gap to keep the responsive default. */
export type LumenMarqueeGap = 'sm' | 'md' | 'lg' | 'xl'

/** Explicit durations are clamped so a loop is neither a flash nor effectively frozen. */
export const lumenMarqueeDurationBounds = { max: 600, min: 2 } as const

export const normalizeLumenMarqueeDirection = (value: unknown): LumenMarqueeDirection =>
  value === 'end' || value === 'up' || value === 'down' ? value : 'start'

export const normalizeLumenMarqueeGap = (value: unknown): LumenMarqueeGap | undefined =>
  value === 'sm' || value === 'md' || value === 'lg' || value === 'xl' ? value : undefined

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

/**
 * Scroll-linked speed for a running Marquee: `boost` speeds the loop up with page scroll speed and
 * eases it back; `follow` also reverses the loop while the page scrolls up. `none` leaves the CSS
 * loop alone.
 */
export type LumenMarqueeVelocity = 'boost' | 'follow' | 'none'

/** Page scroll speed in pixels per second that adds one extra loop speed. */
export const lumenMarqueeVelocityScale = 220

/** The boost adds at most this many extra loop speeds. */
export const lumenMarqueeVelocityMaxBoost = 6

export const normalizeLumenMarqueeVelocity = (value: unknown): LumenMarqueeVelocity =>
  value === 'boost' || value === 'follow' ? value : 'none'

/** Loop speed multiplier for a scroll velocity in pixels per second, before direction. */
export const resolveLumenMarqueeBoost = (velocity: number): number =>
  Number.isFinite(velocity)
    ? 1 + Math.min(Math.abs(velocity) / lumenMarqueeVelocityScale, lumenMarqueeVelocityMaxBoost)
    : 1

/**
 * Moves the playback rate toward its target over `elapsed` milliseconds: a speed-up arrives in about
 * a quarter second and a slow-down settles over about a second, as the loop catches the scroll.
 */
export const easeLumenMarqueeRate = (current: number, target: number, elapsed: number): number => {
  const rising = Math.abs(target) > Math.abs(current)
  const settle = rising ? 80 : 360
  const step = 1 - Math.exp(-Math.max(0, elapsed) / settle)

  return current + (target - current) * step
}

/**
 * Reversed playback would stop at the loop start, so keep a million whole loops of headroom (weeks
 * even at the shortest two-second loop). An even number of whole loops leaves the band exactly
 * where it was, also for alternating directions.
 */
const keepReverseLooping = (animation: Animation): void => {
  const duration = animation.effect?.getComputedTiming().duration
  const current = animation.currentTime

  if (typeof duration !== 'number' || duration <= 0 || typeof current !== 'number') return

  if (current < duration * 1000) animation.currentTime = current + duration * 1_000_000
}

/** The loop itself: inline bands animate the track and vertical bands animate each item set. */
const isLumenMarqueeLoop = (animation: Animation): boolean =>
  'animationName' in animation &&
  typeof animation.animationName === 'string' &&
  animation.animationName.startsWith('ui-marquee-scroll')

const marqueeLoops = (root: HTMLElement): Animation[] => {
  const track = root.querySelector<HTMLElement>('.ui-marquee__track')

  if (!track || typeof track.getAnimations !== 'function') return []

  return track.getAnimations({ subtree: true }).filter(isLumenMarqueeLoop)
}

/** System or local reduced motion; guarded because some runtimes have no matchMedia. */
const isLumenMarqueeMotionReduced = (root: HTMLElement, view: Window): boolean =>
  hasReducedMotionScope(root) ||
  (typeof view.matchMedia === 'function' && view.matchMedia('(prefers-reduced-motion: reduce)').matches)

const applyLumenMarqueeRate = (root: HTMLElement, rate: number): void => {
  for (const animation of marqueeLoops(root)) {
    if (rate < 0) keepReverseLooping(animation)

    // updatePlaybackRate keeps compositor-run loops in sync instead of jumping.
    if (typeof animation.updatePlaybackRate === 'function') animation.updatePlaybackRate(rate)
    else animation.playbackRate = rate
  }
}

interface LumenMarqueeVelocityState {
  direction: number
  lastTime: number
  lastY: number
  peakUntil: number
  previousFrame: number | undefined
  rate: number
  target: number
  visible: boolean
}

/**
 * Binds `velocity` on a Marquee root. Window scroll speed sets the loop animation's playback rate,
 * so the CSS loop keeps its pause control, hover pause, and reduced-motion behavior: a paused
 * loop does not move, and with reduced motion nothing runs. It reacts only while the band is on
 * screen, catches up when it scrolls back into view, and restores normal speed on cleanup. Inner
 * scroll containers do not drive it.
 */
export const bindLumenMarqueeVelocity = (root: HTMLElement, mode: LumenMarqueeVelocity): (() => void) => {
  const view = root.ownerDocument.defaultView

  if (mode === 'none' || !view) return () => undefined

  const state: LumenMarqueeVelocityState = {
    direction: 1,
    lastTime: view.performance.now(),
    lastY: view.scrollY,
    peakUntil: 0,
    previousFrame: undefined,
    rate: 1,
    target: 1,
    visible: true
  }

  let frame: number | undefined

  const tick = (now: number): void => {
    frame = undefined

    const elapsed = state.previousFrame === undefined ? 16 : now - state.previousFrame
    const goal = state.direction * (now < state.peakUntil ? state.target : 1)

    state.previousFrame = now

    state.rate = easeLumenMarqueeRate(state.rate, goal, elapsed)

    const settled = now >= state.peakUntil && Math.abs(state.rate - goal) < 0.01

    if (settled) state.rate = goal

    applyLumenMarqueeRate(root, state.rate)

    if (settled) state.previousFrame = undefined
    else frame = view.requestAnimationFrame(tick)
  }

  const schedule = (): void => {
    frame ??= view.requestAnimationFrame(tick)
  }

  const onScroll = (): void => {
    if (isLumenMarqueeMotionReduced(root, view)) return

    const now = view.performance.now()
    const y = view.scrollY
    const velocity = ((y - state.lastY) / Math.max(1, now - state.lastTime)) * 1000

    if (mode === 'follow' && y !== state.lastY) state.direction = y > state.lastY ? 1 : -1

    state.lastY = y

    state.lastTime = now

    if (!state.visible) return

    state.target = resolveLumenMarqueeBoost(velocity)

    state.peakUntil = now + 250

    schedule()
  }

  const observer =
    typeof view.IntersectionObserver === 'function'
      ? new view.IntersectionObserver(entries => {
          const entry = entries.at(-1)

          if (!entry) return

          state.visible = entry.isIntersecting

          // A band that arrives after the last scroll event still takes the current direction.
          if (state.visible && !isLumenMarqueeMotionReduced(root, view)) schedule()
        })
      : undefined

  observer?.observe(root)

  view.addEventListener('scroll', onScroll, { passive: true })

  return () => {
    view.removeEventListener('scroll', onScroll)

    observer?.disconnect()

    if (frame !== undefined) view.cancelAnimationFrame(frame)

    applyLumenMarqueeRate(root, 1)
  }
}
