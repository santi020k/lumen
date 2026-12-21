import { bindLumenSplitTextLines } from '@santi020k/lumen-core'
import { createLumenRevealController } from '@santi020k/lumen-core/reveal'

import { queryScope } from '../scope.js'

const revealControllers = new Map<HTMLElement, { destroy: () => void }>()

/** Roots the shared reveal controller drives; odometer reels roll in CSS once revealed. */
const revealSelector = [
  '[data-ui-scroll-reveal]',
  '[data-ui-reveal-group]',
  '[data-ui-split-text][data-trigger="visible"]',
  '[data-ui-animated-number][data-variant="odometer"]'
].join(', ')

const animatedNumberCleanups = new Map<HTMLElement, () => void>()
const splitLineCleanups = new Map<HTMLElement, () => void>()

const initScrollReveals = (scope: ParentNode): void => {
  for (const [root, controller] of revealControllers) {
    if (!root.isConnected) {
      controller.destroy()

      revealControllers.delete(root)
    }
  }

  for (const root of queryScope(scope, revealSelector)) {
    if (revealControllers.has(root) || root.dataset.uiScrollRevealBound === 'true') continue

    if (root.matches('[data-ui-reveal-group]')) {
      for (const [index, child] of [...root.children].entries()) {
        if (child instanceof HTMLElement) child.style.setProperty('--ui-reveal-index', String(index))
      }
    }

    const raw = root.dataset.uiRevealThreshold

    revealControllers.set(
      root,
      createLumenRevealController(root, {
        once: root.dataset.uiRevealOnce !== 'false',
        ...(raw === undefined ? {} : { threshold: Number(raw) })
      })
    )
  }
}

export const cleanupMotionControllers = (): void => {
  for (const controller of revealControllers.values()) controller.destroy()

  revealControllers.clear()

  for (const cleanup of animatedNumberCleanups.values()) cleanup()

  animatedNumberCleanups.clear()

  for (const cleanup of splitLineCleanups.values()) cleanup()

  splitLineCleanups.clear()
}

/** SplitText by="line" groups its rendered words by line once they are laid out. */
const initSplitTextLines = (scope: ParentNode): void => {
  for (const [root, cleanup] of splitLineCleanups) {
    if (!root.isConnected) {
      cleanup()

      splitLineCleanups.delete(root)
    }
  }

  for (const root of queryScope(scope, '[data-ui-split-text][data-by="line"]')) {
    if (!splitLineCleanups.has(root)) splitLineCleanups.set(root, bindLumenSplitTextLines(root))
  }
}

const createNumberFormatter = (root: HTMLElement): ((value: number) => string) => {
  const decimals = Math.max(0, Math.min(20, Number(root.dataset.uiAnimatedNumberDecimals) || 0))
  const prefix = root.dataset.uiAnimatedNumberPrefix ?? ''
  const suffix = root.dataset.uiAnimatedNumberSuffix ?? ''

  const formatter = new Intl.NumberFormat(root.dataset.uiAnimatedNumberLocale || undefined, {
    maximumFractionDigits: decimals,
    minimumFractionDigits: decimals,
    useGrouping: root.dataset.uiAnimatedNumberGrouping !== 'false'
  })

  return (value: number): string => `${prefix}${formatter.format(value)}${suffix}`
}

const initAnimatedNumbers = (scope: ParentNode): void => {
  for (const [root, cleanup] of animatedNumberCleanups) {
    if (!root.isConnected) {
      cleanup()

      animatedNumberCleanups.delete(root)
    }
  }

  // Odometer reels roll in CSS once the shared reveal controller sees them.
  for (const root of queryScope(scope, '[data-ui-animated-number]:not([data-variant="odometer"])')) {
    if (root.dataset.uiBound === 'true') continue

    const output = root.querySelector<HTMLElement>('[data-ui-animated-number-output]')
    const from = Number(root.dataset.uiAnimatedNumberFrom)
    const value = Number(root.dataset.uiAnimatedNumberValue)

    if (!output || !Number.isFinite(from) || !Number.isFinite(value)) continue

    root.dataset.uiBound = 'true'

    const format = createNumberFormatter(root)

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || typeof IntersectionObserver === 'undefined') {
      output.textContent = format(value)

      animatedNumberCleanups.set(root, () => {
        delete root.dataset.uiBound
      })

      continue
    }

    output.textContent = format(from)

    let frame = 0
    let cancelled = false

    const observer = new IntersectionObserver(
      entries => {
        if (cancelled || !entries.some(entry => entry.isIntersecting)) return

        observer.disconnect()

        const durationValue = getComputedStyle(root).getPropertyValue('--ui-motion-duration').trim()

        const parsedDuration = Number.parseFloat(durationValue)
        let durationMs = 300

        if (Number.isFinite(parsedDuration)) {
          durationMs = durationValue.endsWith('ms') ? parsedDuration : parsedDuration * 1000
        }

        const startedAt = performance.now()

        const update = (now: number): void => {
          if (cancelled) return

          frame = 0

          const progress = Math.min(1, (now - startedAt) / Math.max(1, durationMs))
          const eased = 1 - (1 - progress) ** 3

          output.textContent = format(from + (value - from) * eased)

          if (progress < 1) {
            frame = requestAnimationFrame(update)
          } else {
            animatedNumberCleanups.delete(root)
          }
        }

        frame = requestAnimationFrame(update)
      },
      { threshold: 0.15 }
    )

    animatedNumberCleanups.set(root, () => {
      cancelled = true

      observer.disconnect()

      if (frame) cancelAnimationFrame(frame)

      frame = 0

      delete root.dataset.uiBound
    })

    observer.observe(root)
  }
}

export const initMotionControllers = (scope: ParentNode): void => {
  initScrollReveals(scope)

  initSplitTextLines(scope)

  initAnimatedNumbers(scope)
}

export const runtimeController = { init: initMotionControllers, cleanup: cleanupMotionControllers }
