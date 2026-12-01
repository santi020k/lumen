// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { cleanupRouteProgress, initRouteProgress } from './runtime/features/route-progress.js'

const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), 'utf8')

// Mirrors the RouteProgress.astro output so the runtime is exercised against the real contract.
const renderedBar = (attributes = 'data-astro-transitions'): string => `
<div aria-hidden="true" class="ui-route-progress" ${attributes} data-delay="150" data-label="Loading page" data-slot="route-progress" data-state="idle" data-ui-route-progress>
  <div class="ui-route-progress__bar" data-slot="route-progress-bar"></div>
</div>`

const bar = (): HTMLElement => {
  const element = document.querySelector<HTMLElement>('[data-ui-route-progress]')

  if (!element) throw new Error('Expected a route progress bar')

  return element
}

const value = (): number => Number(bar().style.getPropertyValue('--ui-route-progress-value'))

const dispatch = (name: string, target: EventTarget = document): void => {
  target.dispatchEvent(new Event(name, { bubbles: true }))
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  // End any navigation a test left open so module state never leaks between tests.
  dispatch('astro:page-load')

  cleanupRouteProgress()

  document.body.replaceChildren()

  vi.useRealTimers()
})

describe('RouteProgress', () => {
  test('renders an idle bar hidden from assistive technology without a progressbar role', async () => {
    const source = await read('./components/RouteProgress.astro')

    expect(source).toContain('aria-hidden="true"')
    expect(source).toContain('data-ui-route-progress\n')
    expect(source).toContain('data-state="idle"')
    expect(source).toContain('data-slot="route-progress-bar"')
    expect(source).not.toContain('role=')
  })

  test('starts on astro:before-preparation after the delay and finishes on astro:page-load', () => {
    document.body.innerHTML = renderedBar()

    initRouteProgress(document)

    dispatch('astro:before-preparation')

    expect(bar().dataset.state).toBe('pending')
    expect(bar().getAttribute('aria-hidden')).toBe('true')

    vi.advanceTimersByTime(150)

    expect(bar().getAttribute('role')).toBe('progressbar')
    expect(bar().getAttribute('aria-label')).toBe('Loading page')

    dispatch('astro:page-load')

    expect(bar().dataset.state).toBe('complete')

    vi.advanceTimersByTime(250)

    expect(bar().dataset.state).toBe('idle')
    expect(bar().hasAttribute('role')).toBe(false)
  })

  test('never flashes for a navigation that finishes inside the delay', () => {
    document.body.innerHTML = renderedBar()

    initRouteProgress(document)

    dispatch('astro:before-preparation')

    vi.advanceTimersByTime(100)

    dispatch('astro:page-load')

    vi.advanceTimersByTime(1000)

    expect(bar().dataset.state).toBe('idle')
    expect(bar().hasAttribute('role')).toBe(false)
  })

  test('keeps showing across the swap on the incoming bar', () => {
    document.body.innerHTML = renderedBar()

    initRouteProgress(document)

    dispatch('astro:before-preparation')

    // The loader cleans every controller up before the swap, then the new page arrives.
    cleanupRouteProgress()

    document.body.innerHTML = renderedBar()

    dispatch('astro:after-swap')

    expect(bar().dataset.state).toBe('loading')
    expect(bar().getAttribute('role')).toBe('progressbar')
  })

  test('ignores Astro navigation when astroTransitions is off but honors programmatic events', () => {
    document.body.innerHTML = renderedBar('')

    initRouteProgress(document)

    dispatch('astro:before-preparation')

    vi.advanceTimersByTime(500)

    expect(bar().dataset.state).toBe('idle')

    dispatch('ui:route-progress-start', bar())

    vi.advanceTimersByTime(150)

    expect(bar().dataset.state).toBe('loading')

    dispatch('ui:route-progress-done')

    expect(bar().dataset.state).toBe('complete')
  })

  test('does not trickle when the user prefers reduced motion', () => {
    const view = document.defaultView

    if (!view) throw new Error('Expected a window')

    Reflect.set(view, 'matchMedia', (query: string) => ({ matches: query.includes('reduce') }))

    document.body.innerHTML = renderedBar()

    initRouteProgress(document)

    dispatch('ui:route-progress-start')

    vi.advanceTimersByTime(150)

    const shown = value()

    vi.advanceTimersByTime(2000)

    expect(value()).toBe(shown)

    Reflect.deleteProperty(view, 'matchMedia')
  })

  test('cleanup clears every timer and skips bars owned by another adapter', () => {
    document.body.innerHTML = `${renderedBar()}<div data-ui-owner="react">${renderedBar()}</div>`

    initRouteProgress(document)

    dispatch('ui:route-progress-start')

    vi.advanceTimersByTime(150)

    const owned = document.querySelectorAll<HTMLElement>('[data-ui-route-progress]')[1]

    expect(owned?.dataset.state).toBe('idle')

    cleanupRouteProgress()

    expect(vi.getTimerCount()).toBe(0)
    expect(bar().dataset.state).toBe('idle')
  })
})
