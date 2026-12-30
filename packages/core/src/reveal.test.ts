// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { createLumenRevealController, type LumenRevealOptions, normalizeLumenRevealThreshold } from './reveal.js'

interface ObserverRecord {
  callback: IntersectionObserverCallback
  observer: Observer
  options?: IntersectionObserverInit
}

const records: ObserverRecord[] = []
const cleanup: (() => void)[] = []

class Observer implements IntersectionObserver {
  root = null
  rootMargin = '0px'
  scrollMargin = '0px'
  thresholds = [0]
  disconnect = vi.fn<() => void>()
  observe = vi.fn<(element: Element) => void>()
  unobserve = vi.fn<(element: Element) => void>()
  takeRecords = (): IntersectionObserverEntry[] => []

  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    records.push({ callback, observer: this, ...(options ? { options } : {}) })
  }
}

const fixture = (height = 100): HTMLElement => {
  const root = document.createElement('div')

  document.body.append(root)
  vi.spyOn(root, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, height))

  return root
}

const deliver = (root: HTMLElement, ratio: number): void => {
  const record = records.at(-1)

  if (!record) throw new Error('Expected active reveal observer')
  record.callback(
    [
      {
        target: root,
        isIntersecting: ratio > 0,
        intersectionRatio: ratio,
        boundingClientRect: root.getBoundingClientRect(),
        intersectionRect: root.getBoundingClientRect(),
        rootBounds: null,
        time: 0
      }
    ],
    record.observer
  )
}

/** A pointer press: the press reaches the document before the focus it moves. */
const press = (target: HTMLElement): void => {
  target.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))

  target.focus()
}

const pressKey = (): void => {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }))
}

// A clock that only moves forward, so no catch-up window carries over between tests.
let clock = 0

const setScroll = (y: number): void => {
  Object.defineProperty(window, 'scrollY', { configurable: true, writable: true, value: y })
}

/** One window scroll event, `after` milliseconds after the previous one. */
const scrollWindowTo = (y: number, after = 16): void => {
  clock += after
  setScroll(y)
  window.dispatchEvent(new Event('scroll'))
}

/** Frames of a steady scroll covering `step` pixels each. */
const scrollSteadily = (from: number, step: number, frames: number): number => {
  let y = from

  for (let frame = 0; frame < frames; frame += 1) {
    y += step
    scrollWindowTo(y)
  }

  return y
}

beforeEach(() => {
  records.length = 0
  clock += 100_000
  setScroll(0)
  vi.spyOn(window.performance, 'now').mockImplementation(() => clock)
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }))
  vi.stubGlobal('IntersectionObserver', Observer)
})

