// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToStaticMarkup, renderToString } from 'react-dom/server'

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { Timer } from './index.js'

const start = Date.UTC(2026, 0, 1, 12, 0, 0)

let container: HTMLDivElement
let root: ReturnType<typeof createRoot> | undefined

const query = (selector: string): HTMLElement => {
  const element = container.querySelector(selector)

  if (!(element instanceof HTMLElement)) throw new Error(`Expected ${selector}`)

  return element
}

const setHidden = (hidden: boolean): void => {
  Object.defineProperty(document, 'hidden', { configurable: true, value: hidden })

  act(() => {
    document.dispatchEvent(new Event('visibilitychange'))
  })
}

const advance = (ms: number): void => {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

const render = (element: React.ReactElement): void => {
  root = createRoot(container)

  act(() => {
    root?.render(element)
  })
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

  vi.useFakeTimers()

  vi.setSystemTime(start)

  Object.defineProperty(document, 'hidden', { configurable: true, value: false })

  container = document.createElement('div')

  document.body.append(container)
})

afterEach(() => {
  act(() => {
    root?.unmount()
  })

  root = undefined

  container.remove()

  vi.useRealTimers()

  vi.unstubAllGlobals()
})

describe('Timer', () => {
  test('server-renders timer semantics and the value at render time', () => {
    const html = renderToStaticMarkup(<Timer aria-label="Offer ends in" now={start} to={start + 3_723_000} />)

    expect(html).toContain('role="timer"')
    expect(html).toContain('aria-live="off"')
    expect(html).toContain('aria-label="Offer ends in"')
    expect(html).toContain('data-state="running"')
    expect(html).toContain('data-ui-timer="true"')
    expect(html).toContain('<time class="ui-timer__value" data-slot="timer-value" dateTime="PT1H2M3S">01:02:03</time>')
    expect(html).toContain('aria-live="polite"')
  })

  test('renders the placeholder for invalid input', () => {
    const html = renderToStaticMarkup(<Timer to="2026-01-01T12:00:00" />)

    expect(html).toContain('data-state="invalid"')
    expect(html).toContain('>--:--</time>')
    expect(html).not.toContain('dateTime=')
  })

  test('ticks and calls onComplete exactly once', () => {
    const onComplete = vi.fn()

    render(<Timer format="units" onComplete={onComplete} to={start + 2500} units={['minutes', 'seconds']} />)

    expect(query('time').textContent).toBe('3s')

    advance(500)

    expect(query('time').textContent).toBe('2s')

    advance(2000)

    expect(query('time').textContent).toBe('0s')
    expect(query('[data-ui-timer]').dataset.state).toBe('complete')
    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)

    advance(10_000)

    expect(onComplete).toHaveBeenCalledTimes(1)
  })

  test('keeps counting elapsed time, pauses while hidden, and resyncs', () => {
    render(<Timer from={new Date(start)} mode="elapsed" />)

    advance(3000)

    expect(query('time').textContent).toBe('00:00:03')

    setHidden(true)

    advance(60_000)

    expect(query('time').textContent).toBe('00:00:03')
    expect(vi.getTimerCount()).toBe(0)

    setHidden(false)

    expect(query('time').textContent).toBe('00:01:03')
  })

  test('throttles announcements to once per minute', () => {
    render(<Timer announce="minute" to={start + 125_000} />)

    const announcer = query('[data-slot="timer-announcer"]')

    expect(announcer.textContent).toBe('')

    advance(4000)

    expect(announcer.textContent).toBe('')

    advance(1000)

    expect(announcer.textContent).toBe('2 minutes')

    advance(30_000)

    expect(announcer.textContent).toBe('2 minutes')

    advance(30_000)

    expect(announcer.textContent).toBe('1 minute')

    advance(60_000)

    expect(announcer.textContent).toBe('Timer complete')
  })

  test('stops ticking on unmount', () => {
    render(<Timer mode="elapsed" from={start} />)

    expect(vi.getTimerCount()).toBe(1)

    act(() => {
      root?.unmount()
    })

    root = undefined

    expect(vi.getTimerCount()).toBe(0)
  })

  test('hydrates without mismatch warnings and then shows the live client value', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    container.innerHTML = renderToString(<Timer mode="elapsed" from={start - 5000} />)

    expect(container.textContent).toBe('00:00:05')

    // The client hydrates ten seconds after the server rendered.
    vi.setSystemTime(start + 10_000)

    let hydrated: ReturnType<typeof hydrateRoot> | undefined

    act(() => {
      hydrated = hydrateRoot(container, <Timer mode="elapsed" from={start - 5000} />)
    })

    expect(errors).not.toHaveBeenCalled()
    expect(query('time').textContent).toBe('00:00:15')

    act(() => {
      hydrated?.unmount()
    })

    errors.mockRestore()
  })
})
