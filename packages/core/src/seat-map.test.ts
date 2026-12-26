// cspell:words ACDF Asiento baaaabb DEFG Escenario tttttth
import { describe, expect, test as it } from 'vitest'

import {
  countLumenSeats,
  createLumenSeatCapacity,
  createLumenSeatMapView,
  createLumenSeatRows,
  describeLumenSeat,
  describeLumenSeatRow,
  describeLumenSeatSelection,
  type LumenSeatDirection,
  type LumenSeatMapGeometry,
  type LumenSeatPosition,
  type LumenSeatRow,
  type LumenSeatRowsOptions,
  type LumenSeatSection,
  layoutLumenSeatMap,
  lumenSeatMapLabels,
  lumenSeatMapLayouts,
  lumenSeatMapLimits,
  moveLumenSeat,
  normalizeLumenSeatMapLayout,
  normalizeLumenSeatMax,
  normalizeLumenSeatSections,
  normalizeLumenSeatStatus,
  parseLumenSeatPlan,
  resolveLumenSeatMapLabels,
  suggestLumenSeats,
  toggleLumenSeat
} from './seat-map.js'

const directions: readonly LumenSeatDirection[] = ['up', 'right', 'down', 'left']

const oneSection = (rows: readonly LumenSeatRow[]): LumenSeatSection[] => [{ id: 'main', rows }]

/** Two rows of first class in front of three rows of economy, as separate sections. */
const cabinSections = (first: string, economy: string): LumenSeatSection[] => [
  { id: 'first', rows: createLumenSeatRows({ pattern: first, rows: 2 }) },
  { id: 'economy', rows: createLumenSeatRows({ pattern: economy, rows: 3, start: 3 }) }
]

const tableSections = (sizes: readonly number[]): LumenSeatSection[] =>
  sizes.map((size, table) => ({
    id: `t${table}`,
    rows: [{ label: '', seats: Array.from({ length: size }, (_, seat) => ({ id: `${table}-${seat}` })) }]
  }))

const seatOf = (geometry: LumenSeatMapGeometry, id: string): LumenSeatPosition => {
  const seat = geometry.seats.find(candidate => candidate.id === id)

  if (!seat) throw new Error(`Expected seat ${id}`)

  return seat
}

const rowOf = (geometry: LumenSeatMapGeometry, row: number, section = 'main'): LumenSeatPosition[] =>
  geometry.seats.filter(seat => seat.row === row && seat.section === section)

/** Header letters by their height in the plan. */
const headersOf = (geometry: LumenSeatMapGeometry): [y: number, letters: string][] => {
  const headers = new Map<number, string>()

  for (const { text, y } of geometry.columnLabels) headers.set(y, (headers.get(y) ?? '') + text)

  return [...headers]
}

const closestPair = (marks: readonly { x: number; y: number }[]): number => {
  let closest = Number.POSITIVE_INFINITY

  for (const [index, first] of marks.entries()) {
    for (const second of marks.slice(index + 1)) {
      closest = Math.min(closest, Math.hypot(first.x - second.x, first.y - second.y))
    }
  }

  return closest
}

/** What every layout promises: finite positions inside the plan and nothing closer than one unit. */
const expectSound = (geometry: LumenSeatMapGeometry): void => {
  const { columnLabels, height, rowLabels, rowNotes, seats, tables, width } = geometry
  const marks = [...seats, ...rowLabels, ...rowNotes, ...columnLabels]

  const outside = marks.filter(({ x, y }) => !(x >= 0.499 && x <= width - 0.499 && y >= 0.499 && y <= height - 0.499))

  const onTable = tables.flatMap(table =>
    seats.filter(seat => Math.hypot(seat.x - table.x, seat.y - table.y) < table.radius + 0.5)
  )

  expect(outside).toEqual([])
  expect(onTable).toEqual([])
  expect(closestPair(marks)).toBeGreaterThan(0.9999)
}

/** Repeatable numbers between 0 and 1. */
const createRandom = (seed: number): (() => number) => {
  let state = seed

  return (): number => {
    state = (state * 16_807) % 2_147_483_647

    return state / 2_147_483_647
  }
}

const randomSections = (random: () => number): LumenSeatSection[] =>
  Array.from({ length: 1 + Math.floor(random() * 4) }, (_section, section) => ({
    id: `s${section}`,
    rows: Array.from({ length: 1 + Math.floor(random() * 5) }, (_row, row) => ({
      label: random() < 0.8 ? `${section}${row}` : '',
      seats: Array.from({ length: 1 + Math.floor(random() * 14) }, (_seat, seat) =>
        random() < 0.75 ? { id: `${section}-${row}-${seat}`, label: String.fromCharCode(65 + seat) } : null
      ),
      ...(random() < 0.2 ? { note: 'Exit' } : {}),
      spaceBefore: random() < 0.3
    }))
  }))

/** Whether the arrow keys lead from the first of these seats to all the others, and back from each of them. */
const isConnected = (geometry: LumenSeatMapGeometry, ids: readonly string[]): boolean => {
  const free = new Set(ids)
  const forward = new Map<string, string[]>(ids.map(id => [id, []]))
  const backward = new Map<string, string[]>(ids.map(id => [id, []]))

  for (const id of ids) {
    for (const direction of directions) {
      const next = moveLumenSeat(geometry, id, direction, candidate => free.has(candidate))

      if (next === undefined) continue

      forward.get(id)?.push(next)

      backward.get(next)?.push(id)
    }
  }

  return [forward, backward].every(edges => {
    const queue = ids.slice(0, 1)
    const seen = new Set(queue)

    for (const id of queue) {
      for (const next of edges.get(id) ?? []) {
        if (seen.has(next)) continue

        seen.add(next)

        queue.push(next)
      }
    }

    return seen.size === ids.length
  })
}

