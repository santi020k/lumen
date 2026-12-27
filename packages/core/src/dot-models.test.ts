// cspell:words hecha Japón Rutas
import { describe, expect, test as it } from 'vitest'

import { arrangeDotGroups, fitDotGroups } from './dot-chart.js'
import {
  createLumenDotChartModel,
  decodeLumenDotChartData,
  encodeLumenDotChartData,
  lumenDotChartLimit
} from './dot-chart-model.js'
import { createLumenDotFlowModel, lumenDotFlowLimits } from './dot-flow-model.js'
import { createLumenDotGlobeModel, lumenDotGlobeRouteLimit } from './dot-globe-model.js'
import { lumenDotGlobePlaces } from './dot-globe-places.generated.js'
import { normalizeLumenDotImageVariant } from './dot-image-options.js'
import { countLumenDotProgress, createLumenDotProgressModel } from './dot-progress-model.js'
import { measureDotWavePeaks, resampleDotWavePeaks } from './dot-wave.js'
import {
  formatLumenDotWavePeaks,
  formatLumenDotWaveTime,
  lumenDotWavePeakLimit,
  parseLumenDotWavePeaks
} from './dot-wave-options.js'

describe('dot image options', () => {
  it('keeps known variants and falls back to the photo', () => {
    expect(normalizeLumenDotImageVariant('theme')).toBe('theme')
    for (const value of ['', 'halftone', null, 3]) expect(normalizeLumenDotImageVariant(value)).toBe('photo')
  })
})

describe('dot progress model', () => {
  it('never lets a pending amount pass the goal', () => {
    expect(createLumenDotProgressModel({ max: 1000, pending: 800, value: 620 })).toMatchObject({
      max: 1000,
      pending: 380,
      pendingPercentage: 38,
      percentage: 62,
      value: 620
    })
  })

  it.each([
    [{ max: 0, value: 5 }],
    [{ max: Number.NaN, pending: -4, value: 'half' }],
    [{ max: -10, pending: Number.POSITIVE_INFINITY, value: Number.NEGATIVE_INFINITY }]
  ])('bounds broken amounts %o', input => {
    const model = createLumenDotProgressModel(input)

    expect(model.max).toBeGreaterThan(0)
    expect(model.value + model.pending).toBeLessThanOrEqual(model.max)
    expect(model.percentage + model.pendingPercentage).toBeLessThanOrEqual(100)
    expect(model.percentage).toBeGreaterThanOrEqual(0)
  })

  it('shows a start and leaves room until the goal is reached', () => {
    const count = (value: number, pending = 0) =>
      countLumenDotProgress(createLumenDotProgressModel({ max: 1000, pending, value }), 200)

    expect(count(0)).toEqual({ filled: 0, waiting: 0 })
    expect(count(1)).toEqual({ filled: 1, waiting: 0 })
    expect(count(999)).toEqual({ filled: 199, waiting: 0 })
    expect(count(1000)).toEqual({ filled: 200, waiting: 0 })
    expect(count(500, 100)).toEqual({ filled: 100, waiting: 20 })
    expect(count(500, 500)).toEqual({ filled: 100, waiting: 100 })
  })
})

