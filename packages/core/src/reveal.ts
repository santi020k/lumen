import { getReducedMotionPreference, hasReducedMotionScope, watchReducedMotion } from './motion-scope.js'
import { trackLumenPointerInput } from './pointer-input.js'
import { acquireLumenRevealCatchUp, type LumenRevealCatchUp } from './reveal-catch-up.js'

/** Entrance styles shared by ScrollReveal and RevealGroup across web adapters. */
export type LumenRevealAnimation = 'fade' | 'slide-up' | 'scale' | 'curtain' | 'rule'

/** Travel for slide-up reveals; md keeps the original 1.5rem offset. */
export type LumenRevealDistance = 'sm' | 'md' | 'lg'

export interface LumenRevealOptions {
  once?: boolean
  threshold?: number
}

export const normalizeLumenRevealThreshold = (value: number | undefined): number =>
  value === undefined || !Number.isFinite(value) ? 0.15 : Math.min(1, Math.max(0, value))

/**
 * How a reveal reaches its threshold: by the share of the element a clipped container can expose,
 * by the share of the viewport a tall element's visible part can fill, or not at all.
 */
type RevealReach =
  | { readonly by: 'element' }
  | {
      readonly by: 'viewport'
      /** Share of the whole element in view once its visible part fills the viewport share. */
      readonly ratio: number
    }
  | { readonly by: 'none' }

/** Reading bounds inside a skipped content-visibility subtree forces its layout. */
const isInSkippedContent = (root: HTMLElement): boolean =>
  typeof root.checkVisibility === 'function' && !root.checkVisibility({ contentVisibilityAuto: true })

/**
 * How a reveal can reach its threshold, or `undefined` while its bounds can't be read yet (an empty
 * box or a skipped content-visibility subtree), so the check runs again once the observers report
 * rendered geometry.
 */
const readRevealReach = (root: HTMLElement, view: Window, threshold: number): RevealReach | undefined => {
  if (isInSkippedContent(root)) return undefined

  const rectangle = root.getBoundingClientRect()

  if (rectangle.width <= 0 || rectangle.height <= 0) return undefined

  let width = view.innerWidth
  let height = view.innerHeight

  for (let parent = root.parentElement; parent; parent = parent.parentElement) {
    const style = view.getComputedStyle(parent)

    if (['auto', 'scroll', 'hidden', 'clip'].includes(style.overflowX)) width = Math.min(width, parent.clientWidth)

    if (['auto', 'scroll', 'hidden', 'clip'].includes(style.overflowY)) height = Math.min(height, parent.clientHeight)
  }

  const visibleWidth = Math.min(width, rectangle.width)
  const visibleHeight = Math.min(height, rectangle.height)
  const area = rectangle.width * rectangle.height

  if ((visibleWidth * visibleHeight) / area + Number.EPSILON >= threshold) return { by: 'element' }

  const share = view.innerHeight * threshold

  if (visibleHeight + Number.EPSILON < share) return { by: 'none' }

  // One pixel past the share keeps layout rounding from reporting a step just short of it.
  return { by: 'viewport', ratio: (Math.min(share + 1, visibleHeight) * visibleWidth) / area }
}

/**
 * Ratios the observer reports at: every hundredth below the threshold, so a tall element is
 * checked again as its visible part grows, the threshold itself, and, for an element too tall for
 * a hundredth to land where its visible part fills the viewport share, that ratio too.
 */
const revealRatios = (threshold: number, viewportRatio: number | undefined): number[] => {
  const ratios = new Set([0, threshold])

  for (let hundredth = 1; hundredth < threshold * 100; hundredth += 1) ratios.add(hundredth / 100)

  if (viewportRatio !== undefined) ratios.add(viewportRatio)

  return [...ratios].sort((left, right) => left - right)
}

/**
 * Visible enough: the requested share of the element, or, for an element taller than the
 * viewport, a visible part that fills that share of the viewport. Rows already on screen in a
 * long list no longer wait for a fraction of the whole list.
 */
const isRevealing = (entry: IntersectionObserverEntry, threshold: number): boolean => {
  if (!entry.isIntersecting) return false

  if (entry.intersectionRatio >= threshold) return true

  const viewport = entry.rootBounds?.height ?? 0

  return viewport > 0 && entry.intersectionRect.height >= viewport * threshold
}

