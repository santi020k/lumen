// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { bindLumenThread, normalizeLumenThreadMotion, normalizeLumenThreadVariant } from './thread.js'

const frames: FrameRequestCallback[] = []
const intersections: Intersection[] = []
const resizeTargets = new Set<Element>()
const rects = new Map<Element, DOMRect>()
const cleanups: (() => void)[] = []
let reducedMotion = false
let visibility: DocumentVisibilityState = 'visible'

class Intersection implements IntersectionObserver {
  root = null
  rootMargin = '0px'
  scrollMargin = '0px'
  thresholds = [0]
  callback: IntersectionObserverCallback

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback
    intersections.push(this)
  }

  disconnect = vi.fn<() => void>()
  observe = vi.fn<(element: Element) => void>()
  unobserve = vi.fn<(element: Element) => void>()
  takeRecords = (): IntersectionObserverEntry[] => []
}

class Resize {
  disconnect = vi.fn(() => {
    resizeTargets.clear()
  })
  observe = vi.fn((element: Element) => {
    resizeTargets.add(element)
  })
  unobserve = vi.fn((element: Element) => {
    resizeTargets.delete(element)
  })
}

const place = (element: Element, x: number, y: number, width: number, height: number): void => {
  rects.set(element, new DOMRect(x, y, width, height))
  vi.spyOn(element, 'getBoundingClientRect').mockImplementation(() => rects.get(element) ?? new DOMRect())
}

const flush = (): void => {
  for (const callback of frames.splice(0)) callback(0)
}

/** Lets mutation observers report, then runs the frame they scheduled. */
const settle = async (): Promise<void> => {
  await Promise.resolve()
  flush()
}

const setOnScreen = (root: HTMLElement, visible: boolean): void => {
  const bounds = root.getBoundingClientRect()

  for (const observer of intersections) {
    observer.callback(
      [
        {
          boundingClientRect: bounds,
          intersectionRatio: visible ? 1 : 0,
          intersectionRect: bounds,
          isIntersecting: visible,
          rootBounds: null,
          target: root,
          time: 0
        }
      ],
      observer
    )
  }
}

interface Fixture {
  from: HTMLButtonElement
  root: HTMLElement
  to: HTMLButtonElement
}

const fixture = (): Fixture => {
  const container = document.createElement('div')
  container.innerHTML =
    '<button id="thread-from">From</button><button id="thread-to">To</button><div class="ui-thread" data-from="thread-from" data-to="thread-to"></div>'
  document.body.append(container)
  const from = container.querySelector<HTMLButtonElement>('#thread-from')
  const to = container.querySelector<HTMLButtonElement>('#thread-to')
  const root = container.querySelector<HTMLElement>('.ui-thread')
  if (!from || !to || !root) throw new Error('Expected thread fixture')
  place(root, 0, 0, 300, 200)
  place(from, 10, 10, 40, 20)
  place(to, 150, 50, 40, 20)
  return { from, root, to }
}

const bind = (root: HTMLElement): (() => void) => {
  const cleanup = bindLumenThread(root)
  cleanups.push(cleanup)
  return cleanup
}

interface ThreadParts {
  line: Element | null
  signal: Element | null
  svg: Element | null
}

const parts = (root: HTMLElement): ThreadParts => ({
  line: root.querySelector('.ui-thread__line'),
  signal: root.querySelector('.ui-thread__signal'),
  svg: root.querySelector('svg')
})

beforeEach(() => {
  reducedMotion = false
  visibility = 'visible'
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback))
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  vi.stubGlobal('IntersectionObserver', Intersection)
  vi.stubGlobal('ResizeObserver', Resize)
  class MotionPreference extends EventTarget {
    get matches() {
      return reducedMotion
    }
  }
  vi.stubGlobal('matchMedia', () => new MotionPreference())
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility })
})

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup()
  frames.length = 0
  intersections.length = 0
  resizeTargets.clear()
  rects.clear()
  document.body.replaceChildren()
  document.documentElement.removeAttribute('data-ui-motion')
  Reflect.deleteProperty(document, 'visibilityState')
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('normalizes variants and motion to their defaults', () => {
  expect(normalizeLumenThreadVariant('glow')).toBe('glow')
  expect(normalizeLumenThreadVariant('dotted')).toBe('dotted')
  expect(normalizeLumenThreadVariant('wavy')).toBe('solid')
  expect(normalizeLumenThreadVariant(undefined)).toBe('solid')
  expect(normalizeLumenThreadMotion('flow')).toBe('flow')
  expect(normalizeLumenThreadMotion('none')).toBe('none')
  expect(normalizeLumenThreadMotion('spin')).toBe('pulse')
  expect(normalizeLumenThreadMotion(null)).toBe('pulse')
})

