// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import {
  createLumenTimerController,
  createLumenTimerFormatter,
  createLumenTimerTicker,
  formatLumenTimerIsoDuration,
  getLumenTimerAnnouncement,
  getLumenTimerSeconds,
  getLumenTimerSnapshot,
  getLumenTimerTickDelay,
  type LumenTimerController,
  lumenTimerCompleteEvent,
  lumenTimerPlaceholder,
  parseLumenTimerInstant,
  resolveLumenTimerAnnounce,
  resolveLumenTimerConfig,
  resolveLumenTimerFormat,
  resolveLumenTimerMode,
  resolveLumenTimerUnits,
  splitLumenTimerDuration
} from './timer.js'

const start = Date.UTC(2026, 0, 1, 12, 0, 0)

const setHidden = (hidden: boolean): void => {
  Object.defineProperty(document, 'hidden', { configurable: true, value: hidden })

  document.dispatchEvent(new Event('visibilitychange'))
}

describe('parseLumenTimerInstant', () => {
  it('accepts dates, epoch milliseconds, and offset ISO 8601 date-times', () => {
    expect(parseLumenTimerInstant(new Date(start))).toBe(start)
    expect(parseLumenTimerInstant(start)).toBe(start)
    expect(parseLumenTimerInstant(String(start))).toBe(start)
    expect(parseLumenTimerInstant(' -1000 ')).toBe(-1000)
    expect(parseLumenTimerInstant('2026-01-01T12:00:00Z')).toBe(start)
    expect(parseLumenTimerInstant('2026-01-01T07:00:00-05:00')).toBe(start)
    expect(parseLumenTimerInstant('2026-01-01T12:00Z')).toBe(start)
    expect(parseLumenTimerInstant('2026-01-01T12:00:00.250Z')).toBe(start + 250)
    expect(parseLumenTimerInstant('2026-01-01')).toBe(Date.UTC(2026, 0, 1))
  })

  it('rejects invalid, ambiguous, and out-of-range input without throwing', () => {
    for (const value of [
      undefined,
      null,
      '',
      '   ',
      'soon',
      'March 7 2026',
      '2026-13-45T99:99:99Z',
      '2026-01-01T12:00:00',
      Number.NaN,
      Number.POSITIVE_INFINITY,
      8.64e15 + 1,
      '99999999999999999',
      new Date(Number.NaN),
      {},
      [],
      true,
      `2026-01-01T12:00:00${'0'.repeat(10_000)}Z`
    ])
      expect(parseLumenTimerInstant(value)).toBeUndefined()
  })

  it('stays linear on adversarial-length input', () => {
    const input = `${'1'.repeat(200_000)}-`
    const startedAt = performance.now()

    expect(parseLumenTimerInstant(input)).toBeUndefined()
    expect(resolveLumenTimerUnits('elapsed', `${', '.repeat(200_000)}days`)).toEqual(['hours', 'minutes', 'seconds'])
    expect(performance.now() - startedAt).toBeLessThan(500)
  })
})

