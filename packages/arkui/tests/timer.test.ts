import { describe, expect, it } from 'vitest'
import {
  createLumenTimerFormatter,
  getLumenTimerSnapshot,
  getLumenTimerTickDelay,
  LumenTimerSession,
  parseLumenTimerInstant,
  resolveLumenTimerConfig,
  resolveLumenTimerUnits,
  splitLumenTimerDuration
} from '../src/main/ets/components/Timer'

describe('native timer pure contract', () => {
  it('normalizes invalid instants and modes without inventing time', () => {
    expect(parseLumenTimerInstant(Number.NaN)).toBeUndefined()
    expect(parseLumenTimerInstant(8.64e15 + 1)).toBeUndefined()
    expect(parseLumenTimerInstant('2026-12-01T10:00')).toBeUndefined()
    expect(parseLumenTimerInstant('2026-12-01T10:00:00Z')).toBe(Date.UTC(2026, 11, 1, 10))
    expect(getLumenTimerSnapshot(resolveLumenTimerConfig({ to: Number.NaN }), 0).text).toBe('--:--')
    expect(getLumenTimerSnapshot(resolveLumenTimerConfig({ to: 1000 }), Number.NaN).state).toBe('invalid')
  })
  it('rounds countdown up and elapsed down, including less than one second boundaries', () => {
    const countdown = resolveLumenTimerConfig({ to: 1500 })
    expect(getLumenTimerSnapshot(countdown, 501).seconds).toBe(1)
    expect(getLumenTimerSnapshot(countdown, 1499).state).toBe('running')
    expect(getLumenTimerSnapshot(countdown, 1500).state).toBe('complete')
    const elapsed = resolveLumenTimerConfig({ mode: 'elapsed', from: 500 })
    expect(getLumenTimerSnapshot(elapsed, 1499).seconds).toBe(0)
    expect(getLumenTimerSnapshot(elapsed, 1500).seconds).toBe(1)
    expect(getLumenTimerSnapshot(elapsed, 0).state).toBe('running')
  })
  it('aligns future ticks to the instant boundary rather than accumulating drift', () => {
    expect(getLumenTimerTickDelay(1500, 1000)).toBe(500)
    expect(getLumenTimerTickDelay(1500, 1500)).toBe(1000)
    expect(getLumenTimerTickDelay(1500, 1501)).toBe(999)
    expect(getLumenTimerTickDelay(Number.NaN, 1000)).toBe(1000)
  })
  it('orders units, absorbs overflow, and omits a zero leading days field', () => {
    expect(resolveLumenTimerUnits('countdown', ['seconds', 'hours', 'hours', 'bad'])).toEqual(['hours', 'seconds'])
    expect(resolveLumenTimerUnits('elapsed', [])).toEqual(['hours', 'minutes', 'seconds'])
    expect(splitLumenTimerDuration(36 * 3600 + 62, ['hours', 'minutes', 'seconds'])).toEqual({
      days: 0,
      hours: 36,
      minutes: 1,
      seconds: 2
    })
    const config = resolveLumenTimerConfig({ to: 3661000, locale: 'en-US' })
    expect(getLumenTimerSnapshot(config, 0).text).toBe('01:01:01')
    expect(() => createLumenTimerFormatter('not_a_locale')).not.toThrow()
  })
})
describe('native timer lifecycle session', () => {
  const formatter = createLumenTimerFormatter('en-US')
  it('completes a displayed running countdown that expires before its first tick', () => {
    const config = resolveLumenTimerConfig({ to: 1000, announce: 'complete', completeLabel: 'Done' })
    const session = new LumenTimerSession()
    session.seed(config, getLumenTimerSnapshot(config, 999, formatter))
    expect(session.update(config, 1001, formatter)).toMatchObject({ completed: true, announcement: 'Done' })
    expect(session.update(config, 1002, formatter).completed).toBe(false)
  })
  it('keeps initially expired and freshly changed expired countdowns silent', () => {
    const config = resolveLumenTimerConfig({ to: 1000, announce: 'complete' })
    const session = new LumenTimerSession()
    session.seed(config, getLumenTimerSnapshot(config, 1001, formatter))
    expect(session.update(config, 1002, formatter)).toMatchObject({ completed: false, announcement: undefined })
    const target = resolveLumenTimerConfig({ to: 2000, announce: 'complete' })
    session.seed(target, getLumenTimerSnapshot(target, 3000, formatter))
    expect(session.update(target, 3001, formatter)).toMatchObject({ completed: false, announcement: undefined })
  })
  it('retains a new running target seeded while in the background until foreground resumption', () => {
    const session = new LumenTimerSession()
    const first = resolveLumenTimerConfig({ to: 1000, announce: 'complete' })
    session.update(first, 0, formatter)
    session.update(first, 1000, formatter)
    const target = resolveLumenTimerConfig({ to: 5000, announce: 'complete' })
    session.seed(target, getLumenTimerSnapshot(target, 2000, formatter))
    expect(session.update(target, 6000, formatter).completed).toBe(true)
  })
  it('preserves completion across formatting and announcement changes while allowing running digits after rollback', () => {
    const session = new LumenTimerSession()
    const config = resolveLumenTimerConfig({ to: 1000, announce: 'off' })
    session.seed(config, getLumenTimerSnapshot(config, 0, formatter))
    expect(session.update(config, 1000, formatter).completed).toBe(true)
    const changed = resolveLumenTimerConfig({ to: 1000, announce: 'minute', locale: 'es', format: 'units' })
    const spanish = createLumenTimerFormatter('es')
    session.seed(changed, getLumenTimerSnapshot(changed, 0, spanish))
    const rollback = session.update(changed, 0, spanish)
    expect(rollback.snapshot.state).toBe('running')
    expect(rollback.snapshot.seconds).toBe(1)
    expect(rollback.completed).toBe(false)
    expect(session.update(changed, 2000, spanish)).toMatchObject({ completed: false, announcement: undefined })
  })
  it('uses a fresh snapshot when changing elapsed mode to an expired countdown', () => {
    const session = new LumenTimerSession()
    session.update(resolveLumenTimerConfig({ mode: 'elapsed', from: 1000 }), 2000, formatter)
    const countdown = resolveLumenTimerConfig({ mode: 'countdown', to: 1000, announce: 'complete' })
    session.seed(countdown, getLumenTimerSnapshot(countdown, 2000, formatter))
    expect(session.update(countdown, 2001, formatter)).toMatchObject({ completed: false, announcement: undefined })
  })
  it('never completes on initial appearance of an expired timer', () => {
    const session = new LumenTimerSession()
    const config = resolveLumenTimerConfig({ to: 1000, announce: 'complete' })
    const first = session.update(config, 2000, formatter)
    expect(first.completed).toBe(false)
    expect(first.announcement).toBeUndefined()
    expect(first.snapshot.state).toBe('complete')
  })
  it('completes once across background resumption and wall-clock rollback', () => {
    const session = new LumenTimerSession()
    const config = resolveLumenTimerConfig({ to: 10000, announce: 'complete', completeLabel: 'Done' })
    expect(session.update(config, 1000, formatter).completed).toBe(false)
    const resumed = session.update(config, 20000, formatter)
    expect(resumed.completed).toBe(true)
    expect(resumed.announcement).toBe('Done')
    expect(session.update(config, 1000, formatter).completed).toBe(false)
    expect(session.update(config, 20000, formatter).completed).toBe(false)
    expect(session.update(config, 20000, formatter).announcement).toBeUndefined()
  })
  it('treats a different target as a new timer and keeps first render silent', () => {
    const session = new LumenTimerSession()
    const config = resolveLumenTimerConfig({ to: 1000, announce: 'minute' })
    session.update(config, 0, formatter)
    expect(session.update(config, 1000, formatter).completed).toBe(true)
    const next = resolveLumenTimerConfig({ to: 100000, announce: 'minute' })
    expect(session.update(next, 2000, formatter).announcement).toBeUndefined()
    expect(session.update(next, 100000, formatter).completed).toBe(true)
  })
  it('announces minute transitions only, excluding ordinary second ticks', () => {
    const session = new LumenTimerSession()
    const config = resolveLumenTimerConfig({ mode: 'elapsed', from: 0, announce: 'minute' })
    expect(session.update(config, 59000, formatter).announcement).toBeUndefined()
    expect(session.update(config, 59500, formatter).announcement).toBeUndefined()
    expect(session.update(config, 60000, formatter).announcement).toBe('1 minute')
    expect(session.update(config, 61000, formatter).announcement).toBeUndefined()
    expect(session.update(config, 120000, formatter).completed).toBe(false)
  })
})