describe('dot globe model', () => {
  it('names routes with their places and status', () => {
    const { routes } = createLumenDotGlobeModel({
      routes: [
        { from: 'co', status: 'done', to: 'JP' },
        { from: 'CO', id: 'summer', label: 'Summer trip', to: { label: 'Kyoto', latitude: 35.01, longitude: 135.77 } }
      ]
    })

    expect(routes).toEqual([
      expect.objectContaining({ from: 'CO', id: 'CO-JP', label: 'Colombia to Japan, done', status: 'done', to: 'JP' }),
      expect.objectContaining({ id: 'summer', label: 'Summer trip, planned', status: 'planned', to: '35 135.8' })
    ])
    expect(routes[0]?.tag).toBe('Japan, done')
    expect(routes[0]?.points.split(' ').map(Number).every(Number.isFinite)).toBe(true)
  })

  it('takes copy in other languages', () => {
    const { labels, routes } = createLumenDotGlobeModel({
      countryLabels: { JP: 'Japón' },
      labels: { done: 'hecha', list: 'Rutas', route: 'De {from} a {to}, {status}' },
      routes: [{ from: 'CO', status: 'done', to: 'JP' }]
    })

    expect(labels.list).toBe('Rutas')
    expect(labels.planned).toBe('planned')
    expect(routes[0]?.label).toBe('De Colombia a Japón, hecha')
  })

  it('drops routes it cannot place', () => {
    const { routes } = createLumenDotGlobeModel({
      routes: [
        { from: 'CO', to: 'CO' },
        { from: 'CO', to: 'ZZ' },
        { from: 'CO', to: 'constructor' },
        { from: 'CO', to: { latitude: 91, longitude: 0 } },
        { from: 'CO', to: { latitude: Number.NaN, longitude: 0 } },
        null,
        'CO-JP',
        { from: 'CO', to: 'JP' },
        { from: 'CO', status: 'done', to: 'JP' }
      ]
    })

    expect(routes.map(route => [route.id, route.status])).toEqual([['CO-JP', 'planned']])
    expect(createLumenDotGlobeModel({ routes: 'CO-JP' }).routes).toEqual([])
  })

  it('bounds the number of routes', () => {
    const routes = Array.from({ length: 5000 }, (_, index) => ({ from: 'CO', id: `trip-${index}`, to: 'JP' }))

    expect(createLumenDotGlobeModel({ routes }).routes).toHaveLength(lumenDotGlobeRouteLimit)
  })

  it('knows a place for every country with valid coordinates', () => {
    const places = Object.values(lumenDotGlobePlaces)

    expect(places.length).toBeGreaterThan(200)
    expect(
      places.every(([name, longitude, latitude]) => name && Math.abs(longitude) <= 180 && Math.abs(latitude) <= 90)
    ).toBe(true)
  })
})

describe('dot flow model', () => {
  it('measures both sides against the larger one', () => {
    const model = createLumenDotFlowModel({
      from: [{ label: 'Salary', value: 4000, valueLabel: '€4,000' }],
      to: [
        { label: 'Rent', value: 1000 },
        { label: 'Trip', status: 'pending', value: 1000 }
      ],
      unit: 10
    })

    expect(model).toMatchObject({ dots: 400, total: 4000 })
    expect(model.sources).toEqual([
      { id: 'Salary', label: 'Salary', share: 1, status: 'settled', value: 4000, valueLabel: '€4,000' }
    ])
    expect(model.targets.map(band => [band.share, band.status, band.valueLabel])).toEqual([
      [0.25, 'settled', '1000'],
      [0.25, 'pending', '1000']
    ])
  })

  it('drops amounts it cannot draw and tells repeated names apart', () => {
    const { sources, targets } = createLumenDotFlowModel({
      from: [{ label: 'A', value: 0 }, { label: '', value: 2 }, { label: 'B', value: Number.NaN }, null, 7],
      to: [
        { label: 'Food', value: 1 },
        { label: 'Food', value: 2 }
      ]
    })

    expect(sources).toEqual([])
    expect(targets.map(band => band.id)).toEqual(['Food', 'Food-1'])
  })

  it('bounds the bands and the dots', () => {
    const many = Array.from({ length: 500 }, (_, index) => ({ label: `Item ${index}`, value: 1e9 }))
    const model = createLumenDotFlowModel({ from: many, to: many, unit: 0.001 })

    expect(model.dots).toBe(lumenDotFlowLimits.dots)
    expect(model.sources).toHaveLength(lumenDotFlowLimits.bands)
    expect(createLumenDotFlowModel({ from: undefined, to: 'rent' })).toEqual({
      dots: 0,
      sources: [],
      targets: [],
      total: 0
    })
  })
})