describe('timer math', () => {
  it('rounds a countdown up and elapsed time down, clamping at zero', () => {
    expect(getLumenTimerSeconds('countdown', start + 1500, start)).toBe(2)
    expect(getLumenTimerSeconds('countdown', start + 1, start)).toBe(1)
    expect(getLumenTimerSeconds('countdown', start, start)).toBe(0)
    expect(getLumenTimerSeconds('countdown', start - 5000, start)).toBe(0)
    expect(getLumenTimerSeconds('elapsed', start, start + 1999)).toBe(1)
    expect(getLumenTimerSeconds('elapsed', start + 5000, start)).toBe(0)
    expect(getLumenTimerSeconds('elapsed', start, Number.NaN)).toBe(0)
  })

  it('uses absolute milliseconds, so daylight-saving transitions do not matter', () => {
    // 2026-03-08 is a US daylight-saving change; the gap is still exactly 24 hours of milliseconds.
    const before = Date.parse('2026-03-08T06:00:00Z')
    const after = Date.parse('2026-03-09T06:00:00Z')

    expect(getLumenTimerSeconds('countdown', after, before)).toBe(86_400)
  })

  it('aligns ticks to the next displayed second', () => {
    expect(getLumenTimerTickDelay(start, start)).toBe(1000)
    expect(getLumenTimerTickDelay(start, start + 250)).toBe(750)
    expect(getLumenTimerTickDelay(start + 1250, start)).toBe(250)
    expect(getLumenTimerTickDelay(start, Number.NaN)).toBe(1000)
  })

  it('splits into requested units with the largest unit absorbing overflow', () => {
    expect(splitLumenTimerDuration(93_784)).toEqual({ days: 1, hours: 2, minutes: 3, seconds: 4 })
    expect(splitLumenTimerDuration(93_784, ['hours', 'minutes', 'seconds'])).toEqual({
      days: 0,
      hours: 26,
      minutes: 3,
      seconds: 4
    })
    expect(splitLumenTimerDuration(93_784, ['minutes'])).toEqual({ days: 0, hours: 0, minutes: 1563, seconds: 0 })
    expect(splitLumenTimerDuration(-5)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 })
    expect(splitLumenTimerDuration(Number.NaN)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 })
    expect(splitLumenTimerDuration(8.64e12).days).toBe(100_000_000)
  })

  it('formats ISO 8601 durations', () => {
    expect(formatLumenTimerIsoDuration({ days: 0, hours: 1, minutes: 2, seconds: 3 })).toBe('PT1H2M3S')
    expect(formatLumenTimerIsoDuration({ days: 2, hours: 4, minutes: 0, seconds: 0 })).toBe('P2DT4H')
    expect(formatLumenTimerIsoDuration({ days: 3, hours: 0, minutes: 0, seconds: 0 })).toBe('P3D')
    expect(formatLumenTimerIsoDuration({ days: 0, hours: 0, minutes: 0, seconds: 0 })).toBe('PT0S')
    expect(formatLumenTimerIsoDuration({ days: 0, hours: 36, minutes: 0, seconds: 1 })).toBe('PT36H1S')
  })

  it('resolves units in canonical order with mode defaults', () => {
    expect(resolveLumenTimerUnits('countdown')).toEqual(['days', 'hours', 'minutes', 'seconds'])
    expect(resolveLumenTimerUnits('elapsed')).toEqual(['hours', 'minutes', 'seconds'])
    expect(resolveLumenTimerUnits('elapsed', ['seconds', 'minutes', 'minutes', 'weeks'])).toEqual([
      'minutes',
      'seconds'
    ])
    expect(resolveLumenTimerUnits('countdown', 'hours, seconds minutes')).toEqual(['hours', 'minutes', 'seconds'])
    expect(resolveLumenTimerUnits('countdown', 'weeks')).toEqual(['days', 'hours', 'minutes', 'seconds'])
  })
})

describe('createLumenTimerFormatter', () => {
  const parts = { days: 0, hours: 1, minutes: 2, seconds: 3 }

  it('formats clock, unit, and spoken text', () => {
    const formatter = createLumenTimerFormatter('en')

    expect(formatter.clock(parts, ['hours', 'minutes', 'seconds'])).toBe('01:02:03')
    expect(formatter.clock(parts, ['days', 'hours', 'minutes', 'seconds'])).toBe('01:02:03')
    expect(formatter.clock({ ...parts, days: 2 }, ['days', 'hours', 'minutes', 'seconds'])).toBe('02:01:02:03')
    expect(formatter.clock({ ...parts, hours: 120 }, ['hours', 'minutes', 'seconds'])).toBe('120:02:03')
    expect(formatter.units(parts, ['days', 'hours', 'minutes', 'seconds'])).toBe('1h 2m 3s')
    expect(formatter.units({ days: 0, hours: 0, minutes: 0, seconds: 0 }, ['hours', 'minutes', 'seconds'])).toBe('0s')
    expect(formatter.spoken(parts, ['hours', 'minutes'])).toBe('1 hour, 2 minutes')
  })

  it('localizes digits and unit labels, and falls back for malformed locales', () => {
    expect(createLumenTimerFormatter('es').units(parts, ['minutes'])).toBe('2min')
    expect(createLumenTimerFormatter('ar-EG').clock(parts, ['minutes', 'seconds'])).toBe('٠٢:٠٣')
    expect(() => createLumenTimerFormatter('not a locale!!')).not.toThrow()
    expect(resolveLumenTimerConfig({ locale: 'not a locale!!' }).locale).toBeUndefined()
  })
})

