import { describe, expect, test as it } from 'vitest'
import {
  createDotStatusLattice,
  type DotFieldRipple,
  type DotMask,
  DotRandom,
  type DotRect,
  type DotShapeLayout,
  DotSurfaceMoment,
  DotSurfacePlacement,
  dotFieldAlpha,
  dotFieldRadius,
  followDot,
  gatherDotShape,
  LumenDotStatusPattern,
  layoutDotField,
  layoutDotShape,
  layoutDotSurface,
  liftDotField,
  moveDotShapeDot,
  nearDotField,
  overshootDot,
  placeDotSurfaceDot,
  pulseDotStatus,
  pushDotShape,
  shakeDotSurface,
  stillDotStatus,
  stillDotTime
} from '../src/main/ets/components/DotModel'
import {
  DotBatch,
  DotFieldScene,
  DotFrame,
  DotInk,
  DotLoop,
  DotPace,
  DotPress,
  type DotScene,
  DotShapeScene,
  type DotStage,
  DotStatusScene,
  DotSurfaceScene,
  dotStride,
  LumenDotDensity,
  LumenDotStatusSize,
  LumenDotStatusState,
  LumenDotStatusTone,
  LumenDotSurfaceStatus,
  LumenDotTone,
  lumenDotAccessibilityLevel,
  lumenDotCanvasBox,
  lumenDotContentAccessibilityLevel,
  lumenDotContentFade,
  lumenDotCount,
  lumenDotDensityGap,
  lumenDotInks,
  lumenDotMask,
  lumenDotMaskScale,
  lumenDotShapeName,
  lumenDotShouldAnnounce,
  lumenDotStatusColor,
  lumenDotStatusSize,
  lumenDotSurfaceAccessibilityLevel,
  lumenDotSurfaceAccessibilityText,
  lumenDotTextSize,
  lumenDotVectorWidth
} from '../src/main/ets/components/Dots'
import { lumenThemeValues } from '../src/main/ets/theme/ThemeValues'
import reference from './fixtures/dot-reference.txt?raw'

const densities = [LumenDotDensity.Low, LumenDotDensity.Medium, LumenDotDensity.High]
const patterns = [LumenDotStatusPattern.Ripple, LumenDotStatusPattern.Orbit, LumenDotStatusPattern.Scan]
const colors = lumenThemeValues(false).colors

const at = <Value>(values: readonly Value[], index: number): Value => {
  const value = values[index]
  if (value === undefined) throw new Error(`Missing value ${index}`)
  return value
}

/** Compares a list of numbers that starts at `offset` in the expected outputs. */
const near = (actual: number[], expected: number[], offset: number, tolerance: number): void => {
  for (const [index, value] of actual.entries()) {
    expect(Math.abs(value - at(expected, offset + index)), `output ${offset + index}`).toBeLessThanOrEqual(tolerance)
  }
}

/** Reads groups of `size` outputs, each starting with the index of a dot. */
const samples = (outputs: number[], offset: number, size: number): number[][] => {
  const found: number[][] = []
  for (let start = offset; start < outputs.length; start += size) found.push(outputs.slice(start, start + size))
  return found
}

const circle =
  (width: number, height: number, radius: number): DotMask =>
  (x, y) =>
    Math.hypot(x - width / 2, y - height / 2) <= radius

const circleLayout = (inputs: number[]): DotShapeLayout => {
  const count = at(inputs, 3)
  return layoutDotShape(
    circle(at(inputs, 0), at(inputs, 1), at(inputs, 2)),
    at(inputs, 0),
    at(inputs, 1),
    count === 0 ? undefined : count,
    at(inputs, 4)
  )
}

/** The steps of a lattice, then the step and the marks of each dot. */
const latticeOutputs = (pattern: LumenDotStatusPattern, isSmall: boolean): number[] => {
  const lattice = createDotStatusLattice(pattern, isSmall)
  return [lattice.steps, ...lattice.dots.flatMap(dot => [dot.step, Number(dot.success) + 2 * Number(dot.error)])]
}

