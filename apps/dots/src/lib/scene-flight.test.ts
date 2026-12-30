// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'
import { type DotScrollFrame, DotSequence, type DotSequenceFrame } from '../../../../packages/dots/src/index.js'
import { createWarmup } from './flight-warmup.js'
import {
  journeyTransitions,
  mobileJourneyTransitions,
  sceneFlight,
  sceneLayers,
  transitionsFor
} from './scene-flight.js'

// Record every sample, ranking and first paint the flight asks the scenes for.
const studio = vi.hoisted(() => ({ reads: [] as string[], primes: [] as string[], tracks: 0 }))

// Sample an initial landing at each position, independent of any preceding flick.
let reading: DotScrollFrame
const landed = (
  progress: number,
  change: Partial<DotScrollFrame> = {},
  transitions: ReturnType<typeof transitionsFor> = journeyTransitions
) => {
  reading = { intro: 1, progress, reduced: false, width: 390, height: 800, ...change }
  let result: DotSequenceFrame | undefined
  const dispose = DotSequence(
    document.body,
    frame => {
      result = frame
    },
    { transitions }
  )
  dispose()
  if (!result) throw new Error('Missing sequence frame.')
  return result
}

vi.mock('@santi020k/lumen-core/dot-studio', () => ({
  bindDotScroll: (_root: HTMLElement, update: (frame: DotScrollFrame) => void) => {
    update(reading)
    return () => undefined
  },
  readDotFrame: (node: HTMLElement) => {
    studio.reads.push(node.className)
    return {
      width: Number(node.dataset.w ?? 300),
      height: Number(node.dataset.h ?? 600),
      particles: [{ x: 1, y: 2, radius: 1, alpha: 1, paint: '#ffffff' }]
    }
  },
  primeDotFrame: (node: HTMLElement) => {
    studio.primes.push(node.className)
    node.dataset.dots = 'live'
  },
  createDotTracks: (_ink: unknown, _width: number, _height: number, count: number) => {
    studio.tracks++
    return new Float32Array(count * 7).fill(0.5)
  }
}))

type Resized = (entries: Array<{ target: Element }>) => void
const resizeCallbacks: Resized[] = []
const cleanups: Array<() => void> = []

class FakeResizeObserver {
  observe = () => undefined
  unobserve = () => undefined
  disconnect = () => undefined
  constructor(callback: Resized) {
    resizeCallbacks.push(callback)
  }
}

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
  resizeCallbacks.length = 0
  studio.reads.length = 0
  studio.primes.length = 0
  studio.tracks = 0
})

const count = (node: string) => studio.reads.filter(read => read === node).length

const stage = (phone = true, windows: ReturnType<typeof transitionsFor> = journeyTransitions) => {
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: () => ({ matches: phone, addEventListener: () => undefined, removeEventListener: () => undefined })
  })
  const root = document.createElement('main')
  const scene = (name: string, attribute: string) => {
    const node = document.createElement('div')
    node.className = name
    node.setAttribute(attribute, '')
    root.append(node)
    return node
  }
  const tide = scene('tide', 'data-tide')
  const portrait = scene('portrait', 'data-afterglow')
  const lettering = scene('lettering', 'data-lettering')
  const study = scene('study', 'data-work')
  const sound = scene('sound', 'data-sound')
  const form = scene('form', 'data-form')
  const finale = scene('finale', 'data-finale')
  tide.dataset.dots = 'live'
  document.body.append(root)
  // A manual quiet moment: each slot gets no spare time, so it runs exactly one job.
  const slots: Array<(remaining: () => number) => void> = []
  const warmup = createWarmup(run => {
    slots.push(run)
    return () => {
      const index = slots.indexOf(run)
      if (index >= 0) slots.splice(index, 1)
    }
  })
  const flight = sceneFlight(root, () => undefined, warmup)
  if (!flight) throw new Error('The scene flight did not start.')
  cleanups.push(flight.dispose, warmup.dispose)
  const stages = new Map<HTMLElement, DOMRect>([
    [tide, new DOMRect(0, 0, 300, 600)],
    [portrait, new DOMRect(0, 700, 300, 600)],
    [lettering, new DOMRect(0, 1400, 300, 600)],
    [sound, new DOMRect(0, 80, 300, 500)],
    [form, new DOMRect(30, 50, 300, 550)],
    [finale, new DOMRect(0, 110, 350, 460)],
    [study, new DOMRect(0, 0, 0, 0)]
  ])
  const draws: string[] = []
  const noop = () => undefined
  const record = (x: number, y: number) => {
    draws.push(`${x.toFixed(4)},${y.toFixed(4)}`)
  }
  const context = {
    save: noop,
    restore: noop,
    beginPath: noop,
    fill: noop,
    fillRect: record,
    arc: record,
    globalAlpha: 1,
    fillStyle: '',
    globalCompositeOperation: 'source-over'
  }
  const canvas = document.createElement('canvas')
  Object.defineProperty(canvas, 'getContext', { value: () => context })
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('The stub context is missing.')
  const frame = (progress: number, change: Partial<DotScrollFrame> = {}) => {
    flight.draw(ctx, landed(progress, { width: phone ? 390 : 1280, ...change }, windows), stages)
  }
  const flush = () => {
    for (let turn = 0; slots.length; turn++) {
      if (turn > 50) throw new Error('The warm-up did not settle.')
      slots.shift()?.(() => 0)
    }
  }
  const scroll = () => {
    window.dispatchEvent(new Event('scroll'))
  }
  return { root, tide, portrait, flight, frame, flush, slots, scroll, draws, stages }
}

