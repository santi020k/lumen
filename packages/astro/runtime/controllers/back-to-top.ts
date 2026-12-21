import { queryScope } from '../scope.js'

const focusableSelector =
  'a[href], area[href], button, input, select, textarea, iframe, summary, [contenteditable=""], [contenteditable="true"], [tabindex]'

const resolveFocusTarget = (selector: string | undefined): HTMLElement | undefined => {
  if (!selector) return undefined

  try {
    const target = document.querySelector(selector)

    return target instanceof HTMLElement ? target : undefined
  } catch {
    return undefined
  }
}

/** Move focus to a landmark, making it programmatically focusable only for as long as it holds focus. */
const focusLandmark = (target: HTMLElement): void => {
  if (!target.matches(focusableSelector)) {
    target.setAttribute('tabindex', '-1')

    target.addEventListener(
      'blur',
      () => {
        if (target.getAttribute('tabindex') === '-1') target.removeAttribute('tabindex')
      },
      { once: true }
    )
  }

  target.focus({ preventScroll: true })
}

const parseRevealAfter = (value: string | undefined): number | undefined => {
  if (value === undefined || value.trim() === '') return undefined

  const parsed = Number(value)

  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined
}

const prefersReducedMotion = (): boolean =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const backToTopControllers = new Map<HTMLButtonElement, () => void>()

const bindBackToTop = (button: HTMLButtonElement): (() => void) => {
  const abort = new AbortController()
  const { signal } = abort
  const revealAfter = parseRevealAfter(button.dataset.uiBackToTopReveal)
  const focusSelector = button.dataset.uiBackToTopFocus
  let frame: number | undefined

  button.addEventListener(
    'click',
    () => {
      window.scrollTo({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', top: 0 })

      const target = resolveFocusTarget(focusSelector)

      if (target) focusLandmark(target)
    },
    { signal }
  )

  if (revealAfter === undefined)
    return () => {
      abort.abort()
    }

  const update = (): void => {
    frame = undefined

    const shouldShow = window.scrollY > revealAfter
    const hasFocus = button.ownerDocument.activeElement === button

    if (!shouldShow && hasFocus) {
      const target = resolveFocusTarget(focusSelector)

      // Without a focus target, keep a focused control visible until keyboard focus moves on.
      if (!target) return

      focusLandmark(target)
    }

    button.dataset.state = shouldShow ? 'visible' : 'hidden'

    button.toggleAttribute('inert', !shouldShow)
  }

  const schedule = (): void => {
    frame ??= window.requestAnimationFrame(update)
  }

  window.addEventListener('scroll', schedule, { passive: true, signal })

  window.addEventListener('resize', schedule, { passive: true, signal })

  button.addEventListener('blur', schedule, { signal })

  update()

  return () => {
    abort.abort()

    if (frame !== undefined) window.cancelAnimationFrame(frame)

    frame = undefined
  }
}

export const initBackToTopButtons = (scope: ParentNode): void => {
  for (const button of queryScope(scope, '[data-ui-back-to-top]', 'button')) {
    if (button.dataset.uiBound === 'true') continue

    button.dataset.uiBound = 'true'

    backToTopControllers.set(button, bindBackToTop(button))
  }
}

export const cleanupBackToTopButtons = (): void => {
  for (const [button, destroy] of backToTopControllers) {
    destroy()

    delete button.dataset.uiBound
  }

  backToTopControllers.clear()
}

export const runtimeController = { init: initBackToTopButtons, cleanup: cleanupBackToTopButtons }
