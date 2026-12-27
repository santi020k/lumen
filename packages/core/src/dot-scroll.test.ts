// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { bindDotScroll, type DotScrollFrame } from './dot-scroll.js'

// Animation frames run only when a test steps the clock, so idle work shows up as a queued frame.
const frames = new Map<number, FrameRequestCallback>()
let frameId = 0
let clock = 0

const step = (ms = 16): void => {
  clock += ms

  const callbacks = [...frames.values()]

  frames.clear()

  for (const callback of callbacks) callback(clock)
}

const run = (ms: number, stepMs = 16): void => {
  for (let spent = 0; spent < ms; spent += stepMs) step(stepMs)
}

// Observer and media query stand-ins drop their callbacks on disconnect or abort, like the real ones.
const resizeCallbacks = new Set<() => void>()
const intersectionCallbacks = new Set<(visible: boolean) => void>()
const reducedListeners = new Set<() => void>()
const preference = { matches: false }
const cleanups: Array<() => void> = []

const settle = () => new Promise(resolve => setTimeout(resolve, 0))

const setScroll = (y: number): void => {
  Object.defineProperty(window, 'scrollY', { configurable: true, value: y, writable: true })
}

const scrollTo = (y: number): void => {
  setScroll(y)
  window.dispatchEvent(new Event('scroll'))
}

let root: HTMLElement
let measured = 0

const addStop = (offset: number): HTMLElement => {
  const stop = document.createElement('section')

  stop.setAttribute('data-dot-stop', '')
  stop.getBoundingClientRect = () => {
    measured += 1

    const top = offset - window.scrollY
    const rect = { x: 0, y: top, top, left: 0, right: 100, bottom: top + 100, width: 100, height: 100 }

    return { ...rect, toJSON: () => rect }
  }
  root.append(stop)

  return stop
}

const bind = (stops: number[] = []) => {
  for (const offset of stops) addStop(offset)

  const seen: DotScrollFrame[] = []
  const stop = bindDotScroll(root, frame => seen.push(frame))

  cleanups.push(stop)

  return { seen, stop, latest: () => seen.at(-1) }
}