/** Every case in the reference file, by name. Positions may differ by 0.01 vp and other values by 0.001. */
const cases: Record<string, (inputs: number[], outputs: number[]) => void> = {
  random: (inputs, outputs) => {
    const random = new DotRandom(at(inputs, 0))
    near(
      outputs.map(() => random.next()),
      outputs,
      0,
      0.000001
    )
  },
  follow: (inputs, outputs) => {
    near([followDot(at(inputs, 0), at(inputs, 1), at(inputs, 2), false, at(inputs, 3))], outputs, 0, 0.001)
  },
  'field-layout': (inputs, outputs) => {
    const quiet: DotRect[] =
      inputs.length > 3
        ? [{ left: at(inputs, 3), top: at(inputs, 4), right: at(inputs, 5), bottom: at(inputs, 6) }]
        : []
    const gap = lumenDotDensityGap(at(densities, at(inputs, 2)))
    const field = layoutDotField(at(inputs, 0), at(inputs, 1), gap, quiet)
    near([field.gap], outputs, 0, 0.001)
    expect(field.dots).toHaveLength(at(outputs, 1))
    for (const sample of samples(outputs, 2, 4)) {
      const dot = at(field.dots, at(sample, 0))
      near([dot.x, dot.y], sample, 1, 0.01)
      near([dot.presence], sample, 3, 0.001)
    }
  },
  'field-lift': (inputs, outputs) => {
    const ripples: DotFieldRipple[] = samples(inputs, 3, 3).map(ripple => ({
      age: at(ripple, 0),
      x: at(ripple, 1),
      y: at(ripple, 2)
    }))
    const lift = liftDotField(at(inputs, 0), at(inputs, 1), at(inputs, 2), ripples)
    near([lift, dotFieldAlpha(lift), dotFieldRadius(1, 16, lift)], outputs, 0, 0.001)
  },
  'field-near': (inputs, outputs) => {
    near([nearDotField(at(inputs, 0))], outputs, 0, 0.001)
  },
  'surface-layout': (inputs, outputs) => {
    const surface = layoutDotSurface(at(inputs, 0), at(inputs, 1), at(inputs, 2))
    near([surface.gap], outputs, 0, 0.001)
    expect(surface.dots).toHaveLength(at(outputs, 1))
    for (const sample of samples(outputs, 2, 8)) {
      const dot = at(surface.dots, at(sample, 0))
      near([dot.x, dot.y], sample, 1, 0.01)
      near([dot.drift, dot.hue, dot.phase, dot.scale, dot.speed], sample, 3, 0.001)
    }
  },
  'surface-dot': (inputs, outputs) => {
    const surface = layoutDotSurface(at(inputs, 0), at(inputs, 1), at(inputs, 2))
    const moment = new DotSurfaceMoment()
    const placed = new DotSurfacePlacement()
    moment.width = at(inputs, 0)
    moment.height = at(inputs, 1)
    moment.gap = surface.gap
    moment.scatter = at(inputs, 4)
    moment.time = at(inputs, 5)
    placeDotSurfaceDot(at(surface.dots, at(inputs, 3)), moment, placed)
    near([placed.x, placed.y], outputs, 0, 0.01)
    near([placed.radius, placed.flatness, placed.alpha, placed.loose], outputs, 2, 0.001)
  },
  'surface-shake': (inputs, outputs) => {
    near([shakeDotSurface(at(inputs, 0), at(inputs, 1))], outputs, 0, 0.001)
  },
  'shape-layout': (inputs, outputs) => {
    const shape = circleLayout(inputs)
    near([shape.gap], outputs, 0, 0.001)
    expect(shape.points).toHaveLength(at(outputs, 1))
    for (const sample of samples(outputs, 2, 3)) {
      const point = at(shape.points, at(sample, 0))
      near([point.x, point.y], sample, 1, 0.01)
    }
  },
  'shape-dot': (inputs, outputs) => {
    const points = circleLayout(inputs).points
    const dot = at(gatherDotShape(points, [], at(inputs, 0), at(inputs, 1), new DotRandom(11)), at(inputs, 5))
    moveDotShapeDot(dot, at(inputs, 6))
    near([dot.bend, dot.delay], outputs, 0, 0.001)
    near([dot.fromX, dot.fromY, dot.x, dot.y], outputs, 2, 0.01)
  },
  'shape-push': (inputs, outputs) => {
    near([pushDotShape(at(inputs, 0))], outputs, 0, 0.001)
  },
  'status-lattice': (inputs, outputs) => {
    expect(latticeOutputs(at(patterns, at(inputs, 0)), at(inputs, 1) === 5)).toEqual(outputs)
  },
  'status-pulse': (inputs, outputs) => {
    const step = at(inputs, 0)
    const steps = at(inputs, 1)
    near([pulseDotStatus(step, steps, at(inputs, 2)), stillDotStatus(step, steps)], outputs, 0, 0.001)
  }
}

const lines = reference.trim().split('\n')
const numbers = (list: string): number[] => (list === '' ? [] : list.split(',').map(Number))

const frame = (time: number, elapsed: number, still = false): DotFrame => {
  const next = new DotFrame()
  next.time = time
  next.elapsed = elapsed
  next.still = still
  return next
}

const drawn = (batch: DotBatch): number => batch.groups.reduce((total, group) => total + group.count, 0)

/** Draws frames at 60 a second and returns the last pace. */
const run = (scene: DotScene, batch: DotBatch, seconds: number): DotPace => {
  let pace = DotPace.Rest
  for (let step = 1; step <= Math.round(seconds * 60); step += 1) {
    batch.clear()
    pace = scene.draw(frame(100 + step / 60, 1 / 60), batch)
  }
  return pace
}