describe('seat map input', () => {
  it('falls back for unknown layouts, statuses and maximums', () => {
    expect(normalizeLumenSeatMapLayout('constructor')).toBe('rows')
    expect(normalizeLumenSeatMapLayout('arc')).toBe('arc')
    expect(normalizeLumenSeatStatus('sold')).toBe('available')
    expect(normalizeLumenSeatStatus('held')).toBe('held')

    for (const value of ['', 'four', Number.NaN, Number.POSITIVE_INFINITY, null, undefined, {}]) {
      expect(normalizeLumenSeatMax(value)).toBeUndefined()
    }

    expect(['4', 2.9, -3, 0].map(normalizeLumenSeatMax)).toEqual([4, 2, 0, 0])
  })

  it('turns empty and repeated ids into gaps so their neighbors keep their places', () => {
    const [section] = normalizeLumenSeatSections([
      {
        id: 'main',
        rows: [{ label: 1, seats: [{ id: 'A' }, { id: 'A' }, { id: ' ' }, null, 'seat', { id: 7, label: ' G ' }] }]
      }
    ])

    expect(section?.rows).toEqual([
      {
        label: '1',
        seats: [
          { id: 'A', label: 'A', status: 'available' },
          null,
          null,
          null,
          null,
          { id: '7', label: 'G', status: 'available' }
        ]
      }
    ])
  })

  it('keeps the seats of sections without a usable id and drops sections without seats', () => {
    const row = (id: string): LumenSeatRow => ({ label: '1', seats: [{ id }] })
    const sections = normalizeLumenSeatSections([
      { id: '', rows: [row('a')] },
      { id: 'left', rows: [row('b')] },
      { id: 'left', rows: [row('c')] },
      { id: 'empty', rows: [{ label: '1', seats: [null] }] },
      null,
      { id: 'no rows' }
    ])

    expect(sections.map(section => section.id)).toEqual(['section-1', 'left', 'section-2'])
  })

  it('turns a row without seats into a walkway', () => {
    const [section] = normalizeLumenSeatSections(
      oneSection([
        { label: '1', seats: [{ id: 'a' }] },
        { label: '2', seats: [null, null] },
        { label: '3', seats: [{ id: 'b' }] }
      ])
    )

    expect(section?.rows.map(row => [row.label, row.spaceBefore])).toEqual([
      ['1', undefined],
      ['3', true]
    ])
  })

  it('returns the same sections when they are already clean', () => {
    const sections = normalizeLumenSeatSections(randomSections(createRandom(11)))

    expect(normalizeLumenSeatSections(sections)).toEqual(sections)
  })

  it('reads anything else as an empty map', () => {
    for (const value of [null, undefined, 'seats', 12, {}, [[]], [{ rows: 'none' }], [{ rows: [{ seats: {} }] }]]) {
      expect(normalizeLumenSeatSections(value)).toEqual([])
    }
  })

  it('reads no more seats than its limits allow', () => {
    let reads = 0

    const seats = Array.from({ length: 50_000 }, (_, index) => ({
      get id() {
        reads += 1

        return `seat-${index}`
      }
    }))

    normalizeLumenSeatSections(oneSection([{ label: '1', seats }]))

    expect(reads).toBe(lumenSeatMapLimits.rowSeats)

    const rows = Array.from({ length: 5000 }, (_, row) => ({
      label: String(row),
      seats: Array.from({ length: 3 }, (_seat, seat) => ({ id: `${row}-${seat}` }))
    }))

    expect(countLumenSeats(oneSection(rows)).total).toBe(lumenSeatMapLimits.seats)
  })
})

describe('seat rows from a pattern', () => {
  it('builds ids from the row number and the letter', () => {
    const rows = createLumenSeatRows({
      accessible: ['12B'],
      blocked: ['12D'],
      held: ['12A', '13A'],
      notes: { 12: 'Exit' },
      pattern: 'AB DE',
      rows: 2,
      skip: ['13B'],
      spaceBefore: [13],
      start: 12,
      taken: ['12A', '12D'],
      tiers: [{ from: 13, id: 'extra', to: 13 }]
    })

    expect(rows).toEqual([
      {
        label: '12',
        note: 'Exit',
        seats: [
          { id: '12A', label: 'A', status: 'taken' },
          { accessible: true, id: '12B', label: 'B', status: 'available' },
          null,
          { id: '12D', label: 'D', status: 'blocked' },
          { id: '12E', label: 'E', status: 'available' }
        ]
      },
      {
        label: '13',
        seats: [
          { id: '13A', label: 'A', status: 'held', tier: 'extra' },
          null,
          null,
          { id: '13D', label: 'D', status: 'available', tier: 'extra' },
          { id: '13E', label: 'E', status: 'available', tier: 'extra' }
        ],
        spaceBefore: true
      }
    ])
  })

  it('bounds huge and invalid counts', () => {
    const rows = createLumenSeatRows({ pattern: 'ABC DEF', rows: 1e12 })

    expect(rows.length).toBeLessThanOrEqual(Math.ceil(lumenSeatMapLimits.seats / 6))
    expect(countLumenSeats(oneSection(rows)).total).toBe(lumenSeatMapLimits.seats)
    expect(createLumenSeatRows({ pattern: 'A'.repeat(100_000), rows: 1 })[0]?.seats).toHaveLength(80)

    for (const count of [Number.NaN, -4, 0, Number.POSITIVE_INFINITY]) {
      expect(createLumenSeatRows({ pattern: 'AB', rows: count })).toEqual([])
    }

    expect(createLumenSeatRows({ pattern: ' _.', rows: 1e9 })).toEqual([])
    expect(createLumenSeatRows({ pattern: 'A', rows: 1, start: Number.NaN })[0]?.label).toBe('1')
  })
})

