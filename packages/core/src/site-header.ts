/** Scroll distance in pixels after which a site header reports `data-scrolled`. */
export const lumenSiteHeaderScrollThreshold = 8

/** Whether the page has scrolled far enough for the header to show its scrolled treatment. */
export const isLumenSiteHeaderScrolled = (
  scrollY: number,
  threshold: number = lumenSiteHeaderScrollThreshold
): boolean => Number.isFinite(scrollY) && scrollY > threshold

export interface LumenSiteHeaderController {
  /** Closes the collapsed menu. `restoreFocus` returns focus to the menu toggle. */
  close: (options?: { restoreFocus?: boolean }) => void
  /** Removes listeners and restores the no-script markup state. */
  destroy: () => void
  readonly isOpen: boolean
  open: () => void
  toggle: () => void
}

let nextPanelId = 0

const createPanelId = (ownerDocument: Document): string => {
  let candidate: string

  do {
    nextPanelId += 1

    candidate = `ui-site-header-panel-${nextPanelId}`
  } while (ownerDocument.getElementById(candidate))

  return candidate
}

/**
 * Enhances rendered SiteHeader markup. Without this controller the toggle stays hidden and the
 * navigation remains visible, wrapping below the brand on narrow widths.
 */
export const createLumenSiteHeaderController = (root: HTMLElement): LumenSiteHeaderController => {
  const owned = (selector: string): HTMLElement | undefined =>
    Array.from(root.querySelectorAll<HTMLElement>(selector)).find(
      element => element.closest('[data-ui-site-header]') === root
    )

  const toggleButton = owned('[data-ui-site-header-toggle]')
  const panel = owned('[data-slot="site-header-panel"]')
  const view = root.ownerDocument.defaultView
  const abort = new AbortController()
  const { signal } = abort
  let resizeObserver: ResizeObserver | undefined
  let expanded = false

  const render = (): void => {
    root.dataset.state = expanded ? 'open' : 'closed'

    toggleButton?.setAttribute('aria-expanded', String(expanded))
  }

  // The toggle is hidden by CSS once the header is wide enough to show the full navigation.
  const isCollapsedLayout = (): boolean =>
    toggleButton !== undefined && view !== null && view.getComputedStyle(toggleButton).display !== 'none'

  const controller: LumenSiteHeaderController = {
    close: ({ restoreFocus = false } = {}) => {
      if (!expanded) return

      expanded = false

      render()

      if (restoreFocus) toggleButton?.focus({ preventScroll: true })
    },
    destroy: () => {
      abort.abort()

      resizeObserver?.disconnect()

      expanded = false

      delete root.dataset.state

      delete root.dataset.collapsible

      root.removeAttribute('data-scrolled')

      if (toggleButton) {
        toggleButton.hidden = true

        toggleButton.setAttribute('aria-expanded', 'false')
      }
    },
    get isOpen() {
      return expanded
    },
    open: () => {
      if (expanded || !toggleButton) return

      expanded = true

      render()
    },
    toggle: () => {
      if (expanded) controller.close()
      else controller.open()
    }
  }

  if (toggleButton && panel) {
    panel.id ||= createPanelId(root.ownerDocument)

    toggleButton.setAttribute('aria-controls', panel.id)

    toggleButton.hidden = false

    root.dataset.collapsible = 'true'

    render()

    toggleButton.addEventListener(
      'click',
      () => {
        controller.toggle()
      },
      { signal }
    )

    root.addEventListener(
      'keydown',
      event => {
        if (!expanded || event.defaultPrevented || event.isComposing || event.key !== 'Escape') return

        event.preventDefault()

        controller.close({ restoreFocus: true })
      },
      { signal }
    )

    // Following a link inside the menu should leave the page with the menu closed.
    panel.addEventListener(
      'click',
      event => {
        if (event.target instanceof Element && event.target.closest('a[href]')) controller.close()
      },
      { signal }
    )

    const closeWhenWide = (): void => {
      if (expanded && !isCollapsedLayout()) controller.close()
    }

    view?.addEventListener('resize', closeWhenWide, { passive: true, signal })

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(closeWhenWide)

      resizeObserver.observe(root)
    }
  }

  if (view) {
    const updateScrolled = (): void => {
      root.toggleAttribute('data-scrolled', isLumenSiteHeaderScrolled(view.scrollY))
    }

    view.addEventListener('scroll', updateScrolled, { passive: true, signal })

    updateScrolled()
  }

  return controller
}
