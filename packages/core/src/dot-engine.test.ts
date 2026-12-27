// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test as it, type MockInstance, vi } from 'vitest'
import { DotDetail, dotDetailWeight, minDotDetail } from './dot-clock.js'
import { readDotProject } from './dot-composition.js'
import { bindLumenDotEffect } from './dot-effects.js'
import { createDotLayer, DotBatch } from './dot-engine.js'
import { bindLumenDotField } from './dot-field.js'
import { createDotRenderer } from './dot-renderer.js'
import { bindDotComposition } from './dot-studio.js'

const indices = Array.from({ length: 4000 }, (_, index) => index)

/** Feeds a governor frames of a given cost and interval, as a 25 fps loop would. */
const feed = (
  governor: DotDetail,
  seconds: number,
  frame: (detail: number) => { cost: number; interval: number }
): number[] => {
  const targets: number[] = []

  for (let time = 0; time < seconds; time += 0.04) {
    const { cost, interval } = frame(governor.detail)

    governor.sample(cost, interval, 0.04)

    targets.push(governor.target)
  }

  return targets
}

const changes = (targets: number[]): number =>
  targets.filter((target, index) => target !== targets[index - 1]).length - 1

describe('dot detail weight', () => {
  it('keeps every dot at full detail', () => {
    expect(indices.every(index => dotDetailWeight(1, index) === 1)).toBe(true)
  })

  it('keeps about the requested share of dots, spread across the indices', () => {
    for (const detail of [0.72, 0.5, minDotDetail]) {
      const drawn = indices.filter(index => dotDetailWeight(detail, index) > 0).length / indices.length

      expect(drawn).toBeGreaterThan(detail - 0.04)
      expect(drawn).toBeLessThan(detail + 0.16)

      // Each half of the field thins evenly instead of emptying one side.
      const firstHalf = indices.slice(0, 2000).filter(index => dotDetailWeight(detail, index) > 0).length / 2000

      expect(Math.abs(firstHalf - drawn)).toBeLessThan(0.05)
    }
  })

  it('fades dots continuously as detail changes', () => {
    for (const index of indices.slice(0, 500)) {
      let previous = dotDetailWeight(minDotDetail, index)

      for (let detail = minDotDetail; detail <= 1; detail += 0.01) {
        const weight = dotDetailWeight(detail, index)

        expect(weight).toBeGreaterThanOrEqual(previous)
        expect(weight - previous).toBeLessThanOrEqual(0.1)

        previous = weight
      }
    }
  })
})

describe('dot detail governor', () => {
  it('stays at full detail while frames are cheap', () => {
    const governor = new DotDetail()

    feed(governor, 30, () => ({ cost: 2, interval: 16 }))

    expect(governor.detail).toBe(1)
  })

  it('steps down one level at a time and never below the floor', () => {
    const governor = new DotDetail()
    const targets = feed(governor, 30, () => ({ cost: 20, interval: 16 }))

    expect(new Set(targets)).toEqual(new Set([1, 0.72, 0.5, minDotDetail]))
    expect(governor.detail).toBe(minDotDetail)
  })

  it('treats a slow page as slow even when the layer itself is cheap', () => {
    const governor = new DotDetail()

    feed(governor, 4, () => ({ cost: 1, interval: 70 }))

    expect(governor.target).toBeLessThan(1)
  })

  it('eases the drawn detail instead of jumping', () => {
    const governor = new DotDetail()
    let previous = governor.detail
    let largest = 0

    for (let frame = 0; frame < 500; frame++) {
      governor.sample(20, 16, 0.04)

      largest = Math.max(largest, Math.abs(governor.detail - previous))

      previous = governor.detail
    }

    expect(largest).toBeLessThan(0.03)
  })

  it('settles where work scales with detail, without oscillating', () => {
    const governor = new DotDetail()
    // 10 ms at full detail: over budget at 1 and 0.72, within it at 0.5.
    const targets = feed(governor, 120, detail => ({ cost: 10 * detail, interval: 16 }))

    expect(governor.target).toBe(0.5)
    expect(changes(targets)).toBe(2)
  })

  it('recovers after a sustained margin and backs off after each reversal', () => {
    const governor = new DotDetail()
    // The page only stalls at full detail, which the cost projection can't foresee.
    const targets = feed(governor, 180, detail => ({ cost: 1, interval: detail > 0.99 ? 70 : 16 }))
    const raises = targets.flatMap((target, index) => {
      const previous = targets[index - 1]

      return previous !== undefined && target > previous ? [index * 0.04] : []
    })

    expect(raises.length).toBeGreaterThan(2)
    expect(raises.length).toBeLessThanOrEqual(8)

    const waits = raises.slice(1).map((time, index) => time - (raises[index] ?? 0))

    for (const [index, wait] of waits.entries()) expect(wait).toBeGreaterThanOrEqual((waits[index - 1] ?? 0) - 0.1)

    // Retries end up more than half a minute apart.
    expect(waits.at(-1)).toBeGreaterThan(30)
  })

  it('returns to full detail once frames are cheap again', () => {
    const governor = new DotDetail()

    feed(governor, 10, () => ({ cost: 20, interval: 16 }))

    expect(governor.target).toBe(minDotDetail)

    feed(governor, 60, () => ({ cost: 0.5, interval: 16 }))

    expect(governor.detail).toBe(1)
  })

  it('ignores still frames, first frames and gaps after a pause', () => {
    const governor = new DotDetail()

    for (let frame = 0; frame < 400; frame++) {
      governor.sample(50, 16, 0)
      governor.sample(50, 0, 0.04)
      governor.sample(50, 900, 0.04)
      governor.sample(Number.NaN, 16, 0.04)
    }

    expect(governor.detail).toBe(1)
  })
})