describe('seat plans as text', () => {
  it('reads labels, statuses, gaps and walkways', () => {
    expect(parseLumenSeatPlan('\nVIP: oxh\n#W_o\n\n\n oo\n')).toEqual([
      {
        label: 'VIP',
        seats: [
          { id: 'VIP1', label: '1', status: 'available' },
          { id: 'VIP2', label: '2', status: 'taken' },
          { id: 'VIP3', label: '3', status: 'held' },
          null
        ]
      },
      {
        label: 'B',
        seats: [
          { id: 'B1', label: '1', status: 'blocked' },
          { accessible: true, id: 'B2', label: '2', status: 'available' },
          null,
          { id: 'B3', label: '3', status: 'available' }
        ]
      },
      {
        label: 'C',
        seats: [
          null,
          { id: 'C1', label: '1', status: 'available' },
          { id: 'C2', label: '2', status: 'available' },
          null
        ],
        spaceBefore: true
      }
    ])
  })

  it('names rows after Z and skips letters that the plan already uses', () => {
    const labels = parseLumenSeatPlan('o\n'.repeat(28)).map(row => row.label)

    expect([labels[0], labels[25], labels[26], labels[27]]).toEqual(['A', 'Z', 'AA', 'AB'])
    expect(parseLumenSeatPlan('o\nC: o\no').map(row => row.label)).toEqual(['A', 'C', 'D'])
  })

  it('never builds the same id for two numbered rows', () => {
    const rows = parseLumenSeatPlan(Array.from({ length: 12 }, (_, row) => `${row + 1}: ${'o'.repeat(12)}`).join('\n'))

    expect(rows[0]?.seats[11]).toMatchObject({ id: '1-12' })
    expect(countLumenSeats(oneSection(rows)).total).toBe(144)
  })

  it('applies a prefix and tiers by row position, and reads Windows line endings', () => {
    const rows = parseLumenSeatPlan('oo\r\noo\r\n', { prefix: 'L-', tiers: [{ from: 2, id: 'back', to: 9 }] })

    expect(rows.map(row => row.seats)).toEqual([
      [
        { id: 'L-A1', label: '1', status: 'available' },
        { id: 'L-A2', label: '2', status: 'available' }
      ],
      [
        { id: 'L-B1', label: '1', status: 'available', tier: 'back' },
        { id: 'L-B2', label: '2', status: 'available', tier: 'back' }
      ]
    ])
  })

  it('stays bounded for plans of 100,000 characters', () => {
    const longRow = parseLumenSeatPlan('o'.repeat(100_000))

    expect(longRow).toHaveLength(1)
    expect(longRow[0]?.seats).toHaveLength(80)

    const manyRows = parseLumenSeatPlan(`${'o'.repeat(99)}\n`.repeat(1000))

    expect(manyRows).toHaveLength(25)
    expect(countLumenSeats(oneSection(manyRows)).total).toBe(lumenSeatMapLimits.seats)
    expect(parseLumenSeatPlan(`${'\n'.repeat(100_000)}o`)).toEqual([
      { label: 'A', seats: [{ id: 'A1', label: '1', status: 'available' }] }
    ])
    expect(parseLumenSeatPlan(`${'L'.repeat(100_000)}:o`)[0]?.label).toHaveLength(64)

    for (const text of [':'.repeat(100_000), ' '.repeat(100_000), '{seat}', '']) {
      expect(parseLumenSeatPlan(text)).toEqual([])
    }
  })
})

describe('seat capacity', () => {
  it('fills from the front and the center, and closes blocked seats from the back', () => {
    const { rows } = createLumenSeatCapacity({ blocked: 3, held: 1, rows: 2, taken: 6, total: 14 })

    expect(rows.map(row => row.seats.map(seat => seat?.status?.at(0)).join(''))).toEqual(['tttttth', 'baaaabb'])
  })

  it('counts exactly what was asked, in unnamed rows with unique ids', () => {
    const section = createLumenSeatCapacity({ blocked: 3, held: 4, taken: 52, total: 80 })

    expect(countLumenSeats([section])).toEqual({ available: 21, blocked: 3, held: 4, taken: 52, total: 80 })
    expect(section.rows.map(row => row.seats.length)).toEqual([16, 16, 16, 16, 16])
    expect(new Set(section.rows.map(row => row.label))).toEqual(new Set(['']))
    expect(layoutLumenSeatMap([section], 'rows').rowLabels).toEqual([])
  })

  it('puts longer rows at the back when the total does not divide', () => {
    const lengths = createLumenSeatCapacity({ rows: 3, total: 8 }).rows.map(row => row.seats.length)

    expect(lengths).toEqual([2, 3, 3])
  })

  it('never counts more seats than the total', () => {
    expect(countLumenSeats([createLumenSeatCapacity({ blocked: 8, held: 8, taken: 8, total: 10 })])).toEqual({
      available: 0,
      blocked: 0,
      held: 2,
      taken: 8,
      total: 10
    })
  })

  it('keeps the share of totals past the limit, and looks full only when it is', () => {
    const count = (options: { held?: number; taken: number }) =>
      countLumenSeats([createLumenSeatCapacity({ ...options, total: 5000 })])

    expect(count({ taken: 3000 })).toMatchObject({ taken: 1200, total: 2000 })
    expect(count({ taken: 4999 }).available).toBe(1)
    expect(count({ taken: 5000 }).available).toBe(0)
    expect(count({ held: 1667, taken: 3333 }).available).toBe(0)
  })

  it('bounds invalid totals and rows for every size', () => {
    for (const total of [Number.NaN, -1, 0]) expect(createLumenSeatCapacity({ total }).rows).toEqual([])

    expect(createLumenSeatCapacity({ rows: 1, total: 200 }).rows.map(row => row.seats.length)).toEqual([66, 67, 67])
    expect(createLumenSeatCapacity({ rows: 1e9, total: 3 }).rows).toHaveLength(3)

    for (let total = 1; total <= 2000; total += 37) {
      const lengths = createLumenSeatCapacity({ total }).rows.map(row => row.seats.length)

      expect(lengths.reduce((sum, length) => sum + length, 0)).toBe(total)
      expect(Math.max(...lengths)).toBeLessThanOrEqual(80)
    }
  })
})

