import { lumenDurations, lumenEasings } from './foundations.generated.js'
import { trackLumenPointerInput } from './pointer-input.js'
import type { LumenRouteMove } from './route-motion.js'

/** Interaction workflows keep the short durations; editorial entrance and scene tokens are for reveals. */
export type LumenWorkflowDuration = 'fast' | 'standard' | 'slow'

export interface LumenMotionGroupOptions {
  duration?: LumenWorkflowDuration
  enterExit?: boolean
  /**
   * Longest delay in milliseconds an entering item waits, up to 2000; later items enter together.
   * Defaults to eight staggers.
   */
  maxDelay?: number | undefined
  /** Milliseconds between entering items, in document order, up to 1000; 0 enters them together. */
  stagger?: number | undefined
}

/** Waiting items are hidden, so untrusted input can never hold one back for longer than this. */
const maxEnterDelay = 2000
/** Without maxDelay a list staggers its first eight entering items, then the rest enter together. */
const defaultStaggerSteps = 8

const readMilliseconds = (value: unknown, maximum: number): number | undefined => {
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value

  return typeof number === 'number' && Number.isFinite(number) && number >= 0
    ? Math.min(maximum, Math.floor(number))
    : undefined
}

/** Normalizes stagger and maxDelay from props or attributes into bounded milliseconds. */
export const resolveLumenMotionGroupStagger = (
  stagger: unknown,
  maxDelay: unknown
): { maxDelay: number; stagger: number } => {
  const step = readMilliseconds(stagger, 1000) ?? 0

  return {
    maxDelay: readMilliseconds(maxDelay, maxEnterDelay) ?? Math.min(maxEnterDelay, step * defaultStaggerSteps),
    stagger: step
  }
}

export interface LumenMotionGroupController {
  destroy(): void

  refresh(): void

  update(change: () => void): void
}

interface MotionSnapshot {
  element: HTMLElement
  rect: DOMRect
}

const durationPattern = /^(\d+(?:\.\d+)?|\.\d+)(ms|s)$/i

const durationMilliseconds = (value: string): number => {
  const match = durationPattern.exec(value.trim())

  if (!match?.[1] || !match[2]) return Number.NaN

  return Number(match[1]) * (match[2].toLowerCase() === 's' ? 1000 : 1)
}

/** Resolve shared motion tokens without requiring a browser during import. */
export const getLumenWorkflowTiming = (
  element: Element,
  duration: LumenWorkflowDuration = 'standard'
): { duration: number; easing: string } => {
  const style = element.ownerDocument.defaultView?.getComputedStyle(element)
  const token = duration === 'standard' ? '--ui-duration' : `--ui-duration-${duration}`
  const value = style?.getPropertyValue(token).trim() ?? ''
  const milliseconds = durationMilliseconds(value)

  return {
    duration: Number.isFinite(milliseconds) && milliseconds >= 0 ? milliseconds : lumenDurations[duration],
    easing: style?.getPropertyValue('--ui-ease').trim() || `cubic-bezier(${lumenEasings.standard.join(',')})`
  }
}

/** The reduced-motion query, or undefined where the window has no matchMedia, as in some test DOMs. */
const reducedMotionQuery = (view: Window | null | undefined): MediaQueryList | undefined =>
  typeof view?.matchMedia === 'function' ? view.matchMedia('(prefers-reduced-motion: reduce)') : undefined

export const isLumenWorkflowMotionReduced = (element: Element): boolean =>
  Boolean(element.closest('[data-ui-motion="reduce"]')) ||
  Boolean(reducedMotionQuery(element.ownerDocument.defaultView)?.matches)

const snapshots = (root: HTMLElement): Map<string, MotionSnapshot> => {
  const result = new Map<string, MotionSnapshot>()
  const duplicates = new Set<string>()

  for (const element of root.querySelectorAll<HTMLElement>(':scope > [data-ui-motion-key]')) {
    const key = element.dataset.uiMotionKey

    if (!key || element.hidden || duplicates.has(key)) continue

    if (result.has(key)) {
      result.delete(key)

      duplicates.add(key)

      continue
    }

    result.set(key, { element, rect: element.getBoundingClientRect() })
  }

  return result
}