afterEach(() => {
  for (const destroy of cleanup.splice(0)) destroy()

  setScroll(0)

  // The latest input is tracked per document, so a press must not leak into the next test.
  pressKey()
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

test('preserves explicit thresholds, including zero, and normalizes nonfinite input', () => {
  expect(normalizeLumenRevealThreshold(0)).toBe(0)
  expect(normalizeLumenRevealThreshold(0.8)).toBe(0.8)
  expect(normalizeLumenRevealThreshold(2)).toBe(1)
  expect(normalizeLumenRevealThreshold(-1)).toBe(0)
  for (const value of [undefined, Number.NaN, Number.POSITIVE_INFINITY])
    expect(normalizeLumenRevealThreshold(value)).toBe(0.15)
})

test('an intersecting entry below the requested ratio does not prematurely reveal', () => {
  const root = fixture()

  cleanup.push(createLumenRevealController(root, { once: false, threshold: 0.8 }).destroy)
  expect(records[0]?.options?.threshold).toContain(0.8)
  deliver(root, 0.5)
  expect(root.classList.contains('is-revealed')).toBe(false)
  deliver(root, 0.8)
  expect(root.classList.contains('is-revealed')).toBe(true)
  deliver(root, 0)
  expect(root.classList.contains('is-revealed')).toBe(false)
})

test('a tall element reveals once its visible part fills the threshold share of the viewport', () => {
  const root = fixture(4000)
  const entry = (visibleHeight: number): IntersectionObserverEntry => ({
    target: root,
    isIntersecting: true,
    intersectionRatio: visibleHeight / 4000,
    boundingClientRect: new DOMRect(0, 0, 100, 4000),
    intersectionRect: new DOMRect(0, 0, 100, visibleHeight),
    rootBounds: new DOMRect(0, 0, 100, 800),
    time: 0
  })

  cleanup.push(createLumenRevealController(root, { threshold: 0.15 }).destroy)

  const record = records.at(-1)

  if (!record) throw new Error('Expected active reveal observer')

  expect(record.options?.threshold).toEqual(expect.arrayContaining([0, 0.01, 0.14, 0.15]))

  record.callback([entry(100)], record.observer)

  expect(root.classList.contains('is-revealed')).toBe(false)

  record.callback([entry(120)], record.observer)

  expect(root.classList.contains('is-revealed')).toBe(true)
})

const tallEntry = (root: HTMLElement, height: number, visibleHeight: number): IntersectionObserverEntry => ({
  target: root,
  isIntersecting: true,
  intersectionRatio: visibleHeight / height,
  boundingClientRect: new DOMRect(0, 0, 100, height),
  intersectionRect: new DOMRect(0, 0, 100, visibleHeight),
  rootBounds: new DOMRect(0, 0, 100, window.innerHeight),
  time: 0
})

const viewportShareStep = (record: ObserverRecord | undefined, height: number): number | undefined => {
  const ratios = record?.options?.threshold

  return (Array.isArray(ratios) ? ratios : [])
    .map(ratio => ratio * height)
    .find(visibleHeight => visibleHeight >= window.innerHeight * 0.8 && visibleHeight <= window.innerHeight)
}

test('a reveal too tall for its hundredth steps still reports where it fills the viewport share', () => {
  // Each hundredth of 51,200px is 512px, so none lands between 80% and 100% of the 768px viewport.
  const height = 51_200
  const root = fixture(height)

  cleanup.push(createLumenRevealController(root, { once: false, threshold: 0.8 }).destroy)

  const record = records.at(-1)

  if (!record) throw new Error('Expected active reveal observer')

  const step = viewportShareStep(record, height)

  expect(step).toBeDefined()

  record.callback([tallEntry(root, height, 512)], record.observer)

  expect(root.classList.contains('is-revealed')).toBe(false)

  record.callback([tallEntry(root, height, step ?? 0)], record.observer)

  expect(root.classList.contains('is-revealed')).toBe(true)
  expect(root.dataset.uiScrollRevealBound).toBe('true')
})

test('a resize that moves the viewport share replaces the observer and ignores the old one', () => {
  const root = fixture(51_200)

  cleanup.push(createLumenRevealController(root, { threshold: 0.8 }).destroy)

  const first = records.at(-1)

  if (!first) throw new Error('Expected active reveal observer')

  // Same geometry: the observer already reports the right share.
  window.dispatchEvent(new Event('resize'))

  expect(records.at(-1)).toBe(first)

  vi.spyOn(root, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 76_800))
  window.dispatchEvent(new Event('resize'))

  const second = records.at(-1)

  if (!second || second === first) throw new Error('Expected a replacement observer')

  expect(first.observer.disconnect).toHaveBeenCalled()
  expect(second.observer.observe).toHaveBeenCalledWith(root)
  expect(viewportShareStep(second, 76_800)).toBeDefined()

  first.callback([tallEntry(root, 76_800, window.innerHeight)], first.observer)

  expect(root.classList.contains('is-revealed')).toBe(false)

  second.callback([tallEntry(root, 76_800, window.innerHeight)], second.observer)

  expect(root.classList.contains('is-revealed')).toBe(true)
})

test('reads geometry once per layout rather than on every observer step', () => {
  const root = fixture(4000)
  const styles = vi.spyOn(window, 'getComputedStyle')

  cleanup.push(createLumenRevealController(root, { threshold: 0.15 }).destroy)

  const record = records.at(-1)

  if (!record) throw new Error('Expected active reveal observer')

  const reads = styles.mock.calls.length

  for (const ratio of [0.01, 0.02, 0.03]) deliver(root, ratio)

  expect(styles.mock.calls).toHaveLength(reads)

  window.dispatchEvent(new Event('resize'))

  expect(styles.mock.calls.length).toBeGreaterThan(reads)
})

test('unreachable tall groups stay visible without lowering the requested threshold', () => {
  const parent = document.createElement('div')
  const root = fixture(10_000)

  // A clipping container keeps the group from either the ratio or the viewport share.
  document.body.append(parent)
  parent.append(root)
  parent.style.overflowY = 'hidden'
  vi.spyOn(parent, 'clientHeight', 'get').mockReturnValue(100)
  root.dataset.uiRevealThreshold = '0.8'
  cleanup.push(createLumenRevealController(root, { threshold: 0.8 }).destroy)
  expect(records).toHaveLength(0)
  expect(root.classList.contains('is-revealed')).toBe(true)
  expect(root.dataset.uiScrollRevealBound).toBeUndefined()
  expect(root.dataset.uiRevealThreshold).toBe('0.8')
})

test.each([
  ['an ordinary reveal', false],
  ['a reveal group', true]
])('defers bounds reads inside skipped content for %s and checks the threshold when it renders', (_label, group) => {
  const parent = document.createElement('div')
  const root = fixture(4000)

  if (group) root.dataset.uiRevealGroup = ''
  document.body.append(parent)
  parent.append(root)
  parent.style.overflowY = 'hidden'
  vi.spyOn(parent, 'clientHeight', 'get').mockReturnValue(100)
  const checkVisibility = vi.fn(() => false)
  const readBounds = vi.spyOn(root, 'getBoundingClientRect')

  Object.defineProperty(root, 'checkVisibility', { value: checkVisibility })
  cleanup.push(createLumenRevealController(root, { threshold: 0.8 }).destroy)
  expect(checkVisibility).toHaveBeenCalledWith({ contentVisibilityAuto: true })
  expect(readBounds).not.toHaveBeenCalled()
  checkVisibility.mockReturnValue(true)
  window.dispatchEvent(new Event('resize'))
  expect(root.classList.contains('is-revealed')).toBe(true)
  expect(root.dataset.uiScrollRevealBound).toBeUndefined()
})

test('clipping containers and enlarged text cannot strand content after initialization', () => {
  const parent = document.createElement('div')
  const root = fixture(200)

  document.body.append(parent)
  parent.append(root)
  parent.style.overflowY = 'auto'
  vi.spyOn(parent, 'clientHeight', 'get').mockReturnValue(200)
  cleanup.push(createLumenRevealController(root, { threshold: 0.5 }).destroy)
  expect(records).toHaveLength(1)
  vi.spyOn(root, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 2_000))
  window.dispatchEvent(new Event('resize'))
  expect(root.classList.contains('is-revealed')).toBe(true)
  expect(root.dataset.uiScrollRevealBound).toBeUndefined()
})