describe('seat layout', () => {
  it.each(lumenSeatMapLayouts)('has no size and no NaN for an empty %s map', layout => {
    expect(layoutLumenSeatMap([], layout)).toEqual({
      columnLabels: [],
      height: 0,
      layout,
      rowLabels: [],
      rowNotes: [],
      seats: [],
      tables: [],
      width: 0
    })
  })

  it.each(lumenSeatMapLayouts)('keeps every seat of a %s map apart and inside the plan', layout => {
    const random = createRandom(5)

    for (let round = 0; round < 40; round += 1) {
      const sections = randomSections(random)
      const geometry = layoutLumenSeatMap(sections, layout)

      expect(geometry.seats).toHaveLength(countLumenSeats(sections).total)
      expectSound(geometry)
      expect(layoutLumenSeatMap(sections, layout)).toEqual(geometry)
    }
  })

  it.each(lumenSeatMapLayouts)('lays out a full %s map without crowding', layout => {
    const { seats } = layoutLumenSeatMap(
      oneSection(createLumenSeatRows({ pattern: 'ABCDEFGHJK LMNOPQRSTU', rows: 100 })),
      layout
    )

    // The next seat in reading order and the same place one row away are the closest candidates.
    const crowded = seats.filter((seat, index) =>
      [seats[index + 1], seats[index + 20]].some(
        other => other && Math.hypot(seat.x - other.x, seat.y - other.y) < 0.9999
      )
    )

    expect(seats).toHaveLength(2000)
    expect(crowded).toEqual([])
  })

  it('places straight rows one unit apart with their labels on the left', () => {
    const geometry = layoutLumenSeatMap(oneSection(parseLumenSeatPlan('oo o\noo o\n\noooo')), 'rows')

    expect(geometry).toMatchObject({ height: 3.8, width: 5 })
    expect(rowOf(geometry, 0).map(seat => [seat.x, seat.y])).toEqual([
      [1.5, 0.5],
      [2.5, 0.5],
      [4.5, 0.5]
    ])
    expect(rowOf(geometry, 2)[0]).toMatchObject({ x: 1.5, y: 3.3 })
    expect(geometry.rowLabels).toEqual([
      { row: 0, section: 'main', text: 'A', x: 0.5, y: 0.5 },
      { row: 1, section: 'main', text: 'B', x: 0.5, y: 1.5 },
      { row: 2, section: 'main', text: 'C', x: 0.5, y: 3.3 }
    ])
  })

  it('centers rows of different lengths and separates sections with a walkway', () => {
    const geometry = layoutLumenSeatMap(
      [
        createLumenSeatCapacity({ rows: 1, total: 2 }),
        { id: 'back', rows: [{ label: '', seats: [{ id: 'x' }, { id: 'y' }, { id: 'z' }] }] }
      ],
      'rows'
    )

    expect(geometry.seats.map(seat => seat.x)).toEqual([1, 2, 0.5, 1.5, 2.5])
    expect(seatOf(geometry, 'x').y).toBe(2.3)
  })

  it('lines up the aisle of a narrower first class with economy', () => {
    const geometry = layoutLumenSeatMap(cabinSections('AB DE', 'ABC DEF'), 'cabin')
    const x = (id: string): number => seatOf(geometry, id).x

    expect(['1A', '1B', '1D', '1E'].map(x)).toEqual([1.5, 2.5, 4.5, 5.5])
    expect(['3A', '3B', '3C', '3D', '3E', '3F'].map(x)).toEqual([0.5, 1.5, 2.5, 4.5, 5.5, 6.5])
    // The row numbers use the aisle, so the plan needs no room beside the seats.
    expect(new Set(geometry.rowLabels.map(label => label.x))).toEqual(new Set([3.5]))
    expect(geometry.width).toBe(7)
  })

  it.each([
    ['A CD', 'ABC DEFG'],
    ['A C', 'ABC DEF'],
    ['AB DEFG', 'ABC DEF'],
    ['AB  EF', 'ABC DEF']
  ])('keeps the aisle of "%s" in line with "%s"', (first, economy) => {
    const geometry = layoutLumenSeatMap(cabinSections(first, economy), 'cabin')

    expectSound(geometry)
    expect(new Set(geometry.rowLabels.map(label => label.x)).size).toBe(1)

    for (const { row, section, x } of geometry.rowLabels) {
      const distances = rowOf(geometry, row, section).map(seat => seat.x - x)

      expect(Math.min(...distances)).toBeLessThanOrEqual(-1)
      expect(Math.max(...distances)).toBeGreaterThanOrEqual(1)
      expect(Math.min(...distances.map(Math.abs))).toBeGreaterThanOrEqual(1)
    }
  })

  it('lines up both aisles of a wide cabin and centers its middle block', () => {
    const geometry = layoutLumenSeatMap(cabinSections('A DE K', 'ABC DEFG HJK'), 'cabin')
    const x = (id: string): number => seatOf(geometry, id).x

    expect(['1A', '1D', '1E', '1K'].map(x)).toEqual([2.5, 5.5, 6.5, 9.5])
    expect(['3C', '3D', '3G', '3H'].map(x)).toEqual([2.5, 4.5, 7.5, 9.5])
  })

  it('keeps the columns of rows that lack seats', () => {
    const rows = createLumenSeatRows({ pattern: 'ABC DEF', rows: 4, skip: ['2B', '3D', '3E', '3F', '4C'] })
    const geometry = layoutLumenSeatMap(oneSection(rows), 'cabin')

    for (const letter of 'ABCDEF') {
      const columns = geometry.seats.filter(seat => seat.id.endsWith(letter)).map(seat => seat.x)

      expect(new Set(columns).size).toBe(1)
    }

    const leftOnly = { label: '9', seats: [{ id: '9A' }, { id: '9B' }] }
    const shorter = layoutLumenSeatMap(oneSection([...rows, leftOnly]), 'cabin')

    expect(seatOf(shorter, '9A').x).toBe(seatOf(shorter, '1A').x)
  })

  it('moves the row labels beside the seats when a back row closes the aisle', () => {
    const geometry = layoutLumenSeatMap(cabinSections('AB DE', 'ABCDE'), 'cabin')

    expect(new Set(geometry.rowLabels.map(label => label.x))).toEqual(new Set([0.5]))
    expect(seatOf(geometry, '1A').x).toBe(seatOf(geometry, '3A').x)
    expect(seatOf(geometry, '1E').x).toBe(seatOf(geometry, '3E').x)
  })

  it('curves centered, symmetric rows around the stage', () => {
    const plan = [12, 14, 16, 18, 20, 22].map(count => 'o'.repeat(count)).join('\n')
    const geometry = layoutLumenSeatMap(oneSection(parseLumenSeatPlan(plan)), 'arc')
    const center = geometry.width / 2
    const middles: number[] = []

    for (let row = 0; row < 6; row += 1) {
      const seats = rowOf(geometry, row)

      for (const [index, seat] of seats.entries()) {
        const mirrored = seats[seats.length - 1 - index]

        expect(seat.x + (mirrored?.x ?? 0)).toBeCloseTo(center * 2, 2)
        expect(seat.y).toBeCloseTo(mirrored?.y ?? 0, 2)
      }

      const middle = seats[seats.length / 2]?.y ?? 0

      // The middle of a row is its highest point.
      expect(middle).toBeLessThan(seats[0]?.y ?? 0)

      middles.push(middle)
    }

    // The first row is the one closest to the stage at the bottom.
    expect(middles).toEqual([...middles].sort((first, second) => second - first))
  })

  it.each([1, 3, 8, 40])('leaves room for the stage under rows of %i seats', count => {
    const geometry = layoutLumenSeatMap([createLumenSeatCapacity({ rows: 2, total: count * 2 })], 'arc')
    const center = geometry.width / 2

    expectSound(geometry)
    expect(geometry.width).toBeGreaterThanOrEqual(6)
    expect(
      geometry.seats.filter(seat => Math.abs(seat.x - center) < 3.5 && seat.y + 0.5 > geometry.height - 1.2)
    ).toEqual([])
  })

  it('spreads seats evenly around tables that never touch', () => {
    const geometry = layoutLumenSeatMap(tableSections([1, 4, 8, 10, 14]), 'tables')
    const table = geometry.tables[1]
    const offsets = rowOf(geometry, 0, 't1').flatMap(seat => [seat.x - (table?.x ?? 0), seat.y - (table?.y ?? 0)])

    expectSound(geometry)
    expect(geometry.tables.map(({ section }) => section)).toEqual(['t0', 't1', 't2', 't3', 't4'])
    expect(geometry.rowLabels).toEqual([])
    // From the top and clockwise.
    expect(offsets.map(offset => Math.round(offset * 10) / 10 || 0)).toEqual([0, -1.7, 1.7, 0, 0, 1.7, -1.7, 0])

    for (const [index, first] of geometry.tables.entries()) {
      for (const other of geometry.tables.slice(index + 1)) {
        expect(Math.hypot(first.x - other.x, first.y - other.y)).toBeGreaterThan(first.radius + other.radius + 2)
      }
    }
  })
})

