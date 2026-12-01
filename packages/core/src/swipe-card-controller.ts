import {
  createLumenSwipeCardVelocityTracker,
  getLumenSwipeCardCueOpacity,
  getLumenSwipeCardPhysicalSign,
  getLumenSwipeCardRotation,
  isLumenSwipeCardDirection,
  type LumenSwipeCardDirection,
  lumenSwipeCardMinDistance,
  resolveLumenSwipeCardAxis,
  resolveLumenSwipeCardKeyDirection,
  resolveLumenSwipeCardRelease
} from './swipe-card.js'

export interface LumenSwipeCardSwipeDetail {
  direction: LumenSwipeCardDirection
  /** How the user chose the action. */
  source: 'button' | 'gesture' | 'keyboard' | 'program'
}

export const lumenSwipeCardEventName = 'ui:swipe'

export interface LumenSwipeCardController {
  destroy: () => void
  /** Returns a swiped card to its resting state so it can be swiped again and reached with Tab. */
  reset: () => void
  readonly state: 'dragging' | 'idle' | 'swiped'
  /** Commits an action as if the user chose it. Ignored while the card is already swiped. */
  swipe: (direction: LumenSwipeCardDirection) => void
}

const cssVariables = [
  '--ui-swipe-card-offset',
  '--ui-swipe-card-rotate',
  '--ui-swipe-card-start-opacity',
  '--ui-swipe-card-end-opacity'
] as const

const isInteractiveTarget = (target: EventTarget | null, card: HTMLElement): boolean =>
  target instanceof Element &&
  target !== card &&
  target.closest('a[href], button, input, select, textarea, [contenteditable="true"], [data-swipe-card-ignore]') !==
    null &&
  card.contains(target)

/**
 * Enhances rendered SwipeCard markup: pointer drags on the card part, ArrowLeft and ArrowRight on the
 * focused card, and the visible action buttons all commit through one path that dispatches a single
 * bubbling `ui:swipe` event and announces the outcome politely.
 */
