/**
 * How a theme toggle moves the page from one theme to the next. Each web adapter draws its own
 * circle; the dots live here, so every adapter runs the same transition.
 */
import { isLumenWorkflowMotionReduced } from './motion-workflows.js'

/**
 * `circle` shrinks an overlay of the old page color toward the toggle, `dots` spreads the new theme
 * from the toggle as a halftone, and `none` switches at once.
 */
export const lumenThemeTransitions = ['circle', 'dots', 'none'] as const

export type LumenThemeTransition = (typeof lumenThemeTransitions)[number]

const isLumenThemeTransition = (value: unknown): value is LumenThemeTransition =>
  lumenThemeTransitions.some(transition => transition === value)

/** Reads a transition from a prop or an attribute; anything else keeps the default `circle`. */
export const normalizeLumenThemeTransition = (value: unknown): LumenThemeTransition =>
  isLumenThemeTransition(value) ? value : 'circle'

// The theme-toggle styles match only this attribute, so a page's own view transitions keep theirs.
const dotsAttribute = 'data-ui-theme-dots'
const dotsProperties = {
  reach: '--ui-theme-dots-reach',
  x: '--ui-theme-dots-x',
  y: '--ui-theme-dots-y'
} as const

const canRunLumenThemeDots = (control: Element, view: Window): boolean =>
  typeof control.ownerDocument.startViewTransition === 'function' &&
  !isLumenWorkflowMotionReduced(control) &&
  !(typeof view.matchMedia === 'function' && view.matchMedia('(forced-colors: active)').matches)

/** Tells the styles where the dots start and how far the farthest corner of the page is. */
const markLumenThemeDots = (root: HTMLElement, control: Element, view: Window): void => {
  const rect = control.getBoundingClientRect()
  const x = Math.round(rect.left + rect.width / 2)
  const y = Math.round(rect.top + rect.height / 2)
  const reach = Math.ceil(Math.hypot(Math.max(x, view.innerWidth - x), Math.max(y, view.innerHeight - y)))

  root.style.setProperty(dotsProperties.x, `${x}px`)

  root.style.setProperty(dotsProperties.y, `${y}px`)

  root.style.setProperty(dotsProperties.reach, `${reach}px`)

  root.setAttribute(dotsAttribute, '')
}

const clearLumenThemeDots = (root: HTMLElement): void => {
  root.removeAttribute(dotsAttribute)

  for (const property of Object.values(dotsProperties)) root.style.removeProperty(property)

  if (!root.getAttribute('style')) root.removeAttribute('style')
}

/**
 * Switches the theme while the new page spreads from `control` as a halftone of dots, with a view
 * transition styled by the theme-toggle stylesheet.
 *
 * `commit` applies the theme and runs exactly once per accepted press. The browser takes a picture
 * of the old page first, so it runs about a frame after the press. It runs at once without the View
 * Transitions API, with reduced motion (the system preference or `data-ui-motion="reduce"`) and with
 * forced colors. It receives the element the change starts from: the control, or the root when the
 * control has left the page by then, as when the press also closes the menu around it.
 *
 * A press while the dots still run is ignored, whichever toggle or adapter it comes from.
 */
export const runLumenThemeDots = (control: Element, commit: (source: Element) => void): void => {
  const { ownerDocument } = control
  const root = ownerDocument.documentElement
  const view = ownerDocument.defaultView

  // Adapter bundles can each carry their own copy of this module, so the shared lock is on the root.
  if (root.hasAttribute(dotsAttribute)) return

  let committed = false

  const commitOnce = (): void => {
    if (committed) return

    committed = true

    commit(control.isConnected ? control : root)
  }

  if (!view || !canRunLumenThemeDots(control, view)) {
    commitOnce()

    return
  }

  let settled = false

  // A skipped transition rejects `ready` before `finished` settles. Clearing on whichever comes
  // first keeps the styles away from the transition that replaced this one.
  const settle = (): void => {
    if (settled) return

    settled = true

    clearLumenThemeDots(root)

    commitOnce()
  }

  markLumenThemeDots(root, control, view)

  try {
    const transition = ownerDocument.startViewTransition(commitOnce)

    transition.ready.catch(settle)

    transition.finished.then(settle).catch(settle)
  } catch {
    settle()
  }
}