test('keyboard focus and reduced motion immediately bypass decorative hiding', () => {
  const media = Object.assign(new EventTarget(), { matches: false })

  vi.stubGlobal('matchMedia', () => media)
  const focused = fixture()
  const button = document.createElement('button')

  focused.append(button)
  cleanup.push(createLumenRevealController(focused).destroy)
  button.focus()
  expect(focused.dataset.uiScrollRevealBound).toBeUndefined()
  const reduced = fixture()

  cleanup.push(createLumenRevealController(reduced).destroy)
  media.matches = true
  media.dispatchEvent(new Event('change'))
  expect(reduced.classList.contains('is-revealed')).toBe(true)
  expect(reduced.dataset.uiScrollRevealBound).toBeUndefined()
})

test('a pointer press keeps a running entrance under the pointer and leaves it revealed', () => {
  const root = fixture()

  root.innerHTML = '<button>Page 2</button><button>Page 3</button>'

  const [pressed, next] = root.querySelectorAll('button')

  if (!pressed || !next) throw new Error('Expected pagination controls')

  cleanup.push(createLumenRevealController(root, { once: false }).destroy)
  deliver(root, 1)
  expect(root.classList.contains('is-revealed')).toBe(true)

  press(pressed)

  expect(document.activeElement).toBe(pressed)
  // Unbinding drops the entrance transition, which would snap the control to rest mid-click.
  expect(root.dataset.uiScrollRevealBound).toBe('true')
  expect(root.classList.contains('is-revealed')).toBe(true)
  expect(records.at(-1)?.observer.disconnect).toHaveBeenCalled()

  // Focused content stays shown after the press, even for a repeating reveal.
  deliver(root, 0)
  expect(root.classList.contains('is-revealed')).toBe(true)

  // Keyboard focus still finishes the entrance at once.
  pressKey()
  next.focus()
  expect(root.dataset.uiScrollRevealBound).toBeUndefined()
  expect(root.classList.contains('is-revealed')).toBe(true)
})