/** The parts of a canvas the layers use; jsdom has none. */
const createContext = () => ({
  beginPath: vi.fn(),
  save: vi.fn(),
  restore: vi.fn(),
  arc: vi.fn(),
  canvas: { height: 200, width: 320 },
  clearRect: vi.fn(),
  fill: vi.fn(),
  fillStyle: '',
  globalAlpha: 1,
  setTransform: vi.fn()
})

class FakePath {
  arc = () => undefined
  bezierCurveTo = () => undefined
  moveTo = () => undefined
}

describe('adaptive decorative layers', () => {
  let context: ReturnType<typeof createContext>
  let frames: FrameRequestCallback[] = []
  let intersections: ((visible: boolean) => void)[] = []
  let now = 1000
  let workClock = 0
  let frameCost = 0
  let add: MockInstance<DotBatch['add']>

  /** Runs the loop and returns how many dots each painted frame added. */
  const run = (seconds: number): number[] => {
    const counts: number[] = []

    for (let elapsed = 0; elapsed < seconds && frames.length > 0; elapsed += 0.04) {
      const pending = frames

      frames = []

      now += 40

      add.mockClear()

      for (const frame of pending) frame(now)

      const drawn = add.mock.calls.length

      if (drawn > 0) counts.push(drawn)
    }

    return counts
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

  /** The arguments of every dot one still frame adds after reduced motion is switched on. */
  const stillFrame = async (): Promise<unknown[][]> => {
    add.mockClear()

    document.documentElement.dataset.uiMotion = 'reduce'

    await Promise.resolve()

    return add.mock.calls.map(call => [...call])
  }

  beforeEach(() => {
    frames = []
    intersections = []
    now = 1000
    workClock = 0
    frameCost = 0

    context = createContext()

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => context as unknown as RenderingContext)

    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(320)

    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(200)

    // Every reading of the work clock advances it by the simulated cost of a frame.
    for (const clock of new Set([performance, document.defaultView?.performance])) {
      if (clock) vi.spyOn(clock, 'now').mockImplementation(() => (workClock += frameCost))
    }

    add = vi.spyOn(DotBatch.prototype, 'add')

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

    vi.stubGlobal('matchMedia', () => ({ addEventListener: vi.fn(), matches: false, removeEventListener: vi.fn() }))
  })

  afterEach(() => {
    show(false)

    run(1)

    document.body.replaceChildren()

    document.documentElement.removeAttribute('data-ui-motion')

    Reflect.deleteProperty(Range.prototype, 'getClientRects')

    vi.restoreAllMocks()

    vi.unstubAllGlobals()
  })

  it('seeks the whole project independently of wall time and honors layer density keys', () => {
    const canvas = document.createElement('canvas')
    const draw = createDotRenderer(
      readDotProject({
        playback: 'reverse',
        scenes: [{ pattern: 'sphere', density: 80, seconds: 2 }],
        layers: [{ pattern: 'wave', density: 80, seconds: 2, keyframes: [{ property: 'density', at: 1, value: 200 }] }]
      })
    )
    expect(draw(canvas, 0, undefined, true)).toHaveLength(280)
    expect(draw(canvas, 0.5, undefined, true)).toEqual(draw(canvas, 17, undefined, true, 0.75))
    expect(draw(canvas, 0, undefined, true, 0.25)).toEqual(draw(canvas, 10, undefined, true, 0.25))
  })

  it('seeks a looping single scene with a shorter layer to the frame live playback draws', () => {
    const canvas = document.createElement('canvas')
    const draw = createDotRenderer(
      readDotProject({
        playback: 'loop',
        scenes: [{ pattern: 'sphere', density: 80, seconds: 4 }],
        layers: [
          { pattern: 'wave', density: 80, seconds: 1.5, keyframes: [{ property: 'density', at: 1, value: 200 }] }
        ]
      })
    )
    // Resuming from a seek continues the clock at the selected second, so both frames must match.
    expect(draw(canvas, 99, undefined, true, 0.5)).toEqual(draw(canvas, 2, undefined, true))
    expect(draw(canvas, 0, undefined, true, 0.25)).toEqual(draw(canvas, 1, undefined, true))
  })

  it('keeps a shorter looping layer continuous across the project loop boundary', () => {
    const canvas = document.createElement('canvas')
    const draw = createDotRenderer(
      readDotProject({
        playback: 'loop',
        scenes: [{ pattern: 'sphere', density: 80, seconds: 2 }],
        layers: [
          { pattern: 'wave', density: 80, seconds: 1.5, keyframes: [{ property: 'density', at: 1, value: 200 }] }
        ]
      })
    )
    const before = draw(canvas, 2 - 1e-7, undefined, true)
    const after = draw(canvas, 2 + 1e-7, undefined, true)
    expect(after).toHaveLength(before.length)
    for (const [index, ink] of after.entries()) {
      expect(ink.x).toBeCloseTo(before[index]?.x ?? Number.NaN, 1)
      expect(ink.y).toBeCloseTo(before[index]?.y ?? Number.NaN, 1)
    }
  })

  it('freezes, seeks and resumes a one-shot sequence without scheduling idle frames', async () => {
    const root = mount('<div data-slot="dot-sequence"></div>')
    const config = { playback: 'once', scenes: [{ pattern: 'sphere', seconds: 1, density: 80 }] } as const
    root.dataset.config = JSON.stringify(config)
    const dispose = bindDotComposition(root)
    show(true)
    run(0.3)
    const before = context.arc.mock.calls.slice(-80)
    expect(before).toHaveLength(80)
    root.dataset.paused = ''
    await Promise.resolve()
    run(1)
    expect(context.arc.mock.calls.slice(-80)).toEqual(before)
    expect(frames).toHaveLength(0)
    root.dataset.position = '0.9'
    await Promise.resolve()
    run(1)
    const selectedFrame = context.arc.mock.calls.slice(-80)
    expect(selectedFrame).not.toEqual(before)
    expect(frames).toHaveLength(0)
    delete root.dataset.position
    delete root.dataset.paused
    await Promise.resolve()
    // The first live frame continues from the selected position instead of jumping.
    run(0.04)
    expect(context.arc.mock.calls.slice(-80)).toEqual(selectedFrame)
    run(0.25)
    expect(frames).toHaveLength(0)
    // Playback then ends on the sequence's last frame.
    const last = context.arc.mock.calls.slice(-80)
    createDotRenderer(readDotProject(config))(document.createElement('canvas'), 1)
    expect(last).toEqual(context.arc.mock.calls.slice(-80))
    expect(last).not.toEqual(selectedFrame)
    root.dataset.config = JSON.stringify({ pattern: 'wave' })
    await Promise.resolve()
    run(0.1)
    expect(frames).toHaveLength(1)
    dispose()
    expect(root.querySelector('canvas')).toBeNull()
  })

  it('relays content changes to the scene without clearing an unchanged canvas', () => {
    const root = mount('<div></div>')
    const layout = vi.fn()
    const layer = createDotLayer(root, { layout, draw: () => 'rest' })
    const width = vi.spyOn(HTMLCanvasElement.prototype, 'width', 'set')
    const height = vi.spyOn(HTMLCanvasElement.prototype, 'height', 'set')

    layer?.refresh()
    expect(layout).toHaveBeenCalledTimes(2)
    expect(width).not.toHaveBeenCalled()
    expect(height).not.toHaveBeenCalled()

    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(480)
    layer?.refresh()
    expect(layout).toHaveBeenLastCalledWith(480, 200)
    expect(width).toHaveBeenCalledOnce()
    expect(height).not.toHaveBeenCalled()
    layer?.destroy()
  })

  it('shares a frame budget without delaying input or starving ambient layers', () => {
    const root = mount('<div></div>')
    const moving = vi.fn(() => 'move' as const)
    const drifting = vi.fn(() => 'drift' as const)
    const first = createDotLayer(root, { layout: vi.fn(), draw: moving })
    const second = createDotLayer(root, { layout: vi.fn(), draw: drifting })
    show(true)
    frameCost = 7
    run(0.04)
    expect(drifting).toHaveBeenCalledTimes(1)
    run(0.04)
    expect(moving).toHaveBeenCalledTimes(2)
    expect(drifting).toHaveBeenCalledTimes(1)
    run(0.04)
    expect(drifting).toHaveBeenCalledTimes(2)
    second?.wake()
    run(0.04)
    expect(drifting).toHaveBeenCalledTimes(3)
    first?.destroy()
    second?.destroy()
  })

  it('wakes resting dots for a tap and stops when the wave ends or motion is reduced', async () => {
    const root = mount('<div></div>')
    const waves: number[] = []
    const layer = createDotLayer(
      root,
      {
        layout: vi.fn(),
        draw: (_frame, batch) => {
          waves.push(batch.ripple?.strength ?? 0)
          batch.add('blue', 1, 30, 12, 2)
          return 'rest'
        }
      },
      { ripple: { area: root } }
    )
    const tap = () => {
      workClock = now
      for (const type of ['pointerdown', 'pointerup']) {
        const event = new MouseEvent(type, { clientX: 15, clientY: 12 })
        Object.defineProperties(event, {
          pointerType: { value: 'touch' },
          pointerId: { value: 1 },
          isPrimary: { value: true }
        })
        root.dispatchEvent(event)
      }
    }

    show(true)
    run(1)
    tap()
    run(0.1)
    expect(waves.at(-1)).toBeGreaterThan(0)
    run(1)
    expect(waves.at(-1)).toBe(0)
    expect(run(1)).toEqual([])
    tap()
    run(0.1)
    await stillFrame()
    expect(waves.at(-1)).toBe(0)
    tap()
    expect(run(1)).toEqual([])
    layer?.destroy()
  })

  const fixtures = [
    {
      bind: bindLumenDotField,
      html: '<div data-density="high"><span class="ui-dot-field__dots"></span></div>',
      name: 'field'
    },
    { bind: bindLumenDotEffect, html: '<div data-slot="dot-spectrum"></div>', name: 'spectrum' }
  ]

  it.each(fixtures)('thins a slow $name smoothly and draws every dot again when fast', ({ bind, html }) => {
    const cleanup = bind(mount(html))

    show(true)

    const full = run(1).at(-1) ?? 0

    expect(full).toBeGreaterThan(100)

    frameCost = 20

    const slow = run(10)
    const steps = slow.slice(1).map((count, index) => Math.abs(count - (slow[index] ?? 0)))

    expect(slow.at(-1)).toBeLessThan(full * 0.6)
    expect(slow.at(-1)).toBeGreaterThan(full * 0.25)
    expect(Math.max(...steps)).toBeLessThan(full * 0.08)

    frameCost = 0

    expect(run(22).at(-1)).toBe(full)

    cleanup()
  })

  it.each(fixtures)('draws the same complete still $name after slow frames', async ({ bind, html }) => {
    const cleanup = bind(mount(html))

    show(true)
    run(0.5)

    frameCost = 20

    const slow = run(10).at(-1) ?? 0
    const degraded = await stillFrame()

    expect(degraded.length).toBeGreaterThan(slow * 1.8)

    cleanup()
    document.documentElement.removeAttribute('data-ui-motion')
    frameCost = 0

    const fresh = bind(mount(html))

    show(true)
    run(0.5)

    expect(await stillFrame()).toEqual(degraded)

    fresh()
  })

  it('keeps its detail level while off screen and draws nothing there', () => {
    const cleanup = bindLumenDotField(mount('<div><span class="ui-dot-field__dots"></span></div>'))

    show(true)

    const full = run(1).at(-1) ?? 0

    frameCost = 20

    const slow = run(10).at(-1) ?? 0

    show(false)

    expect(run(1)).toEqual([])

    frameCost = 0

    show(true)

    // The first frames back draw at the reduced level instead of spiking to full work.
    expect(run(0.2)[0]).toBeLessThan(full * 0.6)
    expect(slow).toBeLessThan(full * 0.6)

    cleanup()
  })
})
