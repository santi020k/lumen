// cspell:words hecho Japón Viajes
import { describe, expect, test as it } from 'vitest'
import { LUMEN_WORLD_MAP_VIEW_BOX, type LumenWorldMapCountryGeometry } from './world-map.js'
import {
  getLumenWorldMapRouteNearest,
  getLumenWorldMapRoutePoint,
  type LumenResolvedWorldMapRoute,
  type LumenWorldMapPlace,
  type LumenWorldMapRouteCurve,
  type LumenWorldMapRouteOptions,
  lumenWorldMapRouteLabels,
  lumenWorldMapRouteStatuses,
  resolveLumenWorldMapRouteLabels,
  resolveLumenWorldMapRoutes
} from './world-map-routes.js'

const country = (id: string, name: string, labelX: number, labelY: number): LumenWorldMapCountryGeometry => ({
  id,
  labelX,
  labelY,
  name,
  path: 'M0 0Z'
})

const countries = [
  country('CO', 'Colombia', 297.1234, 222.5678),
  country('JP', 'Japan', 883.4567, 135.9876),
  country('CL', 'Chile', 297.1234, 340),
  country('XX', 'Elsewhere', 1200, 100)
]

const resolve = (routes: unknown, options?: LumenWorldMapRouteOptions): LumenResolvedWorldMapRoute[] =>
  resolveLumenWorldMapRoutes(routes, countries, options)

const resolveOne = (route: unknown, options?: LumenWorldMapRouteOptions): LumenResolvedWorldMapRoute => {
  const [resolved] = resolve([route], options)

  if (!resolved) throw new Error('Expected the route to resolve.')

  return resolved
}

/** Corners, edges, neighbors a hair apart, and places in the middle of the map. */
const extremePlaces: LumenWorldMapPlace[] = [84, 83.95, 83, 60, 12, 0, -59.9, -60].flatMap(latitude =>
  [-180, -179.95, -90, 0, 0.5, 90, 180].map(longitude => ({ latitude, longitude }))
)

/** Every pair of extreme places, there and back, resolved as one round trip. */
const roundTrips = extremePlaces.flatMap((from, index) =>
  extremePlaces.slice(index + 1).map(to => {
    const [there, back] = resolve([
      { from, to },
      { from: to, to: from }
    ])

    if (!there || !back) throw new Error('Expected both directions to resolve.')

    return { back, there }
  })
)

const steps = (count: number): number[] => Array.from({ length: count + 1 }, (_, index) => index / count)
const sample = (curve: LumenWorldMapRouteCurve, count: number) =>
  steps(count).map(progress => getLumenWorldMapRoutePoint(curve, progress))
const gap = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y)

/** How far a curve leaves the view box; 0 while it stays inside. */
const overshoot = (curve: LumenWorldMapRouteCurve): number =>
  Math.max(
    0,
    ...sample(curve, 64).map(({ x, y }) =>
      Math.max(-x, -y, x - LUMEN_WORLD_MAP_VIEW_BOX.width, y - LUMEN_WORLD_MAP_VIEW_BOX.height)
    )
  )

const createRandom = (seed: number): (() => number) => {
  let state = seed

  return () => {
    state = (state * 48_271) % 2_147_483_647

    return state / 2_147_483_647
  }
}

