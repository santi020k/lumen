/** How a Sidebar behaves on narrow viewports. */
export type LumenSidebarCollapse = 'none' | 'sheet'

/** Which way a SidebarTrigger moves its sidebar. */
export type LumenSidebarTriggerAction = 'close' | 'toggle'

/**
 * Viewport query below which a `collapse="sheet"` Sidebar leaves the page flow and opens as an
 * off-canvas popover. Keep it in step with the `48rem` media queries in the sidebar stylesheet.
 */
export const lumenSidebarCollapseQuery = '(width < 48rem)'

/** Attributes a collapsible Sidebar root renders on the server and the client. */
export interface LumenSidebarCollapseAttributes {
  'data-collapse'?: 'sheet'
  'data-ui-sidebar'?: ''
  popover?: 'auto'
}

/** Resolves the root attributes for a Sidebar `collapse` value; `none` adds nothing. */
export const resolveLumenSidebarCollapse = (
  collapse: LumenSidebarCollapse | undefined
): LumenSidebarCollapseAttributes =>
  collapse === 'sheet' ? { 'data-collapse': 'sheet', 'data-ui-sidebar': '', popover: 'auto' } : {}

/** Native `popovertargetaction` for a SidebarTrigger action. */
export const resolveLumenSidebarTriggerAction = (action: LumenSidebarTriggerAction | undefined): 'hide' | 'toggle' =>
  action === 'close' ? 'hide' : 'toggle'

/** Default accessible name for a SidebarTrigger without custom content. */
export const resolveLumenSidebarTriggerLabel = (
  action: LumenSidebarTriggerAction | undefined,
  label: string | null | undefined
): string => {
  const text = typeof label === 'string' ? label.trim() : ''

  if (text) return text

  return action === 'close' ? 'Close menu' : 'Menu'
}

export interface LumenSidebarController {
  /** Hides the off-canvas sidebar. The browser returns focus to the trigger when it was inside. */
  close: () => void
  /** Removes listeners and the `data-state` hook; the native popover keeps working. */
  destroy: () => void
  readonly isOpen: boolean
  /** Shows the off-canvas sidebar. Does nothing while the viewport keeps it in the page flow. */
  open: () => void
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

/**
 * Enhances a `collapse="sheet"` Sidebar. The native popover already opens from its trigger and
 * closes on Escape or an outside press without script; the controller also closes it when a link
 * inside is followed, when focus leaves it, and when the viewport grows past the collapse query.
 */
export const createLumenSidebarController = (root: HTMLElement): LumenSidebarController => {
  const view = root.ownerDocument.defaultView
  const supported = root.hasAttribute('popover') && 'showPopover' in root
  const narrow = view && typeof view.matchMedia === 'function' ? view.matchMedia(lumenSidebarCollapseQuery) : null
  const abort = new AbortController()
  const { signal } = abort

  const hide = (): void => {
    if (!isPopoverOpen(root)) return

    try {
      root.hidePopover()
    } catch {
      /* already hidden */
    }
  }

  const controller: LumenSidebarController = {
    close: hide,
    destroy: () => {
      abort.abort()

      delete root.dataset.state
    },
    get isOpen() {
      return supported && isPopoverOpen(root)
    },
    open: () => {
      if (!supported || isPopoverOpen(root) || narrow?.matches === false) return

      try {
        root.showPopover()
      } catch {
        /* disconnected or already shown */
      }
    }
  }

  if (!supported) return controller

  root.dataset.state = isPopoverOpen(root) ? 'open' : 'closed'

  root.addEventListener(
    'toggle',
    event => {
      if (event.target !== root) return

      root.dataset.state = isPopoverOpen(root) ? 'open' : 'closed'
    },
    { signal }
  )

  // Following a link should leave the destination with the sheet closed, including client routing.
  root.addEventListener(
    'click',
    event => {
      if (!isPopoverOpen(root) || !isPlainActivation(event)) return

      if (event.target instanceof Element && event.target.closest('a[href]')) hide()
    },
    { signal }
  )

  // The sheet is not modal, so keep focus from moving behind it.
  root.addEventListener(
    'focusout',
    event => {
      const next = event.relatedTarget

      if (next instanceof Node && !root.contains(next)) hide()
    },
    { signal }
  )

  narrow?.addEventListener(
    'change',
    () => {
      if (!narrow.matches) hide()
    },
    { signal }
  )

  return controller
}
