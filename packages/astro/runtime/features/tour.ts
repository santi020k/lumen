import { getFocusable } from '../panels.js'
import { queryScope } from '../scope.js'

const tourCleanups = new Map<HTMLElement, () => void>()

export const cleanupTours = (): void => {
  for (const cleanup of tourCleanups.values()) cleanup()

  tourCleanups.clear()
}

const findTarget = (selector: string | undefined): HTMLElement | null => {
  if (!selector) return null

  try {
    return document.querySelector<HTMLElement>(selector)
  } catch {
    return null
  }
}

const bindTours = (root: HTMLElement): void => {
  if (root.dataset.uiBound === 'true') return

  const popover = root.querySelector<HTMLElement>('[data-ui-tour-popover]')
  const steps = [...root.querySelectorAll<HTMLElement>('[data-ui-tour-step]')]

  if (!popover || !steps.length) return

  root.dataset.uiBound = 'true'

  const abort = new AbortController()
  const { signal } = abort
  let index = 0
  let previousFocus: Element | null = null

  const focusStep = (): void => {
    const step = steps[index]
    const target = (step ? getFocusable(step)[0] : undefined) ?? popover

    target.focus({ preventScroll: true })
  }

  const positionStep = (): void => {
    const step = steps[index]

    if (!step) return

    for (const [stepIndex, node] of steps.entries()) {
      node.hidden = stepIndex !== index
    }

    const target = findTarget(step.dataset.target)

    if (target) {
      const rect = target.getBoundingClientRect()

      const gap = 8
      // Measure at the leading edge before absolute positioning can shrink the popover.
      popover.style.left = `${gap}px`
      const height = popover.offsetHeight
      const below = rect.bottom + gap
      const top = below + height + gap <= window.innerHeight ? below : rect.top - height - gap
      const clamp = (value: number, limit: number) => Math.max(gap, Math.min(value, limit - gap))

      popover.style.top = `${clamp(top, window.innerHeight - height)}px`
      popover.style.left = `${clamp(rect.left, window.innerWidth - popover.offsetWidth)}px`
    }
  }

  const open = (): void => {
    if (root.hidden) previousFocus = root.ownerDocument.activeElement

    root.hidden = false

    index = 0

    positionStep()

    focusStep()
  }

  const close = (): void => {
    if (root.hidden) return

    root.hidden = true

    const restore = previousFocus

    previousFocus = null

    if (restore instanceof HTMLElement && restore.isConnected) {
      restore.focus({ preventScroll: true })
    }
  }

  root.addEventListener(
    'click',
    event => {
      const target = event.target

      if (!(target instanceof HTMLElement)) return

      if (target.closest('[data-ui-tour-next]')) {
        if (index < steps.length - 1) {
          index += 1

          positionStep()

          focusStep()
        } else {
          close()
        }
      } else if (target.closest('[data-ui-tour-prev]')) {
        if (index > 0) {
          index -= 1

          positionStep()

          focusStep()
        }
      } else if (target.closest('[data-ui-tour-close]') || target.hasAttribute('data-ui-tour-backdrop')) {
        close()
      }
    },
    { signal }
  )

  document.addEventListener(
    'keydown',
    event => {
      if (root.hidden || event.defaultPrevented || event.isComposing || event.key !== 'Escape') return

      event.preventDefault()

      close()
    },
    { signal }
  )

  const opener = root.id
    ? (Array.from(document.querySelectorAll<HTMLElement>('[data-ui-tour-open]')).find(
        el => el.getAttribute('data-ui-tour-open') === `#${root.id}`
      ) ?? null)
    : null

  if (opener) {
    opener.addEventListener('click', open, { signal })
  }

  const lumenTourWindow = window as Window & { LumenTours?: Record<string, () => void> }

  lumenTourWindow.LumenTours = lumenTourWindow.LumenTours ?? {}

  const tourId = root.id

  if (tourId) {
    lumenTourWindow.LumenTours[tourId] = open
  }

  tourCleanups.set(root, () => {
    abort.abort()

    delete root.dataset.uiBound

    if (tourId && lumenTourWindow.LumenTours?.[tourId] === open) {
      Reflect.deleteProperty(lumenTourWindow.LumenTours, tourId)
    }
  })
}

export const initTours = (scope: ParentNode): void => {
  for (const [root, cleanup] of tourCleanups) {
    if (!root.isConnected) {
      cleanup()

      tourCleanups.delete(root)
    }
  }

  for (const root of queryScope(scope, '[data-ui-tour]')) bindTours(root)
}

export const runtimeController = { init: initTours, cleanup: cleanupTours }
