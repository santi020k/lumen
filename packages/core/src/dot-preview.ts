import { watchDotTap } from './dot-tap.js'

/**
 * Connects a group of SVG triggers to a fixed, decorative DotShape preview.
 * Focus and hover follow the trigger. A tap leaves the preview visible after WebKit sends
 * pointerout, without changing the trigger's click action. Returns a function that disconnects it.
 */
export const bindLumenDotPreview = (area: HTMLElement, preview: HTMLElement, selector: string): (() => void) => {
  const doc = area.ownerDocument
  const view = doc.defaultView
  const abort = new AbortController()
  const { signal } = abort
  let current: Element | undefined
  let timeout: number | undefined

  const hide = () => {
    view?.clearTimeout(timeout)
    timeout = undefined
    current = undefined
    preview.hidden = true
  }
  const show = (event: FocusEvent | PointerEvent, touch = false) => {
    const cell = event.target instanceof Element ? event.target.closest(selector) : null
    const icon = cell?.querySelector('svg')
    if (!cell || !icon || !view || !area.contains(cell)) return
    if (cell !== current) {
      hide()
      current = cell
      preview.querySelector('svg')?.replaceWith(icon.cloneNode(true))
      preview.hidden = false
      const box = cell.getBoundingClientRect()
      const width = preview.offsetWidth
      const height = preview.offsetHeight
      const x = box.left + (box.width - width) / 2
      const y = box.top - height - 8

      preview.style.left = `${Math.max(8, Math.min(view.innerWidth - width - 8, x))}px`
      preview.style.top = `${y >= 8 ? y : Math.max(8, Math.min(view.innerHeight - height - 8, box.bottom + 8))}px`
    }
    if (touch) {
      view.clearTimeout(timeout)
      timeout = view.setTimeout(hide, 1800)
    }
  }
  const leave = (event: FocusEvent | PointerEvent) => {
    if (event.target instanceof Node && !current?.contains(event.target)) return
    if (event.relatedTarget instanceof Node && current?.contains(event.relatedTarget)) return
    hide()
  }

  const stopTaps = watchDotTap(area, event => {
    show(event, true)
  })
  area.addEventListener(
    'pointerover',
    event => {
      if (event.pointerType !== 'touch') show(event)
    },
    { signal }
  )
  area.addEventListener(
    'pointerout',
    event => {
      if (event.pointerType !== 'touch') leave(event)
    },
    { signal }
  )
  area.addEventListener(
    'focusin',
    event => {
      show(event)
    },
    { signal }
  )
  area.addEventListener('focusout', leave, { signal })
  doc.addEventListener(
    'pointerdown',
    event => {
      if (current && event.target instanceof Node && !current.contains(event.target)) hide()
    },
    { signal, capture: true }
  )
  doc.addEventListener(
    'keydown',
    event => {
      if (event.key === 'Escape') hide()
    },
    { signal }
  )
  view?.addEventListener('scroll', hide, { passive: true, capture: true, signal })
  view?.addEventListener('resize', hide, { signal })

  return () => {
    stopTaps()
    abort.abort()
    hide()
  }
}