class FakeStage implements DotStage {
  changes = 0
  drifting = false
  paints = 0
  running = false

  changed(): void {
    this.changes += 1
  }

  paint(): void {
    this.paints += 1
  }

  start(drifting: boolean): void {
    this.running = true
    this.drifting = drifting
  }

  stop(): void {
    this.running = false
  }
}

class FakeScene implements DotScene {
  frames: DotFrame[] = []
  left = 0
  pace = DotPace.Move

  draw(next: DotFrame): DotPace {
    this.frames.push(frame(next.time, next.elapsed, next.still))
    return this.pace
  }

  leave(): void {
    this.left += 1
  }
}

describe('ArkUI dot model', () => {
  it.each(lines.map((line, index) => ({ line, title: `${index + 1} ${line.slice(0, 48)}` })))(
    'matches the web: $title',
    ({ line }) => {
      const [name = '', inputs = '', outputs = ''] = line.split('|')
      const compare = cases[name]
      if (compare === undefined) throw new Error(`No comparison for ${name}`)
      compare(numbers(inputs), numbers(outputs))
    }
  )

  it('covers every case of the reference file', () => {
    expect([...new Set(lines.map(line => line.split('|')[0]))].sort()).toEqual(Object.keys(cases).sort())
  })

  it('overshoots like the web curve and ends in place', () => {
    expect([overshootDot(-1), overshootDot(0), overshootDot(1), overshootDot(2)]).toEqual([0, 0, 1, 1])
    // cubic-bezier(.34, 1.56, .64, 1) at a third, a half and three quarters.
    expect(overshootDot(0.5)).toBeGreaterThan(1)
    expect(Math.max(...Array.from({ length: 99 }, (_, step) => overshootDot((step + 1) / 100)))).toBeLessThan(1.12)
  })
})

describe('ArkUI dot decisions', () => {
  it('uses theme colors only', () => {
    expect(lumenDotInks(colors, LumenDotTone.Brand).slice(0, 3)).toEqual([colors.brand, colors.accent, colors.inkSoft])
    expect(lumenDotInks(colors, LumenDotTone.Accent).slice(0, 3)).toEqual([colors.accent, colors.brand, colors.inkSoft])
    expect(lumenDotInks(colors, LumenDotTone.Neutral).slice(0, 3)).toEqual([
      colors.inkSoft,
      colors.inkMuted,
      colors.brand
    ])
    for (const tone of [LumenDotTone.Brand, LumenDotTone.Accent, LumenDotTone.Neutral]) {
      expect(lumenDotInks(colors, tone)[DotInk.Quiet]).toBe(colors.inkMuted)
      expect(lumenDotInks(colors, tone)[DotInk.Danger]).toBe(colors.danger)
    }
  })

  it('colors a status by meaning or by its surroundings', () => {
    const semantic = LumenDotStatusTone.Semantic
    expect(lumenDotStatusColor(colors, LumenDotStatusState.Pending, semantic, '')).toBe(colors.brand)
    expect(lumenDotStatusColor(colors, LumenDotStatusState.Success, semantic, '')).toBe(colors.success)
    expect(lumenDotStatusColor(colors, LumenDotStatusState.Error, semantic, '')).toBe(colors.danger)
    expect(lumenDotStatusColor(colors, LumenDotStatusState.Error, LumenDotStatusTone.Inherit, '#FFFFFF')).toBe(
      '#FFFFFF'
    )
    expect(lumenDotStatusColor(colors, LumenDotStatusState.Error, LumenDotStatusTone.Inherit, ' ')).toBe(colors.ink)
  })

  it('sizes a status and bounds a count', () => {
    expect([LumenDotStatusSize.Sm, LumenDotStatusSize.Md, LumenDotStatusSize.Lg].map(lumenDotStatusSize)).toEqual([
      20, 48, 96
    ])
    expect([undefined, 0, -3, Number.NaN, Number.POSITIVE_INFINITY].map(lumenDotCount)).toEqual(
      Array.from({ length: 5 }, () => undefined)
    )
    expect([1, 99.6, 1e9].map(lumenDotCount)).toEqual([40, 100, 5000])
  })

  it('stays decorative without a label', () => {
    expect(['', '  ', 'Saving'].map(lumenDotAccessibilityLevel)).toEqual(['no', 'no', 'yes'])
    expect(lumenDotShapeName('42', '')).toBe('42')
    expect(lumenDotShapeName('42', '42 people')).toBe('42 people')
  })

  it('hides pending content from assistive technology and shows finished content', () => {
    expect(lumenDotContentAccessibilityLevel(false)).toBe('no-hide-descendants')
    expect(lumenDotContentAccessibilityLevel(true)).toBe('auto')
    expect(lumenDotSurfaceAccessibilityLevel(false, 'Adding card')).toBe('yes')
    expect(lumenDotSurfaceAccessibilityLevel(false, ' ')).toBe('no-hide-descendants')
    expect(lumenDotSurfaceAccessibilityLevel(true, 'Card added')).toBe('auto')
    expect(lumenDotSurfaceAccessibilityText(false, ' Adding card ')).toBe('Adding card')
    expect(lumenDotSurfaceAccessibilityText(true, 'Card added')).toBe('')
  })

  it('announces a new label once and never an empty one', () => {
    expect(lumenDotShouldAnnounce('Adding card', 'Card added')).toBe(true)
    expect(lumenDotShouldAnnounce('Adding card', 'Adding card ')).toBe(false)
    expect(lumenDotShouldAnnounce('Adding card', '  ')).toBe(false)
  })

  it('fades content in, but not out and not with reduced motion', () => {
    expect(lumenDotContentFade(true, false)).toBe(350)
    expect(lumenDotContentFade(false, false)).toBe(0)
    expect(lumenDotContentFade(true, true)).toBe(0)
  })

  it('keeps the canvas within the platform limits', () => {
    const card = lumenDotCanvasBox(340, 200, 0.2, 3)
    expect([card.width, card.height, card.bleed, card.scale]).toEqual([476, 336, 68, 1])
    const page = lumenDotCanvasBox(400, 9000, 0.2, 3)
    expect(Math.max(page.width, page.height) * 3).toBeLessThanOrEqual(8000)
    expect(page.width * page.height * 9).toBeLessThanOrEqual(6000001)
    expect(page.width / page.scale).toBeCloseTo(400 + page.bleed * 2)
    expect(lumenDotCanvasBox(0, 200, 0.2, 3).width).toBe(0)
    expect(lumenDotCanvasBox(Number.NaN, 200, 0.2, 3).width).toBe(0)
  })

  it('reads a mask from pixels that are denser than the shape', () => {
    // Two by one vp at two pixels per vp; only the right half is opaque.
    const data = new Uint8ClampedArray(4 * 2 * 4)
    for (const pixel of [2, 3, 6, 7]) data[pixel * 4 + 3] = 255
    const mask = lumenDotMask(data, 4, 2, 2, 1)
    expect([mask(0.5, 0.5), mask(1.5, 0.5), mask(2, 1)]).toEqual([false, true, true])
    expect(lumenDotMaskScale(300, 64)).toBe(1)
    expect(lumenDotMaskScale(1000, 1000) ** 2 * 1000000).toBeCloseTo(120000)
    expect(lumenDotTextSize(64, 200, 300)).toBe(64)
    expect(lumenDotTextSize(64, 400, 200)).toBe(32)
    expect(lumenDotVectorWidth(64, 48, 24)).toBe(128)
    expect(lumenDotVectorWidth(64, 24, 0)).toBe(0)
  })
})

