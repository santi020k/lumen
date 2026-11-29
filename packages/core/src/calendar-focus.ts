const calendarButtonSelector = '[data-ui-calendar-day], [data-ui-calendar-prev], [data-ui-calendar-next]'

/**
 * Safari and iOS do not focus a button on mouse press. Inside a popover-hosted Calendar that press can move
 * focus to the document body or to a focusable ancestor outside the popover, which dismisses the popover or
 * drops the roving day. Keep focus on the pressed calendar button instead; an unavailable button keeps the
 * current focus. Only primary presses on calendar buttons are affected, so keyboard roving and text selection
 * elsewhere are unchanged. Returns true when the press was handled.
 */
export const handleLumenCalendarPointerFocus = (event: MouseEvent, root: Element): boolean => {
  if (event.button !== 0 || event.defaultPrevented) return false

  const view = root.ownerDocument.defaultView
  const target = event.target

  if (!view || !(target instanceof view.Element)) return false

  const button = target.closest(calendarButtonSelector)

  if (!(button instanceof view.HTMLElement) || !root.contains(button)) return false

  // Prevent the browser's own focus change: Safari would send focus to the body or an outer focusable ancestor.
  event.preventDefault()

  const unavailable = button.matches(':disabled') || button.getAttribute('aria-disabled') === 'true'

  if (!unavailable && button.ownerDocument.activeElement !== button) button.focus({ preventScroll: true })

  return true
}

/** Binds {@link handleLumenCalendarPointerFocus} to a calendar root. Returns the cleanup. */
export const bindLumenCalendarPointerFocus = (root: HTMLElement): (() => void) => {
  const press = (event: MouseEvent) => {
    handleLumenCalendarPointerFocus(event, root)
  }

  root.addEventListener('mousedown', press)

  return () => {
    root.removeEventListener('mousedown', press)
  }
}

/**
 * Reports whether a calendar update dropped focus that the calendar owned before it. Callers capture `owned`
 * before re-rendering. Focus that fell back to the document (a removed button) or that sits on a calendar button
 * the update disabled (the browser will drop it) should move to the roving day; a move to another element is
 * respected.
 */
export const hasLumenCalendarLostFocus = (root: Element, owned: boolean): boolean => {
  if (!owned) return false

  const document = root.ownerDocument
  const active = document.activeElement

  if (active === null || active === document.body || active === document.documentElement) return true

  return root.contains(active) && active.matches(':disabled')
}
