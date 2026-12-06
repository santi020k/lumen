// @vitest-environment jsdom
import { lumenTimerCompleteEvent, lumenTimerPlaceholder } from '@santi020k/lumen-core'
import { afterEach, beforeAll, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { defineLumenTimer, LumenTimerElement } from './timer.js'

const start = Date.UTC(2026, 0, 1, 12, 0, 0)

const mount = (html: string): LumenTimerElement => {
  document.body.innerHTML = html

  const element = document.body.firstElementChild

  if (!(element instanceof LumenTimerElement)) throw new Error('Expected a lumen-timer')

  return element
}

const part = (root: ParentNode, slot: string): HTMLElement => {
  const element = root.querySelector(`[data-slot="${slot}"]`)

  if (!(element instanceof HTMLElement)) throw new Error(`Expected ${slot}`)

  return element
}

const setHidden = (hidden: boolean): void => {
  Object.defineProperty(document, 'hidden', { configurable: true, value: hidden })

  document.dispatchEvent(new Event('visibilitychange'))
}

beforeAll(() => {
  defineLumenTimer()
})

beforeEach(() => {
  vi.useFakeTimers()

  vi.setSystemTime(start)

  Object.defineProperty(document, 'hidden', { configurable: true, value: false })
})

afterEach(() => {
  document.body.replaceChildren()

  vi.useRealTimers()
})

describe('lumen-timer', () => {
  it('renders timer semantics with a machine-readable duration', () => {
    const timer = mount(`<lumen-timer to="${start + 3_723_000}" units="hours minutes seconds">Loading</lumen-timer>`)
    const value = part(timer, 'timer-value')

    expect(timer.className).toBe('ui-timer')
    expect(timer.getAttribute('role')).toBe('timer')
    expect(timer.getAttribute('aria-live')).toBe('off')
    expect(timer.hasAttribute('data-ui-timer')).toBe(true)
    expect(value.localName).toBe('time')
    expect(value.textContent).toBe('01:02:03')
    expect(value.getAttribute('datetime')).toBe('PT1H2M3S')
    expect(part(timer, 'timer-announcer').getAttribute('aria-live')).toBe('polite')
    expect(timer.textContent).not.toContain('Loading')
    expect(timer.state).toBe('running')
  })

  it('ticks and fires ui:timer-complete exactly once', () => {
    const timer = mount('<lumen-timer to="2026-01-01T12:00:02Z" format="units"></lumen-timer>')
    const onComplete = vi.fn()

    timer.addEventListener(lumenTimerCompleteEvent, onComplete)

    expect(part(timer, 'timer-value').textContent).toBe('2s')

    vi.advanceTimersByTime(1000)

    expect(part(timer, 'timer-value').textContent).toBe('1s')

    vi.advanceTimersByTime(1000)

    expect(timer.dataset.state).toBe('complete')
    expect(timer.state).toBe('complete')
    expect(onComplete).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(10_000)

    expect(onComplete).toHaveBeenCalledTimes(1)
  })

  it('pauses while hidden and resyncs on visibility', () => {
    const timer = mount(`<lumen-timer mode="elapsed" from="${start}"></lumen-timer>`)

    setHidden(true)

    vi.advanceTimersByTime(3_600_000)

    expect(part(timer, 'timer-value').textContent).toBe('00:00:00')
    expect(vi.getTimerCount()).toBe(0)

    setHidden(false)

    expect(part(timer, 'timer-value').textContent).toBe('01:00:00')
  })

  it('throttles minute announcements', () => {
    const timer = mount(
      `<lumen-timer mode="elapsed" from="${start}" announce="minute" units="minutes seconds"></lumen-timer>`
    )
    const announcer = part(timer, 'timer-announcer')

    vi.advanceTimersByTime(59_000)

    expect(announcer.textContent).toBe('')

    vi.advanceTimersByTime(1000)

    expect(announcer.textContent).toBe('1 minute')

    announcer.textContent = ''

    vi.advanceTimersByTime(59_000)

    expect(announcer.textContent).toBe('')
  })

  it('reacts to attribute changes and stops on disconnect', () => {
    const timer = mount('<lumen-timer to="tomorrow"></lumen-timer>')

    expect(part(timer, 'timer-value').textContent).toBe(lumenTimerPlaceholder)
    expect(timer.dataset.state).toBe('invalid')
    expect(vi.getTimerCount()).toBe(0)

    timer.setAttribute('to', String(start + 10_000))

    expect(part(timer, 'timer-value').textContent).toBe('00:00:10')
    expect(vi.getTimerCount()).toBe(1)

    timer.remove()

    expect(vi.getTimerCount()).toBe(0)
  })
})