const exitGhost = (root: HTMLElement, snapshot: MotionSnapshot): HTMLElement | undefined => {
  const descendants = [snapshot.element, ...snapshot.element.querySelectorAll('*')]

  if (
    descendants.some(
      element =>
        element.localName.includes('-') || element.matches('iframe, object, embed, audio, video, canvas, script')
    )
  )
    return undefined

  const ghost = snapshot.element.cloneNode(true)
  const view = root.ownerDocument.defaultView

  if (!view || !(ghost instanceof view.HTMLElement)) return undefined

  for (const element of [ghost, ...ghost.querySelectorAll('*')]) {
    for (const name of ['id', 'name', 'autofocus', 'data-ui-motion-key']) element.removeAttribute(name)
  }

  ghost.setAttribute('aria-hidden', 'true')

  ghost.removeAttribute('hidden')

  ghost.inert = true

  ghost.dataset.uiMotionGhost = ''

  const frame = root.getBoundingClientRect()

  Object.assign(ghost.style, {
    height: `${snapshot.rect.height}px`,
    left: `${snapshot.rect.left - frame.left + root.scrollLeft}px`,
    margin: '0',
    pointerEvents: 'none',
    position: 'absolute',
    top: `${snapshot.rect.top - frame.top + root.scrollTop}px`,
    width: `${snapshot.rect.width}px`
  })

  root.append(ghost)

  return ghost
}

/** Animate keyed direct children while leaving DOM ordering and focus with the application. */
export const createLumenMotionGroupController = (
  root: HTMLElement,
  options: LumenMotionGroupOptions = {}
): LumenMotionGroupController => {
  let previous = snapshots(root)
  let destroyed = false
  const animations = new Map<Animation, (() => void) | undefined>()
  // Entrances never shift where other items are measured, so they do not interrupt later updates.
  const entrances = new Map<HTMLElement, Animation>()
  const preference = reducedMotionQuery(root.ownerDocument.defaultView)
  const pointerInput = trackLumenPointerInput(root.ownerDocument)

  const cancel = (): void => {
    for (const [animation, cleanup] of animations) {
      animation.cancel()

      cleanup?.()
    }

    animations.clear()

    entrances.clear()
  }

  /** Commits running and waiting entrances at once, leaving moves and exits untouched. */
  const settleEntrances = (): void => {
    for (const animation of entrances.values()) {
      animation.cancel()

      animations.delete(animation)
    }

    entrances.clear()
  }

  const timing = resolveLumenMotionGroupStagger(options.stagger, options.maxDelay)

  const animate = (
    element: HTMLElement,
    keyframes: Keyframe[],
    cleanup?: () => void,
    entrance?: { delay: number }
  ): void => {
    if (typeof element.animate !== 'function') {
      cleanup?.()

      return
    }

    try {
      const base = getLumenWorkflowTiming(root, options.duration)
      const delay = entrance?.delay ?? 0
      // A delayed entrance holds its first frame, so the item stays hidden until its turn.
      const effectTiming: KeyframeAnimationOptions = delay > 0 ? { ...base, delay, fill: 'backwards' } : base
      const animation = element.animate(keyframes, effectTiming)

      animations.set(animation, cleanup)

      if (entrance) entrances.set(element, animation)

      const finish = (): void => {
        if (entrances.get(element) === animation) entrances.delete(element)

        if (!animations.has(animation)) return

        animations.delete(animation)

        cleanup?.()
      }

      // Settled or canceled, the animation cleans up once; a throwing cleanup still surfaces as an uncaught error.
      animation.finished.then(finish, finish).catch((error: unknown) => {
        globalThis.setTimeout(() => {
          throw error
        })
      })
    } catch {
      cleanup?.()
    }
  }

  /**
   * Keyboard focus on an item that is still entering shows it at once. A pointer press leaves the
   * entrance running: finishing it would move the item between the press and the release, and the
   * click would land elsewhere.
   */
  const revealTarget = (event: Event): void => {
    if (pointerInput()) return

    for (const [element, animation] of entrances) {
      if (event.target instanceof Node && element.contains(event.target)) animation.finish()
    }
  }

  const animateChildren = (current: Map<string, MotionSnapshot>): void => {
    let entering = 0

    for (const [key, snapshot] of current) {
      const old = previous.get(key)

      if (old) {
        const x = old.rect.left - snapshot.rect.left
        const y = old.rect.top - snapshot.rect.top

        if (x || y) animate(snapshot.element, [{ translate: `${x}px ${y}px` }, { translate: '0px 0px' }])
      } else if (options.enterExit !== false) {
        const delay = Math.min(entering * timing.stagger, timing.maxDelay)

        entering += 1

        animate(
          snapshot.element,
          [
            { opacity: 0, translate: '0px 8px' },
            { opacity: 1, translate: '0px 0px' }
          ],
          undefined,
          { delay }
        )
      }
    }
  }

  const animateExits = (current: Map<string, MotionSnapshot>): void => {
    if (options.enterExit === false) return

    for (const [key, snapshot] of previous) {
      if (current.has(key)) continue

      const ghost = exitGhost(root, snapshot)

      if (ghost)
        animate(ghost, [{ opacity: 1 }, { opacity: 0 }], () => {
          ghost.remove()
        })
    }
  }

  const refresh = (): void => {
    if (destroyed) return

    const interrupted = animations.size > entrances.size

    cancel()

    const current = snapshots(root)
    const canAnimate = !interrupted && !isLumenWorkflowMotionReduced(root)

    if (canAnimate && getLumenWorkflowTiming(root, options.duration).duration > 0) {
      animateChildren(current)

      animateExits(current)
    }

    previous = current
  }

  const reduce = (): void => {
    if (preference?.matches) cancel()
  }

  preference?.addEventListener('change', reduce)

  root.addEventListener('focusin', revealTarget)

  return {
    destroy: () => {
      destroyed = true

      cancel()

      preference?.removeEventListener('change', reduce)

      root.removeEventListener('focusin', revealTarget)

      previous.clear()
    },
    refresh,
    update: change => {
      if (destroyed) {
        change()

        return
      }

      // Entering items would be measured mid-rise; commit them before taking the snapshot.
      settleEntrances()

      previous = snapshots(root)

      const focused = root.ownerDocument.activeElement

      try {
        change()
      } finally {
        refresh()

        const view = root.ownerDocument.defaultView

        if (
          view &&
          focused instanceof view.HTMLElement &&
          root.contains(focused) &&
          root.ownerDocument.activeElement === root.ownerDocument.body
        )
          focused.focus({ preventScroll: true })
      }
    }
  }
}