describe('ArkUI dot batches', () => {
  it('groups dots by color and opacity and keeps the groups', () => {
    const batch = new DotBatch()
    batch.add(DotInk.Tone, 0.5, 1, 2, 3)
    batch.add(DotInk.Tone, 0.51, 4, 5, 6, 0.5, 1)
    batch.add(DotInk.Danger, 0.5, 7, 8, 9)
    batch.add(DotInk.Tone, 0.01, 0, 0, 3)
    batch.add(DotInk.Tone, 1, 0, 0, 0.1)
    expect(batch.groups.map(group => [group.ink, group.alpha, group.count])).toEqual([
      [DotInk.Tone, 0.5, 2],
      [DotInk.Danger, 0.5, 1]
    ])
    expect(batch.groups[0]?.values.slice(0, dotStride * 2)).toEqual([1, 2, 3, 1, 0, 4, 5, 6, 0.5, 1])
    const first = batch.groups[0]
    batch.opacity = 0.2
    batch.clear()
    expect(drawn(batch)).toBe(0)
    expect(batch.opacity).toBe(1)
    batch.add(DotInk.Tone, 0.5, 1, 2, 3)
    expect(batch.groups[0]).toBe(first)
  })
})

describe('ArkUI dot loop', () => {
  const start = (still: boolean) => {
    const scene = new FakeScene()
    const stage = new FakeStage()
    const loop = new DotLoop(scene, stage)
    loop.setStill(still)
    return { loop, scene, stage }
  }

  it('draws one still frame per change with reduced motion and never starts the clock', () => {
    const { loop, scene, stage } = start(true)
    loop.setReady()
    expect(stage.paints).toBe(0)
    loop.setVisible(true)
    loop.tick(5)
    expect(stage.running).toBe(false)
    expect(scene.frames.map(next => [next.time, next.elapsed, next.still])).toEqual([[stillDotTime, 0, true]])
    loop.wake()
    expect(stage.paints).toBe(2)
  })

  it('caps a long frame, drifts at a lower rate and stops at rest', () => {
    const { loop, scene, stage } = start(false)
    loop.setReady()
    loop.setVisible(true)
    expect([stage.running, stage.drifting]).toEqual([true, false])
    loop.tick(10)
    loop.tick(12)
    expect(scene.frames.map(next => next.elapsed)).toEqual([0, 0.05])
    scene.pace = DotPace.Drift
    loop.tick(12.016)
    expect(stage.drifting).toBe(true)
    loop.tick(12.024)
    expect(stage.paints).toBe(3)
    loop.tick(12.05)
    expect(stage.paints).toBe(4)
    scene.pace = DotPace.Rest
    loop.tick(12.09)
    expect(stage.running).toBe(false)
    loop.tick(12.12)
    expect(stage.paints).toBe(5)
    loop.wake()
    loop.tick(60)
    expect(at(scene.frames, scene.frames.length - 1).elapsed).toBe(0)
  })

  it('does nothing off screen or in the background', () => {
    const { loop, scene, stage } = start(false)
    loop.setReady()
    loop.wake()
    expect(stage.running).toBe(false)
    expect(scene.left).toBeGreaterThan(0)
    loop.setVisible(true)
    loop.tick(1)
    loop.setForeground(false)
    loop.tick(2)
    loop.wake()
    expect([stage.running, stage.paints]).toEqual([false, 1])
    loop.setForeground(true)
    expect(stage.running).toBe(true)
    loop.setVisible(false)
    expect(stage.running).toBe(false)
    loop.setVisible(true)
    loop.dispose()
    loop.wake()
    expect(stage.running).toBe(false)
  })

  it('draws again at once when a resize clears the canvas', () => {
    const { loop, scene, stage } = start(false)
    loop.setReady()
    loop.setVisible(true)
    loop.tick(3)
    loop.setReady()
    expect(stage.paints).toBe(2)
    const last = at(scene.frames, scene.frames.length - 1)
    expect([last.time, last.elapsed]).toEqual([3, 0])
  })
})

