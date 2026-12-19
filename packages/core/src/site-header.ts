/** Scroll distance in pixels after which a site header reports `data-scrolled`. */
export const lumenSiteHeaderScrollThreshold = 8

/**
 * How a SiteHeader collapses its navigation and actions while it is narrower than 40rem. `panel`
 * opens them inline below the brand; `sheet` opens them in an off-canvas native popover.
 */
export type LumenSiteHeaderCollapse = 'panel' | 'sheet'

/** Reads an uncontrolled `collapse` value. Anything other than `sheet` keeps the inline panel. */
export const resolveLumenSiteHeaderCollapse = (value: string | null | undefined): LumenSiteHeaderCollapse =>
  value === 'sheet' ? 'sheet' : 'panel'

/** Whether the page has scrolled far enough for the header to show its scrolled treatment. */
export const isLumenSiteHeaderScrolled = (
  scrollY: number,
  threshold: number = lumenSiteHeaderScrollThreshold
): boolean => Number.isFinite(scrollY) && scrollY > threshold

/** Pixels the page must travel in one direction before a hide-on-scroll header changes state. */
export const lumenSiteHeaderScrollHideTolerance = 6

/** Where a hide-on-scroll header stands: hidden or shown, and the scroll position it last decided at. */
export interface LumenSiteHeaderScrollHideState {
  anchor: number
  hidden: boolean
}

export interface LumenSiteHeaderScrollHideInput {
  /** The header's height in pixels. It stays shown until the page scrolls past it. */
  headerHeight: number
  /** Keeps the header shown, as while it holds focus or its menu is open. */
  pinned?: boolean
  scrollY: number
}

/**
 * Decides whether a sticky header that hides on scroll is hidden. Scrolling down past the header
 * hides it, and any scroll back up shows it again. Travel shorter than the tolerance, measured from
 * the last decision rather than the last event, keeps the current state, so small trackpad
 * corrections don't make the header flicker.
 */
export const resolveLumenSiteHeaderScrollHide = (
  state: LumenSiteHeaderScrollHideState,
  { headerHeight, pinned = false, scrollY }: LumenSiteHeaderScrollHideInput
): LumenSiteHeaderScrollHideState => {
  if (!Number.isFinite(scrollY)) return { anchor: state.anchor, hidden: false }

  const floor = Math.max(Number.isFinite(headerHeight) ? headerHeight : 0, lumenSiteHeaderScrollThreshold)

  if (pinned || scrollY <= floor) return { anchor: scrollY, hidden: false }

  const travel = scrollY - state.anchor

  if (Math.abs(travel) < lumenSiteHeaderScrollHideTolerance) return state

  return { anchor: scrollY, hidden: travel > 0 }
}

export interface LumenSiteHeaderController {
  /** Closes the collapsed menu. `restoreFocus` returns focus to the menu toggle. */
  close: (options?: { restoreFocus?: boolean }) => void
  /** Removes listeners and restores the no-script markup state. */
  destroy: () => void
  readonly isOpen: boolean
  open: () => void
  toggle: () => void
}

interface SiteHeaderParts {
  closeButton: HTMLElement | undefined
  panel: HTMLElement | undefined
  root: HTMLElement
  signal: AbortSignal
  toggleButton: HTMLElement | undefined
  view: Window | null
}

/** One collapse mode: the controller methods plus the markup it restores on destroy. */
type SiteHeaderBehavior = Omit<LumenSiteHeaderController, 'destroy'> & { restore: () => void }

let nextPanelId = 0

const createPanelId = (ownerDocument: Document): string => {
  let candidate: string

  do {
    nextPanelId += 1

    candidate = `ui-site-header-panel-${nextPanelId}`
  } while (ownerDocument.getElementById(candidate))

  return candidate
}

// The toggle is hidden by CSS once the header is wide enough to show the full navigation.
const isCollapsedLayout = ({ toggleButton, view }: SiteHeaderParts): boolean =>
  toggleButton !== undefined && view !== null && view.getComputedStyle(toggleButton).display !== 'none'

/** Calls `onChange` when the window or the header itself changes size. */
const observeWidth = ({ root, signal, view }: SiteHeaderParts, onChange: () => void): void => {
  view?.addEventListener('resize', onChange, { passive: true, signal })

  if (typeof ResizeObserver === 'undefined') return

  const observer = new ResizeObserver(onChange)

  observer.observe(root)

  signal.addEventListener(
    'abort',
    () => {
      observer.disconnect()
    },
    { once: true }
  )
}

