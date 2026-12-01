// @vitest-environment jsdom
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { RouteProgress } from './route-progress.js'

Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)

let root: Root | undefined
let host: HTMLElement

beforeEach(() => {
  vi.useFakeTimers()

  host = document.createElement('div')

  document.body.append(host)
})

afterEach(() => {
  act(() => {
    root?.unmount()
  })

  root = undefined

  document.body.replaceChildren()

  vi.useRealTimers()
})

const render = (node: ReactNode): void => {
  act(() => {
    root ??= createRoot(host)

    root.render(node)
  })
}

const bar = (): HTMLElement => {
  const element = host.querySelector<HTMLElement>('[data-ui-route-progress]')

  if (!element) throw new Error('Expected a route progress bar')

  return element
}

const advance = (ms: number): void => {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

const value = (): number => Number(bar().style.getPropertyValue('--ui-route-progress-value'))

describe('RouteProgress', () => {
  test('server-renders an idle bar hidden from assistive technology', () => {
    const html = renderToStaticMarkup(<RouteProgress active={false} />)

    expect(html).toContain('class="ui-route-progress"')
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain('data-state="idle"')
    expect(html).toContain('data-ui-owner="react"')
    expect(html).not.toContain('role=')
  })

  test('shows a named progressbar after the delay and completes when active turns false', () => {
    render(<RouteProgress active label="Loading article" />)

    expect(bar().dataset.state).toBe('pending')
    expect(bar().getAttribute('aria-hidden')).toBe('true')

    advance(150)

    expect(bar().getAttribute('role')).toBe('progressbar')
    expect(bar().getAttribute('aria-label')).toBe('Loading article')

    const first = value()

    advance(600)

    expect(value()).toBeGreaterThan(first)

    render(<RouteProgress active={false} label="Loading article" />)

    expect(bar().dataset.state).toBe('complete')

    advance(250)

    expect(bar().dataset.state).toBe('idle')
    expect(bar().hasAttribute('role')).toBe(false)
  })

  test('never flashes when the transition ends inside the delay', () => {
    render(<RouteProgress active delay={300} />)

    advance(200)

    render(<RouteProgress active={false} delay={300} />)

    advance(1000)

    expect(bar().dataset.state).toBe('idle')
    expect(bar().hasAttribute('role')).toBe(false)
  })

  test('stays static without trickling when motion is reduced', () => {
    const view = document.defaultView

    if (!view) throw new Error('Expected a window')

    Reflect.set(view, 'matchMedia', (query: string) => ({ matches: query.includes('reduce') }))

    render(<RouteProgress active delay={0} />)

    const shown = value()

    advance(2000)

    expect(value()).toBe(shown)

    Reflect.deleteProperty(view, 'matchMedia')
  })

  test('clears its timers on unmount', () => {
    render(<RouteProgress active />)

    advance(150)

    const element = bar()

    expect(element.dataset.state).toBe('loading')

    act(() => {
      root?.unmount()
    })

    root = undefined

    const detached = element.style.getPropertyValue('--ui-route-progress-value')

    advance(2000)

    expect(element.dataset.state).toBe('idle')
    expect(element.style.getPropertyValue('--ui-route-progress-value')).toBe(detached)
  })
})