describe('ArkUI dot field', () => {
  it('tells a press from a scroll', () => {
    const press = new DotPress()
    press.down(10, 10)
    press.move(14, 12)
    expect(press.up(14, 12)).toBe(true)
    expect(press.up(14, 12)).toBe(false)
    press.down(10, 10)
    press.move(10, 40)
    press.move(10, 11)
    expect(press.up(10, 11)).toBe(false)
    press.down(10, 10)
    press.cancel()
    expect(press.up(10, 10)).toBe(false)
  })

  it('drifts by itself, moves for ripples and a pointer, and ignores both when still', () => {
    const scene = new DotFieldScene()
    const batch = new DotBatch()
    scene.layout(320, 240, LumenDotDensity.Medium, [])
    expect(run(scene, batch, 0.1)).toBe(DotPace.Drift)
    for (let press = 0; press < 9; press += 1) scene.press(press, 0)
    expect(scene.rippleCount).toBe(4)
    expect(run(scene, batch, 0.1)).toBe(DotPace.Move)
    expect(run(scene, batch, 2.3)).toBe(DotPace.Drift)
    expect(scene.rippleCount).toBe(0)
    scene.hover(160, 120)
    expect(run(scene, batch, 0.5)).toBe(DotPace.Move)
    scene.press(10, 10)
    batch.clear()
    expect(scene.draw(frame(stillDotTime, 0, true), batch)).toBe(DotPace.Drift)
    expect(scene.rippleCount).toBe(0)
  })

  it('keeps dots away from the content and bounds a large area', () => {
    const scene = new DotFieldScene()
    const batch = new DotBatch()
    const quiet: DotRect = { bottom: 160, left: 100, right: 220, top: 80 }
    scene.layout(320, 240, LumenDotDensity.High, [quiet])
    scene.draw(frame(stillDotTime, 0, true), batch)
    for (const group of batch.groups) {
      for (let index = 0; index < group.count * dotStride; index += dotStride) {
        const x = at(group.values, index)
        const y = at(group.values, index + 1)
        expect(x > quiet.left && x < quiet.right && y > quiet.top && y < quiet.bottom).toBe(false)
      }
    }
    scene.layout(4000, 4000, LumenDotDensity.High, [])
    batch.clear()
    scene.draw(frame(stillDotTime, 0, true), batch)
    expect(drawn(batch)).toBeGreaterThan(1000)
    expect(drawn(batch)).toBeLessThanOrEqual(3200)
  })
})

