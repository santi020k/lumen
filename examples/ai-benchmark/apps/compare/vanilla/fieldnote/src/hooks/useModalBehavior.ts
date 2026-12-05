import { useEffect, useRef, type RefObject } from 'react'

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(',')

export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => element.getClientRects().length > 0
  )
}

interface ModalBehaviorOptions {
  /** The element that should contain focus while open. */
  containerRef: RefObject<HTMLElement | null>
  onClose: () => void
  /** Element to focus when opened. Defaults to the first focusable element. */
  initialFocusRef?: RefObject<HTMLElement | null>
  /** Element to return focus to on close. Defaults to whatever was focused when opened. */
  returnFocusRef?: RefObject<HTMLElement | null>
  /** Used if the return target no longer exists (for example, a deleted row). */
  fallbackFocusRef?: RefObject<HTMLElement | null>
}

function isUsableTarget(element: HTMLElement | null | undefined): element is HTMLElement {
  return element != null && element.isConnected && element !== document.body
}

/**
 * Shared behaviour for modal surfaces (dialogs and the navigation drawer):
 * makes the app inert, traps Tab focus, closes on Escape and restores focus.
 * The modal itself must be portalled outside of #root.
 */
export function useModalBehavior({
  containerRef,
  onClose,
  initialFocusRef,
  returnFocusRef,
  fallbackFocusRef
}: ModalBehaviorOptions): void {
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const appRoot = document.getElementById('root')
    appRoot?.setAttribute('inert', '')

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const initial = initialFocusRef?.current ?? getFocusableElements(container)[0] ?? container
    initial.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (event.defaultPrevented) return
        event.preventDefault()
        onCloseRef.current()
        return
      }

      if (event.key !== 'Tab') return

      const focusable = getFocusableElements(container)
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement

      if (!first || !last) {
        event.preventDefault()
        container.focus()
        return
      }

      const outside = !(active instanceof Node) || !container.contains(active)

      if (event.shiftKey) {
        if (active === first || active === container || outside) {
          event.preventDefault()
          last.focus()
        }
      } else if (active === last || outside) {
        event.preventDefault()
        first.focus()
      }
    }

    const handleFocusIn = (event: FocusEvent) => {
      if (event.target instanceof Node && !container.contains(event.target)) {
        const target = getFocusableElements(container)[0] ?? container
        target.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('focusin', handleFocusIn)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('focusin', handleFocusIn)
      appRoot?.removeAttribute('inert')
      document.body.style.overflow = previousOverflow

      const candidates = [returnFocusRef?.current, previouslyFocused, fallbackFocusRef?.current]
      const target = candidates.find(isUsableTarget)
      target?.focus()
    }
    // The modal is mounted only while open, so behaviour is set up once per mount;
    // refs are read at mount/unmount time on purpose.
  }, [containerRef, initialFocusRef, returnFocusRef, fallbackFocusRef])
}
