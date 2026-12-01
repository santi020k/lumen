// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import {
  createLumenRouteProgressController,
  lumenRouteProgressDefaults,
  lumenRouteProgressMaxValue,
  lumenRouteProgressStartValue,
  nextLumenRouteProgressValue,
  resolveLumenRouteProgressDelay
} from './route-progress.js'

const createRoot = (): HTMLElement => {
  const root = document.createElement('div')

  root.className = 'ui-route-progress'

  root.dataset.uiRouteProgress = ''

  document.body.append(root)

  return root
}

const value = (root: HTMLElement): number => Number(root.style.getPropertyValue('--ui-route-progress-value'))

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()

  document.body.replaceChildren()
})

describe('nextLumenRouteProgressValue', () => {
  test('starts non-finite or low values at the start value', () => {
    expect(nextLumenRouteProgressValue(Number.NaN)).toBe(lumenRouteProgressStartValue)
    expect(nextLumenRouteProgressValue(Number.POSITIVE_INFINITY)).toBe(lumenRouteProgressStartValue)
    expect(nextLumenRouteProgressValue(-1)).toBe(lumenRouteProgressStartValue)
  })

  test('slows down as it approaches the cap and never passes it', () => {
    const early = nextLumenRouteProgressValue(0.1) - 0.1
    const late = nextLumenRouteProgressValue(0.9) - 0.9
    let current = 0

    expect(early).toBeGreaterThan(late)

    for (let step = 0; step < 10_000; step++) current = nextLumenRouteProgressValue(current)

    expect(current).toBe(lumenRouteProgressMaxValue)
    expect(nextLumenRouteProgressValue(1)).toBe(lumenRouteProgressMaxValue)
  })
})

describe('resolveLumenRouteProgressDelay', () => {
  test('accepts nonnegative numbers and numeric strings, otherwise the default', () => {
    expect(resolveLumenRouteProgressDelay('0')).toBe(0)
    expect(resolveLumenRouteProgressDelay(300)).toBe(300)
    expect(resolveLumenRouteProgressDelay('-5')).toBe(lumenRouteProgressDefaults.delay)
    expect(resolveLumenRouteProgressDelay('soon')).toBe(lumenRouteProgressDefaults.delay)
    expect(resolveLumenRouteProgressDelay(null)).toBe(lumenRouteProgressDefaults.delay)
  })
})

describe('createLumenRouteProgressController', () => {
  test('stays hidden from assistive technology while idle', () => {
    const root = createRoot()
    const controller = createLumenRouteProgressController(root, { reducedMotion: false })

    expect(controller.state).toBe('idle')
    expect(root.dataset.state).toBe('idle')
    expect(root.getAttribute('aria-hidden')).toBe('true')
    expect(root.hasAttribute('role')).toBe(false)
  })

  test('waits out the delay so fast page loads never flash the bar', () => {
    const root = createRoot()
    const controller = createLumenRouteProgressController(root, { reducedMotion: false })

    controller.start()

    expect(controller.state).toBe('pending')
    expect(root.getAttribute('aria-hidden')).toBe('true')

    vi.advanceTimersByTime(lumenRouteProgressDefaults.delay - 1)

    controller.done()

    expect(controller.state).toBe('idle')

    vi.advanceTimersByTime(1000)

    expect(root.hasAttribute('role')).toBe(false)
  })

  test('shows a named progressbar that trickles, then completes and hides', () => {
    const root = createRoot()
    const controller = createLumenRouteProgressController(root, { label: 'Loading docs', reducedMotion: false })

    controller.start()

    vi.advanceTimersByTime(lumenRouteProgressDefaults.delay)

    expect(controller.state).toBe('loading')
    expect(root.getAttribute('role')).toBe('progressbar')
    expect(root.getAttribute('aria-label')).toBe('Loading docs')
    expect(root.getAttribute('aria-busy')).toBe('true')
    expect(root.hasAttribute('aria-hidden')).toBe(false)
    expect(root.hasAttribute('aria-valuenow')).toBe(false)

    const first = value(root)

    vi.advanceTimersByTime(lumenRouteProgressDefaults.trickleInterval * 3)

    expect(value(root)).toBeGreaterThan(first)

    controller.done()

    expect(controller.state).toBe('complete')
    expect(value(root)).toBe(1)
    expect(root.hasAttribute('aria-busy')).toBe(false)

    vi.advanceTimersByTime(lumenRouteProgressDefaults.completeDuration)

    expect(controller.state).toBe('idle')
    expect(root.getAttribute('aria-hidden')).toBe('true')
    expect(root.hasAttribute('role')).toBe(false)
  })

  test('reads the label from data-label and restarts from the complete phase', () => {
    const root = createRoot()

    root.dataset.label = 'Cargando'

    const controller = createLumenRouteProgressController(root, { reducedMotion: false })

    controller.start({ immediate: true })

    expect(root.getAttribute('aria-label')).toBe('Cargando')

    controller.done()

    controller.start({ immediate: true })

    expect(controller.state).toBe('loading')

    vi.advanceTimersByTime(lumenRouteProgressDefaults.completeDuration * 2)

    expect(controller.state).toBe('loading')
  })

  test('shows a static bar without trickling when motion is reduced', () => {
    const root = createRoot()
    const controller = createLumenRouteProgressController(root, { reducedMotion: () => true })

    controller.start({ immediate: true })

    const shown = value(root)

    vi.advanceTimersByTime(lumenRouteProgressDefaults.trickleInterval * 10)

    expect(value(root)).toBe(shown)

    controller.done()

    vi.advanceTimersByTime(0)

    expect(controller.state).toBe('idle')
  })

  test('follows prefers-reduced-motion by default', () => {
    const matchMedia = vi.fn((query: string) => ({ matches: query.includes('reduce') }))

    const view = document.defaultView

    if (!view) throw new Error('Expected a window')

    Reflect.set(view, 'matchMedia', matchMedia)

    const root = createRoot()
    const controller = createLumenRouteProgressController(root)

    controller.start({ immediate: true })

    const shown = value(root)

    vi.advanceTimersByTime(lumenRouteProgressDefaults.trickleInterval * 5)

    expect(value(root)).toBe(shown)
    expect(matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)')

    Reflect.deleteProperty(view, 'matchMedia')
  })

  test('destroy clears pending timers and returns to idle', () => {
    const root = createRoot()
    const controller = createLumenRouteProgressController(root, { reducedMotion: false })

    controller.start({ immediate: true })

    controller.destroy()

    expect(vi.getTimerCount()).toBe(0)
    expect(controller.state).toBe('idle')
    expect(root.getAttribute('aria-hidden')).toBe('true')
  })
})
