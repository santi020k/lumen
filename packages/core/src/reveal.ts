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
 * Whether a reveal can ever reach its threshold: by the share of the element a clipped container
 * can expose, or, for a tall element, by the share of the viewport its visible part can fill.
 * `undefined` while its bounds can't be read yet (an empty box or a skipped content-visibility
 * subtree), so the check runs again once the observers report rendered geometry.
 */
const canReachThreshold = (root: HTMLElement, view: Window, threshold: number): boolean | undefined => {
  // Reading bounds inside a skipped content-visibility subtree forces its layout.
  if (typeof root.checkVisibility === 'function' && !root.checkVisibility({ contentVisibilityAuto: true }))
    return undefined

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
  const ratio = (visibleWidth * visibleHeight) / (rectangle.width * rectangle.height)

  return ratio + Number.EPSILON >= threshold || visibleHeight + Number.EPSILON >= view.innerHeight * threshold
}

/**
 * Ratios the observer reports at: every hundredth below the threshold, so a tall element is
 * checked again as its visible part grows, and the threshold itself.
 */
const revealRatios = (threshold: number): number[] => {
  const ratios = new Set([0, threshold])

  for (let hundredth = 1; hundredth < threshold * 100; hundredth += 1) ratios.add(hundredth / 100)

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

  if (!view) return false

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

/** Decorative enhancement must never strand content behind an unreachable threshold or keyboard focus. */
export const createLumenRevealController = (
  root: HTMLElement,
  options: LumenRevealOptions = {}
): { destroy: () => void } => {
  const view = root.ownerDocument.defaultView
  const media =
    view && typeof view.matchMedia === 'function' ? view.matchMedia('(prefers-reduced-motion: reduce)') : null
  const threshold = normalizeLumenRevealThreshold(options.threshold)
  const once = options.once !== false
  const observers: { intersection?: IntersectionObserver; resize?: ResizeObserver | undefined } = {}
  let finished = false

  const stopObserving = (): void => {
    observers.intersection?.disconnect()

    observers.resize?.disconnect()
  }

  const showWithoutAnimation = (): void => {
    finished = true

    root.classList.add('is-revealed')

    delete root.dataset.uiScrollRevealBound

    stopObserving()
  }

  // Geometry is read once its bounds are known and again after each resize, not on every
  // observer step: a reveal reports up to a hundred steps, and each read walks the ancestors.
  let geometryKnown = false

  const checkGeometry = (): boolean => {
    if (finished || !view) return finished

    if (geometryKnown) return false

    const reachable = canReachThreshold(root, view, threshold)

    if (reachable === undefined) return false

    geometryKnown = true

    if (!reachable) showWithoutAnimation()

    return finished
  }

  const onResize = (): void => {
    geometryKnown = false

    checkGeometry()
  }

  const onMotionChange = (): void => {
    if (media?.matches) showWithoutAnimation()
  }

  const destroy = (): void => {
    finished = true

    stopObserving()

    root.removeEventListener('focusin', showWithoutAnimation)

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

  observers.intersection = new view.IntersectionObserver(
    entries => {
      if (finished || checkGeometry()) return

      const entry = entries.filter(value => value.target === root).at(-1)

      if (!entry) return

      const visible = isRevealing(entry, threshold)

      root.classList.toggle('is-revealed', visible)

      if (visible && once) {
        finished = true

        stopObserving()
      }
    },
    { threshold: revealRatios(threshold) }
  )

  observers.resize = observeRevealGeometry(root, view, onResize)

  root.addEventListener('focusin', showWithoutAnimation)

  view.addEventListener('resize', onResize)

  media?.addEventListener('change', onMotionChange)

  observers.intersection.observe(root)

  return { destroy }
}
