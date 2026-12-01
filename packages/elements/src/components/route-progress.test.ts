// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'

import { defineLumenRouteProgress, LumenRouteProgressElement } from './route-progress.js'

const mount = (html: string): LumenRouteProgressElement => {
  document.body.innerHTML = html

  const element = document.body.lastElementChild

  if (!(element instanceof LumenRouteProgressElement)) throw new Error('Expected a mounted element')

  return element
}

const value = (element: HTMLElement): number => Number(element.style.getPropertyValue('--ui-route-progress-value'))

beforeAll(() => {
  defineLumenRouteProgress()
})

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  document.body.replaceChildren()

  vi.useRealTimers()
})

describe('lumen-route-progress', () => {
  test('renders an idle bar hidden from assistive technology', () => {
    const element = mount('<lumen-route-progress></lumen-route-progress>')

    expect(element.classList.contains('ui-route-progress')).toBe(true)
    expect(element.hasAttribute('data-ui-route-progress')).toBe(true)
    expect(element.querySelector('[data-slot="route-progress-bar"]')?.className).toBe('ui-route-progress__bar')
    expect(element.getAttribute('aria-hidden')).toBe('true')
    expect(element.hasAttribute('role')).toBe(false)
    expect(element.state).toBe('idle')
  })

  test('start() shows a named progressbar after the delay and done() completes it', () => {
    const element = mount('<lumen-route-progress label="Loading docs" delay="200"></lumen-route-progress>')

    element.start()

    vi.advanceTimersByTime(150)

    expect(element.state).toBe('pending')
    expect(element.getAttribute('aria-hidden')).toBe('true')

    vi.advanceTimersByTime(50)

    expect(element.getAttribute('role')).toBe('progressbar')
    expect(element.getAttribute('aria-label')).toBe('Loading docs')

    element.done()

    expect(element.state).toBe('complete')

    vi.advanceTimersByTime(250)

    expect(element.state).toBe('idle')
    expect(element.hasAttribute('role')).toBe(false)
  })

  test('the active attribute drives the bar and a label change renames it', () => {
    const element = mount('<lumen-route-progress></lumen-route-progress>')

    element.setAttribute('active', '')

    vi.advanceTimersByTime(150)

    expect(element.state).toBe('loading')

    element.setAttribute('label', 'Cargando')

    expect(element.getAttribute('aria-label')).toBe('Cargando')

    element.removeAttribute('active')

    expect(element.state).toBe('complete')
  })

  test('a navigation that ends inside the delay never shows', () => {
    const element = mount('<lumen-route-progress active></lumen-route-progress>')

    vi.advanceTimersByTime(100)

    element.removeAttribute('active')

    vi.advanceTimersByTime(1000)

    expect(element.state).toBe('idle')
    expect(element.hasAttribute('role')).toBe(false)
  })

  test('does not trickle when the user prefers reduced motion', () => {
    const view = document.defaultView

    if (!view) throw new Error('Expected a window')

    Reflect.set(view, 'matchMedia', (query: string) => ({ matches: query.includes('reduce') }))

    const element = mount('<lumen-route-progress delay="0"></lumen-route-progress>')

    element.start()

    const shown = value(element)

    vi.advanceTimersByTime(2000)

    expect(value(element)).toBe(shown)

    Reflect.deleteProperty(view, 'matchMedia')
  })

  test('disconnecting clears timers and resets the bar', () => {
    const element = mount('<lumen-route-progress active delay="0"></lumen-route-progress>')

    expect(element.state).toBe('loading')

    element.remove()

    expect(vi.getTimerCount()).toBe(0)
    expect(element.getAttribute('aria-hidden')).toBe('true')
  })
})