beforeEach(() => {
  frames.clear()
  clock = 1000
  measured = 0
  preference.matches = false
  setScroll(0)
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frameId += 1
    frames.set(frameId, callback)

    return frameId
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id))
  vi.stubGlobal('matchMedia', () => ({
    get matches() {
      return preference.matches
    },
    addEventListener: (_type: string, listener: () => void, options?: AddEventListenerOptions) => {
      reducedListeners.add(listener)
      options?.signal?.addEventListener('abort', () => reducedListeners.delete(listener))
    }
  }))
  vi.stubGlobal(
    'ResizeObserver',
    class {
      readonly #callback: () => void

      constructor(callback: () => void) {
        this.#callback = callback
        resizeCallbacks.add(callback)
      }

      observe = vi.fn()

      unobserve = vi.fn()

      disconnect() {
        resizeCallbacks.delete(this.#callback)
      }
    }
  )
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      readonly #callback: (visible: boolean) => void

      constructor(callback: (entries: Array<{ isIntersecting: boolean }>) => void) {
        this.#callback = visible => {
          callback([{ isIntersecting: visible }])
        }
        intersectionCallbacks.add(this.#callback)
      }

      observe = vi.fn()

      disconnect() {
        intersectionCallbacks.delete(this.#callback)
      }
    }
  )
  root = document.createElement('main')
  document.body.append(root)
})

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup()

  resizeCallbacks.clear()
  intersectionCallbacks.clear()
  reducedListeners.clear()
  root.remove()
  document.documentElement.removeAttribute('data-ui-motion')
  Reflect.deleteProperty(document, 'hidden')
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('bindDotScroll', () => {
  it('adds no listeners and touches no DOM on import', async () => {
    const windowListen = vi.spyOn(window, 'addEventListener')
    const documentListen = vi.spyOn(document, 'addEventListener')
    const markup = document.documentElement.outerHTML

    vi.resetModules()
    await import('./dot-scroll.js')

    expect(windowListen).not.toHaveBeenCalled()
    expect(documentListen).not.toHaveBeenCalled()
    expect(document.documentElement.outerHTML).toBe(markup)
    expect(frames.size).toBe(0)
  })

  it('rejects a missing root or update function', () => {
    expect(() => {
      Reflect.apply(bindDotScroll, undefined, [null, () => undefined])
    }).toThrow(TypeError)
    expect(() => {
      Reflect.apply(bindDotScroll, undefined, [root, undefined])
    }).toThrow(TypeError)
  })

  it('plays the intro over about 1.4 seconds and then goes idle', () => {
    const { seen, latest } = bind([0, 800])

    step()
    expect(latest()).toEqual({ intro: 0, progress: 0, reduced: false, width: innerWidth, height: innerHeight })

    run(700)
    expect(latest()?.intro).toBeGreaterThan(0.4)
    expect(latest()?.intro).toBeLessThan(0.6)

    run(800)
    expect(latest()?.intro).toBe(1)
    expect(frames.size).toBe(0)

    const count = seen.length

    run(200)
    expect(seen).toHaveLength(count)
  })

  it('interpolates between stops and clamps at both ends', () => {
    const { latest } = bind([200, 1200, 3200])
    const at = (y: number) => {
      scrollTo(y)
      step()

      return latest()?.progress
    }

    step()
    expect(at(0)).toBe(0)
    expect(at(700)).toBe(0.5)
    expect(at(1200)).toBe(1)
    expect(at(2700)).toBe(1.75)
    expect(at(9000)).toBe(2)
  })

  it('measures on resize and layout changes, not on scroll', () => {
    const { latest } = bind([0, 1000])

    run(1500)

    const afterLoad = measured

    for (const y of [100, 300, 600]) {
      scrollTo(y)
      step()
    }

    expect(measured).toBe(afterLoad)
    expect(latest()?.progress).toBe(0.6)

    window.dispatchEvent(new Event('resize'))
    step()
    expect(measured).toBe(afterLoad + 2)

    for (const callback of resizeCallbacks) callback()

    step()
    expect(measured).toBe(afterLoad + 4)
  })

  it('coalesces many scroll events into one frame', () => {
    const { seen } = bind([0, 1000])

    run(1500)

    const count = seen.length

    for (let y = 1; y <= 20; y += 1) scrollTo(y * 10)

    expect(frames.size).toBe(1)
    step()
    expect(seen).toHaveLength(count + 1)
    expect(seen.at(-1)?.progress).toBe(0.2)
  })

  it('keeps reading a moving swipe for one frame without a new scroll event', () => {
    const { seen, latest } = bind([0, 1000])

    run(1500)
    expect(frames.size).toBe(0)

    scrollTo(100)
    step()
    expect(latest()?.progress).toBe(0.1)
    expect(frames.size).toBe(1)

    // Safari holds the next scroll event, but the position has already moved.
    setScroll(250)
    step()
    expect(latest()?.progress).toBe(0.25)
    expect(frames.size).toBe(1)

    // A scroll event during a queued continuation adds no second frame.
    scrollTo(400)
    expect(frames.size).toBe(1)
    step()
    expect(latest()?.progress).toBe(0.4)

    const count = seen.length

    step()
    expect(seen).toHaveLength(count)
    expect(frames.size).toBe(0)

    run(200)
    expect(seen).toHaveLength(count)
  })

  it('drops the swipe continuation when hidden, off screen, reduced or disposed', () => {
    const { stop } = bind([0, 1000])

    run(1500)

    scrollTo(100)
    step()
    expect(frames.size).toBe(1)
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(frames.size).toBe(0)
    Reflect.deleteProperty(document, 'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    run(64)
    expect(frames.size).toBe(0)

    scrollTo(200)
    step()
    expect(frames.size).toBe(1)

    for (const report of intersectionCallbacks) report(false)

    expect(frames.size).toBe(0)

    for (const report of intersectionCallbacks) report(true)

    run(64)
    expect(frames.size).toBe(0)

    preference.matches = true
    scrollTo(300)
    step()
    expect(frames.size).toBe(0)
    preference.matches = false

    scrollTo(400)
    step()
    expect(frames.size).toBe(1)
    stop()
    expect(frames.size).toBe(0)
    setScroll(500)
    step()
    expect(frames.size).toBe(0)
  })

  it('finishes the intro quickly once the reader scrolls', () => {
    const { latest } = bind([0, 1000])

    step()
    run(160)
    scrollTo(40)
    run(256)

    expect(latest()?.intro).toBe(1)
  })

  it('finishes the intro quickly when the page opens partway down', () => {
    setScroll(1500)

    const { latest } = bind([0, 1000, 2000])

    step()
    expect(latest()?.progress).toBe(1.5)

    run(256)
    expect(latest()?.intro).toBe(1)
  })

  it('skips the intro and reports reduced motion from the preference', () => {
    preference.matches = true

    const { latest } = bind([0, 1000])

    step()
    expect(latest()).toMatchObject({ intro: 1, reduced: true })
    expect(frames.size).toBe(0)
  })

  it('follows the motion toggle live and resumes without replaying the intro', async () => {
    const { latest } = bind([0, 1000])

    step()
    run(320)
    expect(latest()?.intro).toBeLessThan(1)

    document.documentElement.setAttribute('data-ui-motion', 'reduce')
    await settle()
    step()
    expect(latest()).toMatchObject({ intro: 1, reduced: true })

    document.documentElement.removeAttribute('data-ui-motion')
    await settle()
    step()
    expect(latest()).toMatchObject({ intro: 1, reduced: false })
    expect(frames.size).toBe(0)
  })

  it('follows a live change to the reduced-motion preference', () => {
    const { latest } = bind([0])

    step()
    preference.matches = true

    for (const listener of reducedListeners) listener()

    step()
    expect(latest()).toMatchObject({ intro: 1, reduced: true })
  })

  it('reports progress 0 without stops and picks up stops added later', async () => {
    const { latest } = bind()

    step()
    expect(latest()?.progress).toBe(0)

    addStop(0)
    addStop(1000)
    setScroll(250)
    await settle()
    step()
    expect(latest()?.progress).toBe(0.25)
  })

  it('holds the intro while the tab is hidden', () => {
    const { latest } = bind([0])

    step()
    run(320)

    const held = latest()?.intro ?? 0

    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(frames.size).toBe(0)

    clock += 60_000
    Reflect.deleteProperty(document, 'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    step()
    step()
    expect(latest()?.intro).toBeLessThan(held + 0.05)
  })

  it('sends nothing while the root is off screen', () => {
    const { seen, latest } = bind([0, 1000])

    step()

    for (const report of intersectionCallbacks) report(false)

    const count = seen.length

    run(500)
    scrollTo(300)
    step()
    expect(seen).toHaveLength(count)

    for (const report of intersectionCallbacks) report(true)

    step()
    expect(seen).toHaveLength(count + 1)
    expect(latest()?.progress).toBe(0.3)
  })

  it('stops every frame, listener and observer on cleanup', () => {
    const { seen, stop } = bind([0, 1000])

    step()
    stop()
    stop()
    expect(frames.size).toBe(0)
    expect(resizeCallbacks.size + intersectionCallbacks.size + reducedListeners.size).toBe(0)

    scrollTo(500)
    window.dispatchEvent(new Event('resize'))
    step()
    expect(frames.size).toBe(0)
    expect(seen).toHaveLength(1)
  })
})
