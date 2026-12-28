// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { readDotProject } from './dot-composition.js'
import { bindLumenDotCursor } from './dot-cursor.js'
import { DotBatch } from './dot-engine.js'
import { bindDotLettering } from './dot-lettering.js'
import { distanceToDotRects, layoutDotField, layoutDotShape, layoutDotSurface } from './dot-model.js'
import { encodePicture } from './dot-picture.js'
import { createDotRenderer } from './dot-renderer.js'
import { bindDotComposition, primeDotFrame, readDotFrame } from './dot-studio.js'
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
  save: vi.fn(),
  restore: vi.fn(),
  setTransform: vi.fn(),
  stroke: vi.fn()
})

class FakePath {
  arc = vi.fn()
  bezierCurveTo = vi.fn()
  moveTo = vi.fn()
}

let context: ReturnType<typeof createContext>
let frames: FrameRequestCallback[] = []
let now = 0
let intersections: ((visible: boolean) => void)[] = []

/** Runs the shared loop at the given interval in milliseconds, or until it stops asking. */
const run = (seconds: number, interval = 40): number => {
  let count = 0

  for (let elapsed = 0; elapsed < seconds && frames.length > 0; elapsed += interval / 1000) {
    const pending = frames

    frames = []

    now += interval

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

/** A font set that reports finished loads with `loadingdone` and counts reads of `ready`. */
const installFonts = () => {
  const fonts = new EventTarget()
  const ready = vi.fn(() => Promise.resolve())
  const add = vi.spyOn(fonts, 'addEventListener')
  const remove = vi.spyOn(fonts, 'removeEventListener')

  Object.defineProperty(fonts, 'ready', { configurable: true, get: ready })

  Object.defineProperty(document, 'fonts', { configurable: true, value: fonts })

  return {
    add,
    finish: (): void => {
      fonts.dispatchEvent(new Event('loadingdone'))
    },
    ready,
    remove
  }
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

    Reflect.deleteProperty(document, 'fonts')

    vi.unstubAllGlobals()
  })

  it('exports a bright center only on illuminated circular samples', () => {
    const pixels = encodePicture([{ x: 500, y: 500, radius: 4, glint: 1, rgb: 0xe63311 }])
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1024
    const inks = (shape: string, brilliance: number) =>
      createDotRenderer(readDotProject({ pattern: 'image', shape, pixels, brilliance }))(canvas, 0, undefined, true)
    const [dot, center] = inks('circle', 0.8)
    if (!dot || !center) throw new Error('Missing bright center')
    expect(center.paint).toBe('#fffaf3')
    expect(center.radius).toBeLessThan(dot.radius)
    expect(center.alpha).toBeCloseTo(dot.alpha * 0.8)
    expect(inks('circle', 0)).toEqual([dot])
    expect(inks('square', 1)).toHaveLength(1)
    const lit = createDotRenderer(readDotProject({ pattern: 'image', pixels, brilliance: 0.8, glow: 2 }))
    const [sample, highlight] = lit(canvas, 0, undefined, true)
    expect(sample?.lighting?.glow).toBeCloseTo(0.28)
    expect(highlight?.lighting).toBe(sample?.lighting)
  })

  it('primes an offscreen first frame once without advancing the clock or scheduling animation', () => {
    const root = mount('<div data-dot-suspended></div>')
    root.dataset.config = JSON.stringify({ pattern: 'wave', density: 120 })
    const unmount = bindDotComposition(root)
    primeDotFrame(root)
    expect(context.clearRect).not.toHaveBeenCalled()
    root.removeAttribute('data-dot-suspended')
    const frame = readDotFrame(root)
    primeDotFrame(root)
    primeDotFrame(root)
    expect(context.clearRect).toHaveBeenCalledTimes(1)
    expect(root.dataset.dots).toBe('live')
    expect(run(0.2)).toBe(0)
    expect(readDotFrame(root)).toEqual(frame)
    show(true)
    expect(run(0.1)).toBeGreaterThan(0)
    expect(readDotFrame(root)).not.toEqual(frame)
    unmount()
    primeDotFrame(root)
    expect(root.dataset.dots).toBeUndefined()
  })

  it('limits and suspends a live preview without changing its project', async () => {
    const root = mount('<div data-dot-limit="150" data-dot-suspended></div>')
    const config = JSON.stringify({ pattern: 'ribbon', density: 600 })
    root.dataset.config = config
    const unmount = bindDotComposition(root)
    show(true)
    run(0.1)
    expect(context.clearRect).not.toHaveBeenCalled()
    expect(readDotFrame(root)?.particles).toHaveLength(150)
    root.removeAttribute('data-dot-suspended')
    root.removeAttribute('data-dot-limit')
    await Promise.resolve()
    run(0.1)
    expect(context.clearRect).toHaveBeenCalled()
    expect(readDotFrame(root)?.particles).toHaveLength(600)
    expect(root.dataset.config).toBe(config)
    unmount()
    expect(readDotFrame(root)).toBeUndefined()
  })

  it('samples particle positions without drawing over the live scene or counting highlights twice', () => {
    const pixels = encodePicture([{ x: 580, y: 510, radius: 4, glint: 1, rgb: 0xe63311 }])
    const render = createDotRenderer(readDotProject({ pattern: 'image', pixels, brilliance: 0.8 }))
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1024
    const [sample] = render(canvas, 0, undefined, true)
    context.clearRect.mockClear()
    context.fill.mockClear()
    expect(render(canvas, 0, undefined, 'particles')).toEqual([sample])
    expect(context.clearRect).not.toHaveBeenCalled()
    expect(context.fill).not.toHaveBeenCalled()
  })

  it('swirls detailed samples around the pointer without hollowing out the image', () => {
    const pixels = encodePicture([{ x: 600, y: 510, radius: 2.5, rgb: 0xff6644 }])
    const render = createDotRenderer(readDotProject({ pattern: 'image', pixels, gesture: 'swirl' }))
    const canvas = document.createElement('canvas')
    const [before] = render(canvas, 0, undefined, true)
    const [active] = render(canvas, 0, { x: 0.5, y: 0.5, age: -1 }, true)
    if (!before || !active) throw new Error('Missing sample')
    const distance = (x: number, y: number) => Math.hypot(x - canvas.width / 2, y - canvas.height / 2)
    expect(active.x).not.toBeCloseTo(before.x)
    expect(distance(active.x, active.y)).toBeCloseTo(distance(before.x, before.y))
    expect(render(canvas, 1, undefined, true)).toEqual([before])
  })

  it('seeks background keyframes with the foreground during reverse playback', () => {
    const project = readDotProject({
      scenes: [{ pattern: 'orbit', density: 80, seconds: 4 }],
      layers: [
        {
          pattern: 'galaxy',
          density: 80,
          seconds: 4,
          keyframes: [{ property: 'density', at: 1, value: 400 }]
        }
      ],
      playback: 'reverse'
    })
    const render = createDotRenderer(project)
    const canvas = document.createElement('canvas')
    const seek = (head: number) => render(canvas, 0, undefined, true, head)
    expect(render(canvas, 1, undefined, true)).toEqual(seek(0.75))
    expect(seek(1).length).toBeGreaterThan(seek(0).length + 200)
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

  it('keeps a flattened dot centered and closes both halves of its outline', () => {
    const batch = new DotBatch()
    const canvas = document.createElement('canvas').getContext('2d')

    if (!canvas) throw new Error('Expected a canvas context')

    batch.add('red', 1, 12, 8, 3, 0.5)
    batch.paint(canvas)

    const path = context.fill.mock.calls[0]?.[0]

    if (!(path instanceof FakePath)) throw new Error('Expected a filled dot')

    expect(path.moveTo).toHaveBeenCalledWith(15, 8)
    expect(path.bezierCurveTo).toHaveBeenNthCalledWith(1, 15, 10, 9, 10, 9, 8)
    expect(path.bezierCurveTo).toHaveBeenNthCalledWith(2, 9, 6, 15, 6, 15, 8)
  })

  it('keeps fallback content inert until ready without a canvas', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)

    const root = mount(surfaceHtml('pending'))

    const content = root.firstElementChild
    const cleanup = bindLumenDots(root)

    expect(root.dataset.dots).toBeUndefined()
    expect(root.querySelector('canvas')).toBeNull()
    expect(content?.hasAttribute('inert')).toBe(true)
    root.dataset.status = 'ready'
    await Promise.resolve()
    expect(content?.hasAttribute('inert')).toBe(false)
    expect(root.dataset.dots).toBeUndefined()
    root.dataset.status = 'error'
    await Promise.resolve()
    expect(content?.hasAttribute('inert')).toBe(true)
    cleanup()
    expect(content?.hasAttribute('inert')).toBe(false)
  })

  it('preserves inert content supplied by the author', () => {
    const root = mount(surfaceHtml('ready'))
    const content = root.firstElementChild
    content?.setAttribute('inert', '')
    const cleanup = bindLumenDots(root)
    expect(content?.hasAttribute('inert')).toBe(true)
    cleanup()
    expect(content?.hasAttribute('inert')).toBe(true)
  })

  it('settles a pending surface into its content and then rests', async () => {
    const root = mount(surfaceHtml('pending'))
    const cleanup = bindLumenDots(root)

    show(true)

    expect(run(1)).toBeGreaterThan(20)
    expect(root.dataset.dots).toBe('live')
    const content = root.querySelector('.ui-dot-surface__content')
    expect(content?.hasAttribute('inert')).toBe(true)

    root.dataset.status = 'ready'

    await Promise.resolve()

    expect(content?.hasAttribute('inert')).toBe(true)
    run(10)

    expect(content?.hasAttribute('inert')).toBe(false)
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

  it('allocates a cursor only on mouse or pen movement and rests after the trail fades', () => {
    const root = mount('<div data-ui-dots="cursor">Move here</div>')
    const cleanup = bindLumenDotCursor(root)
    const move = (pointerType: string) => {
      const event = new MouseEvent('pointermove', { clientX: 72, clientY: 36 })

      Object.defineProperty(event, 'pointerType', { value: pointerType })
      root.dispatchEvent(event)
    }

    move('touch')
    reduced = true
    move('mouse')
    expect(root.querySelector('canvas')).toBeNull()

    reduced = false
    move('pen')
    show(true)
    expect(root.querySelector('canvas')?.getAttribute('aria-hidden')).toBe('true')
    expect(run(1)).toBeGreaterThan(1)
    expect(run(1)).toBe(0)

    cleanup()
    move('mouse')
    expect(root.querySelector('canvas')).toBeNull()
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

  it('returns to background speed when the pointer rests over a field', () => {
    const root = mount('<div data-ui-dots="field"><span class="ui-dot-field__dots"></span></div>')
    const cleanup = bindLumenDots(root)

    show(true)
    run(0.2)
    root.dispatchEvent(new MouseEvent('pointermove', { clientX: 160, clientY: 100 }))
    run(1)
    context.clearRect.mockClear()

    run(0.32, 16)

    expect(context.clearRect.mock.calls.length).toBeGreaterThan(5)
    expect(context.clearRect.mock.calls.length).toBeLessThanOrEqual(11)

    cleanup()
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

  it.each(['page', 'section'])('follows motion changes on the %s after binding', async target => {
    const section = mount('<section><div data-ui-dots="field"><span class="ui-dot-field__dots"></span></div></section>')
    const scope = target === 'page' ? document.documentElement : section
    const root = section.querySelector<HTMLElement>('[data-ui-dots]')

    if (!root) throw new Error('Expected a field')

    const cleanup = bindLumenDots(root)

    show(true)

    run(0.5)

    context.clearRect.mockClear()
    scope.dataset.uiMotion = 'reduce'

    await Promise.resolve()

    run(0.1)

    expect(context.clearRect).toHaveBeenCalledTimes(1)
    expect(frames).toHaveLength(0)

    delete scope.dataset.uiMotion
    await Promise.resolve()
    expect(run(0.5)).toBeGreaterThan(5)
    cleanup()
  })

  it('ignores fonts and visibility callbacks that arrive after cleanup', () => {
    const fonts = installFonts()
    const root = mount('<div data-ui-dots="field"><span class="ui-dot-field__dots"></span></div>')
    const cleanup = bindLumenDots(root)

    show(true)
    run(0.2)
    expect(fonts.add).toHaveBeenCalledWith('loadingdone', expect.any(Function))
    cleanup()
    expect(fonts.remove).toHaveBeenCalledWith('loadingdone', fonts.add.mock.calls[0]?.[1])
    context.clearRect.mockClear()
    fonts.finish()
    show(true)
    run(0.2)

    expect(context.clearRect).not.toHaveBeenCalled()
    expect(root.querySelector('canvas')).toBeNull()
    expect(root.dataset.dots).toBeUndefined()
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
    // A shape often is: its web font finishes loading soon after it binds.
    const fonts = installFonts()
    const root = mount('<span data-count="120" data-ui-dots="shape"><span class="ui-dot-shape__text">100</span></span>')
    const cleanup = bindLumenDots(root)
    const drawnDots = (): number[][] => {
      const path: unknown = context.fill.mock.calls.at(-1)?.[0]

      if (!(path instanceof FakePath)) throw new Error('Nothing was drawn.')

      return path.arc.mock.calls.map((call: number[]) => call.slice(0, 2))
    }

    fonts.finish()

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
    expect(fonts.ready).not.toHaveBeenCalled()

    cleanup()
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
    const fonts = installFonts()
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

    fonts.finish()

    await Promise.resolve()

    expect(dotsInNextFrame()).toBeGreaterThanOrEqual(before)

    cleanup()
  })

  it('lays a calm field out again when fonts finish loading, without waiting on fonts.ready', () => {
    const fonts = installFonts()
    const root = mount('<div data-ui-dots="field"><span class="ui-dot-field__dots"></span></div>')
    const cleanup = bindLumenDots(root)
    const canvas = root.querySelector('canvas')

    if (!canvas) throw new Error('Expected a canvas')

    expect(canvas.width).toBeGreaterThan(1)

    canvas.width = 1
    fonts.finish()

    expect(canvas.width).toBeGreaterThan(1)

    // Without calm, text has no effect on the layout, so a font load leaves it alone.
    root.dataset.calm = 'false'
    canvas.width = 1
    fonts.finish()

    expect(canvas.width).toBe(1)
    expect(fonts.ready).not.toHaveBeenCalled()

    cleanup()

    expect(fonts.remove).toHaveBeenCalledWith('loadingdone', fonts.add.mock.calls[0]?.[1])
  })

  it('lays dot lettering out again for fonts that finish after binding or after the text changes', async () => {
    const fonts = installFonts()
    const root = mount('<span data-slot="dot-magnet"><span data-dot-word>Hi</span></span>')
    const cleanup = bindDotLettering(root)
    const canvas = root.querySelector('canvas')
    const label = root.querySelector('[data-dot-word]')

    if (!canvas || !label) throw new Error('Expected a canvas and a label')

    canvas.width = 1
    fonts.finish()

    expect(canvas.width).toBeGreaterThan(1)

    label.textContent = 'Hello'
    await Promise.resolve()
    canvas.width = 1
    // The new text loads another face lazily.
    fonts.finish()

    expect(canvas.width).toBeGreaterThan(1)
    expect(fonts.ready).not.toHaveBeenCalled()

    cleanup()

    expect(fonts.remove).toHaveBeenCalledWith('loadingdone', fonts.add.mock.calls[0]?.[1])

    canvas.width = 1
    fonts.finish()

    expect(canvas.width).toBe(1)
  })

  it('binds shapes and lettering without a font set', () => {
    const shape = mount(
      '<span data-count="120" data-ui-dots="shape"><span class="ui-dot-shape__text">100</span></span>'
    )
    const cleanupShape = bindLumenDots(shape)

    expect(shape.querySelector('canvas')).not.toBeNull()

    cleanupShape()

    const lettering = mount('<span data-slot="dot-magnet"><span data-dot-word>Hi</span></span>')
    const cleanupLettering = bindDotLettering(lettering)

    expect(lettering.querySelector('canvas')).not.toBeNull()

    cleanupLettering()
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

  const veilHtml = (state: string): string =>
    `<div class="ui-dot-veil" data-state="${state}" data-ui-dots="veil"><div class="ui-dot-veil__frame"><div class="ui-dot-veil__content"><p>The butler did it.</p></div></div><button class="ui-dot-veil__toggle" type="button">Show</button></div>`

  const part = (root: HTMLElement, selector: string): HTMLElement => {
    const element = root.querySelector(selector)

    if (!(element instanceof HTMLElement)) throw new Error(`The fixture has no ${selector}.`)

    return element
  }

  it('covers a closed veil and clears it once it opens', async () => {
    const root = mount(veilHtml('closed'))
    const content = part(root, '.ui-dot-veil__content')
    const cleanup = bindLumenDots(root)

    expect(content.hasAttribute('inert')).toBe(true)

    show(true)

    expect(run(1)).toBeGreaterThan(20)
    expect(root.dataset.dots).toBe('live')

    root.dataset.state = 'open'

    await Promise.resolve()

    // Assistive technology and the keyboard reach the content right away; only the picture opens slowly.
    expect(content.hasAttribute('inert')).toBe(false)
    expect(content.style.getPropertyValue('clip-path')).toContain('circle(0px')

    run(0.3)

    expect(root.dataset.dots).toBe('live')
    expect(content.style.getPropertyValue('clip-path')).not.toContain('circle(0px')

    run(2)

    expect(root.dataset.dots).toBe('settled')
    expect(content.style.getPropertyValue('clip-path')).toBe('')
    expect(frames).toHaveLength(0)

    root.dataset.state = 'closed'

    await Promise.resolve()

    expect(content.hasAttribute('inert')).toBe(true)
    expect(run(1)).toBeGreaterThan(20)
    expect(root.dataset.dots).toBe('live')

    cleanup()

    expect(root.dataset.dots).toBeUndefined()
    expect(content.hasAttribute('inert')).toBe(false)
  })

  it.each(['document', 'shadow root'])('returns focus from closing content to the toggle in a %s', async tree => {
    const root = mount(veilHtml('open'))
    const content = part(root, '.ui-dot-veil__content')
    const inside = content.appendChild(document.createElement('button'))
    const outside = document.body.appendChild(document.createElement('button'))
    const scope =
      tree === 'document'
        ? document
        : document.body.appendChild(document.createElement('div')).attachShadow({ mode: 'open' })

    if (scope instanceof ShadowRoot) scope.append(root)

    const cleanup = bindLumenDots(root)

    inside.focus()
    root.dataset.state = 'closed'
    await Promise.resolve()
    expect(scope.activeElement).toBe(part(root, '.ui-dot-veil__toggle'))
    expect(content.hasAttribute('inert')).toBe(true)

    root.dataset.state = 'open'
    await Promise.resolve()
    outside.focus()
    root.dataset.state = 'closed'
    await Promise.resolve()
    expect(document.activeElement).toBe(outside)
    cleanup()
  })

  it('forgets the point of a refused press before a keyboard opening', async () => {
    const root = mount(veilHtml('closed'))
    const frame = part(root, '.ui-dot-veil__frame')
    const content = part(root, '.ui-dot-veil__content')
    const cleanup = bindLumenDots(root)

    show(true)
    frame.dispatchEvent(new MouseEvent('click', { clientX: 15, clientY: 25 }))
    await Promise.resolve()
    root.dataset.state = 'open'
    await Promise.resolve()

    expect(content.style.clipPath).toContain('at 0px 0px')
    cleanup()
  })

  it('presses the button of a veil for a press on its dots, only while it is closed', () => {
    const root = mount(veilHtml('closed'))
    const frame = part(root, '.ui-dot-veil__frame')
    const pressed = vi.fn()

    part(root, '.ui-dot-veil__toggle').addEventListener('click', pressed)

    const cleanup = bindLumenDots(root)

    frame.click()

    expect(pressed).toHaveBeenCalledTimes(1)

    root.dataset.state = 'open'

    frame.click()

    expect(pressed).toHaveBeenCalledTimes(1)

    root.dataset.state = 'closed'

    cleanup()

    frame.click()

    expect(pressed).toHaveBeenCalledTimes(1)
  })

  it('keeps a veil working without a canvas', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)

    const root = mount(veilHtml('closed'))
    const content = part(root, '.ui-dot-veil__content')

    bindLumenDots(root)

    expect(root.dataset.dots).toBeUndefined()

    root.dataset.state = 'open'

    await Promise.resolve()

    expect(content.hasAttribute('inert')).toBe(false)
    expect(content.style.getPropertyValue('clip-path')).toBe('')
  })

  it.each(['reduced motion', 'off screen'])('opens a veil at once with %s', async reason => {
    reduced = reason === 'reduced motion'

    const root = mount(veilHtml('closed'))
    const content = part(root, '.ui-dot-veil__content')

    bindLumenDots(root)

    show(reduced)

    root.dataset.state = 'open'

    await Promise.resolve()

    expect(root.dataset.dots).toBe('settled')
    expect(content.style.getPropertyValue('clip-path')).toBe('')
    expect(frames).toHaveLength(0)
  })

  it('draws a secret value mask in dots and never reads the value', async () => {
    const root = mount(
      '<div data-state="hidden" data-ui-dots="secret"><span class="ui-secret-value__display"><span class="ui-secret-value__mask">••••</span><span class="ui-secret-value__text" hidden></span></span><span class="ui-secret-value__actions"></span></div>'
    )
    const mask = part(root, '.ui-secret-value__mask')
    const text = part(root, '.ui-secret-value__text')
    const ranges = vi.spyOn(Range.prototype, 'selectNodeContents')
    const cleanup = bindLumenDots(root)

    show(true)

    run(1)

    expect(root.dataset.dots).toBe('live')

    root.dataset.state = 'loading'

    await Promise.resolve()

    run(0.2)

    expect(root.dataset.dots).toBe('live')

    mask.hidden = true

    text.hidden = false

    text.textContent = 'a much longer secret value'

    root.dataset.state = 'revealed'

    await Promise.resolve()

    run(2)

    expect(root.dataset.dots).toBe('settled')
    expect(ranges).toHaveBeenCalled()
    expect(ranges.mock.calls.every(([node]) => mask.contains(node))).toBe(true)

    cleanup()

    expect(root.querySelector('canvas')).toBeNull()
  })

  describe('routes on a map', () => {
    const mapHtml = (dots: string, ...statuses: string[]): string =>
      `<figure ${dots} class="ui-world-map" data-ui-dots="map" data-variant="dotted"><div class="ui-world-map__frame"><svg class="ui-world-map__plot">${statuses
        .map(
          (status, index) =>
            `<path class="ui-world-map__route" d="M10 ${20 + index}Q60 0 110.5 ${20 + index}" data-status="${status}"></path>`
        )
        .join('')}</svg></div></figure>`

    const mountMap = (dots: string, ...statuses: string[]) => {
      const root = mount(mapHtml(dots, ...statuses))
      const plot = root.querySelector('svg')

      if (!plot) throw new Error('The map has no plot.')

      // jsdom has no geometry: one view box unit is one pixel.
      Object.defineProperty(plot, 'viewBox', { value: { baseVal: { height: 200, width: 320, x: 0, y: 0 } } })

      plot.getBoundingClientRect = () => new DOMRect(0, 0, 320, 200)

      const moving = (): boolean[] =>
        Array.from(root.querySelectorAll('.ui-world-map__route'), route => route.hasAttribute('data-dots'))

      return { cleanup: bindLumenDots(root), moving, plot, root }
    }

    beforeEach(() => {
      vi.stubGlobal(
        'DOMRect',
        class {
          readonly bottom: number
          readonly right: number

          constructor(
            readonly left: number,
            readonly top: number,
            readonly width: number,
            readonly height: number
          ) {
            this.bottom = top + height

            this.right = left + width
          }
        }
      )
    })

    it('rests with done routes and keeps moving with a planned one', () => {
      const still = mountMap('', 'done', 'done')

      show(true)

      run(8)

      expect(still.root.dataset.dots).toBe('settled')
      expect(still.moving()).toEqual([false, false])
      expect(frames).toHaveLength(0)

      still.cleanup()

      const { cleanup, moving } = mountMap('', 'planned', 'done')

      show(true)

      run(8)

      expect(moving()).toEqual([true, false])
      expect(frames).toHaveLength(1)

      cleanup()

      expect(moving()).toEqual([false, false])
    })

    it('hides the lines until the land has arrived', () => {
      const { cleanup, moving, root } = mountMap('', 'done')

      show(true)

      run(1)

      expect(root.dataset.dots).toBe('live')
      expect(moving()).toEqual([true])

      cleanup()
    })

    it('settles a planned route that is done and then rests', async () => {
      const { cleanup, moving, root } = mountMap('data-dots="settled"', 'planned')

      show(true)

      run(1)

      expect(moving()).toEqual([true])

      root.querySelector('.ui-world-map__route')?.setAttribute('data-status', 'done')

      await Promise.resolve()

      run(0.5)

      expect(moving()).toEqual([true])

      run(4)

      expect(moving()).toEqual([false])
      expect(frames).toHaveLength(0)

      cleanup()
    })

    it('reads the land again for a ripple only when the routes left it other room', async () => {
      const { cleanup, plot, root } = mountMap('data-dots="settled"', 'planned', 'planned')
      const [first, second] = root.querySelectorAll('.ui-world-map__route')

      show(true)

      run(1)

      context.getImageData.mockClear()

      first?.setAttribute('data-status', 'done')

      await Promise.resolve()

      run(3)

      expect(context.getImageData).not.toHaveBeenCalled()

      const room = document.createElementNS('http://www.w3.org/2000/svg', 'path')

      room.setAttribute('class', 'ui-world-map__route-room')

      room.setAttribute('d', 'M0 0L10 10')

      plot.append(room)

      second?.setAttribute('data-status', 'done')

      await Promise.resolve()

      run(3)

      expect(context.getImageData).toHaveBeenCalledTimes(1)

      cleanup()
    })

    it('settles a route whose line was replaced', async () => {
      const { cleanup, moving, root } = mountMap('data-dots="settled"', 'planned')
      const line = root.querySelector('.ui-world-map__route')

      line?.setAttribute('data-ui-world-map-route', 'CO-JP')

      await Promise.resolve()

      show(true)

      run(1)

      const next = line?.cloneNode() as Element

      next.removeAttribute('data-dots')

      next.setAttribute('data-status', 'done')

      line?.replaceWith(next)

      await Promise.resolve()

      // A route that only settles takes less time than one that draws itself again.
      run(0.5)

      expect(moving()).toEqual([true])

      run(0.6)

      expect(moving()).toEqual([false])

      cleanup()
    })

    it('draws a route that is added later', async () => {
      const { cleanup, moving, plot } = mountMap('data-dots="settled"', 'done')

      show(true)

      run(1)

      expect(moving()).toEqual([false])

      const added = plot.querySelector('.ui-world-map__route')?.cloneNode() as Element

      added.setAttribute('d', 'M20 90Q80 40 140 90')

      plot.append(added)

      await Promise.resolve()

      run(0.5)

      expect(moving()).toEqual([false, true])

      run(3)

      expect(moving()).toEqual([false, false])

      cleanup()
    })

    it.each(['reduced motion', 'off screen'])('leaves a done route to the SVG with %s', async reason => {
      reduced = reason === 'reduced motion'

      const { cleanup, moving, root } = mountMap('data-dots="settled"', 'planned')

      show(true)

      run(0.5)

      if (!reduced) show(false)

      expect(moving()).toEqual([!reduced])

      root.querySelector('.ui-world-map__route')?.setAttribute('data-status', 'done')

      await Promise.resolve()

      expect(moving()).toEqual([false])

      cleanup()
    })

    it('ignores a route it cannot read', () => {
      const { cleanup, plot } = mountMap('data-dots="settled"', 'planned')

      plot.querySelector('.ui-world-map__route')?.setAttribute('d', 'M1 2')

      cleanup()

      const root = mount(mapHtml('data-dots="settled"', 'planned').replace(/ d="[^"]*"/u, ''))

      expect(() => {
        bindLumenDots(root)()
      }).not.toThrow()
    })
  })
})