const shouldShowImmediately = (root: HTMLElement, media: MediaQueryList | null): boolean => {
  if (media?.matches === true || root.contains(root.ownerDocument.activeElement)) return true

  // A visible group's controls were already usable before enhancement. Do not move those
  // targets away from a pointer when the lazy runtime finally binds; below-fold groups still enter.
  if (!root.matches('[data-ui-reveal-group], .ui-reveal-group')) return false

  const view = root.ownerDocument.defaultView

  // Skipped content is offscreen, so the group still enters, without forcing its layout here.
  if (!view || isInSkippedContent(root)) return false

  const bounds = root.getBoundingClientRect()

  return (
    bounds.width > 0 &&
    bounds.height > 0 &&
    bounds.bottom > 0 &&
    bounds.right > 0 &&
    bounds.top < view.innerHeight &&
    bounds.left < view.innerWidth
  )
}

const observeRevealGeometry = (
  root: HTMLElement,
  view: NonNullable<Document['defaultView']>,
  onResize: () => void
): ResizeObserver | undefined => {
  if (typeof view.ResizeObserver !== 'function') return undefined

  const observer = new view.ResizeObserver(onResize)

  for (let target: HTMLElement | null = root; target; target = target.parentElement) observer.observe(target)

  return observer
}

/**
 * Decorative enhancement must never strand content behind an unreachable threshold or focus.
 * Keyboard focus finishes the entrance at once. A pointer press keeps it running instead, so the
 * pressed target is not moved between the press and the release and the click lands.
 */
export const createLumenRevealController = (
  root: HTMLElement,
  options: LumenRevealOptions = {}
): { destroy: () => void } => {
  const view = root.ownerDocument.defaultView
  const media =
    view && typeof view.matchMedia === 'function' ? view.matchMedia('(prefers-reduced-motion: reduce)') : null
  const threshold = normalizeLumenRevealThreshold(options.threshold)
  const once = options.once !== false
  const pointerInput = trackLumenPointerInput(root.ownerDocument)
  const observers: { intersection?: IntersectionObserver; resize?: ResizeObserver | undefined } = {}
  let finished = false
  let catchUp: LumenRevealCatchUp | undefined
  let cancelHold: (() => void) | undefined

  const stopObserving = (): void => {
    observers.intersection?.disconnect()

    observers.resize?.disconnect()
  }

  const releaseCatchUp = (): void => {
    cancelHold?.()

    cancelHold = undefined

    catchUp?.release()

    catchUp = undefined
  }

  // A pressed target must stay where the press landed, so catch-up leaves its entrance running.
  const isPressed = (): boolean =>
    (pointerInput() && root.contains(root.ownerDocument.activeElement)) || root.matches(':active')

  const showWithoutAnimation = (): void => {
    finished = true

    root.classList.add('is-revealed')

    delete root.dataset.uiScrollRevealBound

    stopObserving()

    releaseCatchUp()
  }

  /** Finishes an entrance that had just started when a fling, jump or anchor landing began. */
  const finishEntrance = (): void => {
    cancelHold = undefined

    if (!isPressed()) showWithoutAnimation()
  }

  /**
   * Leaves the content revealed for good without removing its entrance: a running entrance keeps
   * going and a waiting one starts from where the content already is.
   */
  const revealInPlace = (): void => {
    if (finished) return

    finished = true

    root.classList.add('is-revealed')

    stopObserving()

    releaseCatchUp()
  }

  const onFocusIn = (): void => {
    if (pointerInput()) revealInPlace()
    else showWithoutAnimation()
  }

  // Geometry is read once its bounds are known and again after each resize, not on every
  // observer step: a reveal reports up to a hundred steps, and each read walks the ancestors.
  let geometryKnown = false
  let viewportRatio: number | undefined
  let observedRatio: number | undefined

  const checkGeometry = (): boolean => {
    if (finished || !view) return finished

    if (geometryKnown) return false

    const reach = readRevealReach(root, view, threshold)

    if (reach === undefined) return false

    geometryKnown = true

    if (reach.by === 'none') showWithoutAnimation()
    else viewportRatio = reach.by === 'viewport' ? reach.ratio : undefined

    return finished
  }

  // An observer's steps are fixed when it is created, so a new viewport share needs a new observer.
  // The replacement reports the current visibility as soon as it observes, and entries the one it
  // replaced had already queued are ignored.
  const observe = (): void => {
    if (finished || !view || (observers.intersection && observedRatio === viewportRatio)) return

    observers.intersection?.disconnect()

    observedRatio = viewportRatio

    observers.intersection = new view.IntersectionObserver(
      (entries, observer) => {
        if (finished || observer !== observers.intersection || checkGeometry()) return

        if (observedRatio !== viewportRatio) {
          observe()

          return
        }

        const entry = entries.filter(value => value.target === root).at(-1)

        if (!entry) return

        const visible = isRevealing(entry, threshold)

        // Content reached during a fling, jump or anchor landing shows at once, without its delays.
        // A landing can stop with the content only partly in view, short of the threshold, so any
        // real intersection counts here; otherwise it would stay hidden until the next scroll.
        const reached = visible || (entry.isIntersecting && entry.intersectionRatio > 0)

        if (reached && once && catchUp?.active() === true && !isPressed()) {
          showWithoutAnimation()

          return
        }

        root.classList.toggle('is-revealed', visible)

        if (visible && once) {
          finished = true

          stopObserving()

          // The running entrance can still be finished by a catch-up that begins shortly after.
          if (catchUp) {
            cancelHold = catchUp.hold(finishEntrance)

            catchUp.release()

            catchUp = undefined
          }
        }
      },
      { threshold: revealRatios(threshold, viewportRatio) }
    )

    observers.intersection.observe(root)
  }

  const onResize = (): void => {
    geometryKnown = false

    if (!checkGeometry()) observe()
  }

  const onMotionChange = (): void => {
    if (media?.matches) showWithoutAnimation()
  }

  const destroy = (): void => {
    finished = true

    stopObserving()

    releaseCatchUp()

    root.removeEventListener('focusin', onFocusIn)

    view?.removeEventListener('resize', onResize)

    media?.removeEventListener('change', onMotionChange)

    delete root.dataset.uiScrollRevealBound
  }

  root.classList.remove('is-revealed')

  root.dataset.uiScrollRevealBound = 'true'

  if (!view || typeof view.IntersectionObserver !== 'function' || shouldShowImmediately(root, media)) {
    showWithoutAnimation()

    return { destroy }
  }

  if (checkGeometry()) return { destroy }

  // Repeating reveals keep their entrances; only one-shot reveals catch up with a fast scroll.
  if (once) catchUp = acquireLumenRevealCatchUp(root.ownerDocument)

  observe()

  observers.resize = observeRevealGeometry(root, view, onResize)

  root.addEventListener('focusin', onFocusIn)

  view.addEventListener('resize', onResize)

  media?.addEventListener('change', onMotionChange)

  return { destroy }
}

