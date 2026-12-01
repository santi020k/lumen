import type { ReactNode, RefObject } from 'react'
import { isValidElement, useEffect, useLayoutEffect, useRef } from 'react'

export interface TourStep {
  content: ReactNode
  id?: string
  target: string
  title?: ReactNode
}

const describeTourNode = (node: ReactNode): string => {
  if (typeof node === 'string' || typeof node === 'number') return String(node)

  if (Array.isArray(node)) return node.map(describeTourNode).join('')

  if (isValidElement<{ children?: ReactNode }>(node)) {
    const typeName = typeof node.type === 'string' ? node.type : 'el'

    return `${typeName}:${describeTourNode(node.props.children)}`
  }

  return ''
}

const resolveTourBaseKey = (stepItem: TourStep): string => {
  const trimmedId = stepItem.id?.trim()

  if (trimmedId) return `id:${trimmedId}`

  const title = describeTourNode(stepItem.title)
  const content = describeTourNode(stepItem.content)

  return `step:${stepItem.target}\u0000${title}\u0000${content}`
}

export const resolveTourStepKeys = (steps: readonly TourStep[]): string[] => {
  const seen = new Map<string, number>()

  return steps.map(stepItem => {
    const baseKey = resolveTourBaseKey(stepItem)
    const count = (seen.get(baseKey) ?? 0) + 1

    seen.set(baseKey, count)

    return count === 1 ? baseKey : `${baseKey}#${String(count)}`
  })
}

export const resolveTourStepEntries = (
  steps: readonly TourStep[]
): { key: string, step: TourStep }[] => {
  const keys = resolveTourStepKeys(steps)

  return steps.map((step, index) => ({
    key: keys.at(index) ?? '',
    step
  }))
}

const focusableSelector = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(',')

export const resolveTourHiddenOpen = (hidden: boolean | undefined): boolean => hidden === false

export const clampTourStep = (stepIndex: number, count: number): number => {
  if (count <= 0 || !Number.isFinite(stepIndex)) return 0

  return Math.max(0, Math.min(Math.trunc(stepIndex), count - 1))
}

export const findTourTarget = (
  ownerDocument: Document,
  selector: string | undefined
): HTMLElement | null => {
  if (!selector) return null

  try {
    return ownerDocument.querySelector<HTMLElement>(selector)
  } catch {
    return null
  }
}

const isTourElementVisible = (element: HTMLElement, boundary: HTMLElement): boolean => {
  if (typeof element.checkVisibility === 'function') {
    return element.checkVisibility({ visibilityProperty: true })
  }

  const visibility = getComputedStyle(element).visibility

  if (visibility === 'hidden' || visibility === 'collapse') return false

  let current: HTMLElement | null = element

  while (current) {
    if (getComputedStyle(current).display === 'none') return false

    if (current === boundary) break

    current = current.parentElement
  }

  return true
}

export const getTourFocusable = (step: HTMLElement): HTMLElement[] => [
  ...step.querySelectorAll<HTMLElement>(focusableSelector)
].filter(element => (
  !element.matches(':disabled') &&
  !element.closest('[hidden], [inert]') &&
  isTourElementVisible(element, step)
))

export const getTourActiveElement = (root: HTMLElement): Element | null => {
  const owner = root.ownerDocument
  const scope = root.getRootNode()
  const shadowRoot = owner.defaultView?.ShadowRoot

  if (shadowRoot && scope instanceof shadowRoot) return scope.activeElement ?? owner.activeElement

  return owner.activeElement
}

export const restoreTourFocus = (root: HTMLElement, previousFocus: Element | null): void => {
  const htmlElement = root.ownerDocument.defaultView?.HTMLElement

  if (htmlElement && previousFocus instanceof htmlElement && previousFocus.isConnected) {
    previousFocus.focus({ preventScroll: true })
  }
}

export const positionAndFocusTourStep = (
  root: HTMLElement,
  popover: HTMLElement,
  activeStep: number
): void => {
  const steps = [...root.querySelectorAll<HTMLElement>('[data-ui-tour-step]')]
  const stepNode = steps[activeStep]
  const target = findTourTarget(root.ownerDocument, stepNode?.dataset.target)

  if (target) {
    const rect = target.getBoundingClientRect()

    popover.style.top = `${rect.bottom + 8}px`

    popover.style.left = `${rect.left}px`
  }

  const focusTarget = (stepNode ? getTourFocusable(stepNode)[0] : undefined) ?? popover

  focusTarget.focus({ preventScroll: true })
}

export const useTourEscapeListener = (
  rootRef: RefObject<HTMLElement | null>,
  open: boolean,
  onClose: () => void
): void => {
  const closeRef = useRef(onClose)

  useLayoutEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const root = rootRef.current

    if (!open || !root) return

    const ownerDocument = root.ownerDocument

    const onKeyDown = (event: globalThis.KeyboardEvent): void => {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.key !== 'Escape'
      ) return

      event.preventDefault()

      closeRef.current()
    }

    ownerDocument.addEventListener('keydown', onKeyDown)

    return () => {
      ownerDocument.removeEventListener('keydown', onKeyDown)
    }
  }, [open, rootRef])
}

export const useTourOpenerListener = (
  rootRef: RefObject<HTMLElement | null>,
  id: string | undefined,
  onOpen: () => void
): void => {
  const openRef = useRef(onOpen)

  useLayoutEffect(() => {
    openRef.current = onOpen
  }, [onOpen])

  useEffect(() => {
    const root = rootRef.current

    if (!id || !root) return

    const ownerDocument = root.ownerDocument
    const elementConstructor = ownerDocument.defaultView?.Element
    const expectedSelector = `#${id}`

    const onDocumentClick = (event: globalThis.MouseEvent): void => {
      if (event.defaultPrevented || !elementConstructor || !(event.target instanceof elementConstructor)) return

      const opener = event.target.closest('[data-ui-tour-open]')

      if (opener?.getAttribute('data-ui-tour-open') !== expectedSelector) return

      openRef.current()
    }

    ownerDocument.addEventListener('click', onDocumentClick)

    return () => {
      ownerDocument.removeEventListener('click', onDocumentClick)
    }
  }, [id, rootRef])
}