describe('seat map headers and notes', () => {
  /** Rows 1 to 3 seat four, rows 4 to 8 seat six. */
  const mixedCabin = (options: Partial<LumenSeatRowsOptions> = {}): LumenSeatMapGeometry =>
    layoutLumenSeatMap(
      oneSection([
        ...createLumenSeatRows({ pattern: 'AC DF', rows: 3 }),
        ...createLumenSeatRows({ pattern: 'ABC DEF', rows: 5, start: 4, ...options })
      ]),
      'cabin'
    )

  it('gives every run of rows whose columns agree its own header', () => {
    const geometry = mixedCabin()
    const first = geometry.columnLabels.filter(label => label.y === 0.5)

    expect(headersOf(geometry)).toEqual([
      [0.5, 'ACDF'],
      [4.5, 'ABCDEF']
    ])
    expect(first.map(label => label.x)).toEqual(['1A', '1C', '1D', '1F'].map(id => seatOf(geometry, id).x))
    expect(seatOf(geometry, '1A').y).toBe(1.5)
    expect(seatOf(geometry, '4A').y).toBe(5.5)
    expectSound(geometry)
  })

  it('shares the room of a header with a walkway in front of the same row', () => {
    expect(mixedCabin({ spaceBefore: [4] })).toEqual(mixedCabin())
  })

  it('does not repeat the header after an exit row', () => {
    const geometry = mixedCabin({ notes: { 6: 'Exit' }, spaceBefore: [6] })

    expect(headersOf(geometry).map(([, letters]) => letters)).toEqual(['ACDF', 'ABCDEF'])
    expect(seatOf(geometry, '6A').y - seatOf(geometry, '5A').y).toBeCloseTo(1.8, 6)
  })

  it('goes on after a row without seats and after rows that lack some', () => {
    const rows = createLumenSeatRows({ pattern: 'ABC DEF', rows: 5, skip: ['2A', '3A', '3B', '3C', '3D', '3E', '3F'] })

    expect(headersOf(layoutLumenSeatMap(oneSection(rows), 'cabin'))).toEqual([[0.5, 'ABCDEF']])
    expect(headersOf(layoutLumenSeatMap(oneSection(rows), 'rows'))).toEqual([[0.5, 'ABCDEF']])
  })

  it('allows six headers in a section and leaves them all out when there would be more', () => {
    const alternating = (count: number): LumenSeatRow[] =>
      Array.from({ length: count }, (_, row) =>
        createLumenSeatRows({ pattern: row % 2 === 0 ? 'AC DF' : 'ABC DEF', rows: 1, start: row + 1 })
      ).flat()

    expect(headersOf(layoutLumenSeatMap(oneSection(alternating(6)), 'cabin'))).toHaveLength(6)

    const many = layoutLumenSeatMap(
      [
        { id: 'many', rows: alternating(7) },
        { id: 'few', rows: createLumenSeatRows({ pattern: 'ABC DEF', rows: 2, start: 20 }) }
      ],
      'cabin'
    )

    expect(headersOf(many)).toEqual([[7.5, 'ABCDEF']])
    expect(seatOf(many, '1A').y).toBe(0.5)
  })

  it('has no header for numbered seats, seats with only an id, arcs and tables', () => {
    const lettered = oneSection(createLumenSeatRows({ pattern: 'ABC', rows: 2 }))

    for (const geometry of [
      layoutLumenSeatMap(oneSection(parseLumenSeatPlan('ooo\nooo')), 'rows'),
      layoutLumenSeatMap([createLumenSeatCapacity({ total: 30 })], 'rows'),
      layoutLumenSeatMap(oneSection([{ label: '1', seats: [{ id: 'a' }, { id: 'b' }] }]), 'cabin'),
      layoutLumenSeatMap(lettered, 'arc'),
      layoutLumenSeatMap(lettered, 'tables')
    ]) {
      expect(geometry.columnLabels).toEqual([])
    }
  })

  it.each(['rows', 'cabin', 'arc'] as const)('puts a note at both outer sides of its row in a %s map', layout => {
    const rows = createLumenSeatRows({ notes: { 2: 'Exit' }, pattern: 'ABC DEF', rows: 3 })
    const geometry = layoutLumenSeatMap(oneSection(rows), layout)
    const [left, right] = geometry.rowNotes
    const columns = rowOf(geometry, 1).map(seat => seat.x)

    expectSound(geometry)
    expect(geometry.rowNotes).toHaveLength(2)
    expect(left).toMatchObject({ row: 1, section: 'main', text: 'Exit' })
    expect(left?.x).toBeLessThan(Math.min(...columns))
    expect(right?.x).toBeGreaterThan(Math.max(...columns))
  })
})