test('a long browser idle deadline still yields between expensive preparations', () => {
  const slots: IdleRequestCallback[] = []
  vi.stubGlobal('requestIdleCallback', (callback: IdleRequestCallback) => slots.push(callback))
  vi.stubGlobal('cancelIdleCallback', () => slots.pop())
  const clock = vi.spyOn(performance, 'now').mockReturnValueOnce(0).mockReturnValue(7)
  const warmup = createWarmup()
  let count = 0
  try {
    warmup.add(() => {
      if (count >= 2) return
      return () => {
        count++
      }
    })
    warmup.wake()
    slots.shift()?.({ didTimeout: false, timeRemaining: () => 50 })
    expect(count).toBe(1)
    expect(slots).toHaveLength(1)
  } finally {
    clock.mockRestore()
    warmup.dispose()
  }
})

test('runs one job per quiet moment, more when time is left, and nothing after disposal', () => {
  const slots: Array<(remaining: () => number) => void> = []
  const warmup = createWarmup(run => {
    slots.push(run)
    return () => {
      slots.length = 0
    }
  })
  const done: number[] = []
  let left = 3
  warmup.add(() =>
    left > 0
      ? () => {
          done.push(left--)
        }
      : undefined
  )
  warmup.wake()
  warmup.wake()
  expect(slots).toHaveLength(1)
  slots.shift()?.(() => 0)
  expect(done).toEqual([3])
  expect(slots).toHaveLength(1)
  slots.shift()?.(() => 10)
  expect(done).toEqual([3, 2, 1])
  expect(slots).toHaveLength(0)
  left = 1
  warmup.wake()
  warmup.dispose()
  expect(slots).toHaveLength(0)
  expect(done).toEqual([3, 2, 1])
})

test('writes scene attributes only on change and reports each wake once', () => {
  vi.useFakeTimers()
  const node = document.createElement('div')
  node.dataset.dots = 'live'
  const toggle = vi.spyOn(node, 'toggleAttribute')
  const wake = vi.fn()
  const { hold, layer, release, held } = sceneLayers([node], wake)
  hold()
  hold()
  layer(node, 0.5)
  layer(node, 0.5)
  expect(toggle).toHaveBeenCalledTimes(1)
  expect(held()).toBe(true)
  vi.advanceTimersByTime(125)
  expect(wake).toHaveBeenCalledTimes(1)
  expect(node.hasAttribute('data-dot-suspended')).toBe(false)
  release()
  expect(wake).toHaveBeenCalledTimes(1)
})

test('limits the animated phone preview without changing desktop artwork', () => {
  expect(stage().tide.dataset.dotLimit).toBe('4800')
  expect(stage(false).tide.dataset.dotLimit).toBeUndefined()
})

test('prepares the next scenes during a swipe and starts the flight from the held tide without sampling', () => {
  vi.useFakeTimers()
  const { tide, root, frame, flush, scroll, draws } = stage()
  frame(0)
  flush()
  // The live tide keeps moving at rest, so only the scenes ahead are prepared.
  expect(studio.reads).toEqual(['portrait', 'lettering'])
  expect(studio.primes).toEqual([])
  scroll()
  expect(tide.hasAttribute('data-dot-suspended')).toBe(true)
  frame(0.04)
  flush()
  expect(studio.primes).toEqual(['portrait', 'lettering'])
  expect(count('tide')).toBe(1)
  scroll()
  frame(0.09)
  flush()
  scroll()
  frame(0.2)
  expect(root.dataset.flight).toBe('1')
  expect(draws.length).toBeGreaterThan(0)
  expect(studio.reads).toHaveLength(3)
  expect(studio.tracks).toBe(3)
})

