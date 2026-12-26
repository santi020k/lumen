// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { distanceToDotRects, layoutDotField, layoutDotShape, layoutDotSurface } from './dot-model.js'
import { bindLumenDots } from './dots.js'

const everywhere = (): boolean => true

describe('dot layouts', () => {
  it.each([40, 137, 320, 1000])('fills a shape with exactly %i dots', count => {
    const { points } = layoutDotShape(everywhere, { height: 120, width: 240 }, { count, gap: 6 })

    expect(points).toHaveLength(count)
  })

  it('keeps shape dots inside the mask', () => {
    const inCircle = (x: number, y: number): boolean => Math.hypot(x - 60, y - 60) < 50
    const { points } = layoutDotShape(inCircle, { height: 120, width: 120 }, { gap: 6 })

    expect(points.length).toBeGreaterThan(100)
    expect(points.every(point => inCircle(point.x, point.y))).toBe(true)
  })

  it('bounds the work for huge areas', () => {
    const size = { height: 20_000, width: 20_000 }

    expect(layoutDotShape(everywhere, size, { gap: 4 }).points.length).toBeLessThanOrEqual(5000)
    expect(layoutDotField(size.width, size.height, 'high', []).dots.length).toBeLessThanOrEqual(6200)
    expect(layoutDotSurface(size.width, size.height, 0).dots.length).toBeLessThanOrEqual(3800)
  })

  it('returns no dots for a shape without area', () => {
    expect(layoutDotShape(() => false, { height: 50, width: 50 }, { count: 100, gap: 5 }).points).toEqual([])
  })

  it('keeps field dots away from text', () => {
    const text = { bottom: 140, left: 100, right: 300, top: 60 }
    const { dots } = layoutDotField(400, 200, 'medium', [text])

    expect(dots.length).toBeGreaterThan(0)
    expect(dots.every(dot => distanceToDotRects([text], dot.x, dot.y) > 10)).toBe(true)
  })

  it('rounds the corners of a surface and repeats its variation', () => {
    const square = layoutDotSurface(320, 200, 0)
    const rounded = layoutDotSurface(320, 200, 40)

    expect(rounded.dots.length).toBeLessThan(square.dots.length)
    expect(layoutDotSurface(320, 200, 40)).toEqual(rounded)
  })

  it('measures the distance to the nearest rectangle', () => {
    const rects = [
      { bottom: 10, left: 0, right: 10, top: 0 },
      { bottom: 10, left: 100, right: 110, top: 0 }
    ]

    expect(distanceToDotRects(rects, 5, 5)).toBe(0)
    expect(distanceToDotRects(rects, 13, 14)).toBe(5)
    expect(distanceToDotRects([], 5, 5)).toBe(Number.POSITIVE_INFINITY)
  })
})

/** The parts of a canvas the layers use; jsdom has none. */
const createContext = () => ({
  arc: vi.fn(),
  beginPath: vi.fn(),
  canvas: { height: 200, width: 320 },
  clearRect: vi.fn(),
  createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
  drawImage: vi.fn(),
  fill: vi.fn<(path: unknown) => void>(),
  fillRect: vi.fn(),
  fillStyle: '',
  fillText: vi.fn(),
  font: '',
  getImageData: vi.fn((_x: number, _y: number, width: number, height: number) => ({
    data: new Uint8ClampedArray(width * height * 4).fill(255)
  })),
  globalAlpha: 1,
  measureText: vi.fn(() => ({ fontBoundingBoxAscent: 10, fontBoundingBoxDescent: 2 })),
  rect: vi.fn(),
  roundRect: vi.fn(),
  setTransform: vi.fn()
})

class FakePath {
  arc = vi.fn()
  ellipse = vi.fn()
  moveTo = vi.fn()
}

let context: ReturnType<typeof createContext>
let frames: FrameRequestCallback[] = []
let now = 0
let intersections: ((visible: boolean) => void)[] = []

/** Runs the shared loop for some seconds at 25 frames a second, or until it stops asking. */
const run = (seconds: number): number => {
  let count = 0

  for (let elapsed = 0; elapsed < seconds && frames.length > 0; elapsed += 0.04) {
    const pending = frames

    frames = []

    now += 40

    for (const frame of pending) frame(now)

    count += 1
  }

  return count
}

const show = (visible: boolean): void => {
  for (const notify of intersections) notify(visible)
}

const mount = (html: string): HTMLElement => {
  document.body.innerHTML = html

  const root = document.body.firstElementChild

  if (!(root instanceof HTMLElement)) throw new Error('The fixture needs one root element.')

  return root
}

const surfaceHtml = (status: string): string =>
  `<div class="ui-dot-surface" data-status="${status}" data-ui-dots="surface"><div class="ui-dot-surface__content"><p>Card</p></div></div>`

