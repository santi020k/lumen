export type LumenRouteProgressState = 'complete' | 'idle' | 'loading' | 'pending'

export const lumenRouteProgressDefaults = {
  /** Milliseconds the full bar stays visible after `done()` before it fades out. */
  completeDuration: 250,
  /** Milliseconds to wait before showing the bar, so fast page loads never flash it. */
  delay: 150,
  label: 'Loading page',
  trickleInterval: 200
} as const

/** Value the bar starts from once it becomes visible. */
export const lumenRouteProgressStartValue = 0.08

/** The bar never reaches the end on its own; only `done()` completes it. */
export const lumenRouteProgressMaxValue = 0.994

/** The next trickle value: fast at first, slowing as it nears the end, and never past the cap. */
export const nextLumenRouteProgressValue = (value: number): number => {
  if (!Number.isFinite(value) || value < lumenRouteProgressStartValue) return lumenRouteProgressStartValue

  let step = 0.005

  if (value < 0.2) step = 0.1
  else if (value < 0.5) step = 0.04
  else if (value < 0.8) step = 0.02

  return Math.min(lumenRouteProgressMaxValue, value + step)
}

export interface LumenRouteProgressStartOptions {
  /** Skip the show delay, for a navigation that is already known to be slow. */
  immediate?: boolean
}

export interface LumenRouteProgressControllerOptions {
  /** Milliseconds before the bar shows. Defaults to 150. */
  delay?: number
  /** Accessible name while the bar is visible. Defaults to the root `data-label`, then "Loading page". */
  label?: string
  /** Override the reduced-motion preference. Defaults to `prefers-reduced-motion: reduce`. */
  reducedMotion?: boolean | (() => boolean)
}

export interface LumenRouteProgressController {
  /** Complete the bar, or cancel it silently when it has not shown yet. */
  done: () => void
  /** Clear every timer and return the root to its idle, hidden state. */
  destroy: () => void
  /** Begin a navigation. The bar shows after the delay and trickles until `done()`. */
  start: (options?: LumenRouteProgressStartOptions) => void
  readonly state: LumenRouteProgressState
}

const valueProperty = '--ui-route-progress-value'

const normalizeDelay = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback

/** Parses a delay attribute; anything that is not a finite, nonnegative number falls back to the default. */
export const resolveLumenRouteProgressDelay = (value: unknown): number => {
  const number = typeof value === 'string' && value.trim() ? Number(value) : value

  return normalizeDelay(number, lumenRouteProgressDefaults.delay)
}

const prefersReducedMotion = (root: HTMLElement): boolean => {
  const view = root.ownerDocument.defaultView

  return (
    view !== null &&
    typeof view.matchMedia === 'function' &&
    view.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/**
 * Drives a thin top loading bar for page transitions. While idle or waiting out the show delay the
 * root is hidden from assistive technology; once visible it is a named, indeterminate progressbar.
 * The value is written to `--ui-route-progress-value` (0 to 1) and the phase to `data-state`.
 */
export const createLumenRouteProgressController = (
  root: HTMLElement,
  options: LumenRouteProgressControllerOptions = {}
): LumenRouteProgressController => {
  const view = root.ownerDocument.defaultView ?? globalThis
  const delay = normalizeDelay(options.delay, lumenRouteProgressDefaults.delay)
  let state: LumenRouteProgressState = 'idle'
  let value = 0
  let showTimer: ReturnType<typeof setTimeout> | undefined
  let trickleTimer: ReturnType<typeof setInterval> | undefined
  let completeTimer: ReturnType<typeof setTimeout> | undefined

  const reduced = (): boolean => {
    const preference = options.reducedMotion

    if (typeof preference === 'function') return preference()

    return preference ?? prefersReducedMotion(root)
  }

  const label = (): string => options.label?.trim() || root.dataset.label?.trim() || lumenRouteProgressDefaults.label

  const clearTimers = (): void => {
    if (showTimer !== undefined) view.clearTimeout(showTimer)

    if (trickleTimer !== undefined) view.clearInterval(trickleTimer)

    if (completeTimer !== undefined) view.clearTimeout(completeTimer)

    showTimer = undefined

    trickleTimer = undefined

    completeTimer = undefined
  }

  const paint = (): void => {
    const visible = state === 'loading' || state === 'complete'

    root.dataset.state = state

    root.style.setProperty(valueProperty, String(value))

    if (visible) {
      root.removeAttribute('aria-hidden')

      root.setAttribute('role', 'progressbar')

      root.setAttribute('aria-label', label())

      root.setAttribute('aria-valuemin', '0')

      root.setAttribute('aria-valuemax', '100')
    } else {
      root.setAttribute('aria-hidden', 'true')

      for (const name of ['role', 'aria-label', 'aria-valuemin', 'aria-valuemax']) root.removeAttribute(name)
    }

    if (state === 'loading') root.setAttribute('aria-busy', 'true')
    else root.removeAttribute('aria-busy')
  }

  const reset = (): void => {
    clearTimers()

    state = 'idle'

    value = 0

    paint()
  }

  const show = (): void => {
    showTimer = undefined

    state = 'loading'

    value = lumenRouteProgressStartValue

    paint()

    if (reduced()) return

    trickleTimer = view.setInterval(() => {
      value = nextLumenRouteProgressValue(value)

      paint()
    }, lumenRouteProgressDefaults.trickleInterval)
  }

  paint()

  return {
    done: () => {
      if (state === 'idle' || state === 'complete') return

      if (state === 'pending') {
        reset()

        return
      }

      clearTimers()

      state = 'complete'

      value = 1

      paint()

      const duration = reduced() ? 0 : lumenRouteProgressDefaults.completeDuration

      completeTimer = view.setTimeout(reset, duration)
    },
    destroy: reset,
    start: (startOptions = {}) => {
      if (state === 'loading' || (state === 'pending' && !startOptions.immediate)) return

      clearTimers()

      if (startOptions.immediate || delay === 0) {
        show()

        return
      }

      state = 'pending'

      value = 0

      paint()

      showTimer = view.setTimeout(show, delay)
    },
    get state() {
      return state
    }
  }
}