describe('resolveLumenWorldMapRoutes', () => {
  it('resolves two countries into a curve, path data and a spoken label', () => {
    const route = resolveOne({ from: ' co ', to: 'jp' })

    expect(route).toMatchObject({
      end: { x: 883.46, y: 135.99 },
      id: 'CO-JP',
      label: 'Colombia to Japan, planned',
      start: { x: 297.12, y: 222.57 },
      status: 'planned'
    })
    expect(route.path).toBe(`M297.12 222.57Q${route.control.x} ${route.control.y} 883.46 135.99`)
    expect(route.path).not.toMatch(/\.\d{3}/u)
  })

  it('lifts the control point by about a third of the distance and the curve by half of that', () => {
    const { control, end, start } = resolveOne({
      from: { latitude: -20, longitude: -90 },
      to: { latitude: -20, longitude: 0 }
    })
    const distance = end.x - start.x
    const middle = getLumenWorldMapRoutePoint({ control, end, start }, 0.5)

    expect(control.x).toBeCloseTo((start.x + end.x) / 2, 1)
    expect(start.y - control.y).toBeCloseTo(distance * 0.34, 1)
    expect(start.y - middle.y).toBeCloseTo(distance * 0.17, 1)
  })

  it('accepts coordinates and names the ones without a label', () => {
    const bogota = { label: ' Bogotá ', latitude: 4.711, longitude: -74.072 }

    expect(resolveOne({ from: bogota, status: 'done', to: 'JP' })).toMatchObject({
      id: '4.71,-74.07-JP',
      label: 'Bogotá to Japan, done'
    })
    expect(resolveOne({ from: { ...bogota, label: '  ' }, to: 'JP' }).label).toBe(
      'latitude 4.7, longitude -74.1 to Japan, planned'
    )
  })

  it.each([
    ['an unknown country', { from: 'CO', to: 'ZZ' }],
    ['a country anchored outside the map', { from: 'CO', to: 'XX' }],
    ['a blank country', { from: ' ', to: 'JP' }],
    ['a missing end', { from: 'CO' }],
    ['the same country twice', { from: 'CO', to: ' co ' }],
    [
      'the same coordinates twice',
      { from: { latitude: 1, longitude: 2 }, to: { label: 'Here', latitude: 1, longitude: 2 } }
    ],
    ['a latitude above the map', { from: 'CO', to: { latitude: 84.1, longitude: 0 } }],
    ['a latitude below the map', { from: 'CO', to: { latitude: -60.1, longitude: 0 } }],
    ['a longitude outside the map', { from: 'CO', to: { latitude: 0, longitude: 180.1 } }],
    ['NaN', { from: 'CO', to: { latitude: Number.NaN, longitude: 0 } }],
    ['Infinity', { from: 'CO', to: { latitude: 0, longitude: Number.POSITIVE_INFINITY } }],
    ['numeric strings', { from: 'CO', to: { latitude: '1', longitude: '2' } }],
    ['a coordinate array', { from: 'CO', to: [1, 2] }],
    ['a number as a place', { from: 'CO', to: 57 }],
    ['an unknown status', { from: 'CO', status: 'canceled', to: 'JP' }],
    ['an inherited status name', { from: 'CO', status: 'toString', to: 'JP' }],
    ['null', null],
    ['a string', 'CO-JP'],
    ['a list', ['CO', 'JP']]
  ])('drops %s and keeps the other routes', (_, invalid) => {
    expect(resolve([invalid, { from: 'CO', to: 'JP' }]).map(({ id }) => id)).toEqual(['CO-JP'])
  })

  it('returns no routes for a value that is no list, or without countries', () => {
    expect([undefined, null, {}, 42, 'CO', 'CO'.repeat(500_000)].flatMap(value => resolve(value))).toEqual([])
    expect(resolveLumenWorldMapRoutes([{ from: 'CO', to: 'JP' }], [])).toEqual([])
  })

  it('drops a repeated id and ignores ids and labels that are no text', () => {
    const routes = resolve([
      { from: 'CO', id: ' trip ', to: 'JP' },
      { from: 'CL', id: 'trip', to: 'JP' },
      { from: 'CL', id: 7, label: 7, status: null, to: 'JP' }
    ])

    expect(routes.map(({ id, label }) => [id, label])).toEqual([
      ['trip', 'Colombia to Japan, planned'],
      ['CL-JP', 'Chile to Japan, planned']
    ])
  })

  it('keeps generated ids unique without taking an id from the consumer', () => {
    const routes = resolve([
      { from: 'CO', to: 'JP' },
      { from: 'CO', to: 'JP' },
      { from: 'JP', to: 'CO' },
      { from: 'CL', id: 'CO-JP', to: 'JP' }
    ])

    expect(routes.map(({ id }) => id)).toEqual(['CO-JP-2', 'CO-JP-3', 'JP-CO', 'CO-JP'])
  })
})

describe('labels', () => {
  it('translates every part and falls back for blank or invalid copy', () => {
    const labels = {
      coordinates: '{latitude}° / {longitude}°',
      done: 'hecho',
      planned: ' ',
      route: 'De {from} a {to}: {status}'
    }
    const options = { countryLabels: { JP: 'Japón' }, labels }

    expect(resolveOne({ from: 'CO', status: 'done', to: 'JP' }, options).label).toBe('De Colombia a Japón: hecho')
    expect(resolveOne({ from: 'CO', to: { latitude: 1.26, longitude: -2 } }, options).label).toBe(
      'De Colombia a 1.3° / -2°: planned'
    )
    expect(resolveLumenWorldMapRouteLabels({ list: 'Viajes', route: 5 })).toEqual({
      ...lumenWorldMapRouteLabels,
      list: 'Viajes'
    })
    expect(resolveLumenWorldMapRouteLabels(null)).toEqual(lumenWorldMapRouteLabels)
    expect(resolveOne({ from: 'CO', to: 'JP' }, { countryLabels: null, labels: null }).label).toBe(
      'Colombia to Japan, planned'
    )
  })

  it('has copy for every status', () => {
    expect(lumenWorldMapRouteStatuses.map(status => lumenWorldMapRouteLabels[status])).toEqual(['planned', 'done'])
  })

  it('never expands a placeholder inside a name', () => {
    const countryLabels = { CO: '{to}{from}', JP: '{status}' }

    expect(resolveOne({ from: 'CO', to: 'JP' }, { countryLabels }).label).toBe('{to}{from} to {status}, planned')
  })

  it('adds the status to the label of a route and keeps that label as written', () => {
    const route = { from: 'CO', label: ' Honeymoon {status} ', status: 'done', to: 'JP' }

    expect(resolveOne(route).label).toBe('Honeymoon {status}, done')
    expect(resolveOne(route, { labels: { done: 'hecho', labeled: '{status}: {label}' } }).label).toBe(
      'hecho: Honeymoon {status}'
    )
  })
})