describe('ArkUI dot surface', () => {
  const surface = (status: LumenDotSurfaceStatus): DotSurfaceScene => {
    const scene = new DotSurfaceScene()
    scene.begin(status)
    scene.layout(340, 200, 16)
    return scene
  }

  it('hides pending content and shows it once the dots have settled', () => {
    const scene = surface(LumenDotSurfaceStatus.Pending)
    const batch = new DotBatch()
    expect(scene.showsContent).toBe(false)
    expect(run(scene, batch, 0.2)).toBe(DotPace.Drift)
    scene.setStatus(LumenDotSurfaceStatus.Ready)
    expect(scene.showsContent).toBe(false)
    expect(run(scene, batch, 0.6)).toBe(DotPace.Move)
    expect(scene.showsContent).toBe(false)
    // exp(-2.2 t) passes 0.2 after 0.73 s.
    run(scene, batch, 0.2)
    expect(scene.showsContent).toBe(true)
    expect(batch.opacity).toBeLessThanOrEqual(1)
    expect(run(scene, batch, 4)).toBe(DotPace.Rest)
    expect(drawn(batch)).toBe(0)
  })

  it('hides ready content at once when it is pending again', () => {
    const scene = surface(LumenDotSurfaceStatus.Ready)
    const batch = new DotBatch()
    expect(scene.showsContent).toBe(true)
    expect(run(scene, batch, 0.1)).toBe(DotPace.Rest)
    scene.setStatus(LumenDotSurfaceStatus.Pending)
    expect(scene.showsContent).toBe(false)
    run(scene, batch, 0.05)
    // Dots that are still in place share the tone.
    expect(new Set(batch.groups.filter(group => group.count > 0).map(group => group.ink))).toEqual(
      new Set([DotInk.Tone])
    )
    run(scene, batch, 3)
    expect(new Set(batch.groups.filter(group => group.count > 0).map(group => group.ink))).toEqual(
      new Set([DotInk.Tone, DotInk.Second, DotInk.Spark])
    )
  })

  it('settles an error in the danger color and keeps the content hidden', () => {
    const scene = surface(LumenDotSurfaceStatus.Pending)
    const batch = new DotBatch()
    run(scene, batch, 0.2)
    scene.setStatus(LumenDotSurfaceStatus.Error)
    expect(run(scene, batch, 0.3)).toBe(DotPace.Move)
    expect(run(scene, batch, 5)).toBe(DotPace.Rest)
    expect(batch.groups.filter(group => group.count > 0).map(group => group.ink)).toEqual([DotInk.Danger])
    expect(scene.showsContent).toBe(false)
    scene.leave()
    expect(scene.showsContent).toBe(false)
  })

  it('reaches every status in one still frame', () => {
    const scene = surface(LumenDotSurfaceStatus.Pending)
    const batch = new DotBatch()
    scene.draw(frame(stillDotTime, 0, true), batch)
    expect(drawn(batch)).toBeGreaterThan(1000)
    expect(drawn(batch)).toBeLessThanOrEqual(2500)
    scene.setStatus(LumenDotSurfaceStatus.Ready)
    batch.clear()
    expect(scene.draw(frame(stillDotTime, 0, true), batch)).toBe(DotPace.Rest)
    expect([scene.showsContent, drawn(batch)]).toEqual([true, 0])
  })

  it('shows finished content without a frame when nobody sees the surface', () => {
    const scene = surface(LumenDotSurfaceStatus.Pending)
    scene.setStatus(LumenDotSurfaceStatus.Ready)
    scene.leave()
    expect(scene.showsContent).toBe(true)
  })

  it('draws nothing without a size', () => {
    const scene = surface(LumenDotSurfaceStatus.Pending)
    const batch = new DotBatch()
    scene.layout(0, 0, 16)
    run(scene, batch, 0.1)
    expect(drawn(batch)).toBe(0)
  })
})

describe('ArkUI dot status', () => {
  const markRadius = (0.92 * 48) / 9 / 2

  /** The largest dot of a frame. */
  const largest = (batch: DotBatch): number => {
    let radius = 0
    for (const group of batch.groups) {
      for (let index = 0; index < group.count; index += 1) {
        radius = Math.max(radius, at(group.values, index * dotStride + 2))
      }
    }
    return radius
  }

  const opaque = (batch: DotBatch): number => batch.groups.find(group => group.alpha === 1)?.count ?? 0

  it('settles into the check with an overshoot and then rests', () => {
    const scene = new DotStatusScene()
    const batch = new DotBatch()
    scene.layout(LumenDotStatusPattern.Ripple, LumenDotStatusSize.Md)
    scene.begin(LumenDotStatusState.Pending)
    expect(run(scene, batch, 0.2)).toBe(DotPace.Drift)
    expect(opaque(batch)).toBe(81)
    scene.setStatus(LumenDotStatusState.Success)
    let pace = DotPace.Drift
    let peak = 0
    for (let step = 1; step <= 60; step += 1) {
      batch.clear()
      pace = scene.draw(frame(200 + step / 60, 1 / 60), batch)
      peak = Math.max(peak, largest(batch))
    }
    expect(pace).toBe(DotPace.Rest)
    expect(peak).toBeGreaterThan(markRadius * 1.02)
    expect(largest(batch)).toBeCloseTo(markRadius)
    // The check of the large lattice has 18 dots; the rest stay at 35 percent.
    expect(opaque(batch)).toBe(18)
    expect(
      batch.groups
        .filter(group => group.count > 0)
        .map(group => group.alpha)
        .sort()
    ).toEqual([0.35, 1])
  })

  it('shows a first result without motion', () => {
    const scene = new DotStatusScene()
    const batch = new DotBatch()
    scene.layout(LumenDotStatusPattern.Orbit, LumenDotStatusSize.Sm)
    scene.begin(LumenDotStatusState.Error)
    expect(scene.draw(frame(9, 0), batch)).toBe(DotPace.Rest)
    expect(opaque(batch)).toBe(9)
  })

  it('reads as a gradient of sizes with reduced motion', () => {
    const scene = new DotStatusScene()
    const batch = new DotBatch()
    scene.layout(LumenDotStatusPattern.Scan, LumenDotStatusSize.Lg)
    scene.draw(frame(stillDotTime, 0, true), batch)
    const radii = new Set(at(batch.groups, 0).values.filter((_value, index) => index % dotStride === 2))
    expect(radii.size).toBe(9)
    scene.setStatus(LumenDotStatusState.Success)
    batch.clear()
    expect(scene.draw(frame(stillDotTime, 0, true), batch)).toBe(DotPace.Rest)
    expect(opaque(batch)).toBe(18)
  })
})

