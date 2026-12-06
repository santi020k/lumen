import type { KeyboardEvent } from 'react'

const focusableSelector = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(',')

const isVisible = (element: HTMLElement): boolean =>
  !element.closest('[hidden], [inert]') && element.getClientRects().length > 0

export const getFocusable = (root: HTMLElement): HTMLElement[] =>
  [...root.querySelectorAll<HTMLElement>(focusableSelector)].filter(isVisible)

/**
 * Keeps Tab and Shift+Tab cycling inside a modal surface. Native modal dialogs already make the
 * page inert; this also stops focus from escaping to the browser chrome.
 */
export const trapTabKey = (event: KeyboardEvent<HTMLElement>): void => {
  if (event.key !== 'Tab' || event.defaultPrevented) return

  const items = getFocusable(event.currentTarget)
  const first = items[0]
  const last = items.at(-1)

  if (!first || !last) {
    event.preventDefault()

    return
  }

  const active = document.activeElement

  if (event.shiftKey && (active === first || active === event.currentTarget)) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && active === last) {
    event.preventDefault()
    first.focus()
  }
}

/** Focuses an element after the current dialog lifecycle has finished restoring focus. */
export const focusLater = (resolve: () => HTMLElement | null | undefined): void => {
  window.setTimeout(() => {
    const target = resolve()

    if (target?.isConnected) target.focus()
  }, 30)
}