/** Observe application-owned child changes; animation ghosts never trigger another refresh. */
export const bindLumenMotionGroup = (root: HTMLElement, options: LumenMotionGroupOptions = {}): (() => void) => {
  const controller = createLumenMotionGroupController(root, options)
  const view = root.ownerDocument.defaultView

  if (!view)
    return () => {
      controller.destroy()
    }

  const isGhost = (node: Node): boolean => node instanceof view.Element && node.hasAttribute('data-ui-motion-ghost')

  const observer = new view.MutationObserver(records => {
    if (
      records.some(
        record =>
          record.type === 'attributes' || [...record.addedNodes, ...record.removedNodes].some(node => !isGhost(node))
      )
    )
      controller.refresh()
  })

  observer.observe(root, {
    attributeFilter: ['hidden', 'data-ui-motion-key'],
    attributes: true,
    childList: true,
    subtree: true
  })

  return () => {
    observer.disconnect()

    controller.destroy()
  }
}

export interface LumenViewTransitionOptions {
  /**
   * Marks the root with `data-ui-route-motion` for the opt-in route motion stylesheet while the
   * transition runs, and `data-ui-route-glide` when a section marker should travel.
   */
  routeMove?: LumenRouteMove | undefined
}

// The latest route mark on each root, so a settling older transition never clears a newer one.
const routeMarks = new WeakMap<HTMLElement, symbol>()

/** Marks the document root for one transition and clears it once that transition settles. */
const markLumenRouteMove = (root: HTMLElement, move: LumenRouteMove | undefined): (() => void) => {
  if (!move) return () => undefined

  const mark = Symbol('route-move')

  routeMarks.set(root, mark)

  root.dataset.uiRouteMotion = move.motion

  root.toggleAttribute('data-ui-route-glide', move.glide)

  return () => {
    if (routeMarks.get(root) !== mark) return

    routeMarks.delete(root)

    delete root.dataset.uiRouteMotion

    root.removeAttribute('data-ui-route-glide')
  }
}

/** Execute application updates exactly once, whether a view transition is available or not. */
export const runLumenViewTransition = async (
  ownerDocument: Document,
  update: () => void | Promise<void>,
  options: LumenViewTransitionOptions = {}
): Promise<void> => {
  const view = ownerDocument.defaultView

  if (
    typeof ownerDocument.startViewTransition !== 'function' ||
    view?.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    ownerDocument.documentElement.dataset.uiMotion === 'reduce'
  ) {
    await update()

    return
  }

  let pendingUpdate: Promise<void> | undefined

  const once = (): Promise<void> => {
    pendingUpdate ??= Promise.resolve().then(update)

    return pendingUpdate
  }

  let transition: ViewTransition
  const clearRouteMove = markLumenRouteMove(ownerDocument.documentElement, options.routeMove)

  try {
    transition = ownerDocument.startViewTransition(once)
  } catch {
    clearRouteMove()

    await once()

    return
  }

  // Rendering/animation failures must not suppress a successful application update.
  transition.ready.catch(() => undefined)

  transition.finished.finally(clearRouteMove).catch(() => undefined)

  await transition.updateCallbackDone

  await transition.finished.catch(() => undefined)
}
