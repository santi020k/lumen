import { useEffect, useRef, type RefObject } from 'react'

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(',')

export function getFocusable(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => el.getClientRects().length > 0 && !el.closest('[inert]')
  )
}

interface FocusTrapOptions {
  /** Called when Escape is pressed inside the trap. */
  onEscape?: () => void
  /** Element to focus when the trap activates. Defaults to the first focusable element. */
  initialFocusRef?: RefObject<HTMLElement | null>
  /** Element to focus on deactivation if the original trigger is no longer in the document. */
  finalFocusRef?: RefObject<HTMLElement | null>
  /** Marks #root as inert while active (use for content portaled outside #root). */
  inertRoot?: boolean
}

/**
 * Keeps keyboard focus inside `containerRef` while `active`, closes on Escape,
 * and returns focus to the previously focused element on deactivation.
 */
export function useFocusTrap(
  containerRef: RefObject<HTMLElement | null>,
  active: boolean,
  { onEscape, initialFocusRef, finalFocusRef, inertRoot = false }: FocusTrapOptions = {}
) {
  const onEscapeRef = useRef(onEscape)
  useEffect(() => {
    onEscapeRef.current = onEscape
  })

  useEffect(() => {
    if (!active) return
    const container = containerRef.current
    if (!container) return

    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const appRoot = inertRoot ? document.getElementById('root') : null
    appRoot?.setAttribute('inert', '')
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const initial = initialFocusRef?.current ?? getFocusable(container)[0] ?? container
    initial.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation()
        event.preventDefault()
        onEscapeRef.current?.()
        return
      }
      if (event.key !== 'Tab' || !container) return
      const items = getFocusable(container)
      const first = items[0]
      const last = items[items.length - 1]
      if (!first || !last) {
        event.preventDefault()
        container.focus()
        return
      }
      const current = document.activeElement
      if (event.shiftKey && (current === first || current === container)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && current === last) {
        event.preventDefault()
        first.focus()
      }
    }

    function handleFocusIn(event: FocusEvent) {
      if (!container) return
      if (event.target instanceof Node && !container.contains(event.target)) {
        ;(getFocusable(container)[0] ?? container).focus()
      }
    }

    container.addEventListener('keydown', handleKeyDown)
    document.addEventListener('focusin', handleFocusIn)

    return () => {
      container.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('focusin', handleFocusIn)
      appRoot?.removeAttribute('inert')
      document.body.style.overflow = previousOverflow
      const target = previous && previous.isConnected ? previous : finalFocusRef?.current
      target?.focus()
    }
  }, [active, containerRef, initialFocusRef, finalFocusRef, inertRoot])
}