describe('seat selection', () => {
  const sections = oneSection(createLumenSeatRows({ held: ['1D'], pattern: 'ABCDEFG', rows: 1, taken: ['1E'] }))

  it('adds and removes seats in map order', () => {
    expect(toggleLumenSeat(['1C'], '1A', { sections })).toEqual({ result: 'added', selection: ['1A', '1C'] })
    expect(toggleLumenSeat(['1A', '1C'], '1A', { max: 1, sections })).toEqual({ result: 'removed', selection: ['1C'] })
  })

  it('replaces the only seat and refuses seats past the maximum', () => {
    const full = ['1A', '1B']
    const refused = toggleLumenSeat(full, '1C', { max: 2, sections })

    expect(toggleLumenSeat(['1A'], '1B', { max: 1, sections })).toEqual({ result: 'replaced', selection: ['1B'] })
    expect(toggleLumenSeat([], '1B', { max: 1, sections })).toEqual({ result: 'added', selection: ['1B'] })
    expect(refused.result).toBe('full')
    expect(refused.selection).toBe(full)
    expect(toggleLumenSeat([], '1A', { max: 0, sections }).result).toBe('full')
    expect(toggleLumenSeat(full, '1C', { max: Number.NaN, sections }).result).toBe('added')
  })

  it('keeps a selection above a lowered maximum until seats are removed', () => {
    const selection = ['1A', '1B', '1C']

    expect(toggleLumenSeat(selection, '1F', { max: 2, sections })).toEqual({ result: 'full', selection })
    expect(toggleLumenSeat(selection, '1B', { max: 2, sections })).toEqual({
      result: 'removed',
      selection: ['1A', '1C']
    })
  })

  it.each(['1D', '1E', '9Z', '', '__proto__'])('never adds the unavailable seat "%s"', id => {
    const selection = ['1A']
    const result = toggleLumenSeat(selection, id, { sections })

    expect(result.result).toBe('unavailable')
    expect(result.selection).toBe(selection)
  })

  it('does not count selected seats that are gone or no longer available', () => {
    expect(toggleLumenSeat(['9Z', '1E'], '1A', { max: 1, sections })).toEqual({ result: 'added', selection: ['1A'] })
    expect(toggleLumenSeat(['1E', '1A'], '1E', { sections })).toEqual({ result: 'removed', selection: ['1A'] })
  })
})

describe('seat movement', () => {
  const grid = layoutLumenSeatMap(oneSection(createLumenSeatRows({ pattern: 'ABC DEF', rows: 3 })), 'cabin')

  it('keeps the column and crosses the aisle in a grid', () => {
    expect(directions.map(direction => moveLumenSeat(grid, '2C', direction))).toEqual(['1C', '2D', '3C', '2B'])
    expect(moveLumenSeat(grid, '2D', 'left')).toBe('2C')
    expect(moveLumenSeat(grid, '1A', 'up')).toBeUndefined()
    expect(moveLumenSeat(grid, '1A', 'left')).toBeUndefined()
    expect(moveLumenSeat(grid, '3F', 'down')).toBeUndefined()
    expect(moveLumenSeat(grid, '3F', 'right')).toBeUndefined()
    expect(moveLumenSeat(grid, '9Z', 'up')).toBeUndefined()
  })

  it('skips seats that can not be focused, and comes back to its column', () => {
    const free = new Set(['1A', '1F', '2F', '3A', '3F'])
    const isFree = (id: string): boolean => free.has(id)

    expect(moveLumenSeat(grid, '1A', 'right', isFree)).toBe('1F')
    expect(moveLumenSeat(grid, '1A', 'down', isFree)).toBe('2F')
    expect(moveLumenSeat(grid, '2F', 'down', isFree)).toBe('3F')
    expect(moveLumenSeat(grid, '2F', 'down', isFree, seatOf(grid, '1A').x)).toBe('3A')
  })

  it('returns to the same seat between rows that sit half a seat apart', () => {
    const geometry = layoutLumenSeatMap([createLumenSeatCapacity({ rows: 2, total: 9 })], 'rows')

    for (const id of ['B2', 'B3', 'B4']) {
      const up = moveLumenSeat(geometry, id, 'up') ?? ''

      expect(up).toMatch(/^A/u)
      expect(moveLumenSeat(geometry, up, 'down')).toBe(id)
    }
  })

  it('moves away from the stage and toward it in an arc', () => {
    // The plan pads shorter lines on the right, and the arc centers them again.
    const geometry = layoutLumenSeatMap(oneSection(parseLumenSeatPlan('ooooo\nooooooo\nooooooooo')), 'arc')

    expect(moveLumenSeat(geometry, 'A3', 'up')).toBe('B4')
    expect(moveLumenSeat(geometry, 'B4', 'up')).toBe('C5')
    expect(moveLumenSeat(geometry, 'C5', 'down')).toBe('B4')
    expect(moveLumenSeat(geometry, 'A3', 'down')).toBeUndefined()
    expect(moveLumenSeat(geometry, 'A1', 'right')).toBe('A2')
    expect(moveLumenSeat(geometry, 'A1', 'left')).toBeUndefined()
  })

  it('goes around a table, across it and on to the next one', () => {
    const geometry = layoutLumenSeatMap(tableSections([4, 4]), 'tables')

    expect(directions.map(direction => moveLumenSeat(geometry, '0-0', direction))).toEqual([
      undefined,
      '0-1',
      '0-2',
      '0-3'
    ])
    expect(moveLumenSeat(geometry, '0-1', 'right')).toBe('1-3')
    expect(moveLumenSeat(geometry, '1-3', 'left')).toBe('0-1')
  })

  it('reaches every free seat of a table, whichever of its seats are free', () => {
    const unreachable: string[] = []

    for (let size = 1; size <= 8; size += 1) {
      const geometry = layoutLumenSeatMap(tableSections([size]), 'tables')

      for (let mask = 1; mask < 2 ** size; mask += 1) {
        const free = geometry.seats.filter((_, index) => Math.floor(mask / 2 ** index) % 2 === 1).map(seat => seat.id)

        if (!isConnected(geometry, free)) unreachable.push(free.join())
      }
    }

    expect(unreachable).toEqual([])
  })

  it.each(lumenSeatMapLayouts)('reaches every free seat of a %s map', layout => {
    const random = createRandom(23)

    for (let round = 0; round < 40; round += 1) {
      const geometry = layoutLumenSeatMap(randomSections(random), layout)
      const share = random()
      const free = geometry.seats.map(seat => seat.id).filter(() => random() < share)

      expect(isConnected(geometry, free)).toBe(true)
    }
  })

  it('asks about each seat at most once', () => {
    const geometry = layoutLumenSeatMap(oneSection(createLumenSeatRows({ pattern: 'ABCDEFGH', rows: 250 })), 'rows')
    let calls = 0

    const target = moveLumenSeat(geometry, '1A', 'down', () => {
      calls += 1

      return false
    })

    expect(target).toBeUndefined()
    expect(calls).toBeLessThan(geometry.seats.length)
  })
})