describe('getLumenTimerSnapshot', () => {
  it('renders a countdown, its completion, and elapsed time', () => {
    const countdown = resolveLumenTimerConfig({ to: start + 3_723_000 })

    expect(getLumenTimerSnapshot(countdown, start)).toMatchObject({
      dateTime: 'PT1H2M3S',
      state: 'running',
      text: '01:02:03'
    })

    expect(getLumenTimerSnapshot(countdown, start + 3_723_000)).toMatchObject({
      dateTime: 'PT0S',
      state: 'complete',
      text: '00:00:00'
    })

    const elapsed = resolveLumenTimerConfig({ format: 'units', from: start, mode: 'elapsed' })

    expect(getLumenTimerSnapshot(elapsed, start + 10 * 86_400_000)).toMatchObject({
      dateTime: 'PT240H',
      state: 'running',
      text: '240h 0m 0s'
    })
  })

  it('renders the placeholder for invalid input', () => {
    const snapshot = getLumenTimerSnapshot(resolveLumenTimerConfig({ to: 'tomorrow' }), start)

    expect(snapshot).toMatchObject({ dateTime: undefined, state: 'invalid', text: lumenTimerPlaceholder })
    expect(getLumenTimerSnapshot(resolveLumenTimerConfig({ to: start }), Number.NaN).state).toBe('invalid')
  })

  it('reads the matching instant for each mode', () => {
    expect(resolveLumenTimerConfig({ from: start, mode: 'countdown' }).instant).toBeUndefined()
    expect(resolveLumenTimerConfig({ from: start, mode: 'elapsed' }).instant).toBe(start)
    expect(resolveLumenTimerMode('sideways')).toBe('countdown')
    expect(resolveLumenTimerAnnounce('loud')).toBe('off')
    expect(resolveLumenTimerFormat(42)).toBe('clock')
  })
})

describe('getLumenTimerAnnouncement', () => {
  const config = resolveLumenTimerConfig({ announce: 'minute', to: start + 180_000 })
  const at = (offset: number) => getLumenTimerSnapshot(config, start + offset)

  it('is silent on the first render and while off', () => {
    expect(getLumenTimerAnnouncement(config, undefined, at(0))).toBeUndefined()
    expect(getLumenTimerAnnouncement({ ...config, announce: 'off' }, at(0), at(61_000))).toBeUndefined()
  })

  it('announces at most once per minute and at completion', () => {
    expect(getLumenTimerAnnouncement(config, at(0), at(1000))).toBeUndefined()
    expect(getLumenTimerAnnouncement(config, at(59_000), at(60_000))).toBe('2 minutes')
    expect(getLumenTimerAnnouncement(config, at(60_000), at(61_000))).toBeUndefined()
    expect(getLumenTimerAnnouncement(config, at(179_000), at(180_000))).toBe('Timer complete')
    expect(getLumenTimerAnnouncement(config, at(180_000), at(181_000))).toBeUndefined()
  })

  it('complete mode only speaks the completion label', () => {
    const complete = { ...config, announce: 'complete' as const, completeLabel: 'Offer ended' }

    expect(getLumenTimerAnnouncement(complete, at(59_000), at(60_000))).toBeUndefined()
    expect(getLumenTimerAnnouncement(complete, at(179_000), at(180_000))).toBe('Offer ended')
  })
})