test('holds a full frame at touch down and lets a keyboard user interrupt a flight', () => {
  vi.useFakeTimers()
  const { root, portrait, tide, frame } = stage()
  frame(0)
  const touch = new Event('pointerdown', { bubbles: true })
  Object.defineProperties(touch, { pointerType: { value: 'touch' }, isPrimary: { value: true } })
  portrait.dispatchEvent(touch)
  expect(tide.hasAttribute('data-dot-suspended')).toBe(true)
  frame(1.4)
  expect(root.dataset.flight).toBe('2')
  const slider = document.createElement('input')
  slider.className = 'ui-image-comparison__caption'
  root.append(slider)
  slider.dispatchEvent(touch)
  frame(1.4)
  expect(root.dataset.flight).toBe('2')
  slider.focus()
  frame(1.4)
  expect(root.dataset.flight).toBeUndefined()
  frame(1.5)
  expect(root.dataset.flight).toBe('2')
})

test('samples the live tide again once it wakes between swipes', () => {
  vi.useFakeTimers()
  const { tide, frame, flush, scroll } = stage()
  frame(0)
  flush()
  scroll()
  frame(0.04)
  flush()
  vi.advanceTimersByTime(125)
  expect(tide.hasAttribute('data-dot-suspended')).toBe(false)
  frame(0.05)
  flush()
  expect(count('tide')).toBe(1)
  frame(0.2)
  expect(count('tide')).toBe(2)
})

test('stretches prepared tracks across a same-shape resize and resamples after the leg', () => {
  const { portrait, frame, flush, stages } = stage(false)
  frame(0)
  flush()
  expect(studio.reads).toEqual(['portrait', 'lettering'])
  portrait.dataset.h = '640'
  resizeCallbacks.at(-1)?.([{ target: portrait }])
  frame(0.2)
  // The live desktop tide is sampled when its leg starts; the portrait is reused.
  expect(studio.reads).toEqual(['portrait', 'lettering', 'tide'])
  frame(0.9)
  flush()
  expect(count('portrait')).toBe(2)
  // A box that turns sideways can't stretch its old tracks.
  stages.set(portrait, new DOMRect(0, 700, 600, 300))
  resizeCallbacks.at(-1)?.([{ target: portrait }])
  frame(1.3)
  expect(count('portrait')).toBe(3)
})

test('never flies an edited scene with its old dots', async () => {
  const { portrait, frame, flush } = stage(false)
  frame(0)
  flush()
  portrait.dataset.config = '{"pattern":"heart"}'
  await new Promise(resolve => {
    setTimeout(resolve, 0)
  })
  frame(0.2)
  expect(count('portrait')).toBe(2)
})

test('prepares nothing under reduced motion or during the intro and stops after disposal', () => {
  const { flight, frame, flush, slots } = stage()
  frame(0, { reduced: true })
  frame(0, { intro: 0.5 })
  expect(slots).toHaveLength(0)
  frame(0)
  expect(slots).toHaveLength(1)
  flight.dispose()
  flush()
  expect(studio.reads).toEqual([])
})

test('draws the same particles for the same scroll position in either direction', () => {
  const { frame, flush, draws, tide, portrait, root, stages } = stage(false)
  const lettering = root.querySelector<HTMLElement>('[data-lettering]')
  if (!lettering) throw new Error('The lettering scene is missing.')
  // Stage boxes are viewport rects. The default fixture stacks the scenes in page
  // coordinates, so late in each leg every particle lands below the 800px viewport
  // and is culled. Keep all three scenes on screen so every position paints.
  stages.set(tide, new DOMRect(0, 100, 300, 600))
  stages.set(portrait, new DOMRect(490, 100, 300, 600))
  stages.set(lettering, new DOMRect(980, 100, 300, 600))
  frame(0)
  flush()
  const at = (progress: number) => {
    draws.length = 0
    frame(progress)
    return draws.join(' ')
  }
  const positions = [0.3, 0.5, 0.7, 1.3, 1.6, 2.4, 3.5, 4.6]
  const forward = positions.map(at)
  const backward = [...positions].reverse().map(at).reverse()
  expect(backward).toEqual(forward)
  expect(forward.every(Boolean)).toBe(true)
  // Each position paints its own frame, not a repeated or stale one.
  expect(new Set(forward).size).toBe(positions.length)
})

test('holds painted layers through a swipe and wakes only visible scenes after the last movement', () => {
  vi.useFakeTimers()
  try {
    const hero = document.createElement('div')
    const portrait = document.createElement('div')
    const suspended = (node: HTMLElement) => node.hasAttribute('data-dot-suspended')
    hero.dataset.dots = 'live'
    const { hold, layer, release } = sceneLayers([hero, portrait])
    hold()
    layer(hero, 0.4)
    expect(suspended(hero)).toBe(true)
    expect(suspended(portrait)).toBe(false)
    portrait.dataset.dots = 'live'
    layer(hero, 0)
    layer(portrait, 0.6)
    vi.advanceTimersByTime(100)
    hold()
    vi.advanceTimersByTime(100)
    expect(suspended(portrait)).toBe(true)
    vi.advanceTimersByTime(25)
    expect(suspended(hero)).toBe(true)
    expect(suspended(portrait)).toBe(false)
    hold()
    layer(hero, 1)
    release()
    expect(suspended(hero)).toBe(false)
    expect(suspended(portrait)).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
  } finally {
    vi.useRealTimers()
  }
})