const isPopoverOpen = (element: HTMLElement): boolean => {
  try {
    return element.matches(':popover-open')
  } catch {
    return false
  }
}

// Client routers cancel the click to navigate in place, so a cancelled click still closes the sheet;
// a modified click opens another tab and keeps it open.
const isPlainActivation = (event: MouseEvent): boolean =>
  event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey

/** The default `panel` mode: a disclosure that opens the navigation inline below the brand. */
const bindPanel = (parts: SiteHeaderParts): SiteHeaderBehavior => {
  const { panel, root, signal, toggleButton } = parts
  let expanded = false

  const render = (): void => {
    root.dataset.state = expanded ? 'open' : 'closed'

    toggleButton?.setAttribute('aria-expanded', String(expanded))
  }

  const behavior: SiteHeaderBehavior = {
    close: ({ restoreFocus = false } = {}) => {
      if (!expanded) return

      expanded = false

      render()

      if (restoreFocus) toggleButton?.focus({ preventScroll: true })
    },
    get isOpen() {
      return expanded
    },
    open: () => {
      if (expanded || !toggleButton) return

      expanded = true

      render()
    },
    restore: () => {
      expanded = false

      delete root.dataset.collapsible

      if (toggleButton) {
        toggleButton.hidden = true

        toggleButton.setAttribute('aria-expanded', 'false')
      }
    },
    toggle: () => {
      if (expanded) behavior.close()
      else behavior.open()
    }
  }

  if (!toggleButton || !panel) return behavior

  panel.id ||= createPanelId(root.ownerDocument)

  toggleButton.setAttribute('aria-controls', panel.id)

  toggleButton.hidden = false

  root.dataset.collapsible = 'true'

  render()

  toggleButton.addEventListener(
    'click',
    () => {
      behavior.toggle()
    },
    { signal }
  )

  root.addEventListener(
    'keydown',
    event => {
      if (!expanded || event.defaultPrevented || event.isComposing || event.key !== 'Escape') return

      event.preventDefault()

      behavior.close({ restoreFocus: true })
    },
    { signal }
  )

  // Following a link inside the menu should leave the page with the menu closed.
  panel.addEventListener(
    'click',
    event => {
      if (event.target instanceof Element && event.target.closest('a[href]')) behavior.close()
    },
    { signal }
  )

  observeWidth(parts, () => {
    if (expanded && !isCollapsedLayout(parts)) behavior.close()
  })

  return behavior
}

/**
 * The `sheet` mode. The panel is a native popover that its toggle and close button open and hide
 * declaratively, so Escape and outside presses work without script. The controller mirrors the
 * popover state, moves focus into the sheet when it opens and back to the toggle when it closes,
 * and closes it after a link is followed, when focus leaves it, and when the header widens.
 */