test('a pointer press on content still waiting to enter starts its entrance where it is', () => {
  const root = fixture()

  root.innerHTML = '<button>Copy link</button>'

  const button = root.querySelector('button')

  if (!button) throw new Error('Expected copy control')

  cleanup.push(createLumenRevealController(root).destroy)
  expect(root.classList.contains('is-revealed')).toBe(false)

  press(button)

  expect(root.classList.contains('is-revealed')).toBe(true)
  expect(root.dataset.uiScrollRevealBound).toBe('true')

  deliver(root, 0)
  expect(root.classList.contains('is-revealed')).toBe(true)
})

test('a press elsewhere followed by a key lets keyboard focus finish the entrance', () => {
  const outside = document.createElement('button')
  const root = fixture()

  document.body.prepend(outside)
  root.innerHTML = '<button>Comments</button>'

  const button = root.querySelector('button')

  if (!button) throw new Error('Expected disclosure control')

  cleanup.push(createLumenRevealController(root).destroy)

  press(outside)
  pressKey()
  button.focus()

  expect(root.classList.contains('is-revealed')).toBe(true)
  expect(root.dataset.uiScrollRevealBound).toBeUndefined()
})

test('does not move already visible group controls when enhancement binds after first paint', () => {
  const root = fixture()

  root.dataset.uiRevealGroup = ''
  root.innerHTML = '<button>Save</button>'

  const activate = vi.fn<(event: Event) => void>()
  const button = root.querySelector('button')

  button?.addEventListener('click', activate)
  cleanup.push(createLumenRevealController(root).destroy)

  expect(root.classList.contains('is-revealed')).toBe(true)
  expect(root.dataset.uiScrollRevealBound).toBeUndefined()
  expect(records).toHaveLength(0)

  button?.click()
  expect(activate).toHaveBeenCalledOnce()
})

test('still reveals a group that starts below the viewport', () => {
  const root = fixture()

  root.dataset.uiRevealGroup = ''
  vi.spyOn(root, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 2000, 100, 100))
  cleanup.push(createLumenRevealController(root).destroy)

  expect(root.dataset.uiScrollRevealBound).toBe('true')
  expect(root.classList.contains('is-revealed')).toBe(false)

  deliver(root, 1)

  expect(root.classList.contains('is-revealed')).toBe(true)
})

/** Creates a reveal and returns a way to report its visibility to its own observer. */
const reveal = (options: LumenRevealOptions = {}): { root: HTMLElement; report: (ratio: number) => void } => {
  const root = fixture()

  cleanup.push(createLumenRevealController(root, options).destroy)

  const record = records.at(-1)

  if (!record) throw new Error('Expected active reveal observer')

  const report = (ratio: number): void => {
    const bounds = root.getBoundingClientRect()

    record.callback(
      [
        {
          target: root,
          isIntersecting: ratio > 0,
          intersectionRatio: ratio,
          boundingClientRect: bounds,
          intersectionRect: bounds,
          rootBounds: null,
          time: clock
        }
      ],
      record.observer
    )
  }

  return { root, report }
}

/** Shown at once: revealed and unbound, so no transition or delay applies. */
const shownAtOnce = (root: HTMLElement): boolean =>
  root.classList.contains('is-revealed') && root.dataset.uiScrollRevealBound === undefined

/** Entering normally: revealed while still bound to its entrance. */
const entering = (root: HTMLElement): boolean =>
  root.classList.contains('is-revealed') && root.dataset.uiScrollRevealBound === 'true'

test('slow scrolling keeps the normal entrance', () => {
  const { root, report } = reveal()

  scrollSteadily(0, 10, 6)
  report(1)

  expect(entering(root)).toBe(true)
})

test('content reached by a jump of more than one and a half viewports shows at once', () => {
  const { root, report } = reveal()

  scrollWindowTo(window.innerHeight * 1.6)
  report(1)

  expect(shownAtOnce(root)).toBe(true)
})

test('a jump that lands with content partly in view, below the threshold, shows it at once', () => {
  const desktop = reveal()
  const phone = reveal()

  scrollWindowTo(window.innerHeight * 1.6)
  desktop.report(0.06)
  phone.report(0.13)

  expect(shownAtOnce(desktop.root)).toBe(true)
  expect(shownAtOnce(phone.root)).toBe(true)
})

test('a jump leaves content that is not intersecting hidden', () => {
  const { root, report } = reveal()

  scrollWindowTo(window.innerHeight * 1.6)
  report(0)

  expect(root.classList.contains('is-revealed')).toBe(false)
  expect(root.dataset.uiScrollRevealBound).toBe('true')
})

