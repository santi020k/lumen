import { hasReducedMotionScope, motionParent } from './motion-scope.js'

/** Stroke treatment for the connecting line; the stylesheet owns how each one looks. */
export type LumenThreadVariant = 'solid' | 'dotted' | 'dashed' | 'glow'

/**
 * `pulse` sends one signal along the line each time the source is clicked, `flow` keeps a signal
 * traveling while the thread is on screen, and `none` draws a still line.
 */
export type LumenThreadMotion = 'pulse' | 'flow' | 'none'

export const normalizeLumenThreadVariant = (value: unknown): LumenThreadVariant =>
  value === 'dotted' || value === 'dashed' || value === 'glow' ? value : 'solid'

export const normalizeLumenThreadMotion = (value: unknown): LumenThreadMotion =>
  value === 'flow' || value === 'none' ? value : 'pulse'

interface ThreadBox {
  bottom: number
  left: number
  right: number
  top: number
}

const svgNamespace = 'http://www.w3.org/2000/svg'

/** Changes anywhere in the scope that can add, remove, hide, or move an endpoint. */
const observedAttributes = [
  'class',
  'data-from',
  'data-motion',
  'data-to',
  'data-ui-motion',
  'hidden',
  'id',
  'open',
  'style'
]

const round = (value: number): number => Math.round(value * 100) / 100

const point = (x: number, y: number): string => `${round(x)} ${round(y)}`

/**
 * A cubic Bézier from the facing edge of one box to the facing edge of the other, so the line never
 * crosses either control. Boxes that overlap have no free edge and get no path.
 */
const threadPath = (from: ThreadBox, to: ThreadBox): string | undefined => {
  const gapX = Math.max(to.left - from.right, from.left - to.right)
  const gapY = Math.max(to.top - from.bottom, from.top - to.bottom)

  if (gapX <= 0 && gapY <= 0) return undefined

  if (gapX >= gapY) {
    const forward = to.left >= from.right
    const startX = forward ? from.right : from.left
    const endX = forward ? to.left : to.right
    const startY = (from.top + from.bottom) / 2
    const endY = (to.top + to.bottom) / 2
    const bend = ((forward ? 1 : -1) * gapX) / 2

    return `M ${point(startX, startY)} C ${point(startX + bend, startY)} ${point(endX - bend, endY)} ${point(endX, endY)}`
  }

  const downward = to.top >= from.bottom
  const startY = downward ? from.bottom : from.top
  const endY = downward ? to.top : to.bottom
  const startX = (from.left + from.right) / 2
  const endX = (to.left + to.right) / 2
  const bend = ((downward ? 1 : -1) * gapY) / 2

  return `M ${point(startX, startY)} C ${point(startX, startY + bend)} ${point(endX, endY - bend)} ${point(endX, endY)}`
}

/** Connected, laid out, and not hidden by `display`, `hidden`, or `visibility`. */
const visibleBounds = (element: HTMLElement): DOMRect | undefined => {
  if (!element.isConnected || element.closest('[hidden]')) return undefined
  if (typeof element.checkVisibility === 'function' && !element.checkVisibility({ visibilityProperty: true }))
    return undefined

  const bounds = element.getBoundingClientRect()

  return bounds.width > 0 && bounds.height > 0 ? bounds : undefined
}

const relativeBox = (bounds: DOMRect, origin: DOMRect): ThreadBox => ({
  bottom: bounds.bottom - origin.top,
  left: bounds.left - origin.left,
  right: bounds.right - origin.left,
  top: bounds.top - origin.top
})

const setAttributeIfChanged = (element: Element, name: string, value: string): void => {
  if (element.getAttribute(name) !== value) element.setAttribute(name, value)
}

const toggleAttribute = (element: Element, name: string, value: string | undefined): void => {
  if (value === undefined) element.removeAttribute(name)
  else setAttributeIfChanged(element, name, value)
}

/**
 * Draws a decorative line between the controls named by `data-from` and `data-to` inside an
 * absolutely positioned overlay root. The line runs edge to edge of the live controls and follows
 * them through scroll, resize, layout changes, transitions, and endpoints that arrive late or hide.
 *
 * The root gets `data-connected` while both endpoints are rendered, `data-pulsing` while a one-shot
 * signal runs, and `data-paused` (`reduced`, `hidden`, or `offscreen`) whenever signal motion must
 * stop. Nothing is measured while the page is hidden or the overlay is off screen.
 */