describe('seat suggestions', () => {
  const sections = (options: Partial<LumenSeatRowsOptions> = {}): LumenSeatSection[] =>
    oneSection(createLumenSeatRows({ pattern: 'ABC DEF', rows: 5, ...options }))

  it('takes the block closest to the center', () => {
    expect(suggestLumenSeats(sections(), 2)).toEqual(['3B', '3C'])
    expect(suggestLumenSeats(sections({ taken: ['3C'] }), 2)).toEqual(['3D', '3E'])
    expect(suggestLumenSeats(sections(), 1)).toEqual(['3C'])
  })

  it('never splits a group over an aisle, a gap, a wheelchair place or an unavailable seat', () => {
    const lost = ['1B', '1E']

    expect(suggestLumenSeats(sections(), 4)).toEqual([])

    for (const options of [{ accessible: lost }, { blocked: lost }, { held: lost }, { skip: lost }, { taken: lost }]) {
      expect(suggestLumenSeats(sections({ ...options, rows: 1 }), 2)).toEqual([])
    }
  })

  it('suggests only free neighbors in a crowded map', () => {
    const random = createRandom(31)
    const ids = [1, 2, 3, 4, 5].flatMap(row => ['A', 'B', 'C', 'D', 'E', 'F'].map(letter => `${row}${letter}`))

    for (let round = 0; round < 30; round += 1) {
      const map = sections({ taken: ids.filter(() => random() < 0.4) })

      for (const count of [1, 2, 3]) {
        const group = suggestLumenSeats(map, count)
        const runs = (map[0]?.rows ?? []).map(({ seats }) =>
          seats.map(seat => (seat?.status === 'available' ? seat.id : '-')).join()
        )

        expect(group.length === 0 || runs.some(run => run.includes(group.join()))).toBe(true)
        expect([0, count]).toContain(group.length)
      }
    }
  })

  it('stays inside a tier', () => {
    const map = sections({ tiers: [{ from: 1, id: 'front', to: 1 }] })

    expect(suggestLumenSeats(map, 3, { tier: 'front' })).toEqual(['1A', '1B', '1C'])
    expect(suggestLumenSeats(map, 1, { tier: 'none' })).toEqual([])
  })

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY, 81, 1e12])('suggests nothing for a group of %d', count => {
    expect(suggestLumenSeats(sections(), count)).toEqual([])
  })
})

describe('seat map copy', () => {
  it('names a seat with its details and only an unavailable status', () => {
    const tier = { id: 'extra', label: 'Extra legroom', price: '$24' }

    expect(describeLumenSeat({ id: '12A', label: 'A', note: 'Window', status: 'taken' }, undefined, tier)).toBe(
      'Seat A, Window, Extra legroom, $24, Taken'
    )
    expect(describeLumenSeat({ accessible: true, id: '12A' }, { note: 'Exit' })).toBe(
      'Seat 12A, Wheelchair place, Exit'
    )
  })

  it('describes rows and selections', () => {
    const row: LumenSeatRow = { label: '12', seats: [{ id: 'a' }, null, { id: 'b', status: 'taken' }] }

    expect(describeLumenSeatRow(row)).toBe('Row 12, 1 of 2 free')
    expect(describeLumenSeatRow({ ...row, note: 'Exit' })).toBe('Row 12, 1 of 2 free, Exit')
    expect(describeLumenSeatSelection([])).toBe('No seats selected')
    expect(describeLumenSeatSelection(['12A', '12B'])).toBe('2 selected: 12A, 12B')
  })

  it('keeps useful overrides and never fills placeholders inside seat names', () => {
    const labels = resolveLumenSeatMapLabels({ none: ' ', seat: 'Asiento {seat}', unknown: 'x' })

    expect(labels).toEqual({ ...lumenSeatMapLabels, seat: 'Asiento {seat}' })
    expect(resolveLumenSeatMapLabels()).toEqual(lumenSeatMapLabels)
    expect(describeLumenSeat({ id: '1', label: '{seat}{max}' }, undefined, undefined, labels)).toBe(
      'Asiento {seat}{max}'
    )
    expect(describeLumenSeatSelection(['{count}', '{seats}'])).toBe('2 selected: {count}, {seats}')
  })

  it('fills long hostile labels in one pass', () => {
    const name = '{'.repeat(100_000)

    expect(describeLumenSeat({ id: '1', label: name })).toHaveLength(name.length + 'Seat '.length)
    expect(describeLumenSeatSelection(['1'], { none: '', selected: name })).toBe(name)
  })
})