describe('curves', () => {
  it('stay inside the view box for every pair, in both directions', () => {
    expect(roundTrips).toHaveLength((extremePlaces.length * (extremePlaces.length - 1)) / 2)
    expect(Math.max(...roundTrips.map(({ there }) => overshoot(there)))).toBe(0)
    expect(Math.max(...roundTrips.map(({ back }) => overshoot(back)))).toBe(0)
  })

  it('keep both directions of a pair apart', () => {
    const apart = roundTrips.map(({ back, there }) =>
      gap(getLumenWorldMapRoutePoint(there, 0.5), getLumenWorldMapRoutePoint(back, 0.5))
    )

    // At least half a lattice cell of the dotted map, even near an edge and for a very short hop.
    expect(Math.min(...apart)).toBeGreaterThan(1.9)
  })

  it('keep a margin below the top edge when both places leave room for it', () => {
    const { control, end, start } = resolveOne({
      from: { latitude: 70, longitude: -170 },
      to: { latitude: 65, longitude: 170 }
    })
    const top = Math.min(...sample({ control, end, start }, 500).map(({ y }) => y))

    expect(control.y).toBeLessThan(0)
    expect(top).toBeGreaterThan(3.9)
    expect(top).toBeLessThan(4.1)
  })

  it('cross the map instead of wrapping around its edge', () => {
    const fijiToSamoa = resolveOne({
      from: { latitude: -17, longitude: 178 },
      to: { latitude: -13, longitude: -172 }
    })

    expect(getLumenWorldMapRoutePoint(fijiToSamoa, 0.5).x).toBeCloseTo((fijiToSamoa.start.x + fijiToSamoa.end.x) / 2, 1)
    expect(fijiToSamoa.length).toBeGreaterThan(900)
  })

  it.each([
    ['horizontal', 'JP'],
    ['vertical', 'CL']
  ])('give repeats of a %s route their own lines without moving the first', (_, to) => {
    const route = { from: 'CO', to }
    const alone = resolveOne(route)
    const routes = resolve([route, { from: to, to: 'CO' }, route, route])

    expect(routes[0]).toEqual(alone)
    expect(new Set(routes.map(({ control }) => `${control.x} ${control.y}`)).size).toBe(4)
    expect(Math.max(...routes.map(overshoot))).toBe(0)
  })

  it('report the length of the curve', () => {
    const upright = resolveOne({ from: 'CO', to: 'CL' })
    const curve = resolveOne({ from: 'CO', to: 'JP' })
    const points = sample(curve, 5000)
    const sampled = points.slice(1).reduce((length, point, index) => length + gap(point, points[index] ?? point), 0)

    expect(upright.length).toBeCloseTo(upright.end.y - upright.start.y, 1)
    expect(Math.abs(curve.length - sampled) / sampled).toBeLessThan(0.001)
  })
})

describe('getLumenWorldMapRoutePoint', () => {
  it('runs from the start to the end and holds progress between them', () => {
    const route = resolveOne({ from: 'CO', to: 'JP' })

    expect(getLumenWorldMapRoutePoint(route, 0)).toEqual(route.start)
    expect(getLumenWorldMapRoutePoint(route, 1)).toEqual(route.end)
    expect(getLumenWorldMapRoutePoint(route, -4)).toEqual(route.start)
    expect(getLumenWorldMapRoutePoint(route, Number.NaN)).toEqual(route.start)
    expect(getLumenWorldMapRoutePoint(route, Number.POSITIVE_INFINITY)).toEqual(route.end)
  })
})