export const bindLumenThread = (root: HTMLElement): (() => void) => {
  const doc = root.ownerDocument
  const view = doc.defaultView

  if (!view) return () => undefined

  const originalHidden = root.getAttribute('aria-hidden')

  root.setAttribute('aria-hidden', 'true')

  const svg = doc.createElementNS(svgNamespace, 'svg')
  const line = doc.createElementNS(svgNamespace, 'path')
  const signal = doc.createElementNS(svgNamespace, 'path')

  svg.setAttribute('class', 'ui-thread__svg')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('focusable', 'false')
  line.setAttribute('class', 'ui-thread__line')
  signal.setAttribute('class', 'ui-thread__signal')
  signal.setAttribute('pathLength', '1')

  svg.append(line, signal)
  root.append(svg)

  const scope = root.getRootNode()
  const lookup = (id: string | null): HTMLElement | null => {
    if (!id) return null

    const found =
      scope instanceof view.Document || scope instanceof view.ShadowRoot
        ? scope.getElementById(id)
        : doc.getElementById(id)

    return found instanceof view.HTMLElement ? found : null
  }

  let disposed = false
  let frame: number | undefined
  let onScreen = true
  let source: HTMLElement | null = null
  let target: HTMLElement | null = null
  const moving = new Map<EventTarget, number>()

  const schedule = (): void => {
    if (!disposed) frame ??= view.requestAnimationFrame(sync)
  }

  // Element.animate() does not fire CSS animation events. Check in-flight moves at bind time
  // and after layout changes, including MotionGroup transforms applied to an ancestor.
  const animating = (endpoint: Element): boolean => {
    for (
      let current: Element | null = endpoint;
      current && current !== root.parentElement;
      current = motionParent(current)
    ) {
      if (current.getAnimations?.().some(animation => animation.playState === 'running' || animation.pending))
        return true
    }
    return false
  }

  // A transform started while idle changes position without a resize or DOM mutation. Use the
  // old bounds as an intersection threshold and wake up only when an endpoint leaves that box.
  const positions = new Map<HTMLElement, { bounds: DOMRect; observer: IntersectionObserver }>()
  const clearPositions = (): void => {
    for (const { observer } of positions.values()) observer.disconnect()
    positions.clear()
  }
  const watchPosition = (element: HTMLElement, bounds: DOMRect): void => {
    if (typeof view.IntersectionObserver !== 'function' || typeof element.getAnimations !== 'function') return
    const previous = positions.get(element)
    const moved = (other: DOMRectReadOnly) =>
      other.left !== bounds.left ||
      other.top !== bounds.top ||
      other.width !== bounds.width ||
      other.height !== bounds.height
    if (previous && !moved(previous.bounds)) return
    previous?.observer.disconnect()
    const { clientWidth, clientHeight } = doc.documentElement
    const margin = [-bounds.top, bounds.right - clientWidth, bounds.bottom - clientHeight, -bounds.left]
    const observer = new view.IntersectionObserver(
      entries => {
        if (positions.get(element)?.observer === observer && entries.some(entry => moved(entry.boundingClientRect)))
          schedule()
      },
      {
        rootMargin: margin.map(value => `${Math.ceil(value)}px`).join(' '),
        threshold: 1
      }
    )
    positions.set(element, { bounds, observer })
    observer.observe(element)
  }

  const resize = typeof view.ResizeObserver === 'function' ? new view.ResizeObserver(schedule) : undefined

  resize?.observe(root)

  const watchEndpoints = (from: HTMLElement | null, to: HTMLElement | null): void => {
    if (from === source && to === target) return

    for (const element of [source, target]) if (element) resize?.unobserve(element)

    clearPositions()
    source = from
    target = to

    for (const element of [source, target]) if (element) resize?.observe(element)
  }

  const pausedReason = (): string | undefined => {
    if (media?.matches || hasReducedMotionScope(root)) return 'reduced'

    if (doc.visibilityState === 'hidden') return 'hidden'

    return onScreen ? undefined : 'offscreen'
  }

  const isActive = (): boolean => onScreen && doc.visibilityState !== 'hidden'

  const disconnect = (): void => {
    root.removeAttribute('data-connected')
    root.removeAttribute('data-pulsing')
    line.removeAttribute('d')
    signal.removeAttribute('d')
  }

  const sync = (): void => {
    frame = undefined

    const reason = pausedReason()

    toggleAttribute(root, 'data-paused', reason)

    if (reason === 'reduced' || normalizeLumenThreadMotion(root.dataset.motion) !== 'pulse') {
      root.removeAttribute('data-pulsing')
    }

    watchEndpoints(lookup(root.getAttribute('data-from')), lookup(root.getAttribute('data-to')))

    if (!isActive()) {
      clearPositions()
      return
    }

    const from = source && visibleBounds(source)
    const to = target && visibleBounds(target)
    if (!source || !target || source === target || !from || !to) {
      clearPositions()
      disconnect()
      return
    }

    // Keep following both ends even while they overlap and there is no path to paint.
    for (const element of moving.keys()) if (!movesEndpoint(element)) moving.delete(element)
    if (moving.size > 0 || animating(source) || animating(target)) {
      clearPositions()
      schedule()
    } else {
      watchPosition(source, from)
      watchPosition(target, to)
    }

    const origin = root.getBoundingClientRect()
    const path = threadPath(relativeBox(from, origin), relativeBox(to, origin))

    if (!path) {
      disconnect()

      return
    }

    const width = String(round(Math.max(origin.width, 0)))
    const height = String(round(Math.max(origin.height, 0)))

    setAttributeIfChanged(svg, 'width', width)
    setAttributeIfChanged(svg, 'height', height)
    setAttributeIfChanged(svg, 'viewBox', `0 0 ${width} ${height}`)
    setAttributeIfChanged(line, 'd', path)
    setAttributeIfChanged(signal, 'd', path)
    setAttributeIfChanged(root, 'data-connected', '')
  }

  /** The element that really started the event, also inside an open shadow root. */
  const originOf = (event: Event): EventTarget | null => event.composedPath()[0] ?? event.target

  const movesEndpoint = (origin: EventTarget): boolean =>
    origin instanceof view.Node && !root.contains(origin) && (origin.contains(source) || origin.contains(target))

  const onMotionStart = (event: Event): void => {
    const origin = originOf(event)

    if (!origin || !movesEndpoint(origin)) return

    moving.set(origin, (moving.get(origin) ?? 0) + 1)

    schedule()
  }

  const onMotionEnd = (event: Event): void => {
    const origin = originOf(event)
    const count = origin ? moving.get(origin) : undefined

    if (!origin || count === undefined) return

    if (count > 1) moving.set(origin, count - 1)
    else moving.delete(origin)

    schedule()
  }

  const onClick = (event: Event): void => {
    if (normalizeLumenThreadMotion(root.dataset.motion) !== 'pulse') return

    const control = lookup(root.dataset.from ?? null)
    if (!control || !event.composedPath().includes(control) || control.matches(':disabled, [aria-disabled="true"]'))
      return

    if (frame !== undefined) view.cancelAnimationFrame(frame)
    sync()

    if (!root.hasAttribute('data-connected') || root.hasAttribute('data-paused')) return

    // Removing and re-adding the attribute around a style read restarts the CSS animation.
    root.removeAttribute('data-pulsing')
    signal.getBoundingClientRect()
    root.setAttribute('data-pulsing', '')
  }

  const onSignalEnd = (): void => {
    root.removeAttribute('data-pulsing')
  }

  const mutations = new view.MutationObserver(records => {
    for (const record of records) {
      if (record.target === root || !root.contains(record.target)) {
        schedule()

        return
      }
    }
  })

  const mutationOptions: MutationObserverInit = {
    attributeFilter: observedAttributes,
    attributes: true,
    childList: true,
    subtree: true
  }

  if (scope instanceof view.Document || scope instanceof view.ShadowRoot) mutations.observe(scope, mutationOptions)
  else mutations.observe(root, mutationOptions)

  // Reduced-motion scopes can be set above a shadow root or a detached subtree.
  if (scope !== doc) {
    mutations.observe(doc.documentElement, {
      attributeFilter: ['data-ui-motion'],
      attributes: true,
      subtree: true
    })
  }

  const intersection =
    typeof view.IntersectionObserver === 'function'
      ? new view.IntersectionObserver(entries => {
          const entry = entries.at(-1)

          if (!entry) return

          onScreen = entry.isIntersecting

          schedule()
        })
      : undefined

  intersection?.observe(root)

  const media = typeof view.matchMedia === 'function' ? view.matchMedia('(prefers-reduced-motion: reduce)') : undefined
  const capture = { capture: true, passive: true }

  media?.addEventListener('change', schedule)
  view.addEventListener('scroll', schedule, capture)
  view.addEventListener('resize', schedule, { passive: true })
  doc.addEventListener('visibilitychange', schedule)
  doc.addEventListener('click', onClick, capture)

  for (const name of ['transitionrun', 'animationstart']) doc.addEventListener(name, onMotionStart, capture)

  for (const name of ['transitionend', 'transitioncancel', 'animationend', 'animationcancel']) {
    doc.addEventListener(name, onMotionEnd, capture)
  }

  signal.addEventListener('animationend', onSignalEnd)

  sync()

  return () => {
    if (disposed) return
    disposed = true
    if (frame !== undefined) view.cancelAnimationFrame(frame)

    frame = undefined

    mutations.disconnect()
    resize?.disconnect()
    intersection?.disconnect()
    media?.removeEventListener('change', schedule)
    view.removeEventListener('scroll', schedule, capture)
    view.removeEventListener('resize', schedule)
    doc.removeEventListener('visibilitychange', schedule)
    doc.removeEventListener('click', onClick, capture)

    for (const name of ['transitionrun', 'animationstart']) doc.removeEventListener(name, onMotionStart, capture)

    for (const name of ['transitionend', 'transitioncancel', 'animationend', 'animationcancel']) {
      doc.removeEventListener(name, onMotionEnd, capture)
    }

    signal.removeEventListener('animationend', onSignalEnd)
    moving.clear()
    clearPositions()
    svg.remove()
    root.removeAttribute('data-connected')
    root.removeAttribute('data-pulsing')
    root.removeAttribute('data-paused')

    if (originalHidden === null) root.removeAttribute('aria-hidden')
    else root.setAttribute('aria-hidden', originalHidden)
  }
}