test('slow scrolling still waits for the threshold before a partly visible entrance', () => {
  const { root, report } = reveal()

  scrollSteadily(0, 10, 6)
  report(0.06)

  expect(root.classList.contains('is-revealed')).toBe(false)

  report(0.15)

  expect(entering(root)).toBe(true)
})

test('repeating reveals keep waiting for the threshold during a jump', () => {
  const { root, report } = reveal({ once: false })

  scrollWindowTo(window.innerHeight * 2)
  report(0.06)

  expect(root.classList.contains('is-revealed')).toBe(false)
})

test('catch-up never shows a partly visible pressed target early', () => {
  const { root, report } = reveal()
  const matches = root.matches.bind(root)

  // A press held on the content without moving focus into it.
  vi.spyOn(root, 'matches').mockImplementation(selector => selector === ':active' || matches(selector))
  scrollWindowTo(window.innerHeight * 2)
  report(0.06)

  expect(root.classList.contains('is-revealed')).toBe(false)
  expect(root.dataset.uiScrollRevealBound).toBe('true')
})

test('content reached during a fling shows at once, then entrances resume once it settles', () => {
  const flung = reveal()
  const settled = reveal()
  const y = scrollSteadily(0, 60, 4)

  flung.report(1)

  expect(shownAtOnce(flung.root)).toBe(true)

  // The fling slows to a crawl; after the short settling grace, entrances play again.
  scrollWindowTo(y + 2, 400)
  settled.report(1)

  expect(entering(settled.root)).toBe(true)
})

test('an entrance that just started finishes when a fling begins; older ones are left alone', () => {
  const older = reveal()

  older.report(1)
  clock += 3000

  const recent = reveal()

  recent.report(1)

  expect(entering(older.root)).toBe(true)
  expect(entering(recent.root)).toBe(true)

  // The first step after the pause only restarts the speed sample.
  scrollSteadily(0, 60, 5)

  expect(shownAtOnce(recent.root)).toBe(true)
  expect(entering(older.root)).toBe(true)
})

test('an anchor landing shows reached content at once', () => {
  const { root, report } = reveal()

  window.dispatchEvent(new HashChangeEvent('hashchange'))
  report(1)

  expect(shownAtOnce(root)).toBe(true)
})

test('repeating reveals keep their entrance during a fling', () => {
  const { root, report } = reveal({ once: false })

  scrollWindowTo(window.innerHeight * 2)
  report(1)

  expect(entering(root)).toBe(true)
})

test('catch-up never moves content under a pointer press', () => {
  const { root, report } = reveal()

  root.innerHTML = '<button>Open</button>'

  const button = root.querySelector('button')

  if (!button) throw new Error('Expected control')

  report(1)
  press(button)
  scrollWindowTo(window.innerHeight * 2)

  expect(entering(root)).toBe(true)
})

test('reveals share one passive scroll listener per document and remove it when done', () => {
  const add = vi.spyOn(window, 'addEventListener')
  const remove = vi.spyOn(window, 'removeEventListener')
  const scrollListeners = (calls: readonly (readonly unknown[])[]): number =>
    calls.filter(([type]) => type === 'scroll').length
  const first = createLumenRevealController(fixture())
  const second = createLumenRevealController(fixture())

  expect(scrollListeners(add.mock.calls)).toBe(1)
  expect(add).toHaveBeenCalledWith('scroll', expect.any(Function), expect.objectContaining({ passive: true }))

  first.destroy()

  expect(scrollListeners(remove.mock.calls)).toBe(0)

  second.destroy()

  expect(scrollListeners(remove.mock.calls)).toBe(1)
})

test('a finished entrance releases the listener once it can no longer be caught up', () => {
  const remove = vi.spyOn(window, 'removeEventListener')
  const { report } = reveal()

  report(1)
  scrollWindowTo(5, 100)

  expect(remove.mock.calls.some(([type]) => type === 'scroll')).toBe(false)

  scrollWindowTo(10, 3000)

  expect(remove.mock.calls.some(([type]) => type === 'scroll')).toBe(true)
})

test('destroy removes hiding and ignores queued observer entries', () => {
  const root = fixture()
  const controller = createLumenRevealController(root)

  controller.destroy()
  deliver(root, 1)
  expect(root.dataset.uiScrollRevealBound).toBeUndefined()
  expect(root.classList.contains('is-revealed')).toBe(false)
})