test('draws a decorative curve between facing edges and removes everything on cleanup', () => {
  const { root, from, to } = fixture()
  root.setAttribute('aria-hidden', 'false')
  const cleanup = bind(root)
  const { line, signal, svg } = parts(root)

  expect(root.getAttribute('aria-hidden')).toBe('true')
  expect(svg?.namespaceURI).toBe('http://www.w3.org/2000/svg')
  expect(svg?.getAttribute('aria-hidden')).toBe('true')
  expect(svg?.getAttribute('viewBox')).toBe('0 0 300 200')
  expect(line?.getAttribute('d')).toBe('M 50 20 C 100 20 100 60 150 60')
  expect(signal?.getAttribute('d')).toBe(line?.getAttribute('d'))
  expect(signal?.getAttribute('pathLength')).toBe('1')
  expect(root.hasAttribute('data-connected')).toBe(true)
  expect(resizeTargets).toEqual(new Set([root, from, to]))

  cleanup()

  expect(root.querySelector('svg')).toBeNull()
  expect(root.hasAttribute('data-connected')).toBe(false)
  expect(root.getAttribute('aria-hidden')).toBe('false')
  expect(resizeTargets.size).toBe(0)
})

test('picks vertical or reversed edges and measures relative to the overlay', () => {
  const { root, from, to } = fixture()
  place(from, 0, 0, 40, 20)
  place(to, 10, 100, 40, 20)
  bind(root)
  expect(parts(root).line?.getAttribute('d')).toBe('M 20 20 C 20 60 30 60 30 100')

  place(root, 10, 5, 300, 200)
  place(from, 210, 5, 40, 20)
  place(to, 10, 5, 40, 20)
  window.dispatchEvent(new Event('resize'))
  flush()
  expect(parts(root).line?.getAttribute('d')).toBe('M 200 10 C 120 10 120 10 40 10')
})

test('leaves overlapping or identical endpoints unconnected', async () => {
  const { root, from, to } = fixture()
  place(to, 25, 15, 40, 20)
  bind(root)
  expect(root.hasAttribute('data-connected')).toBe(false)
  expect(parts(root).line?.hasAttribute('d')).toBe(false)

  place(to, 150, 50, 40, 20)
  root.setAttribute('data-to', from.id)
  await settle()
  expect(root.hasAttribute('data-connected')).toBe(false)
  expect(parts(root).line?.hasAttribute('d')).toBe(false)
})

test('follows late, retargeted, hidden, and removed endpoints', async () => {
  const { root, to } = fixture()
  to.remove()
  bind(root)
  expect(root.hasAttribute('data-connected')).toBe(false)

  root.before(to)
  await settle()
  expect(root.hasAttribute('data-connected')).toBe(true)

  to.hidden = true
  await settle()
  expect(root.hasAttribute('data-connected')).toBe(false)
  expect(parts(root).signal?.hasAttribute('d')).toBe(false)

  to.hidden = false
  await settle()
  expect(root.hasAttribute('data-connected')).toBe(true)

  const other = document.createElement('button')
  other.id = 'thread-other'
  place(other, 150, 150, 40, 20)
  root.before(other)
  root.setAttribute('data-to', 'thread-other')
  await settle()
  expect(parts(root).line?.getAttribute('d')).toBe('M 30 30 C 30 90 170 90 170 150')
  expect(resizeTargets.has(other)).toBe(true)
  expect(resizeTargets.has(to)).toBe(false)

  place(other, 0, 0, 0, 0)
  window.dispatchEvent(new Event('scroll'))
  flush()
  expect(root.hasAttribute('data-connected')).toBe(false)
})

test('coalesces scroll and resize work into one frame', () => {
  const { root, to } = fixture()
  bind(root)
  place(to, 150, 90, 40, 20)
  window.dispatchEvent(new Event('scroll'))
  window.dispatchEvent(new Event('resize'))
  document.body.dispatchEvent(new Event('scroll'))
  expect(frames).toHaveLength(1)
  flush()
  expect(parts(root).line?.getAttribute('d')).toBe('M 50 20 C 100 20 100 100 150 100')
})

test('a source click restarts a one-shot pulse that clears when the signal ends', () => {
  const { root, from, to } = fixture()
  bind(root)
  const signal = parts(root).signal
  if (!signal) throw new Error('Expected signal path')

  to.click()
  expect(root.hasAttribute('data-pulsing')).toBe(false)

  from.click()
  expect(root.hasAttribute('data-pulsing')).toBe(true)

  from.click()
  // Replacing an in-flight animation queues its cancellation after the new click.
  signal.dispatchEvent(new Event('animationcancel', { bubbles: true }))
  expect(root.hasAttribute('data-pulsing')).toBe(true)

  signal.dispatchEvent(new Event('animationend', { bubbles: true }))
  expect(root.hasAttribute('data-pulsing')).toBe(false)
})

test('disabled controls never signal an activation', () => {
  const { root, from } = fixture()
  from.setAttribute('aria-disabled', 'true')
  bind(root)
  from.click()
  expect(root.hasAttribute('data-pulsing')).toBe(false)
})

test('flow and still threads ignore clicks', async () => {
  const { root, from } = fixture()
  bind(root)
  for (const motion of ['flow', 'none']) {
    root.setAttribute('data-motion', motion)
    await settle()
    from.click()
    expect(root.hasAttribute('data-pulsing')).toBe(false)
  }
})

