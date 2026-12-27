// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DotScrollFrame, DotSequenceFrame } from './types.js'

// The scroll binding is covered by the core suite. Here the test drives its readings by hand.
const scrollCleanup = vi.hoisted(() => vi.fn())
const reader = vi.hoisted(() => {
  const state: { push: ((frame: DotScrollFrame) => void) | undefined } = { push: undefined }
  return state
})
const bindScroll = vi.hoisted(() =>
  vi.fn((_root: HTMLElement, update: (frame: DotScrollFrame) => void) => {
    reader.push = update
    return scrollCleanup
  })
)

vi.mock('@santi020k/lumen-core/dot-studio', () => ({ bindDotComposition: vi.fn(), bindDotScroll: bindScroll }))

const { DotSequence } = await import('./index.js')

// The homepage timing: wave to portrait, then portrait to lettering.
const transitions = [
  { start: 0.1, end: 0.845 },
  { start: 0.12, end: 0.865 }
]
const frames: DotSequenceFrame[] = []
const update = (frame: DotSequenceFrame) => {
  frames.push(frame)
}
let host: HTMLElement
let stop: (() => void) | undefined

const last = () => frames.at(-1)
const position = () => last()?.position ?? Number.NaN
const read = (progress: number, reduced = false) => {
  reader.push?.({ intro: 1, progress, reduced, width: 1200, height: 900 })
  return last()
}
const wait = (ms: number) => {
  for (let elapsed = 0; elapsed < ms; elapsed += 16) vi.advanceTimersByTime(16)
}
/** A regular swipe: a small step every frame. */
const scrub = (from: number, to: number) => {
  const steps = Math.ceil(Math.abs(to - from) / 0.03)
  for (let i = 1; i <= steps; i++) {
    read(from + ((to - from) * i) / steps)
    vi.advanceTimersByTime(16)
  }
}
const start = (progress: number, options: Parameters<typeof DotSequence>[2] = { transitions }) => {
  stop = DotSequence(host, update, options)
  return read(progress)
}
/** Positions sent while easing for `ms`. */
const record = (ms: number) => {
  const from = frames.length
  wait(ms)
  return frames.slice(from).map(frame => frame.position)
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance']
  })
  frames.length = 0
  reader.push = undefined
  bindScroll.mockClear()
  scrollCleanup.mockClear()
  host = document.createElement('main')
})

afterEach(() => {
  stop?.()
  stop = undefined
  vi.useRealTimers()
})

