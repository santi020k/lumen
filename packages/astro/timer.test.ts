// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'

import { lumenTimerCompleteEvent, lumenTimerPlaceholder } from '@santi020k/lumen-core'
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'
import { cleanupTimers, initTimers } from './runtime/features/timer.js'
import { runtimeFeatures } from './runtime/features.js'

const start = Date.UTC(2026, 0, 1, 12, 0, 0)

const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), 'utf8')

// Mirrors the Timer.astro output so the runtime is exercised against the real contract.
const renderedTimer = (attributes: string, text = '00:00:05'): string => `
<span class="ui-timer" role="timer" aria-live="off" data-slot="timer" data-state="running" data-ui-timer ${attributes}>
  <time class="ui-timer__value" data-slot="timer-value" datetime="PT5S">${text}</time>
  <span class="ui-sr-only" data-slot="timer-announcer" aria-live="polite" aria-atomic="true"></span>
</span>`

const queryRequired = (selector: string): HTMLElement => {
  const element = document.querySelector(selector)

  if (!(element instanceof HTMLElement)) throw new Error(`Expected ${selector}`)

  return element
}

const setHidden = (hidden: boolean): void => {
  Object.defineProperty(document, 'hidden', { configurable: true, value: hidden })

  document.dispatchEvent(new Event('visibilitychange'))
}

beforeEach(() => {
  vi.useFakeTimers()

  vi.setSystemTime(start)

  Object.defineProperty(document, 'hidden', { configurable: true, value: false })
})

afterEach(() => {
  cleanupTimers()

  vi.useRealTimers()

  document.body.replaceChildren()
})

describe('Timer', () => {
  it('server-renders the value with timer semantics and serialized options', async () => {
    const source = await read('./components/Timer.astro')

    expect(source).toContain('role="timer"')
    expect(source).toContain('aria-live="off"')
    expect(source).toContain('data-ui-timer\n')
    expect(source).toContain('data-state={snapshot.state}')
    expect(source).toContain(
      '<time class="ui-timer__value" data-slot="timer-value" datetime={snapshot.dateTime}>{snapshot.text}</time>'
    )
    expect(source).toContain('aria-live="polite" aria-atomic="true"')
    expect(source).toContain('data-ui-timer-instant={config.instant}')
    expect(source).toContain('Date.now()')
    expect(source).toContain("import '../styles/components/timer.css'")
  })

  it('registers a runtime feature with cleanup', () => {
    const feature = runtimeFeatures.find(candidate => candidate.name === 'timer')

    expect(feature?.selector).toBe('[data-ui-timer]')
  })

  it('ticks, completes once, and stops', () => {
    document.body.innerHTML = renderedTimer(
      `data-ui-timer-mode="countdown" data-ui-timer-instant="${start + 2500}" data-ui-timer-units="minutes seconds"`
    )

    const root = queryRequired('[data-ui-timer]')
    const value = queryRequired('[data-slot="timer-value"]')
    const onComplete = vi.fn()

    document.addEventListener(lumenTimerCompleteEvent, onComplete)

    initTimers(document)

    expect(value.textContent).toBe('00:03')

    vi.advanceTimersByTime(500)

    expect(value.textContent).toBe('00:02')
    expect(value.getAttribute('datetime')).toBe('PT2S')

    vi.advanceTimersByTime(5000)

    expect(value.textContent).toBe('00:00')
    expect(root.dataset.state).toBe('complete')
    expect(onComplete).toHaveBeenCalledTimes(1)

    initTimers(document)

    vi.advanceTimersByTime(5000)

    expect(onComplete).toHaveBeenCalledTimes(1)

    document.removeEventListener(lumenTimerCompleteEvent, onComplete)
  })

  it('pauses while hidden and resyncs on visibility', () => {
    document.body.innerHTML = renderedTimer(`data-ui-timer-mode="elapsed" data-ui-timer-instant="${start}"`)

    const value = queryRequired('[data-slot="timer-value"]')

    initTimers(document)

    setHidden(true)

    vi.advanceTimersByTime(90_000)

    expect(value.textContent).toBe('00:00:00')
    expect(vi.getTimerCount()).toBe(0)

    setHidden(false)

    expect(value.textContent).toBe('00:01:30')
  })

  it('announces completion only once in complete mode', () => {
    document.body.innerHTML = renderedTimer(
      `data-ui-timer-instant="${start + 61_000}" data-ui-timer-announce="complete" data-ui-timer-complete-label="Sale over"`
    )

    const announcer = queryRequired('[data-slot="timer-announcer"]')

    initTimers(document)

    vi.advanceTimersByTime(30_000)

    expect(announcer.textContent).toBe('')

    vi.advanceTimersByTime(31_000)

    expect(announcer.textContent).toBe('Sale over')
  })

  it('renders the placeholder for invalid input and cleans up', () => {
    document.body.innerHTML = renderedTimer('data-ui-timer-mode="countdown"', lumenTimerPlaceholder)

    const root = queryRequired('[data-ui-timer]')
    const value = queryRequired('[data-slot="timer-value"]')

    initTimers(document)

    expect(value.textContent).toBe(lumenTimerPlaceholder)
    expect(value.hasAttribute('datetime')).toBe(false)
    expect(root.dataset.state).toBe('invalid')

    document.body.innerHTML = renderedTimer(`data-ui-timer-mode="elapsed" data-ui-timer-instant="${start}"`)

    initTimers(document)

    expect(vi.getTimerCount()).toBe(1)

    cleanupTimers()

    expect(vi.getTimerCount()).toBe(0)
  })

  it('leaves React and Elements instances to their owners', () => {
    document.body.innerHTML = renderedTimer(`data-ui-owner="react" data-ui-timer-instant="${start}"`, 'server')

    initTimers(document)

    expect(queryRequired('[data-slot="timer-value"]').textContent).toBe('server')
  })
})