describe('seat map view', () => {
  const tiers = [
    { id: 'extra', label: 'Extra legroom', price: '$24', tone: 'accent' },
    { id: 'plain', label: 'Standard', tone: 'brand' },
    { id: 'unused', label: 'Club', tone: 'neutral' }
  ] as const

  const rows = createLumenSeatRows({
    accessible: ['2F'],
    held: ['2A'],
    notes: { 1: 'Exit' },
    pattern: 'ABC DEF',
    rows: 2,
    taken: ['1A', '1B'],
    tiers: [{ from: 1, id: 'extra', to: 1 }]
  })

  it('prepares names, numbers and the selection for a cabin', () => {
    const view = createLumenSeatMapView({
      label: 'Choose your seats',
      layout: 'cabin',
      max: '4',
      rows,
      selected: ['2B', '1A', '9Z', '1C', '2A'],
      tiers
    })
    const [first, second] = view.groups

    expect(view).toMatchObject({
      height: '3',
      layout: 'cabin',
      max: 4,
      readOnly: false,
      selected: ['1C', '2B'],
      summary: '2 selected: 1C, 2B',
      width: '9'
    })
    expect(view.stage).toBeUndefined()
    expect(view.columnLabels[0]).toEqual({ text: 'A', x: '1.5', y: '0.5' })
    expect(first).toMatchObject({
      label: { text: '1', x: '4.5', y: '1.5' },
      name: 'Row 1, 4 of 6 free, Exit',
      notes: [
        { text: 'Exit', x: '0.5', y: '1.5' },
        { text: 'Exit', x: '8.5', y: '1.5' }
      ]
    })
    expect(first?.seats[0]).toEqual({
      accessible: false,
      checked: false,
      disabled: true,
      id: '1A',
      name: 'Seat A, Extra legroom, $24, Taken',
      status: 'taken',
      tone: 'accent',
      x: '1.5',
      y: '1.5'
    })
    expect(first?.seats[2]).toMatchObject({ checked: true, disabled: false, id: '1C' })
    expect(second?.seats[5]).toEqual({
      accessible: true,
      checked: false,
      disabled: false,
      id: '2F',
      name: 'Seat F, Wheelchair place',
      status: 'available',
      x: '7.5',
      y: '2.5'
    })
  })

  it('lists only the tiers and statuses in use', () => {
    const { key } = createLumenSeatMapView({ label: 'Seats', rows, tiers })

    expect(key).toEqual([
      { accessible: false, status: 'available', text: 'Extra legroom, $24', tone: 'accent' },
      { accessible: false, status: 'available', text: 'Available' },
      { accessible: false, status: 'held', text: 'Held' },
      { accessible: false, status: 'taken', text: 'Taken' },
      { accessible: true, status: 'available', text: 'Wheelchair place' }
    ])
    expect(createLumenSeatMapView({ label: 'Seats', plan: 'xx' }).key).toEqual([
      { accessible: false, status: 'taken', text: 'Taken' }
    ])
  })

  it('takes the first input given', () => {
    const inputs = { capacity: { total: 5 }, plan: 'oo', rows, sections: tableSections([3]) }
    const count = (options: Partial<typeof inputs>): number =>
      createLumenSeatMapView({ label: 'Seats', ...options }).geometry.seats.length

    expect(count(inputs)).toBe(3)
    expect(count({ capacity: inputs.capacity, plan: 'oo', rows })).toBe(12)
    expect(count({ capacity: inputs.capacity, plan: 'oo' })).toBe(2)
    expect(count({ capacity: inputs.capacity })).toBe(5)
    expect(count({ capacity: inputs.capacity, plan: '' })).toBe(0)
    expect(count({})).toBe(0)
  })

  it('makes a capacity read-only and keeps its real numbers', () => {
    const view = createLumenSeatMapView({ capacity: { held: 8, taken: 52, total: 80 }, label: 'Main hall' })
    const large = createLumenSeatMapView({ capacity: { taken: 3000, total: 5000 }, label: 'Arena', layout: 'arc' })

    expect(view).toMatchObject({
      planName: 'Main hall, 52 of 80 taken, 8 held',
      readOnly: true,
      summary: '52 of 80 taken, 8 held'
    })
    expect(view.groups.every(group => group.label === undefined)).toBe(true)
    expect(large.summary).toBe('3000 of 5000 taken')
    expect(large.geometry.seats).toHaveLength(2000)
    expect(createLumenSeatMapView({ label: 'Hall', plan: 'ox', readOnly: true }).summary).toBe('1 of 2 taken')
  })

  it('groups a whole table and names it once', () => {
    const view = createLumenSeatMapView({
      label: 'Tables',
      layout: 'tables',
      sections: [
        { id: 'a', label: '7', rows: parseLumenSeatPlan('oxo\noo', { prefix: 'a' }) },
        { id: 'b', rows: parseLumenSeatPlan('oo', { prefix: 'b' }) }
      ]
    })

    expect(view.groups.map(({ key, name, notes, seats }) => [key, name, notes.length, seats.length])).toEqual([
      ['a', 'Table 7, 4 of 5 free', 0, 5],
      ['b', 'Table 2, 2 of 2 free', 0, 2]
    ])
    expect(view.tables.map(table => table.text)).toEqual(['7', '2'])
    expect(view.tables[0]?.radius).toBe('1')
  })

  it('tells apart rows with the same name in two sections, and numbers rows without one', () => {
    const view = createLumenSeatMapView({
      label: 'Theater',
      sections: [
        { id: 'stalls', label: 'Stalls', rows: parseLumenSeatPlan('o', { prefix: 's' }) },
        { id: 'balcony', label: 'Balcony', rows: parseLumenSeatPlan('o', { prefix: 'b' }) },
        { id: 'boxes', rows: [{ label: '', seats: [{ id: 'box' }] }] }
      ]
    })

    expect(view.groups.map(group => group.name)).toEqual([
      'Stalls, Row A, 1 of 1 free',
      'Balcony, Row A, 1 of 1 free',
      'Row 1, 1 of 1 free'
    ])
    expect(new Set(view.groups.map(group => group.key)).size).toBe(3)
  })

  it('draws a stage in an arc by default and nowhere else', () => {
    const stage = (options: { layout?: string; stage?: string | false }): string | undefined =>
      createLumenSeatMapView({ label: 'Seats', labels: { stage: 'Escenario' }, plan: 'oo', ...options }).stage

    expect(stage({ layout: 'arc' })).toBe('Escenario')
    expect(stage({ layout: 'arc', stage: false })).toBeUndefined()
    expect(stage({ layout: 'rows' })).toBeUndefined()
    expect(stage({ layout: 'rows', stage: 'Screen' })).toBe('Screen')
    expect(stage({ stage: ' ' })).toBeUndefined()
  })

  it.each(lumenSeatMapLayouts)('writes every number of a %s map as short plain CSS', layout => {
    const view = createLumenSeatMapView({ label: 'Seats', layout, sections: randomSections(createRandom(3)) })
    const marks = view.groups.flatMap(group => [...group.seats, ...group.notes, ...(group.label ? [group.label] : [])])
    const numbers = [...marks, ...view.columnLabels, ...view.tables].flatMap(({ x, y }) => [x, y])

    for (const number of [...numbers, view.width, view.height]) expect(number).toMatch(/^\d+(?:\.\d{0,2}[1-9])?$/u)
  })
})
