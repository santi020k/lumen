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

type FocusScope = Document | ShadowRoot

const isFocusScope = (node: Node): node is FocusScope => 'activeElement' in node && 'querySelectorAll' in node

const focusScopeOf = (root: HTMLElement): FocusScope | null => {
  const scope = root.getRootNode()

  return isFocusScope(scope) ? scope : null
}

const focusWithoutScroll = (element: HTMLElement): void => {
  try {
    element.focus({ preventScroll: true })
  } catch {
    /* not focusable */
  }
}

// Matched by attribute so long or special IDs never pass through a selector.
const targetsRoot = (node: HTMLElement, root: HTMLElement): boolean =>
  ('popoverTargetElement' in node && node.popoverTargetElement === root) ||
  (root.id !== '' && node.getAttribute('popovertarget') === root.id)

const isRendered = (element: Element): boolean => element.getClientRects().length > 0

// A trigger for this sidebar, inside or outside it, that the current layout no longer renders.
const isHiddenTrigger = (node: unknown, root: HTMLElement): boolean =>
  node instanceof HTMLElement && node.hasAttribute('popovertarget') && targetsRoot(node, root) && !isRendered(node)

const isCurrent = (link: Element): boolean => {
  const current = link.getAttribute('aria-current')?.trim().toLowerCase()

  return Boolean(current) && current !== 'false'
}

// The first rendered link in the sidebar, preferring the current page.
const findNavigationLink = (root: HTMLElement): HTMLElement | null => {
  const links = Array.from(root.querySelectorAll('a[href]')).filter(
    (node): node is HTMLElement => node instanceof HTMLElement && node.closest('[inert]') === null && isRendered(node)
  )

  return links.find(isCurrent) ?? links[0] ?? null
}

// The trigger outside the sidebar that opens it. A close-only trigger can't reopen the sheet, so it
// is skipped.
const findExternalToggle = (root: HTMLElement, scope: FocusScope): HTMLElement | null => {
  const candidates: HTMLElement[] = []

  for (const node of Array.from(scope.querySelectorAll('[popovertarget]'))) {
    if (!(node instanceof HTMLElement) || !node.isConnected || root.contains(node)) continue

    if (!targetsRoot(node, root)) continue

    if (node.getAttribute('popovertargetaction')?.trim().toLowerCase() === 'hide') continue

    if (node.hasAttribute('disabled') || node.hidden || node.inert) continue

    candidates.push(node)
  }

  return candidates.find(node => node.getClientRects().length > 0) ?? candidates[0] ?? null
}

/**
 * Enhances a `collapse="sheet"` Sidebar. The native popover already opens from its trigger and
 * closes on Escape or an outside press without script; the controller also closes it when a link
 * inside is followed, when focus leaves it, and when the viewport grows past the collapse query.
 *
 * Focus survives viewport changes: when the viewport narrows and the in-flow sidebar holding focus
 * leaves the page, focus moves to its external trigger and the sheet stays closed; when it widens
 * while the open sheet holds focus, focus stays on the same element in the restored page flow.
 * A hidden menu trigger hands focus to the current page link or the first rendered link. When
 * it widens while a sheet trigger the wide layout hides holds focus, focus moves to the first rendered
 * sidebar link, preferring the current page.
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

  // Some browsers blur the in-flow sidebar after the query already matches but before its change
  // event; that blur is remembered only until the next change so an unrelated resize never acts on it.
  let blurredByCollapse = false

  // The sheet is not modal, so keep focus from moving behind it.
  root.addEventListener(
    'focusout',
    event => {
      const next = event.relatedTarget

      if (next instanceof Node) {
        if (!root.contains(next)) hide()
      } else if (narrow?.matches && !isPopoverOpen(root)) {
        blurredByCollapse = true
      }
    },
    { signal }
  )

  // Widening hides the sheet triggers. A browser may drop focus from one after the query stops
  // matching but before its change event; only a blur from a trigger the layout no longer renders
  // counts, so an intentional blur is left alone. Like the collapse blur, it lasts until the next change.
  let blurredTrigger = false
  const blurScope: EventTarget = focusScopeOf(root) ?? root.ownerDocument

  blurScope.addEventListener(
    'focusout',
    event => {
      if (!narrow || narrow.matches) return

      if ('relatedTarget' in event && event.relatedTarget instanceof Node) return

      if (isHiddenTrigger(event.target, root)) blurredTrigger = true
    },
    { signal }
  )

  narrow?.addEventListener(
    'change',
    () => {
      const blurred = blurredByCollapse
      const triggerBlurred = blurredTrigger
      const scope = root.isConnected ? focusScopeOf(root) : null
      const active = scope?.activeElement ?? null

      blurredByCollapse = false
      blurredTrigger = false

      if (!scope) return

      if (narrow.matches) {
        const lostFocus = blurred && (!active || active === root.ownerDocument.body)

        if (isPopoverOpen(root) || !(lostFocus || (active && root.contains(active)))) return

        const toggle = findExternalToggle(root, scope)

        if (toggle) focusWithoutScroll(toggle)

        return
      }

      // Focus on a trigger the wide layout hides, or already dropped from one, would fall to the body.
      const restore =
        isHiddenTrigger(active, root) || (triggerBlurred && (!active || active === root.ownerDocument.body))
      const keep = !restore && active instanceof HTMLElement && root.contains(active) ? active : null

      hide()

      // Hiding returns focus to the trigger, which the wide layout hides; keep the reader in place,
      // or move them from a hidden trigger to the sidebar navigation now in the page flow.
      const target = restore ? findNavigationLink(root) : keep

      if (target?.isConnected && scope.activeElement !== target) focusWithoutScroll(target)
    },
    { signal }
  )

  return controller
}