describe('createLumenTimerTicker', () => {
  beforeEach(() => {
    vi.useFakeTimers()

    vi.setSystemTime(start)

    Object.defineProperty(document, 'hidden', { configurable: true, value: false })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('ticks on the returned delay, pauses while hidden, and resyncs on visibility', () => {
    const tick = vi.fn(() => 1000)
    const ticker = createLumenTimerTicker(tick, document)

    ticker.start()

    expect(tick).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(3000)

    expect(tick).toHaveBeenCalledTimes(4)

    setHidden(true)

    vi.advanceTimersByTime(10_000)

    expect(tick).toHaveBeenCalledTimes(4)
    expect(vi.getTimerCount()).toBe(0)

    setHidden(false)

    expect(tick).toHaveBeenCalledTimes(5)

    ticker.stop()

    vi.advanceTimersByTime(5000)

    setHidden(false)

    expect(tick).toHaveBeenCalledTimes(5)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('stops when the tick returns undefined', () => {
    const tick = vi.fn((): number | undefined => undefined)

    createLumenTimerTicker(tick, document).start()

    vi.advanceTimersByTime(5000)

    expect(tick).toHaveBeenCalledTimes(1)
  })
})

describe('createLumenTimerController', () => {
  const controllers: LumenTimerController[] = []

  const mount = (options: Parameters<typeof createLumenTimerController>[1]) => {
    document.body.innerHTML = `<span data-ui-timer role="timer" aria-live="off">
      <time data-slot="timer-value">x</time>
      <span data-slot="timer-announcer" aria-live="polite"></span>
    </span>`

    const root = document.querySelector<HTMLElement>('[data-ui-timer]')
    const value = document.querySelector<HTMLElement>('[data-slot="timer-value"]')
    const announcer = document.querySelector<HTMLElement>('[data-slot="timer-announcer"]')

    if (!root || !value || !announcer) throw new Error('Expected timer fixture')

    const controller = createLumenTimerController(root, options)

    controllers.push(controller)

    return { announcer, controller, root, value }
  }

  beforeEach(() => {
    vi.useFakeTimers()

    vi.setSystemTime(start)

    Object.defineProperty(document, 'hidden', { configurable: true, value: false })
  })

  afterEach(() => {
    for (const controller of controllers.splice(0)) controller.destroy()

    vi.useRealTimers()

    document.body.replaceChildren()
  })

  it('counts down, completes once, and stops ticking', () => {
    const { controller, root, value } = mount({ to: start + 2500, units: ['minutes', 'seconds'] })
    const onComplete = vi.fn()

    root.addEventListener(lumenTimerCompleteEvent, onComplete)

    expect(value.textContent).toBe('00:03')
    expect(value.getAttribute('datetime')).toBe('PT3S')
    expect(root.dataset.state).toBe('running')

    vi.advanceTimersByTime(500)

    expect(value.textContent).toBe('00:02')

    vi.advanceTimersByTime(2000)

    expect(value.textContent).toBe('00:00')
    expect(root.dataset.state).toBe('complete')
    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)

    vi.advanceTimersByTime(10_000)

    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(controller.snapshot.state).toBe('complete')
  })

  it('does not fire completion for a countdown that already ended', () => {
    const onComplete = vi.fn()

    document.addEventListener(lumenTimerCompleteEvent, onComplete)

    const { root } = mount({ to: start - 1000 })

    expect(root.dataset.state).toBe('complete')
    expect(onComplete).not.toHaveBeenCalled()

    document.removeEventListener(lumenTimerCompleteEvent, onComplete)
  })

  it('fires completion after a hidden tab resyncs past zero', () => {
    const { root, value } = mount({ to: start + 5000 })
    const onComplete = vi.fn()

    root.addEventListener(lumenTimerCompleteEvent, onComplete)

    setHidden(true)

    vi.advanceTimersByTime(60_000)

    expect(value.textContent).toBe('00:00:05')

    setHidden(false)

    expect(value.textContent).toBe('00:00:00')
    expect(onComplete).toHaveBeenCalledTimes(1)
  })

  it('keeps counting elapsed time and throttles minute announcements', () => {
    const { announcer, value } = mount({ announce: 'minute', from: start - 58_000, mode: 'elapsed' })

    expect(value.textContent).toBe('00:00:58')
    expect(announcer.textContent).toBe('')

    vi.advanceTimersByTime(2000)

    expect(announcer.textContent).toBe('1 minute')

    announcer.textContent = ''

    vi.advanceTimersByTime(30_000)

    expect(announcer.textContent).toBe('')

    vi.advanceTimersByTime(30_000)

    expect(value.textContent).toBe('00:02:00')
    expect(announcer.textContent).toBe('2 minutes')
  })

  it('renders the placeholder for invalid input and does not tick', () => {
    const { root, value } = mount({ to: 'not a date' })

    expect(value.textContent).toBe(lumenTimerPlaceholder)
    expect(value.hasAttribute('datetime')).toBe(false)
    expect(root.dataset.state).toBe('invalid')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('updates options and stops on destroy', () => {
    const { controller, value } = mount({ to: start + 10_000 })

    controller.update({ format: 'units', to: start + 65_000 })

    expect(value.textContent).toBe('1m 5s')

    controller.destroy()

    vi.advanceTimersByTime(5000)

    expect(value.textContent).toBe('1m 5s')
    expect(vi.getTimerCount()).toBe(0)
  })
})