export const createLumenSwipeCardController = (root: HTMLElement): LumenSwipeCardController => {
  const owned = <T extends HTMLElement>(selector: string): T[] =>
    Array.from(root.querySelectorAll<T>(selector)).filter(element => element.closest('[data-ui-swipe-card]') === root)

  const card = owned('[data-slot="swipe-card-card"]').at(0)
  const status = owned('[data-slot="swipe-card-status"]').at(0)
  const buttons = owned<HTMLButtonElement>('[data-ui-swipe-card-action]')
  const view = root.ownerDocument.defaultView
  const abort = new AbortController()
  const { signal } = abort
  const tracker = createLumenSwipeCardVelocityTracker()
  let state: LumenSwipeCardController['state'] = 'idle'
  let pointerId: number | undefined
  let originX = 0
  let originY = 0
  let deltaX = 0
  let axis: 'horizontal' | 'vertical' | undefined
  let suppressClick = false
  let ownsInert = false
  const disabledButtons = new Set<HTMLButtonElement>()

  const isRtl = (): boolean => {
    const direction = root.closest('[dir]')?.getAttribute('dir')?.toLowerCase()

    if (direction === 'rtl' || direction === 'ltr') return direction === 'rtl'

    return view?.getComputedStyle(root).direction === 'rtl'
  }

  const prefersReducedMotion = (): boolean =>
    view !== null &&
    typeof view.matchMedia === 'function' &&
    view.matchMedia('(prefers-reduced-motion: reduce)').matches

  const width = (): number => (card ?? root).getBoundingClientRect().width

  const setVisual = (offset: number, rtl: boolean): void => {
    const opacity = getLumenSwipeCardCueOpacity(offset, width(), rtl)

    root.style.setProperty('--ui-swipe-card-offset', `${offset}px`)

    root.style.setProperty('--ui-swipe-card-rotate', `${getLumenSwipeCardRotation(offset, width())}deg`)

    root.style.setProperty('--ui-swipe-card-start-opacity', String(opacity.start))

    root.style.setProperty('--ui-swipe-card-end-opacity', String(opacity.end))
  }

  const clearVisual = (): void => {
    for (const name of cssVariables) root.style.removeProperty(name)
  }

  const setState = (next: LumenSwipeCardController['state']): void => {
    state = next

    root.dataset.state = next
  }

  /**
   * A swiped card is visually gone, so it leaves the tab order and the accessibility tree, and the
   * actions report that they no longer apply while staying focusable so focus is never dropped from
   * a button the user just pressed. Authored `inert` and `aria-disabled` values are left alone.
   */
  const deactivate = (): void => {
    if (card && !card.hasAttribute('inert')) {
      card.setAttribute('inert', '')

      ownsInert = true
    }

    for (const button of buttons) {
      if (button.hasAttribute('aria-disabled')) continue

      button.setAttribute('aria-disabled', 'true')

      disabledButtons.add(button)
    }
  }

  const reactivate = (): void => {
    if (card && ownsInert) card.removeAttribute('inert')

    ownsInert = false

    for (const button of disabledButtons) button.removeAttribute('aria-disabled')

    disabledButtons.clear()
  }

  const labelFor = (direction: LumenSwipeCardDirection): string => {
    const button = buttons.find(candidate => candidate.dataset.uiSwipeCardAction === direction)

    return button?.dataset.announcement?.trim() || button?.textContent.trim() || direction
  }

  const commit = (direction: LumenSwipeCardDirection, source: LumenSwipeCardSwipeDetail['source']): void => {
    if (state === 'swiped') return

    pointerId = undefined

    const rtl = isRtl()

    setState('swiped')

    root.dataset.swipeDirection = direction

    deactivate()

    if (prefersReducedMotion()) {
      // Commit instantly: no fly-out travel, the CSS hides the card without a transition.
      clearVisual()
    } else {
      const exit = getLumenSwipeCardPhysicalSign(direction, rtl) * Math.max(width(), lumenSwipeCardMinDistance) * 1.5

      setVisual(exit, rtl)
    }

    if (status) status.textContent = labelFor(direction)

    const detail: LumenSwipeCardSwipeDetail = { direction, source }

    root.dispatchEvent(new CustomEvent<LumenSwipeCardSwipeDetail>(lumenSwipeCardEventName, { bubbles: true, detail }))
  }

  const springBack = (): void => {
    pointerId = undefined

    axis = undefined

    deltaX = 0

    tracker.reset()

    if (state === 'dragging') setState('idle')

    clearVisual()
  }

  const controller: LumenSwipeCardController = {
    destroy: () => {
      abort.abort()

      clearVisual()

      reactivate()

      delete root.dataset.state

      delete root.dataset.swipeDirection

      delete root.dataset.enhanced

      if (card) card.removeAttribute('tabindex')

      state = 'idle'
    },
    reset: () => {
      springBack()

      setState('idle')

      reactivate()

      delete root.dataset.swipeDirection

      if (status) status.textContent = ''
    },
    get state() {
      return state
    },
    swipe: direction => {
      if (isLumenSwipeCardDirection(direction)) commit(direction, 'program')
    }
  }

  root.dataset.enhanced = 'true'

  setState('idle')

  for (const button of buttons) {
    button.addEventListener(
      'click',
      () => {
        const { uiSwipeCardAction } = button.dataset

        if (isLumenSwipeCardDirection(uiSwipeCardAction)) commit(uiSwipeCardAction, 'button')
      },
      { signal }
    )
  }

  if (!card) return controller

  if (!card.hasAttribute('tabindex')) card.tabIndex = 0

  card.addEventListener(
    'keydown',
    event => {
      const modified = event.altKey || event.ctrlKey || event.metaKey

      if (event.target !== card || event.defaultPrevented || event.isComposing || modified) return

      const direction = resolveLumenSwipeCardKeyDirection(event.key, isRtl())

      if (!direction || state === 'swiped') return

      event.preventDefault()

      commit(direction, 'keyboard')
    },
    { signal }
  )

  card.addEventListener(
    'pointerdown',
    event => {
      if (state !== 'idle' || pointerId !== undefined || !event.isPrimary || event.button !== 0) return

      if (isInteractiveTarget(event.target, card)) return

      pointerId = event.pointerId

      originX = event.clientX

      originY = event.clientY

      deltaX = 0

      axis = undefined

      tracker.reset()

      tracker.add(event.clientX, event.timeStamp)
    },
    { signal }
  )

  card.addEventListener(
    'pointermove',
    event => {
      if (event.pointerId !== pointerId || state === 'swiped') return

      const dx = event.clientX - originX

      axis ??= resolveLumenSwipeCardAxis(dx, event.clientY - originY)

      if (axis === undefined) return

      if (axis === 'vertical') {
        // Leave vertical travel to the page scroll.
        springBack()

        return
      }

      if (state !== 'dragging') {
        setState('dragging')

        try {
          card.setPointerCapture(event.pointerId)
        } catch {
          // The pointer may already be gone; the drag still tracks moves over the card.
        }
      }

      event.preventDefault()

      deltaX = dx

      tracker.add(event.clientX, event.timeStamp)

      setVisual(dx, isRtl())
    },
    { signal }
  )

  const release = (event: PointerEvent): void => {
    if (event.pointerId !== pointerId) return

    if (state !== 'dragging') {
      springBack()

      return
    }

    tracker.add(event.clientX, event.timeStamp)

    suppressClick = true

    const direction =
      event.type === 'pointerup'
        ? resolveLumenSwipeCardRelease({ deltaX, rtl: isRtl(), velocityX: tracker.velocity(), width: width() })
        : undefined

    if (direction) commit(direction, 'gesture')
    else springBack()
  }

  card.addEventListener('pointerup', release, { signal })

  card.addEventListener('pointercancel', release, { signal })

  // A drag should not also activate a link or control inside the card.
  card.addEventListener(
    'click',
    event => {
      if (!suppressClick) return

      suppressClick = false

      event.preventDefault()

      event.stopPropagation()
    },
    { capture: true, signal }
  )

  card.addEventListener(
    'pointerdown',
    () => {
      suppressClick = false
    },
    { capture: true, signal }
  )

  return controller
}