test('reduced motion scopes and preferences pause the signal', async () => {
  const { root, from } = fixture()
  bind(root)
  from.click()
  expect(root.hasAttribute('data-pulsing')).toBe(true)

  document.documentElement.setAttribute('data-ui-motion', 'reduce')
  await settle()
  expect(root.getAttribute('data-paused')).toBe('reduced')
  expect(root.hasAttribute('data-pulsing')).toBe(false)
  expect(root.hasAttribute('data-connected')).toBe(true)
  from.click()
  expect(root.hasAttribute('data-pulsing')).toBe(false)

  document.documentElement.removeAttribute('data-ui-motion')
  await settle()
  expect(root.hasAttribute('data-paused')).toBe(false)

  reducedMotion = true
  window.dispatchEvent(new Event('scroll'))
  flush()
  expect(root.getAttribute('data-paused')).toBe('reduced')
})

test('stops measuring off screen and while the page is hidden', () => {
  const { root, to } = fixture()
  bind(root)
  const before = parts(root).line?.getAttribute('d')

  setOnScreen(root, false)
  flush()
  expect(root.getAttribute('data-paused')).toBe('offscreen')
  place(to, 150, 120, 40, 20)
  window.dispatchEvent(new Event('scroll'))
  flush()
  expect(parts(root).line?.getAttribute('d')).toBe(before)

  setOnScreen(root, true)
  flush()
  expect(root.hasAttribute('data-paused')).toBe(false)
  expect(parts(root).line?.getAttribute('d')).toBe('M 50 20 C 100 20 100 130 150 130')

  visibility = 'hidden'
  document.dispatchEvent(new Event('visibilitychange'))
  flush()
  expect(root.getAttribute('data-paused')).toBe('hidden')
  place(to, 150, 50, 40, 20)
  window.dispatchEvent(new Event('resize'))
  flush()
  expect(parts(root).line?.getAttribute('d')).toBe('M 50 20 C 100 20 100 130 150 130')

  visibility = 'visible'
  document.dispatchEvent(new Event('visibilitychange'))
  flush()
  expect(parts(root).line?.getAttribute('d')).toBe('M 50 20 C 100 20 100 60 150 60')
})

test('tracks endpoints every frame only while their transition runs', () => {
  const { root, to } = fixture()
  const wrapper = document.createElement('div')
  to.before(wrapper)
  wrapper.append(to)
  bind(root)

  root.dispatchEvent(new Event('transitionrun', { bubbles: true }))
  expect(frames).toHaveLength(0)

  wrapper.dispatchEvent(new Event('transitionrun', { bubbles: true }))
  expect(frames).toHaveLength(1)
  place(to, 150, 70, 40, 20)
  flush()
  expect(parts(root).line?.getAttribute('d')).toBe('M 50 20 C 100 20 100 80 150 80')
  expect(frames).toHaveLength(1)
  place(to, 150, 90, 40, 20)
  flush()
  expect(parts(root).line?.getAttribute('d')).toBe('M 50 20 C 100 20 100 100 150 100')

  wrapper.dispatchEvent(new Event('transitionend', { bubbles: true }))
  flush()
  expect(frames).toHaveLength(0)
})

test('continues tracking when an endpoint crosses the source during a Web Animation', () => {
  const { root, to } = fixture()
  let moving = true

  Object.defineProperty(to, 'getAnimations', {
    value: () => (moving ? [{ playState: 'running' }] : [])
  })
  bind(root)
  expect(frames).toHaveLength(1)
  place(to, 20, 10, 40, 20)
  flush()
  expect(root.hasAttribute('data-connected')).toBe(false)
  expect(frames).toHaveLength(1)
  place(to, 150, 70, 40, 20)
  moving = false
  flush()
  expect(parts(root).line?.getAttribute('d')).toBe('M 50 20 C 100 20 100 80 150 80')
  expect(frames).toHaveLength(0)
})

test('turning off motion cancels a pulse already in progress', async () => {
  const { root, from } = fixture()
  bind(root)
  from.click()
  expect(root.hasAttribute('data-pulsing')).toBe(true)
  root.dataset.motion = 'none'
  await settle()
  expect(root.hasAttribute('data-pulsing')).toBe(false)
})

test('cleanup cancels pending work and detaches listeners', () => {
  const { root, from } = fixture()
  const cleanup = bind(root)
  window.dispatchEvent(new Event('scroll'))
  expect(frames).toHaveLength(1)

  cleanup()

  expect(cancelAnimationFrame).toHaveBeenCalledWith(1)
  from.click()
  window.dispatchEvent(new Event('scroll'))
  expect(frames).toHaveLength(1)
  expect(root.attributes).toHaveLength(3)
})

test('does nothing without a window', () => {
  const detached = document.implementation.createHTMLDocument('')
  const root = detached.createElement('div')
  detached.body.append(root)
  const cleanup = bindLumenThread(root)
  expect(root.childElementCount).toBe(0)
  expect(root.hasAttribute('aria-hidden')).toBe(false)
  cleanup()
})