describe('ArkUI dot shape', () => {
  const mask = circle(200, 100, 45)
  const right: DotMask = (x, y) => mask(x, y) && x > 100
  const centers = (batch: DotBatch): [number, number][] =>
    batch.groups.flatMap(({ count, values }) =>
      Array.from({ length: count }, (_dot, index): [number, number] => [
        at(values, index * dotStride),
        at(values, index * dotStride + 1)
      ])
    )
  const alphas = (batch: DotBatch): number[] => batch.groups.filter(group => group.count > 0).map(group => group.alpha)

  it('sends the same dots to a new shape and rests there', () => {
    const scene = new DotShapeScene()
    const batch = new DotBatch()
    scene.place(mask, 200, 100, 100, 6, '1')
    expect(scene.dotCount).toBe(100)
    expect(run(scene, batch, 1)).toBe(DotPace.Move)
    expect(run(scene, batch, 1)).toBe(DotPace.Rest)
    const before = centers(batch)
    scene.place(right, 200, 100, 100, 6, '2')
    batch.clear()
    scene.draw(frame(300, 0), batch)
    expect(centers(batch)).toEqual(before)
    expect(run(scene, batch, 1.8)).toBe(DotPace.Rest)
    expect(centers(batch)).toHaveLength(100)
    expect(centers(batch).every(([x, y]) => right(x, y))).toBe(true)
  })

  it('starts a gathered dot where it is loose, not at its place', () => {
    const [first] = gatherDotShape([{ x: 1, y: 2 }], [], 100, 50, new DotRandom(11))
    expect(first).toBeDefined()
    expect([first?.x, first?.y]).toEqual([first?.fromX, first?.fromY])
    expect([first?.x, first?.y]).not.toEqual([1, 2])
  })

  it.each([
    ['the same shape', '1'],
    ['another shape', '2']
  ])('still flies when %s is laid out before the first frame', (_name, source) => {
    const scene = new DotShapeScene()
    const batch = new DotBatch()
    scene.place(mask, 200, 100, 100, 6, '1')
    scene.place(mask, 200, 100, 100, 6, source)
    expect(run(scene, batch, 0.5)).toBe(DotPace.Move)
    expect(centers(batch).filter(([x, y]) => !mask(x, y)).length).toBeGreaterThan(10)
    expect(run(scene, batch, 0.5)).toBe(DotPace.Move)
    expect(run(scene, batch, 0.8)).toBe(DotPace.Rest)
    const landed = centers(batch)
    expect(landed).toHaveLength(100)
    expect(landed.every(([x, y]) => mask(x, y))).toBe(true)
  })

  it('gathers again from where the dots are when a resize meets the flight', () => {
    const scene = new DotShapeScene()
    const batch = new DotBatch()
    scene.place(mask, 200, 100, 100, 6, '1')
    run(scene, batch, 1.8)
    scene.place(right, 200, 100, 100, 6, '2')
    run(scene, batch, 0.6)
    const before = centers(batch)
    const larger = circle(240, 120, 54)
    scene.place(larger, 240, 120, 100, 6, '2')
    batch.clear()
    expect(scene.draw(frame(200, 0), batch)).toBe(DotPace.Move)
    expect(centers(batch)).toEqual(before)
    // The flight it met would have ended by now.
    expect(run(scene, batch, 1.3)).toBe(DotPace.Move)
    expect(run(scene, batch, 0.5)).toBe(DotPace.Rest)
    expect(centers(batch).every(([x, y]) => larger(x, y))).toBe(true)
  })

  it('places landed dots at once after a resize', () => {
    const scene = new DotShapeScene()
    const batch = new DotBatch()
    scene.place(mask, 200, 100, 100, 6, '1')
    expect(run(scene, batch, 1.8)).toBe(DotPace.Rest)
    const larger = circle(400, 200, 90)
    scene.place(larger, 400, 200, 100, 6, '1')
    batch.clear()
    scene.draw(frame(200, 0), batch)
    const placed = centers(batch)
    expect(placed.every(([x, y]) => larger(x, y))).toBe(true)
    run(scene, batch, 1)
    expect(centers(batch)).toEqual(placed)
  })

  it('eases landed dots to their new size before it rests', () => {
    const scene = new DotShapeScene()
    const batch = new DotBatch()
    const radius = (): number => batch.groups.find(group => group.alpha === 1)?.values[2] ?? 0
    scene.place(mask, 200, 100, 100, 6, '1')
    run(scene, batch, 1.8)
    const before = radius()
    scene.place(circle(400, 200, 90), 400, 200, 100, 6, '1')
    batch.clear()
    // The loop draws the first frame after a rest with no elapsed time.
    expect(scene.draw(frame(200, 0), batch)).toBe(DotPace.Move)
    expect(run(scene, batch, 2)).toBe(DotPace.Rest)
    expect(radius()).toBeCloseTo(before * 2, 1)
  })

  it('fades in the dots of the first shape only', () => {
    const scene = new DotShapeScene()
    const batch = new DotBatch()
    // An empty drawing must not use up the fade.
    scene.place(() => false, 200, 100, 100, 6, '1')
    run(scene, batch, 2)
    scene.place(mask, 200, 100, 100, 6, '1')
    batch.clear()
    expect(scene.draw(frame(100, 0), batch)).toBe(DotPace.Move)
    expect(centers(batch)).toEqual([])
    run(scene, batch, 0.4)
    expect(centers(batch).length).toBeGreaterThan(0)
    expect(centers(batch).length).toBeLessThan(100)
    expect(Math.min(...alphas(batch))).toBeLessThan(0.5)
    run(scene, batch, 1.4)
    expect(alphas(batch)).toEqual([1])
    scene.place(right, 200, 100, 100, 6, '2')
    for (const seconds of [0.1, 0.3, 0.5]) {
      run(scene, batch, seconds)
      expect(centers(batch)).toHaveLength(100)
      expect(alphas(batch)).toEqual([1])
    }
  })

  it('never lowers the opacity of a dot when a layout meets the flight', () => {
    const random = new DotRandom(11)
    const points = layoutDotShape(mask, 200, 100, 100, 6).points
    let dots = gatherDotShape(points, [], 200, 100, random)
    for (const dot of dots) moveDotShapeDot(dot, 0.5)
    let opacities = dots.map(dot => dot.opacity)
    expect(opacities).toContain(0)
    expect(opacities).toContain(1)
    dots = gatherDotShape(points, dots, 200, 100, random)
    for (let age = 0; age <= 1.8; age += 0.05) {
      for (const dot of dots) moveDotShapeDot(dot, age)
      const next = dots.map(dot => dot.opacity)
      expect(next.every((opacity, index) => opacity >= at(opacities, index))).toBe(true)
      opacities = next
    }
    expect(new Set(opacities)).toEqual(new Set([1]))
  })

  it.each([
    ['the same shape', '1'],
    ['another shape', '2']
  ])('does not blink when %s is laid out in flight', (_name, source) => {
    const scene = new DotShapeScene()
    const batch = new DotBatch()
    scene.place(mask, 200, 100, 100, 6, '1')
    run(scene, batch, 0.6)
    const shown = centers(batch)
    const before = alphas(batch)
    expect(shown.length).toBeGreaterThan(50)
    scene.place(mask, 200, 100, 100, 6, source)
    batch.clear()
    scene.draw(frame(200, 0), batch)
    expect(centers(batch)).toEqual(shown)
    expect(alphas(batch)).toEqual(before)
  })

  it('lands at once with reduced motion', () => {
    const scene = new DotShapeScene()
    const batch = new DotBatch()
    scene.place(mask, 200, 100, undefined, 6, '1')
    scene.hover(100, 50)
    expect(scene.draw(frame(stillDotTime, 0, true), batch)).toBe(DotPace.Rest)
    expect(centers(batch)).toHaveLength(scene.dotCount)
    expect(centers(batch).every(([x, y]) => mask(x, y))).toBe(true)
    expect(alphas(batch)).toEqual([1])
  })

  it('waits off screen and has no dots for an empty shape', () => {
    const scene = new DotShapeScene()
    const batch = new DotBatch()
    scene.place(mask, 200, 100, 100, 6, '1')
    scene.leave()
    expect(run(scene, batch, 0.5)).toBe(DotPace.Move)
    scene.place(() => false, 200, 100, 100, 6, ' ')
    expect(scene.dotCount).toBe(0)
    scene.clear()
    expect(scene.dotCount).toBe(0)
  })
})