describe('getLumenWorldMapRouteNearest', () => {
  /** The widest differences between the helper and 4,000 samples of the curve, for points over the map. */
  const compareWithSamples = (curve: LumenWorldMapRouteCurve, seed: number): { above: number; below: number } => {
    const random = createRandom(seed)
    const points = sample(curve, 4000)
    const differences = Array.from({ length: 60 }, () => {
      const point = {
        x: random() * LUMEN_WORLD_MAP_VIEW_BOX.width,
        y: random() * LUMEN_WORLD_MAP_VIEW_BOX.height
      }
      const sampled = points.reduce((nearest, other) => Math.min(nearest, gap(point, other)), Number.POSITIVE_INFINITY)

      return getLumenWorldMapRouteNearest(curve, point).distance - sampled
    })

    return { above: Math.max(...differences), below: Math.min(...differences) }
  }

  it.each<[string, LumenWorldMapRouteCurve]>([
    ['a long route', resolveOne({ from: 'CO', to: 'JP' })],
    ['an upright route', resolveOne({ from: 'CO', to: 'CL' })],
    [
      'a route across the whole map',
      resolveOne({ from: { latitude: -50, longitude: -180 }, to: { latitude: -50, longitude: 180 } })
    ],
    ['a very short hop', resolveOne({ from: 'CO', to: { latitude: 4, longitude: -73 } })],
    ['a straight line', { control: { x: 500, y: 200 }, end: { x: 900, y: 300 }, start: { x: 100, y: 100 } }],
    ['a tight bend', { control: { x: 500, y: -900 }, end: { x: 540, y: 390 }, start: { x: 460, y: 390 } }]
  ])('matches brute-force samples for %s', (_, curve) => {
    const { above, below } = compareWithSamples(curve, 17)

    // Samples can only miss the nearest point, so the helper is never farther than they are.
    expect(above).toBeLessThan(0.001)
    expect(below).toBeGreaterThan(-0.4)
  })

  it('finds the place of a point on the route', () => {
    const route = resolveOne({ from: 'CO', to: 'JP' })
    const found = steps(20).map(progress =>
      getLumenWorldMapRouteNearest(route, getLumenWorldMapRoutePoint(route, progress))
    )

    expect(Math.max(...found.map(({ distance }) => distance))).toBeLessThan(0.001)
    expect(Math.max(...found.map(({ progress }, index) => Math.abs(progress - index / 20)))).toBeLessThan(0.0001)
  })

  it('is infinite for a point that is not finite', () => {
    const route = resolveOne({ from: 'CO', to: 'JP' })

    expect(getLumenWorldMapRouteNearest(route, { x: Number.NaN, y: 0 }).distance).toBe(Number.POSITIVE_INFINITY)
    expect(getLumenWorldMapRouteNearest(route, { x: 0, y: Number.POSITIVE_INFINITY }).distance).toBe(
      Number.POSITIVE_INFINITY
    )
  })
})

describe('bounded work', () => {
  const countReads = (length: number, to: string): { reads: () => number; routes: unknown[] } => {
    let reads = 0

    const route = {
      get from() {
        reads += 1

        return 'CO'
      },
      to
    }

    return { reads: () => reads, routes: Array.from({ length }, () => route) }
  }

  it.each([
    ['valid', 'JP', 300],
    ['invalid', 'ZZ', 0]
  ])('reads only the first 300 of many %s routes', (_, to, resolved) => {
    const { reads, routes } = countReads(200_000, to)

    expect(resolve(routes)).toHaveLength(resolved)
    expect(reads()).toBe(300)
  })

  it('keeps ids unique when every route repeats the same pair', () => {
    const routes = resolve(Array.from({ length: 300 }, () => ({ from: 'CO', to: 'JP' })))

    expect(new Set(routes.map(({ id }) => id)).size).toBe(300)
  })

  it('handles very long text in linear time', () => {
    const long = '{'.repeat(200_000)
    const spaces = ' '.repeat(200_000)
    const started = performance.now()

    expect(resolve([{ from: long, to: 'JP' }])).toEqual([])
    expect(resolveOne({ from: 'CO', to: 'JP' }, { labels: { route: `${long}from}` } }).label).toBe(
      `${long.slice(1)}Colombia`
    )
    expect(resolveOne({ from: 'CO', label: `${spaces}Trip${spaces}`, to: 'JP' }).label).toBe('Trip, planned')
    expect(performance.now() - started).toBeLessThan(5000)
  })

  it('measures ten thousand dots against a set of routes well within a layout', () => {
    const routes = roundTrips.slice(0, 20).map(({ there }) => there)
    const started = performance.now()
    let near = 0

    for (let dot = 0; dot < 10_000; dot += 1) {
      const point = { x: (dot % 250) * 4 + 2, y: Math.floor(dot / 250) * 10 + 2 }

      for (const route of routes) if (getLumenWorldMapRouteNearest(route, point).distance < 7) near += 1
    }

    expect(near).toBeGreaterThan(0)
    expect(performance.now() - started).toBeLessThan(5000)
  })
})
