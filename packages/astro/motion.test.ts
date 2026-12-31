// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

import { cleanupMotionControllers, initMotionControllers } from './runtime/controllers/motion.js'

afterEach(() => {
  cleanupMotionControllers()
  vi.unstubAllGlobals()
  document.documentElement.removeAttribute('data-ui-motion')
  document.body.replaceChildren()
})

/** Mounts an AnimatedNumber with controllable observer and animation frames. */
const mountAnimatedNumber = () => {
  document.body.innerHTML =
    '<div data-ui-animated-number data-ui-animated-number-from="0" data-ui-animated-number-value="100"><span data-ui-animated-number-output>0</span></div>'

  const root = document.querySelector<HTMLElement>('[data-ui-animated-number]')
  const output = document.querySelector<HTMLElement>('[data-ui-animated-number-output]')

  if (!root || !output) throw new Error('Expected animated number fixture')

  const callbacks: IntersectionObserverCallback[] = []
  const observers: CountObserver[] = []
  const frames = new Map<number, FrameRequestCallback>()
  let nextFrame = 0

  const preference = Object.assign(new EventTarget(), { matches: false })
  vi.stubGlobal('matchMedia', () => preference)
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    const id = ++nextFrame

    frames.set(id, callback)

    return id
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    frames.delete(id)
  })
  class CountObserver implements IntersectionObserver {
    root = null
    rootMargin = '0px'
    scrollMargin = '0px'
    thresholds = [0.15]
    disconnect = vi.fn()
    observe = vi.fn()
    unobserve = vi.fn()
    takeRecords = (): IntersectionObserverEntry[] => []

    constructor(callback: IntersectionObserverCallback) {
      callbacks.push(callback)
      observers.push(this)
    }
  }
  vi.stubGlobal('IntersectionObserver', CountObserver)

  const reveal = (): void => {
    const callback = callbacks.at(-1)
    const observer = observers.at(-1)

    if (!callback || !observer) throw new Error('Expected observer')

    callback(
      [
        {
          boundingClientRect: root.getBoundingClientRect(),
          intersectionRatio: 1,
          intersectionRect: root.getBoundingClientRect(),
          isIntersecting: true,
          rootBounds: null,
          target: root,
          time: 0
        }
      ],
      observer
    )
  }

  const runFrame = (now: number): void => {
    const [entry] = frames

    if (!entry) throw new Error('Expected a pending frame')

    frames.delete(entry[0])

    entry[1](now)
  }

  return { frames, observers, output, preference, reveal, root, runFrame }
}

test('AnimatedNumber shows the final value without observing when the page motion is paused', () => {
  document.documentElement.setAttribute('data-ui-motion', 'reduce')

  const { frames, observers, output } = mountAnimatedNumber()

  initMotionControllers(document)

  expect(output.textContent).toBe('100')
  expect(observers).toHaveLength(0)
  expect(frames.size).toBe(0)
})

test('AnimatedNumber settles on the final value when motion is paused before it scrolls into view', () => {
  const { frames, output, reveal } = mountAnimatedNumber()

  initMotionControllers(document)

  expect(output.textContent).toBe('0')

  document.documentElement.setAttribute('data-ui-motion', 'reduce')

  reveal()

  expect(output.textContent).toBe('100')
  expect(frames.size).toBe(0)
})

test('AnimatedNumber stops mid-count on the final value when motion is paused', async () => {
  const { frames, output, reveal, runFrame } = mountAnimatedNumber()

  initMotionControllers(document)

  reveal()

  runFrame(performance.now())

  expect(frames.size).toBe(1)
  expect(output.textContent).not.toBe('100')

  document.documentElement.setAttribute('data-ui-motion', 'reduce')

  await Promise.resolve()

  expect(output.textContent).toBe('100')
  expect(frames.size).toBe(0)
})

test('uses the latest visibility change in an observer batch', () => {
  document.body.innerHTML = '<div data-ui-scroll-reveal data-ui-reveal-once="false"></div>'
  const root = document.querySelector('div')
  if (!root) throw new Error('Expected reveal fixture')
  const callbacks: IntersectionObserverCallback[] = []
  const observers: IntersectionObserver[] = []
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }))
  vi.stubGlobal(
    'IntersectionObserver',
    class implements IntersectionObserver {
      root = null
      rootMargin = '0px'
      scrollMargin = '0px'
      thresholds = [0]
      disconnect = vi.fn()
      observe = vi.fn()
      unobserve = vi.fn()
      takeRecords = (): IntersectionObserverEntry[] => []
      constructor(callback: IntersectionObserverCallback) {
        callbacks.push(callback)
        observers.push(this)
      }
    }
  )
  initMotionControllers(document)
  const callback = callbacks[0]
  const observer = observers[0]
  if (!callback || !observer) throw new Error('Expected observer')
  const entry = (isIntersecting: boolean): IntersectionObserverEntry => ({
    boundingClientRect: root.getBoundingClientRect(),
    intersectionRatio: isIntersecting ? 1 : 0,
    intersectionRect: root.getBoundingClientRect(),
    isIntersecting,
    rootBounds: null,
    target: root,
    time: 0
  })
  callback([entry(true), entry(false)], observer)
  expect(root.classList.contains('is-revealed')).toBe(false)
  callback([entry(false), entry(true)], observer)
  expect(root.classList.contains('is-revealed')).toBe(true)
})

test('cleanupMotionControllers disconnects pending AnimatedNumber observer, cancels RAF, clears bound state, and allows re-init', () => {
  const { frames, observers, reveal, root } = mountAnimatedNumber()
  const cancel = vi.spyOn(window, 'cancelAnimationFrame')

  initMotionControllers(document)

  const firstObserver = observers[0]

  if (!firstObserver) throw new Error('Expected initial observer')

  expect(root.dataset.uiBound).toBe('true')
  expect(firstObserver.observe).toHaveBeenCalledWith(root)

  // Cleanup while observer is still pending disconnects it and clears data-ui-bound.
  cleanupMotionControllers()

  expect(firstObserver.disconnect).toHaveBeenCalledTimes(1)
  expect(root.dataset.uiBound).toBeUndefined()

  // Re-initialize, trigger intersection so RAF is active, then cleanup mid-animation.
  initMotionControllers(document)

  reveal()

  expect(frames.size).toBe(1)

  const [activeId] = [...frames.keys()]

  cleanupMotionControllers()

  expect(cancel).toHaveBeenCalledWith(activeId)
  cancel.mockRestore()
  expect(frames.size).toBe(0)
  expect(root.dataset.uiBound).toBeUndefined()

  // Re-init works cleanly after cleanup.
  initMotionControllers(document)
  expect(root.dataset.uiBound).toBe('true')
  expect(observers).toHaveLength(3)
})

test('AnimatedNumber cancels a pending frame on a system motion change', () => {
  const { frames, output, preference, reveal } = mountAnimatedNumber()
  initMotionControllers(document)
  reveal()
  expect(frames.size).toBe(1)
  preference.matches = true
  preference.dispatchEvent(Object.assign(new Event('change'), { matches: true }))
  expect(output.textContent).toBe('100')
  expect(frames.size).toBe(0)
})