describe('DotSequence', () => {
  it('binds the scroll of the root and keeps the reading intact', () => {
    const frame = start(0.4725)

    expect(bindScroll).toHaveBeenCalledWith(host, expect.any(Function))
    expect(frame).toMatchObject({ intro: 1, progress: 0.4725, reduced: false, width: 1200, height: 900 })
    expect(frame?.settling).toBe(false)
  })

  it('maps each window to a 1-based leg and leaves the ends and rests empty', () => {
    const first = start(0.4725)?.transition
    expect(first?.leg).toBe(1)
    expect(first?.t).toBeCloseTo(0.5, 6)
    stop?.()
    const second = start(1.12 + 0.745 / 4)?.transition
    expect(second?.leg).toBe(2)
    expect(second?.t).toBeCloseTo(0.25, 6)

    for (const progress of [0, 0.1, 0.845, 1, 1.12, 1.865, 2]) {
      stop?.()
      expect(start(progress)?.transition).toBeUndefined()
    }
    expect(last()?.position).toBe(2)
  })

  it('keeps extra sections free and treats every interval as a transition by default', () => {
    expect(start(3.5)).toMatchObject({ position: 2, transition: undefined })
    stop?.()
    expect(start(2.25, {})?.transition).toEqual({ leg: 3, t: 0.25 })
    stop?.()
    expect(start(0.5, { transitions: [] })).toMatchObject({ position: 0, transition: undefined })
  })

  it('follows a regular swipe exactly in both directions', () => {
    start(0)
    scrub(0, 2)
    scrub(2, 0.3)

    expect(frames.every(frame => !frame.settling)).toBe(true)
    expect(position()).toBeCloseTo(0.2 / 0.745, 6)
  })

  it('keeps a steady swipe direct even if the display delivers one reading every 33 ms', () => {
    start(0, {})
    for (const progress of [0.12, 0.24, 0.36, 0.48, 0.6, 0.72]) {
      vi.advanceTimersByTime(33)
      expect(read(progress)).toMatchObject({ position: progress, settling: false })
    }
  })

  it.each([16, 33])('continues a flick into the next frame at a %i ms cadence', ms => {
    start(0.7, {})
    vi.advanceTimersByTime(ms)
    read(0.82)
    vi.advanceTimersByTime(ms)
    const release = read(0.94)?.position ?? 0
    vi.advanceTimersByTime(17)
    expect(position()).toBeGreaterThan(release)
    wait(500)
    expect(position()).toBe(1)
  })

  it('lets the next scroll reading reverse a flick before completion', () => {
    start(0.8, {})
    vi.advanceTimersByTime(33)
    read(0.94)
    expect(read(0.9)).toMatchObject({ position: 0.9, settling: false })
    expect(record(90)).toEqual([])
  })

  it('ends pending motion immediately on leaving the configured stops', () => {
    start(1.4)
    expect(read(1.7)?.settling).toBe(true)
    expect(read(2.1)).toMatchObject({ position: 2, transition: undefined, settling: false })
    expect(record(500)).toEqual([])
  })

  it('eases a fast leap forward without overshooting, then stops', () => {
    start(0.2)
    const target = 0.5 / 0.745
    const first = read(0.6)

    expect(first?.settling).toBe(true)
    expect(first?.position).toBeGreaterThan(0.1 / 0.745)
    expect(first?.position).toBeLessThan(target)

    const positions = record(1000)

    expect(positions.every((value, i) => value >= (positions[i - 1] ?? 0) && value <= target + 1e-9)).toBe(true)
    expect(position()).toBeCloseTo(target, 6)
    expect(last()?.settling).toBe(false)
    expect(record(1000)).toEqual([])
  })

  it('completes a release near the end of a transition', () => {
    start(0)
    scrub(0, 0.8)
    expect(position()).toBeCloseTo(0.7 / 0.745, 6)

    const positions = record(1000)

    expect(positions.length).toBeGreaterThan(3)
    expect(positions.every((value, i) => value >= (positions[i - 1] ?? 0))).toBe(true)
    expect(last()).toMatchObject({ position: 1, transition: undefined, settling: false })
  })

  it('resets a release near the start of a transition', () => {
    start(0)
    scrub(0, 0.15)
    wait(1000)

    expect(last()).toMatchObject({ position: 0, transition: undefined, settling: false })
  })

  it('leaves a release in the middle where the visitor stopped', () => {
    start(0)
    scrub(0, 0.45)

    expect(record(1000)).toEqual([])
    expect(last()?.transition?.t).toBeCloseTo(0.35 / 0.745, 6)
  })

  it('holds a completed transition while the visitor keeps going, without running backwards', () => {
    start(0)
    scrub(0, 0.8)
    wait(1000)

    expect(read(0.81)).toMatchObject({ position: 1, settling: true })
    // Once released there, the hold counts as settled.
    expect(record(1000)).toEqual([1])
    expect(last()?.settling).toBe(false)
    expect(read(0.86)).toMatchObject({ position: 1, settling: false })
    scrub(0.86, 1.2)
    expect(last()?.transition?.leg).toBe(2)
  })

  it('eases back into a completed transition when the visitor reverses', () => {
    start(0)
    scrub(0, 0.8)
    wait(1000)
    const target = 0.6 / 0.745
    const first = read(0.7)

    expect(first?.position).toBeLessThan(1)
    expect(first?.position).toBeGreaterThan(target)

    const positions = record(1000)

    expect(positions.every((value, i) => value <= (positions[i - 1] ?? 1))).toBe(true)
    expect(position()).toBeCloseTo(target, 6)
  })

  it('holds an easing position when the visitor turns back toward it', () => {
    start(0.2)
    read(0.7)
    vi.advanceTimersByTime(16)
    const shown = position()

    read(0.65)
    expect(position()).toBe(shown)
    expect(record(100)).toEqual([])
  })

  it('finishes the transitions a jump passes and eases only within the one it lands in', () => {
    start(0)
    expect(read(1.5)).toMatchObject({ position: 1, transition: undefined, settling: true })

    wait(1000)
    const legs = new Set(frames.slice(2).map(frame => frame.transition?.leg))

    expect(legs).toEqual(new Set([2]))
    expect(position()).toBeCloseTo(1 + 0.38 / 0.745, 6)

    expect(read(0.3)).toMatchObject({ position: 1, transition: undefined })
    wait(1000)
    expect(position()).toBeCloseTo(0.2 / 0.745, 6)
  })

  it('jumps straight to a rest past every transition and back', () => {
    start(0)

    expect(read(2)).toMatchObject({ position: 2, settling: false })
    expect(read(0)).toMatchObject({ position: 0, settling: false })
    expect(record(1000)).toEqual([])
  })

  it('follows the scroll without easing or completing under reduced motion', () => {
    start(0.2)

    expect(read(0.6, true)).toMatchObject({ settling: false, reduced: true })
    expect(position()).toBeCloseTo(0.5 / 0.745, 6)
    expect(read(0.8, true)?.position).toBeCloseTo(0.7 / 0.745, 6)
    expect(read(1.5, true)?.transition?.leg).toBe(2)
    expect(record(1000)).toEqual([])
  })

  it('rejects invalid windows and a missing update function', () => {
    const invalid = [
      [{ start: 0.5, end: 0.5 }],
      [{ start: -0.1, end: 0.5 }],
      [{ start: 0, end: 1.1 }],
      [{ start: Number.NaN, end: 1 }],
      [{ start: 0 }],
      [null],
      Array<unknown>(1),
      { start: 0, end: 1 }
    ]

    for (const value of invalid)
      expect(() => {
        Reflect.apply(DotSequence, undefined, [host, update, { transitions: value }])
      }).toThrow(TypeError)
    expect(() => {
      Reflect.apply(DotSequence, undefined, [host, undefined])
    }).toThrow(TypeError)
    expect(bindScroll).not.toHaveBeenCalled()
  })

  it('copies the windows, so later edits change nothing', () => {
    const windows = [{ start: 0, end: 1 }]
    stop = DotSequence(host, update, { transitions: windows })
    windows[0] = { start: 0.5, end: 0.6 }

    expect(read(0.25)?.transition).toEqual({ leg: 1, t: 0.25 })
  })

  it('stops easing and the scroll binding on cleanup, once', () => {
    start(0.2)
    read(0.7)
    const sent = frames.length
    stop?.()
    stop?.()
    wait(1000)

    expect(frames).toHaveLength(sent)
    expect(scrollCleanup).toHaveBeenCalledOnce()
  })
})