const bindSheet = (parts: SiteHeaderParts): SiteHeaderBehavior => {
  const { closeButton, panel, root, signal, toggleButton } = parts
  const supported = panel?.hasAttribute('popover') === true && 'showPopover' in panel
  // A close the controller starts (a followed link, focus leaving, a wider header) leaves focus alone.
  let keepFocus = false

  const isOpen = (): boolean => supported && panel !== undefined && isPopoverOpen(panel)

  const hide = (restoreFocus: boolean): void => {
    if (!panel || !isOpen()) return

    keepFocus = !restoreFocus

    try {
      panel.hidePopover()
    } catch {
      keepFocus = false
    }
  }

  const behavior: SiteHeaderBehavior = {
    close: ({ restoreFocus = false } = {}) => {
      hide(restoreFocus)
    },
    get isOpen() {
      return isOpen()
    },
    open: () => {
      if (!panel || !supported || isOpen() || !isCollapsedLayout(parts)) return

      try {
        panel.showPopover()
      } catch {
        /* disconnected or already shown */
      }
    },
    restore: () => {
      toggleButton?.removeAttribute('aria-expanded')
    },
    toggle: () => {
      if (isOpen()) behavior.close()
      else behavior.open()
    }
  }

  if (!toggleButton || !panel || !supported) return behavior

  const ownerDocument = root.ownerDocument

  panel.id ||= createPanelId(ownerDocument)

  toggleButton.setAttribute('aria-controls', panel.id)

  const render = (): void => {
    const open = isOpen()

    root.dataset.state = open ? 'open' : 'closed'

    toggleButton.setAttribute('aria-expanded', String(open))
  }

  render()

  panel.addEventListener(
    'toggle',
    event => {
      if (event.target !== panel) return

      const restoreFocus = !keepFocus
      const active = ownerDocument.activeElement
      const focusInside = active instanceof Node && panel.contains(active)

      keepFocus = false

      render()

      // The open sheet covers the toggle, so focus moves to its close button instead of staying behind it.
      if (isOpen()) {
        if (!focusInside) closeButton?.focus({ preventScroll: true })

        return
      }

      if (restoreFocus && (focusInside || active === null || active === ownerDocument.body)) {
        toggleButton.focus({ preventScroll: true })
      }
    },
    { signal }
  )

  // Following a link should leave the destination with the sheet closed, including client routing.
  panel.addEventListener(
    'click',
    event => {
      if (!isOpen() || !isPlainActivation(event)) return

      if (event.target instanceof Element && event.target.closest('a[href]')) hide(false)
    },
    { signal }
  )

  // The sheet is not modal, so keep focus from moving behind it.
  panel.addEventListener(
    'focusout',
    event => {
      const next = event.relatedTarget

      if (next instanceof Node && !panel.contains(next)) hide(false)
    },
    { signal }
  )

  observeWidth(parts, () => {
    if (!isOpen() || isCollapsedLayout(parts)) return

    const active = ownerDocument.activeElement
    // The wider layout hides the close button and the toggle. The browser may already have dropped
    // focus from them, and focus is still on the toggle when the header widens before the sheet's
    // queued `toggle` event has moved it to the close button.
    const focusLost =
      active === closeButton || active === toggleButton || active === null || active === ownerDocument.body

    hide(false)

    // The close button hides with the sheet; the same links now sit inline in the header.
    if (focusLost) panel.querySelector<HTMLElement>('a[href]')?.focus({ preventScroll: true })
  })

  return behavior
}

/**
 * Enhances rendered SiteHeader markup. In the default `panel` mode, without this controller the
 * toggle stays hidden and the navigation remains visible, wrapping below the brand on narrow widths.
 * A root with `data-collapse="sheet"` uses the `sheet` mode, which already opens and closes without
 * script wherever the Popover API is supported; elsewhere its navigation stays inline.
 */
export const createLumenSiteHeaderController = (root: HTMLElement): LumenSiteHeaderController => {
  const owned = (selector: string): HTMLElement | undefined =>
    Array.from(root.querySelectorAll<HTMLElement>(selector)).find(
      element => element.closest('[data-ui-site-header]') === root
    )

  const view = root.ownerDocument.defaultView
  const abort = new AbortController()

  const parts: SiteHeaderParts = {
    closeButton: owned('[data-slot="site-header-close"]'),
    panel: owned('[data-slot="site-header-panel"]'),
    root,
    signal: abort.signal,
    toggleButton: owned('[data-ui-site-header-toggle]'),
    view
  }

  const behavior =
    resolveLumenSiteHeaderCollapse(root.dataset.collapse) === 'sheet' ? bindSheet(parts) : bindPanel(parts)

  if (view) {
    // A header with data-hide-on-scroll slides away while the page scrolls down; it stays shown
    // while it holds focus or its menu is open.
    let scrollHide: LumenSiteHeaderScrollHideState = { anchor: view.scrollY, hidden: false }

    const updateScrolled = (): void => {
      root.toggleAttribute('data-scrolled', isLumenSiteHeaderScrolled(view.scrollY))

      if (!root.hasAttribute('data-hide-on-scroll')) {
        root.removeAttribute('data-scroll-hidden')

        return
      }

      scrollHide = resolveLumenSiteHeaderScrollHide(scrollHide, {
        headerHeight: root.offsetHeight,
        pinned: behavior.isOpen || root.matches(':focus-within'),
        scrollY: view.scrollY
      })

      root.toggleAttribute('data-scroll-hidden', scrollHide.hidden)
    }

    view.addEventListener('scroll', updateScrolled, { passive: true, signal: abort.signal })
    root.addEventListener('focusin', updateScrolled, { signal: abort.signal })

    updateScrolled()
  }

  return {
    close: options => {
      behavior.close(options)
    },
    destroy: () => {
      abort.abort()

      delete root.dataset.state

      root.removeAttribute('data-scrolled')
      root.removeAttribute('data-scroll-hidden')

      behavior.restore()
    },
    get isOpen() {
      return behavior.isOpen
    },
    open: () => {
      behavior.open()
    },
    toggle: () => {
      behavior.toggle()
    }
  }
}
