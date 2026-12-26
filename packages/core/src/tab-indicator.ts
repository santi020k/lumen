import { getLumenWorkflowTiming, isLumenWorkflowMotionReduced } from './motion-workflows.js'

interface Marker {
  liquid: boolean
  start: number
  vertical: boolean
}

// Moving the leading edge first stretches a single, unbroken mark. CSS transitions retarget
// from the painted position, even during fast keyboard navigation or an interrupted move.
const stretch = (
  indicator: HTMLElement,
  marker: Marker,
  previous: Marker | undefined,
  end: number,
  duration: number
) => {
  const { start, vertical } = marker
  const from = vertical ? 'top' : 'left'
  const to = vertical ? 'bottom' : 'right'
  const leading = start > (previous?.start ?? start) ? to : from
  const trailing = leading === from ? to : from
  const style = indicator.style

  style.transition = `${leading} ${duration}ms cubic-bezier(.15,.8,.25,1), ${trailing} ${duration}ms cubic-bezier(.55,0,.3,1)`
  style[from] = `${start}px`
  style[to] = `${end}px`
  style.width = vertical ? '3px' : 'auto'
  style.height = vertical ? 'auto' : '3px'
  style.borderRadius = '999px'
}

/** Decorative selection marker; existing tabs retain keyboard, focus, and selection ownership. */
export const bindLumenTabIndicator = (root: HTMLElement): (() => void) => {
  const list = root.querySelector<HTMLElement>('[role="tablist"]')
  const view = root.ownerDocument.defaultView

  if (!list || !view) return () => undefined

  const indicator = root.ownerDocument.createElement('span')

  indicator.className = 'ui-tabs__moving-indicator'

  indicator.setAttribute('aria-hidden', 'true')

  const originalPosition = list.style.position

  if (view.getComputedStyle(list).position === 'static') list.style.position = 'relative'

  let frame: number | undefined
  let previous: Marker | undefined

  const sync = () => {
    frame = undefined

    const selected = list.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')

    indicator.hidden = !selected

    if (!selected) {
      previous = undefined
      return
    }

    const bounds = selected.getBoundingClientRect()
    const container = list.getBoundingClientRect()
    const liquid = root.hasAttribute('data-ui-liquid')
    const vertical = list.getAttribute('aria-orientation') === 'vertical'
    const start = vertical
      ? bounds.top - container.top + list.scrollTop - list.clientTop
      : bounds.left - container.left + list.scrollLeft - list.clientLeft
    const timing = getLumenWorkflowTiming(root, liquid ? 'slow' : 'standard')
    const sameAxis = previous?.vertical === vertical && previous.liquid === liquid
    const duration = sameAxis && !isLumenWorkflowMotionReduced(root) ? timing.duration : 0

    if (!sameAxis) indicator.removeAttribute('style')

    const marker = { liquid, start, vertical }
    if (liquid) {
      const remaining = vertical ? list.clientHeight - bounds.height : list.clientWidth - bounds.width
      stretch(indicator, marker, previous, remaining - start, duration)
    } else {
      indicator.style.transition = `translate ${duration}ms ${timing.easing}, width ${duration}ms ${timing.easing}`
      indicator.style.width = vertical ? '2px' : `${bounds.width}px`
      indicator.style.height = vertical ? `${bounds.height}px` : '2px'
      indicator.style.top = vertical ? '0' : ''
      indicator.style.bottom = vertical ? 'auto' : '0'
      indicator.style.translate = vertical ? `0 ${start}px` : `${start}px 0`
    }
    previous = marker
  }

  const schedule = () => {
    frame ??= view.requestAnimationFrame(sync)
  }

  const observer = new view.MutationObserver(schedule)

  observer.observe(root, {
    subtree: true,
    attributes: true,
    attributeFilter: ['aria-selected', 'aria-orientation', 'data-ui-motion', 'data-ui-liquid']
  })

  const resize = typeof view.ResizeObserver === 'function' ? new view.ResizeObserver(schedule) : undefined

  resize?.observe(list)

  const media = view.matchMedia?.('(prefers-reduced-motion: reduce)')

  media?.addEventListener('change', schedule)

  list.append(indicator)

  sync()

  return () => {
    observer.disconnect()

    resize?.disconnect()

    media?.removeEventListener('change', schedule)

    if (frame !== undefined) view.cancelAnimationFrame(frame)

    indicator.remove()

    list.style.position = originalPosition
  }
}