describe('dot chart model', () => {
  const data = [
    { city: 'Cali', reply: 'Yes' },
    { city: 'Bogotá', label: 'Ana', reply: 'No' },
    { city: 'Bogotá', pending: true, reply: 'Yes' },
    { reply: 'Maybe' }
  ]

  it('groups items, largest first, and gives each value a style', () => {
    expect(createLumenDotChartModel({ colorBy: 'reply', data, groupBy: 'city' })).toEqual({
      groups: [
        { count: 2, name: 'Bogotá' },
        { count: 1, name: 'Cali' },
        { count: 1, name: 'Other' }
      ],
      hasPending: true,
      memberships: [1, 0, 0, 2],
      series: ['Yes', 'No', 'Maybe'],
      styles: [0, 1, 0, 2]
    })
  })

  it('makes one group without a field and none without items', () => {
    expect(createLumenDotChartModel({ data, totalLabel: 'Guests' }).groups).toEqual([{ count: 4, name: 'Guests' }])
    expect(createLumenDotChartModel({ data: 'guests' }).groups).toEqual([])
  })

  it('sends only the named fields to the page and reads them back', () => {
    const encoded = encodeLumenDotChartData({
      data: data.map(item => ({ ...item, email: 'private@example.com' })),
      fields: ['city', undefined, 'city']
    })

    expect(encoded).not.toContain('private@example.com')
    expect(encoded).not.toContain('reply')

    const items = decodeLumenDotChartData(encoded)

    expect(items.map(item => [item.city, item.label, item.pending])).toEqual([
      ['Cali', undefined, false],
      ['Bogotá', 'Ana', false],
      ['Bogotá', undefined, true],
      ['Other', undefined, false]
    ])
  })

  it('groups by pending the same way before and after the items travel', () => {
    const items = [{ pending: true }, {}, { pending: false }, { pending: undefined }]
    const encoded = encodeLumenDotChartData({ data: items, fields: ['pending'] })
    const groups = [
      { count: 3, name: 'false' },
      { count: 1, name: 'true' }
    ]

    expect(createLumenDotChartModel({ data: items, groupBy: 'pending' }).groups).toEqual(groups)
    expect(createLumenDotChartModel({ data: decodeLumenDotChartData(encoded), groupBy: 'pending' }).groups).toEqual(
      groups
    )
  })

  it.each(['', '{', 'null', '[]', '{"count":-1}', '{"count":1.5}', '{"count":"4"}'])(
    'gives an empty chart for broken data %j',
    source => {
      expect(decodeLumenDotChartData(source)).toEqual([])
    }
  )

  it('bounds the items on the way in and out', () => {
    const many = Array.from({ length: 50_000 }, () => ({ city: 'Cali' }))

    expect(createLumenDotChartModel({ data: many }).groups[0]?.count).toBe(lumenDotChartLimit)
    expect(decodeLumenDotChartData('{"count":1000000000,"fields":{},"pending":[]}')).toHaveLength(lumenDotChartLimit)
  })

  it('gives the two largest groups their own row on a phone', () => {
    const groups = [54, 36, 18, 18].map((count, index) => ({ count, name: String(index) }))

    expect(arrangeDotGroups(groups, 900).map(row => row.length)).toEqual([4])
    expect(arrangeDotGroups(groups, 360).map(row => row.length)).toEqual([2, 2])
    expect(fitDotGroups(arrangeDotGroups(groups, 360), 360, 500)).toBeLessThan(
      fitDotGroups(arrangeDotGroups(groups, 900), 900, 500)
    )
  })
})

describe('dot wave options', () => {
  it('formats and reads peaks', () => {
    expect(formatLumenDotWavePeaks([0, 0.123, 2, -1, Number.NaN])).toBe('0 0.12 1 0 0')
    expect(formatLumenDotWavePeaks([])).toBeUndefined()
    expect(formatLumenDotWavePeaks('loud')).toBeUndefined()
    expect(parseLumenDotWavePeaks('0.5  1 x 3')).toEqual([0.5, 1, 0, 1])
    expect(parseLumenDotWavePeaks(null)).toEqual([])
    expect(parseLumenDotWavePeaks('1 '.repeat(100_000))).toHaveLength(lumenDotWavePeakLimit)
  })

  it.each([
    [0, '0:00'],
    [7.9, '0:07'],
    [750, '12:30'],
    [3723, '1:02:03'],
    [-5, '0:00'],
    [Number.NaN, '0:00'],
    ['12', '0:00']
  ])('formats %s seconds as %s', (seconds, expected) => {
    expect(formatLumenDotWaveTime(seconds)).toBe(expected)
  })

  it('keeps the loudest part of each column and stretches short lists', () => {
    expect(resampleDotWavePeaks([0.1, 0.9, 0.2, 0.3], 2)).toEqual([0.9, 0.3])
    expect(resampleDotWavePeaks([1, 0.5], 4)).toHaveLength(4)
  })

  it('measures quiet sounds against their own loudest part', () => {
    const samples = Float32Array.from({ length: 4000 }, (_, index) => (index < 2000 ? 0.01 : 0.1) * Math.sin(index))
    const peaks = measureDotWavePeaks(samples, 10)

    expect(peaks).toHaveLength(10)
    expect(Math.max(...peaks)).toBeCloseTo(1, 1)
    expect(peaks[0]).toBeLessThan(peaks[9] ?? 0)
  })
})
