import { describe, expect, test as it } from 'vitest'

import {
  createColorScale,
  createRadarGeometry,
  createTreemapLayout,
  resolveRadarMax,
  sanitizeScaleColor
} from './internal/radar-treemap.js'

describe('createRadarGeometry', () => {
  it('places spokes clockwise from the top and clamps values to the maximum', () => {
    const model = createRadarGeometry(
      [
        { label: 'Speed', value: 50 },
        { label: 'Range', value: 150 },
        { label: 'Cost', value: -10 },
        { label: 'Comfort', value: 100 }
      ],
      100
    )

    expect(model.valid).toBe(true)
    expect(model.axes.map(axis => axis.ratio)).toEqual([0.5, 1, 0, 1])
    expect(model.axes[0]).toMatchObject({ x: 100, y: 66, anchor: 'middle' })
    expect(model.axes[1]).toMatchObject({ x: 168, y: 100, anchor: 'start' })
    expect(model.axes[2]).toMatchObject({ x: 100, y: 100 })
    expect(model.axes[3]?.anchor).toBe('end')
    expect(model.axes[1]?.value).toBe(150)
    expect(model.rings).toHaveLength(4)
  })

  it('defaults the maximum to 100 and rejects unusable input', () => {
    expect(resolveRadarMax(undefined)).toBe(100)
    expect(resolveRadarMax(0)).toBe(100)
    expect(resolveRadarMax(Number.NaN)).toBe(100)
    expect(resolveRadarMax(5)).toBe(5)
    expect(
      createRadarGeometry([
        { label: 'A', value: 1 },
        { label: 'B', value: 2 }
      ]).valid
    ).toBe(false)
    expect(
      createRadarGeometry([
        { label: 'A', value: 1 },
        { label: 'B', value: Number.POSITIVE_INFINITY },
        { label: 'C', value: 3 }
      ]).valid
    ).toBe(false)
  })
})

describe('createTreemapLayout', () => {
  const area = (tile: { width: number; height: number }) => (tile.width * tile.height) / 10_000

  it('gives each positive value an area proportional to its share and tiles the whole box', () => {
    const layout = createTreemapLayout([
      { label: 'Small', value: 1 },
      { label: 'Large', value: 6 },
      { label: 'Zero', value: 0 },
      { label: 'Medium', value: 3 }
    ])

    expect(layout.valid).toBe(true)
    expect(layout.total).toBe(10)
    expect(layout.tiles.map(tile => [tile.key, tile.label, tile.index])).toEqual([
      [1, 'Large', 1],
      [2, 'Medium', 3],
      [3, 'Small', 0]
    ])

    for (const tile of layout.tiles) expect(area(tile)).toBeCloseTo(tile.share, 3)

    expect(layout.tiles.reduce((sum, tile) => sum + area(tile), 0)).toBeCloseTo(1, 3)
  })

  it('splits along the longer side into balanced halves', () => {
    const layout = createTreemapLayout([
      { label: 'A', value: 1 },
      { label: 'B', value: 1 },
      { label: 'C', value: 1 },
      { label: 'D', value: 1 }
    ])

    expect(layout.tiles.map(tile => [tile.x, tile.y, tile.width, tile.height])).toEqual([
      [0, 0, 50, 50],
      [0, 50, 50, 50],
      [50, 0, 50, 50],
      [50, 50, 50, 50]
    ])
  })

  it('rejects negative or non-finite values and reports empty input as valid', () => {
    expect(createTreemapLayout([{ label: 'A', value: -1 }]).valid).toBe(false)
    expect(createTreemapLayout([{ label: 'A', value: Number.NaN }]).valid).toBe(false)
    expect(createTreemapLayout([])).toEqual({ valid: true, total: 0, tiles: [] })
    expect(createTreemapLayout([{ label: 'A', value: 0 }]).tiles).toEqual([])
  })

  it('lays out long and highly skewed inputs without deep recursion', () => {
    const geometric = Array.from({ length: 2000 }, (_, index) => ({ label: `G${index}`, value: 2 ** -(index % 900) }))
    const uniform = Array.from({ length: 20_000 }, (_, index) => ({ label: `U${index}`, value: 1 }))

    const skewed = createTreemapLayout(geometric).tiles

    expect(skewed).toHaveLength(2000)
    expect(skewed.every(tile => [tile.x, tile.y, tile.width, tile.height].every(Number.isFinite))).toBe(true)

    const layout = createTreemapLayout(uniform)

    expect(layout.tiles).toHaveLength(20_000)
    expect(new Set(layout.tiles.map(tile => tile.key)).size).toBe(20_000)
  })
})

describe('createColorScale', () => {
  it('spreads stops evenly across a gradient', () => {
    const scale = createColorScale([
      { label: 'Low', color: 'hsl(var(--success))' },
      { label: 'Mid', color: '#ffcc00' },
      { label: 'High', color: 'rgb(200 0 0 / 80%)' }
    ])

    expect(scale.valid).toBe(true)
    expect(scale.stops.map(stop => stop.position)).toEqual([0, 50, 100])
    expect(scale.gradient).toBe(
      'linear-gradient(to right, hsl(var(--success)) 0%, #ffcc00 50%, rgb(200 0 0 / 80%) 100%)'
    )
  })

  it('rejects colors that could escape the declaration or load resources', () => {
    expect(sanitizeScaleColor('red; background: blue')).toBeUndefined()
    expect(sanitizeScaleColor('url(https://example.test/x.png)')).toBeUndefined()
    expect(sanitizeScaleColor('image-set(x)')).toBeUndefined()
    expect(sanitizeScaleColor('"red"')).toBeUndefined()
    expect(sanitizeScaleColor('red}')).toBeUndefined()
    expect(sanitizeScaleColor('   ')).toBeUndefined()
    expect(sanitizeScaleColor('a'.repeat(100_000))).toBeUndefined()
    expect(sanitizeScaleColor(' oklch(70% 0.1 200) ')).toBe('oklch(70% 0.1 200)')
    expect(createColorScale([{ label: 'Only', color: 'red' }]).valid).toBe(false)
    expect(
      createColorScale([
        { label: 'A', color: 'red' },
        { label: 'B', color: 'red;x' }
      ]).valid
    ).toBe(false)
  })
})