test('hands scenes back to their controls at all six stops', () => {
  for (const position of [0, 0.08, 0.9, 1, 1.1, 1.9, 2, 2.1, 2.9, 3, 4, 5]) {
    expect(landed(position).transition).toBeUndefined()
  }
})

test('flies phone legs almost from center to center but keeps every stop still', () => {
  expect(transitionsFor(false)).toBe(journeyTransitions)
  expect(transitionsFor(true)).toBe(mobileJourneyTransitions)
  for (const stop of [0, 1, 2, 3, 4, 5]) {
    for (const offset of [-0.04, 0, 0.04]) {
      const progress = stop + offset
      if (progress < 0 || progress > 5) continue
      expect(landed(progress, {}, mobileJourneyTransitions).transition).toBeUndefined()
    }
  }
  for (const leg of [1, 2, 3, 4, 5]) {
    const near = landed(leg - 0.94, {}, mobileJourneyTransitions).transition
    const far = landed(leg - 0.06, {}, mobileJourneyTransitions).transition
    expect(near?.leg).toBe(leg)
    expect(far?.leg).toBe(leg)
    expect(near?.t).toBeLessThan(0.02)
    expect(far?.t).toBeGreaterThan(0.98)
  }
  // Desktop keeps its still band before each stop.
  expect(landed(0.9).transition).toBeUndefined()
  expect(landed(0.9, {}, mobileJourneyTransitions).transition?.leg).toBe(1)
})

test('hands a quick phone reversal across a stop to the opening leg without waking the shared scene', () => {
  vi.useFakeTimers()
  const { root, tide, portrait, frame, flush, scroll } = stage(true, mobileJourneyTransitions)
  frame(0)
  flush()
  scroll()
  frame(0.04)
  flush()
  expect(count('tide')).toBe(1)
  scroll()
  frame(0.5)
  expect(root.dataset.flight).toBe('1')
  // The wave wakes between swipes, then a flick reaches the second leg without landing at the top.
  vi.advanceTimersByTime(125)
  scroll()
  frame(1.5)
  expect(root.dataset.flight).toBe('2')
  expect(portrait.style.opacity).toBe('0')
  const toggles = vi.spyOn(portrait, 'toggleAttribute')
  const clears = vi.spyOn(portrait.style, 'removeProperty')
  scroll()
  frame(0.7)
  expect(root.dataset.flight).toBe('1')
  // The opening leg flies from the wave this hold froze, not the earlier one.
  expect(count('tide')).toBe(2)
  // The portrait stays faded out through the handoff, so its runtime never redraws in between.
  expect(toggles).not.toHaveBeenCalled()
  expect(clears).not.toHaveBeenCalled()
  expect(portrait.style.opacity).toBe('0')
  expect(tide.style.opacity).toBe('0')
  // Landing on a stop still hands every scene back in full.
  frame(1)
  expect(root.dataset.flight).toBeUndefined()
  for (const node of root.children) expect(node.getAttribute('style') ?? '').not.toContain('opacity')
})

test('maps the same scroll distance to the same particles on the opening legs and in reverse', () => {
  for (const offset of [0.06, 0.38, 0.67, 0.38, 0.06]) {
    const first = landed(0.1 + offset).transition
    const second = landed(1.12 + offset).transition
    expect(first?.leg).toBe(1)
    expect(second?.leg).toBe(2)
    expect(first?.t).toBeCloseTo(offset / 0.745)
    expect(second?.t).toBeCloseTo(offset / 0.745)
  }
})

test('prepares adjacent chapters and releases all layers when motion is paused mid-swipe', () => {
  const { root, frame, flush } = stage()
  frame(3)
  flush()
  expect(studio.reads).toEqual(['sound', 'form', 'lettering'])
  for (const leg of [3, 4, 5, 4, 3]) {
    frame(leg - 0.5)
    expect(root.dataset.flight).toBe(String(leg))
    frame(leg - 0.5, { reduced: true })
    expect(root.dataset.flight).toBeUndefined()
    expect(root.querySelector('[data-dot-suspended]')).toBeNull()
    for (const node of root.children) expect(node.getAttribute('style') ?? '').not.toContain('opacity')
  }
})
