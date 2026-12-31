import { getReducedMotionPreference, hasReducedMotionScope, motionParent } from './motion-scope.js'

/** One reading of the intro clock, the section progress and the viewport. */
export interface DotScrollFrame {
  /** Linear load intro from 0 to 1. Always 1 under reduced motion. */
  intro: number
  /** Interpolated index of the `[data-dot-stop]` at the top of the viewport, clamped to the stops. */
  progress: number
  /** Whether the visitor or the page asks for reduced motion. */
  reduced: boolean
  /** Viewport width in CSS pixels. */
  width: number
  /** Viewport height in CSS pixels. */
  height: number
}

const stopSelector = '[data-dot-stop]'
const introMs = 1400
/** Longest time the rest of the intro takes once the reader scrolls or lands partway down. */
const finishMs = 240
/** Longest clock step per frame, so a stalled frame can't skip the intro. */
const maxStepMs = 100
const frameKeys = ['intro', 'progress', 'reduced', 'width', 'height'] as const

/** Interpolated index of `position` among ascending `offsets`, or 0 without offsets. */
const sectionProgress = (offsets: readonly number[], position: number): number => {
  const last = offsets.length - 1

  for (let index = last; index >= 0; index -= 1) {
    const start = offsets[index] ?? 0

    if (position < start) continue
    if (index === last) return last

    const span = (offsets[index + 1] ?? start) - start

    return span > 0 ? index + Math.min(1, (position - start) / span) : index + 1
  }

  return 0
}

const isElement = (value: unknown): value is HTMLElement =>
  typeof value === 'object' && value !== null && 'nodeType' in value && value.nodeType === 1 && 'style' in value

/**
 * Report a load intro and the reader's progress through the `[data-dot-stop]` sections inside
 * `root`, once per animation frame and only when a value changed. Stops are measured on resize and
 * layout changes, never on scroll. Nothing runs while the root is off screen or the tab is hidden.
 *
 * @returns A function that removes every listener and observer.
 */
export const bindDotScroll = (root: HTMLElement, update: (frame: DotScrollFrame) => void): (() => void) => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => undefined
  if (!isElement(root)) throw new TypeError('bindDotScroll needs an HTML element with [data-dot-stop] sections.')
  if (typeof update !== 'function') throw new TypeError('bindDotScroll needs an update function.')

  const abort = new AbortController()
  const { signal } = abort
  const query = getReducedMotionPreference(window)

  let offsets: number[] = []
  let stops: Element[] = []
  let dirty = true
  let visible = true
  let frame = 0
  let previous = 0
  let intro = 0
  let finishRate = 0
  let startScroll: number | undefined
  let last: DotScrollFrame | undefined

  const measure = (): void => {
    dirty = false

    const { scrollY } = window
    let floor = Number.NEGATIVE_INFINITY

    // A later stop never sits above an earlier one, so progress can't run backwards.
    offsets = stops.map(stop => {
      floor = Math.max(floor, stop.getBoundingClientRect().top + scrollY)

      return floor
    })
  }

  const finish = (): void => {
    if (finishRate || intro >= 1) return

    finishRate = Math.max(1 / introMs, (1 - intro) / finishMs)
  }

  const running = (): boolean => !signal.aborted && visible && !document.hidden

  const tick = (now: number): void => {
    frame = 0

    if (!running()) return
    if (dirty) measure()

    const { scrollY } = window
    const progress = sectionProgress(offsets, scrollY)
    const reduced = hasReducedMotionScope(root) || Boolean(query?.matches)

    if (startScroll === undefined) {
      startScroll = scrollY

      if (progress > 0) finish()
    }

    const elapsed = previous ? Math.min(maxStepMs, Math.max(0, now - previous)) : 0

    previous = now
    intro = reduced ? 1 : Math.min(1, intro + elapsed * (finishRate || 1 / introMs))

    // Safari batches scroll events during a swipe, so a moving frame asks for one more frame itself.
    const moved = last !== undefined && progress !== last.progress

    if (intro >= 1) previous = 0
    if (intro < 1 || (moved && !reduced)) frame = requestAnimationFrame(tick)

    const next: DotScrollFrame = { intro, progress, reduced, width: window.innerWidth, height: window.innerHeight }

    const seen = last

    if (seen && frameKeys.every(key => seen[key] === next[key])) return

    last = next
    update({ ...next })
  }

  const schedule = (): void => {
    if (!frame && running()) frame = requestAnimationFrame(tick)
  }

  const pause = (): void => {
    if (frame) cancelAnimationFrame(frame)

    frame = 0
    previous = 0
  }

  const invalidate = (): void => {
    dirty = true
    schedule()
  }

  const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(invalidate)

  const collectStops = (): void => {
    for (const stop of stops) resize?.unobserve(stop)

    stops = [...root.querySelectorAll(stopSelector)]

    for (const stop of stops) resize?.observe(stop)
  }

  const observeTree = (observer: MutationObserver): void => {
    observer.disconnect()

    // The root may move, so its motion path is read again after every change.
    for (let current = motionParent(root); current; current = motionParent(current))
      observer.observe(current, { attributeFilter: ['data-ui-motion'], attributes: true })

    observer.observe(root, {
      attributeFilter: ['data-dot-stop', 'data-ui-motion'],
      attributes: true,
      childList: true,
      subtree: true
    })
  }

  const mutations =
    typeof MutationObserver === 'undefined'
      ? undefined
      : new MutationObserver((records, observer) => {
          if (records.some(record => record.type === 'childList' || record.attributeName === 'data-dot-stop'))
            collectStops()

          observeTree(observer)
          invalidate()
        })

  const intersection =
    typeof IntersectionObserver === 'undefined'
      ? undefined
      : new IntersectionObserver(entries => {
          visible = entries.at(-1)?.isIntersecting ?? visible

          if (visible) invalidate()
          else pause()
        })

  const onScroll = (): void => {
    if (startScroll !== undefined && window.scrollY !== startScroll) finish()

    schedule()
  }

  const onVisibility = (): void => {
    if (document.hidden) pause()
    else invalidate()
  }

  collectStops()

  if (mutations) observeTree(mutations)

  resize?.observe(root)
  resize?.observe(document.documentElement)
  intersection?.observe(root)
  window.addEventListener('scroll', onScroll, { passive: true, signal })
  window.addEventListener('resize', invalidate, { passive: true, signal })
  document.addEventListener('visibilitychange', onVisibility, { signal })

  if (query && typeof query.addEventListener === 'function') query.addEventListener('change', schedule, { signal })

  schedule()

  return () => {
    if (signal.aborted) return

    abort.abort()
    pause()
    resize?.disconnect()
    mutations?.disconnect()
    intersection?.disconnect()
  }
}