/** Count once on entry. A pause finishes the number, while disposal leaves replacement content alone. */
export const bindLumenNumberCount = (
  root: HTMLElement,
  output: HTMLElement,
  from: number,
  value: number,
  format: (current: number) => string
): (() => void) => {
  const reduced = () =>
    hasReducedMotionScope(root) || getReducedMotionPreference(root.ownerDocument.defaultView)?.matches
  let frame: number | undefined
  let observer: IntersectionObserver | undefined
  let stopWatching: (() => void) | undefined
  let stopped = false

  const dispose = (): void => {
    if (stopped) return
    stopped = true
    observer?.disconnect()
    stopWatching?.()
    if (frame !== undefined) cancelAnimationFrame(frame)
  }

  const finish = (): void => {
    if (stopped) return
    dispose()
    output.textContent = format(value)
  }

  if (typeof IntersectionObserver === 'undefined' || reduced()) {
    finish()
    return dispose
  }

  output.textContent = format(from)
  stopWatching = watchReducedMotion(root, finish)
  observer = new IntersectionObserver(
    entries => {
      if (stopped || !observer || !entries.at(-1)?.isIntersecting) return
      observer.disconnect()
      observer = undefined
      if (reduced()) {
        finish()
        return
      }

      const time = getComputedStyle(root).getPropertyValue('--ui-motion-duration').trim()
      const parsed = Number.parseFloat(time)
      const duration = Number.isFinite(parsed) ? parsed * (time.endsWith('ms') ? 1 : 1000) : 300
      const start = performance.now()

      const update = (now: number): void => {
        if (stopped) return
        frame = undefined
        const progress = Math.max(0, now - start) / Math.max(1, duration)
        if (progress >= 1) {
          finish()
          return
        }
        output.textContent = format(from + (value - from) * (1 - (1 - progress) ** 3))
        frame = requestAnimationFrame(update)
      }

      frame = requestAnimationFrame(update)
    },
    { threshold: 0.15 }
  )
  observer.observe(root)
  return dispose
}