describe('dot layers', () => {
  let reduced = false

  beforeEach(() => {
    context = createContext()

    frames = []

    intersections = []

    now = 1000

    reduced = false

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => context as unknown as RenderingContext)

    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(320)

    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(200)

    vi.spyOn(performance, 'now').mockImplementation(() => now)

    Range.prototype.getClientRects = () => [] as unknown as DOMRectList

    vi.stubGlobal('Path2D', FakePath)

    vi.stubGlobal(
      'ResizeObserver',
      class {
        disconnect = vi.fn()
        observe = vi.fn()
      }
    )

    vi.stubGlobal(
      'IntersectionObserver',
      class {
        disconnect = vi.fn()
        observe = vi.fn()

        constructor(callback: IntersectionObserverCallback) {
          intersections.push(visible => {
            callback(
              [{ isIntersecting: visible } as IntersectionObserverEntry],
              this as unknown as IntersectionObserver
            )
          })
        }
      }
    )

    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback))

    vi.stubGlobal('matchMedia', (query: string) => ({
      addEventListener: vi.fn(),
      matches: reduced && query.includes('reduced-motion'),
      removeEventListener: vi.fn()
    }))
  })

  afterEach(() => {
    // The frame loop belongs to the window, so let it stop before the next test.
    show(false)

    run(1)

    document.body.replaceChildren()

    document.documentElement.removeAttribute('data-ui-motion')

    Reflect.deleteProperty(Range.prototype, 'getClientRects')

    vi.unstubAllGlobals()
  })

  it('ignores roots it does not know', () => {
    for (const kind of ['', 'other', 'constructor', 'toString']) {
      const root = mount(`<div data-ui-dots="${kind}"></div>`)

      expect(() => {
        bindLumenDots(root)()
      }).not.toThrow()
      expect(root.querySelector('canvas')).toBeNull()
    }
  })

  it('leaves the fallback in place without a canvas', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)

    const root = mount(surfaceHtml('pending'))

    bindLumenDots(root)

    expect(root.dataset.dots).toBeUndefined()
    expect(root.querySelector('canvas')).toBeNull()
  })

  it('settles a pending surface into its content and then rests', async () => {
    const root = mount(surfaceHtml('pending'))
    const cleanup = bindLumenDots(root)

    show(true)

    expect(run(1)).toBeGreaterThan(20)
    expect(root.dataset.dots).toBe('live')

    root.dataset.status = 'ready'

    await Promise.resolve()

    run(10)

    expect(root.dataset.dots).toBe('settled')
    expect(frames).toHaveLength(0)

    cleanup()

    expect(root.dataset.dots).toBeUndefined()
    expect(root.querySelector('canvas')).toBeNull()
  })

  it('keeps the CSS fallback until the first frame', () => {
    for (const html of [
      surfaceHtml('pending'),
      '<div data-ui-dots="field"><span class="ui-dot-field__dots"></span></div>'
    ]) {
      const root = mount(html)

      bindLumenDots(root)

      expect(root.dataset.dots).toBeUndefined()

      show(true)

      run(0.1)

      expect(root.dataset.dots).toBe('live')
    }
  })

  it('shows content that finished off screen without waiting for a scroll', async () => {
    const root = mount(surfaceHtml('pending'))

    bindLumenDots(root)

    show(true)

    run(0.5)

    show(false)

    root.dataset.status = 'ready'

    await Promise.resolve()

    expect(root.dataset.dots).toBe('settled')
  })

  it('finishes a surface that leaves the screen while it settles', async () => {
    const root = mount(surfaceHtml('pending'))

    bindLumenDots(root)

    show(true)

    run(0.5)

    root.dataset.status = 'ready'

    await Promise.resolve()

    run(0.1)

    expect(root.dataset.dots).toBe('live')

    show(false)

    expect(root.dataset.dots).toBe('settled')
  })

  it('shows ready content at once', () => {
    const root = mount(surfaceHtml('ready'))

    bindLumenDots(root)

    expect(root.dataset.dots).toBe('settled')
  })

  it('stops drawing while it is off screen', () => {
    const root = mount('<div data-ui-dots="field"><span class="ui-dot-field__dots"></span></div>')

    bindLumenDots(root)

    expect(run(1)).toBe(0)

    show(true)

    expect(run(1)).toBeGreaterThan(20)

    show(false)

    expect(run(1)).toBeLessThanOrEqual(1)
  })

  it('draws one still frame per change under reduced motion', async () => {
    reduced = true

    const root = mount(surfaceHtml('pending'))

    bindLumenDots(root)

    show(true)

    expect(context.clearRect).toHaveBeenCalledTimes(1)
    expect(frames).toHaveLength(0)

    root.dataset.status = 'ready'

    await Promise.resolve()

    expect(root.dataset.dots).toBe('settled')
    expect(frames).toHaveLength(0)
  })

  it('stops when a visitor pauses motion', async () => {
    const root = mount('<div data-ui-dots="field"><span class="ui-dot-field__dots"></span></div>')

    bindLumenDots(root)

    show(true)

    run(0.5)

    document.documentElement.dataset.uiMotion = 'reduce'

    await Promise.resolve()

    run(0.1)

    expect(frames).toHaveLength(0)
  })

  it('draws shape text in dots and keeps the text in the page', () => {
    const root = mount('<span data-count="120" data-ui-dots="shape"><span class="ui-dot-shape__text">100</span></span>')
    const cleanup = bindLumenDots(root)

    show(true)

    run(3)

    expect(context.fillText).toHaveBeenCalledWith('100', expect.any(Number), expect.any(Number))
    expect(root.dataset.dots).toBe('live')
    expect(root.textContent).toBe('100')
    expect(frames).toHaveLength(0)

    cleanup()

    expect(root.dataset.dots).toBeUndefined()
  })

  it('gathers a shape that is laid out again before its first frame', async () => {
    // Every shape is: its fonts are ready soon after it binds.
    Object.defineProperty(document, 'fonts', { configurable: true, value: { ready: Promise.resolve() } })

    const root = mount('<span data-count="120" data-ui-dots="shape"><span class="ui-dot-shape__text">100</span></span>')
    const cleanup = bindLumenDots(root)
    const drawnDots = (): number[][] => {
      const path: unknown = context.fill.mock.calls.at(-1)?.[0]

      if (!(path instanceof FakePath)) throw new Error('Nothing was drawn.')

      return path.arc.mock.calls.map((call: number[]) => call.slice(0, 2))
    }

    await Promise.resolve()

    show(true)

    // The dots appear one after another, so only some of them are on their way by now.
    run(0.4)

    const loose = drawnDots()

    run(3)

    const landed = drawnDots()

    expect(landed).toHaveLength(120)
    expect(loose.length).toBeLessThan(landed.length)
    expect(landed).not.toEqual(expect.arrayContaining(loose))
    expect(frames).toHaveLength(0)

    cleanup()

    Reflect.deleteProperty(document, 'fonts')
  })

  it('fades in the first dots of a shape that had nothing to draw at first', async () => {
    const filled = context.getImageData.getMockImplementation()

    context.getImageData.mockImplementation((_x, _y, width, height) => ({
      data: new Uint8ClampedArray(width * height * 4)
    }))

    const root = mount('<span data-count="120" data-ui-dots="shape"><span class="ui-dot-shape__text">1</span></span>')
    const cleanup = bindLumenDots(root)
    const dotsInNextFrame = (): number => {
      context.fill.mockClear()

      run(0.04)

      return context.fill.mock.calls.reduce(
        (sum, [path]) => sum + (path instanceof FakePath ? path.arc.mock.calls.length : 0),
        0
      )
    }

    show(true)

    run(3)

    expect(dotsInNextFrame()).toBe(0)

    if (filled) context.getImageData.mockImplementation(filled)

    root.querySelector('.ui-dot-shape__text')?.replaceChildren('2')

    await Promise.resolve()

    run(0.4)

    const appearing = dotsInNextFrame()

    expect(appearing).toBeGreaterThan(0)
    expect(appearing).toBeLessThan(120)

    run(1.2)

    expect(dotsInNextFrame()).toBe(120)

    cleanup()
  })

  it('keeps dots that already appeared when a shape is laid out again in its first flight', async () => {
    let ready = (): void => undefined

    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: {
        ready: new Promise<void>(resolve => {
          ready = resolve
        })
      }
    })

    const root = mount('<span data-count="120" data-ui-dots="shape"><span class="ui-dot-shape__text">100</span></span>')
    const cleanup = bindLumenDots(root)
    const dotsInNextFrame = (): number => {
      context.fill.mockClear()

      run(0.04)

      return context.fill.mock.calls.reduce(
        (sum, [path]) => sum + (path instanceof FakePath ? path.arc.mock.calls.length : 0),
        0
      )
    }

    show(true)

    run(1)

    const before = dotsInNextFrame()

    expect(before).toBeGreaterThan(60)

    ready()

    await Promise.resolve()

    expect(dotsInNextFrame()).toBeGreaterThanOrEqual(before)

    cleanup()

    Reflect.deleteProperty(document, 'fonts')
  })

  it('grows the dots of a landed shape with the shape', () => {
    let resize = (): void => undefined

    vi.stubGlobal(
      'ResizeObserver',
      class {
        disconnect = vi.fn()
        observe = vi.fn()

        constructor(callback: () => void) {
          resize = callback
        }
      }
    )

    const root = mount('<span data-count="120" data-ui-dots="shape"><span class="ui-dot-shape__text">100</span></span>')
    const cleanup = bindLumenDots(root)
    const radius = (): number => {
      const path: unknown = context.fill.mock.calls.at(-1)?.[0]

      if (!(path instanceof FakePath)) throw new Error('Nothing was drawn.')

      return Number(path.arc.mock.calls[0]?.[2])
    }

    show(true)

    run(5)

    const small = radius()

    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(640)

    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(400)

    // The shape is read from the canvas, so it has to double as well.
    context.canvas = { height: 400, width: 640 }

    resize()

    run(5)

    expect(radius() / small).toBeCloseTo(2, 1)
    expect(frames).toHaveLength(0)

    cleanup()
  })
})
