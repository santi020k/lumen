import { formatLumenMessageTemplate, resolveLumenMessageOverrides } from './message-template.js'

/**
 * The SeatMap model: rows of seats, their statuses and where each one is drawn. It has no DOM, so
 * every adapter renders the same places in the same order and shares one set of rules. Sections,
 * plans and counts come from outside, so each function bounds and cleans what it reads.
 */

export const lumenSeatMapLayouts = ['rows', 'arc', 'cabin', 'tables'] as const
export type LumenSeatMapLayout = (typeof lumenSeatMapLayouts)[number]

export const lumenSeatStatuses = ['available', 'held', 'taken', 'blocked'] as const
export type LumenSeatStatus = (typeof lumenSeatStatuses)[number]

/** Seats in one map and cells in one row, gaps included. Anything past these limits is dropped. */
export const lumenSeatMapLimits = { rowSeats: 80, seats: 2000 } as const

export interface LumenSeat {
  /** Wheelchair place. */
  accessible?: boolean
  /** Submitted value, unique in the map, such as `12A`. */
  id: string
  /** Shown and spoken seat name inside its row, such as `A`. Defaults to the id. */
  label?: string
  /** Spoken detail, such as `Window`. */
  note?: string
  /** Defaults to `available`. */
  status?: LumenSeatStatus
  /** Id of a {@link LumenSeatTier}. */
  tier?: string
}

export interface LumenSeatRow {
  label: string
  /** Drawn at both outer sides of the row and spoken with its seats, such as `Exit`. */
  note?: string
  /** `null` is a gap: an aisle or a missing seat. */
  seats: readonly (LumenSeat | null)[]
  /** A walkway in front of this row. */
  spaceBefore?: boolean
}

export interface LumenSeatSection {
  id: string
  label?: string
  rows: readonly LumenSeatRow[]
}

export interface LumenSeatTier {
  id: string
  label: string
  /** Already formatted text, so products localize money themselves. */
  price?: string
  tone?: 'accent' | 'brand' | 'neutral'
}

export interface LumenNormalizedSeat extends LumenSeat {
  label: string
  status: LumenSeatStatus
}

export interface LumenNormalizedSeatRow extends LumenSeatRow {
  seats: readonly (LumenNormalizedSeat | null)[]
}

export interface LumenNormalizedSeatSection extends LumenSeatSection {
  rows: readonly LumenNormalizedSeatRow[]
}

export const normalizeLumenSeatMapLayout = (value: unknown): LumenSeatMapLayout =>
  lumenSeatMapLayouts.find(layout => layout === value) ?? 'rows'

export const normalizeLumenSeatStatus = (value: unknown): LumenSeatStatus =>
  lumenSeatStatuses.find(status => status === value) ?? 'available'

/** The most seats a visitor can choose, or `undefined` for no limit. */
export const normalizeLumenSeatMax = (value: unknown): number | undefined => {
  const parsed = typeof value === 'string' && value.trim() ? Number(value) : value

  if (typeof parsed !== 'number' || !Number.isFinite(parsed)) return undefined

  return Math.max(0, Math.floor(parsed))
}

const readField = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined

const readList = (value: unknown): readonly unknown[] => (Array.isArray(value) ? value : [])

/** JSON often carries row and seat names as numbers. */
const readText = (value: unknown): string => {
  if (typeof value === 'string') return value

  return typeof value === 'number' && Number.isFinite(value) ? String(value) : ''
}

const readCount = (value: unknown, max: number, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(0, Math.floor(value))) : fallback

const normalizeSeat = (value: unknown, ids: Set<string>): LumenNormalizedSeat | null => {
  const id = readText(readField(value, 'id'))

  if (!id.trim() || ids.has(id) || ids.size >= lumenSeatMapLimits.seats) return null

  ids.add(id)

  const note = readText(readField(value, 'note')).trim()
  const tier = readText(readField(value, 'tier'))

  return {
    id,
    label: readText(readField(value, 'label')).trim() || id,
    status: normalizeLumenSeatStatus(readField(value, 'status')),
    ...(readField(value, 'accessible') === true ? { accessible: true } : {}),
    ...(note ? { note } : {}),
    ...(tier ? { tier } : {})
  }
}

/** A row that has no seat left draws nothing, so it leaves a walkway in front of the next one. */
const normalizeRows = (rows: unknown, ids: Set<string>): LumenNormalizedSeatRow[] => {
  const result: LumenNormalizedSeatRow[] = []
  let walkway = false

  for (const row of readList(rows)) {
    if (ids.size >= lumenSeatMapLimits.seats) break

    const seats = readList(readField(row, 'seats'))
      .slice(0, lumenSeatMapLimits.rowSeats)
      .map(seat => normalizeSeat(seat, ids))

    walkway ||= readField(row, 'spaceBefore') === true

    if (seats.every(seat => seat === null)) {
      walkway = true

      continue
    }

    const note = readText(readField(row, 'note')).trim()

    result.push({
      label: readText(readField(row, 'label')).trim(),
      seats,
      ...(note ? { note } : {}),
      ...(walkway ? { spaceBefore: true } : {})
    })

    walkway = false
  }

  return result
}

/**
 * Cleans untrusted sections. A seat with an empty or repeated id becomes a gap, so its neighbors keep
 * their places. Sections without seats are dropped, and a section with an empty or repeated id gets
 * `section-1`, `section-2` and so on instead of losing its seats.
 */
export const normalizeLumenSeatSections = (sections: unknown): LumenNormalizedSeatSection[] => {
  const ids = new Set<string>()
  const sectionIds = new Set<string>()
  const result: LumenNormalizedSeatSection[] = []
  let generated = 0

  for (const section of readList(sections)) {
    if (ids.size >= lumenSeatMapLimits.seats) break

    const rows = normalizeRows(readField(section, 'rows'), ids)

    if (rows.length === 0) continue

    let id = readText(readField(section, 'id'))

    while (!id.trim() || sectionIds.has(id)) {
      generated += 1

      id = `section-${generated}`
    }

    sectionIds.add(id)

    const label = readText(readField(section, 'label')).trim()

    result.push({ id, rows, ...(label ? { label } : {}) })
  }

  return result
}

/** Rows that share a tier, by row number and inclusive at both ends. */
export interface LumenSeatTierRange {
  from: number
  id: string
  to: number
}

/** Ranges past this many are ignored, so a long list can't multiply the work of every row. */
const maxTierRanges = 100

const readTierRanges = (value: unknown): LumenSeatTierRange[] =>
  readList(value)
    .slice(0, maxTierRanges)
    .map(range => ({
      from: readCount(readField(range, 'from'), Number.MAX_SAFE_INTEGER),
      id: readText(readField(range, 'id')),
      to: readCount(readField(range, 'to'), Number.MAX_SAFE_INTEGER)
    }))

const findTier = (ranges: readonly LumenSeatTierRange[], row: number): string | undefined =>
  ranges.find(range => row >= range.from && row <= range.to)?.id

const isGap = (character: string): boolean => character === '_' || character === '.' || !character.trim()

export interface LumenSeatRowsOptions {
  /** Ids of wheelchair places. */
  accessible?: readonly string[] | undefined
  blocked?: readonly string[] | undefined
  held?: readonly string[] | undefined
  /** Row notes by row number, such as `{ 12: 'Exit' }`. */
  notes?: Readonly<Record<number | string, string>> | undefined
  /** Seat letters with spaces for aisles, such as `ABC DEF`. */
  pattern: string
  rows: number
  /** Ids that don't exist, such as seats beside an exit. */
  skip?: readonly string[] | undefined
  /** Numbers of the rows with a walkway in front of them. */
  spaceBefore?: readonly number[] | undefined
  /** Number of the first row. Defaults to 1. */
  start?: number | undefined
  taken?: readonly string[] | undefined
  tiers?: readonly LumenSeatTierRange[] | undefined
}

/**
 * Builds numbered rows from one pattern of letters. An id is the row number and the letter, such as
 * `12A`. An id in several lists is blocked before taken, and taken before held.
 */
export const createLumenSeatRows = (options: LumenSeatRowsOptions): LumenSeatRow[] => {
  const cells = Array.from(readText(options.pattern).slice(0, lumenSeatMapLimits.rowSeats))
  const seatsInRow = cells.filter(cell => !isGap(cell)).length

  if (seatsInRow === 0) return []

  const count = Math.min(
    readCount(options.rows, lumenSeatMapLimits.seats),
    Math.ceil(lumenSeatMapLimits.seats / seatsInRow)
  )
  const start = readCount(options.start, 1_000_000, 1)
  const accessible = new Set(readList(options.accessible))
  const blocked = new Set(readList(options.blocked))
  const held = new Set(readList(options.held))
  const skip = new Set(readList(options.skip))
  const spaceBefore = new Set(readList(options.spaceBefore))
  const taken = new Set(readList(options.taken))
  const tiers = readTierRanges(options.tiers)

  const statusOf = (id: string): LumenSeatStatus => {
    if (blocked.has(id)) return 'blocked'

    if (taken.has(id)) return 'taken'

    return held.has(id) ? 'held' : 'available'
  }

  return Array.from({ length: count }, (_, index) => {
    const row = start + index
    const note = readText(readField(options.notes, String(row)))
    const tier = findTier(tiers, row)

    return {
      label: String(row),
      seats: cells.map(cell => {
        const id = `${row}${cell}`

        if (isGap(cell) || skip.has(id)) return null

        return {
          id,
          label: cell,
          status: statusOf(id),
          ...(accessible.has(id) ? { accessible: true } : {}),
          ...(tier ? { tier } : {})
        }
      }),
      ...(note ? { note } : {}),
      ...(spaceBefore.has(row) ? { spaceBefore: true } : {})
    }
  })
}

/** Row letters: A to Z, then AA, AB and so on. */
const rowLetters = (index: number): string => {
  let rest = index + 1
  let letters = ''

  while (rest > 0) {
    rest -= 1

    letters = String.fromCharCode(65 + (rest % 26)) + letters

    rest = Math.floor(rest / 26)
  }

  return letters
}

/** A row that ends in a digit needs a separator: row 1 seat 12 and row 11 seat 2 are both `112` without it. */
const numberedSeatId = (row: string, seat: number): string => {
  const last = row.at(-1) ?? ''

  return last >= '0' && last <= '9' ? `${row}-${seat}` : `${row}${seat}`
}

const planSeats = new Map<string, Pick<LumenSeat, 'accessible' | 'status'>>([
  ['#', { status: 'blocked' }],
  ['h', { status: 'held' }],
  ['o', { status: 'available' }],
  ['w', { accessible: true, status: 'available' }],
  ['x', { status: 'taken' }]
])

/** Every seat id repeats its row's label, so a label's length is bounded too. */
const maxRowLabel = 64

interface PlanLine {
  cells: string
  label: string
  walkway: boolean
}

const readPlanLines = (text: string): PlanLine[] => {
  const lines: PlanLine[] = []
  let position = 0
  let seats = 0
  let walkway = false

  while (position < text.length && seats < lumenSeatMapLimits.seats) {
    const next = text.indexOf('\n', position)
    const end = next < 0 ? text.length : next
    const line = text.slice(position, end)
    const colon = line.indexOf(':')
    // One space after the colon separates the label; any other space is a gap.
    const from = colon + (colon >= 0 && line[colon + 1] === ' ' ? 2 : 1)
    const cells = line.slice(from, from + lumenSeatMapLimits.rowSeats).trimEnd()
    let found = 0

    position = end + 1

    for (const cell of cells) if (planSeats.has(cell.toLowerCase())) found += 1

    if (found === 0) {
      walkway = lines.length > 0

      continue
    }

    seats += found

    lines.push({ cells, label: line.slice(0, Math.max(0, colon)).trim().slice(0, maxRowLabel), walkway })

    walkway = false
  }

  return lines
}

export interface LumenSeatPlanOptions {
  /** Starts every id, so plans for several sections of one map don't repeat them. */
  prefix?: string | undefined
  /** Tiers by row position in the plan, counted from 1. */
  tiers?: readonly LumenSeatTierRange[] | undefined
}

/**
 * Reads a plan drawn as text, one line per row with an optional `Label:` in front. `o` is available,
 * `x` taken, `h` held, `#` blocked and `w` a wheelchair place; anything else is a gap and an empty line
 * is a walkway. The text is a picture of the plan, so every row keeps the same number of cells and a
 * column in the text stays a column in the map.
 */
export const parseLumenSeatPlan = (text: string, options: LumenSeatPlanOptions = {}): LumenSeatRow[] => {
  const lines = readPlanLines(readText(text))
  const labels = new Set(lines.map(line => line.label))
  const width = lines.reduce((widest, line) => Math.max(widest, line.cells.length), 0)
  const prefix = readText(options.prefix)
  const tiers = readTierRanges(options.tiers)
  let position = 0

  return lines.map(({ cells, label: authored, walkway }, index) => {
    let label = authored

    if (!label) {
      while (labels.has(rowLetters(position))) position += 1

      label = rowLetters(position)
    }

    position += 1

    const tier = findTier(tiers, index + 1)
    let seat = 0

    return {
      label,
      seats: Array.from({ length: width }, (_, cell) => {
        const place = planSeats.get((cells[cell] ?? '').toLowerCase())

        if (!place) return null

        seat += 1

        return { ...place, id: prefix + numberedSeatId(label, seat), label: String(seat), ...(tier ? { tier } : {}) }
      }),
      ...(walkway ? { spaceBefore: true } : {})
    }
  })
}

export interface LumenSeatCapacityOptions {
  blocked?: number | undefined
  held?: number | undefined
  /** Defaults to a balanced number of rows. */
  rows?: number | undefined
  taken?: number | undefined
  total: number
}

/** Rows about two and a half times as wide as the plan is deep, equal in length when the total allows it. */
const balancedRows = (total: number, least: number): number => {
  const ideal = Math.sqrt(total / 2.5)
  let best: number | undefined

  for (let rows = Math.max(least, Math.ceil(ideal * 0.6)); rows <= ideal * 1.5; rows += 1) {
    if (total % rows !== 0) continue

    if (best === undefined || Math.abs(rows - ideal) < Math.abs(best - ideal)) best = rows
  }

  return best ?? Math.max(least, Math.round(ideal), 1)
}

export interface LumenSeatCounts {
  available: number
  blocked: number
  held: number
  taken: number
  total: number
}

/** The counts as given, cut so that together they never exceed the total. */
const readCapacity = (options: LumenSeatCapacityOptions): LumenSeatCounts => {
  const total = readCount(options.total, Number.MAX_SAFE_INTEGER)
  const taken = readCount(options.taken, total)
  const held = readCount(options.held, total - taken)
  const blocked = readCount(options.blocked, total - taken - held)

  return { available: total - taken - held - blocked, blocked, held, taken, total }
}

/**
 * Builds one section for a count such as "52 of 80". Taken seats and then held ones fill it from the
 * front row back and from the center out; blocked seats close it from the back. Its rows have no label,
 * because the places are a quantity. A total above `lumenSeatMapLimits.seats` is scaled down, so the
 * picture keeps the real share, and only a full map looks full.
 */
export const createLumenSeatCapacity = (options: LumenSeatCapacityOptions): LumenSeatSection => {
  const counts = readCapacity(options)
  const total = Math.min(counts.total, lumenSeatMapLimits.seats)

  if (total === 0) return { id: 'capacity', rows: [] }

  const scale = (count: number): number => Math.floor((count * total) / counts.total)
  // Scaling the running sums keeps rounding from adding or losing a seat.
  const taken = scale(counts.taken)
  const unavailable = scale(counts.taken + counts.held)
  const blocked = scale(counts.taken + counts.held + counts.blocked) - unavailable
  const least = Math.ceil(total / lumenSeatMapLimits.rowSeats)
  const asked = readCount(options.rows, total)
  const count = asked > 0 ? Math.max(least, asked) : balancedRows(total, least)
  let filled = 0

  const statusAt = (place: number): LumenSeatStatus => {
    if (place < taken) return 'taken'

    if (place < unavailable) return 'held'

    return place >= total - blocked ? 'blocked' : 'available'
  }

  return {
    id: 'capacity',
    rows: Array.from({ length: count }, (_, row) => {
      const letters = rowLetters(row)
      // Longer rows go to the back.
      const length = Math.floor((total + row) / count)
      const center = (length - 1) / 2
      const statuses = new Map<number, LumenSeatStatus>()
      const fromCenter = Array.from({ length }, (_seat, column) => column).sort(
        (first, second) => Math.abs(first - center) - Math.abs(second - center) || first - second
      )

      for (const column of fromCenter) {
        statuses.set(column, statusAt(filled))

        filled += 1
      }

      return {
        label: '',
        seats: Array.from({ length }, (_seat, column) => ({
          id: numberedSeatId(letters, column + 1),
          label: String(column + 1),
          status: statuses.get(column) ?? 'available'
        }))
      }
    })
  }
}

const countSeats = (rows: readonly LumenNormalizedSeatRow[]): LumenSeatCounts => {
  const counts: LumenSeatCounts = { available: 0, blocked: 0, held: 0, taken: 0, total: 0 }

  for (const row of rows) {
    for (const seat of row.seats) {
      if (!seat) continue

      counts[seat.status] += 1

      counts.total += 1
    }
  }

  return counts
}

export const countLumenSeats = (sections: readonly LumenSeatSection[]): LumenSeatCounts =>
  countSeats(normalizeLumenSeatSections(sections).flatMap(section => section.rows))

/** Text and its center in seat units. */
export interface LumenSeatMark {
  text: string
  x: number
  y: number
}

/** A mark that belongs to a row: the section id and the row's position in that section. */
export interface LumenSeatRowMark extends LumenSeatMark {
  row: number
  section: string
}

export interface LumenSeatPosition {
  id: string
  /** Position of the row in its section. */
  row: number
  section: string
  x: number
  y: number
}

export interface LumenSeatTablePosition {
  /** Radius of the table top; its seats sit outside it. */
  radius: number
  section: string
  x: number
  y: number
}

/** Seats in reading order, with centers in units of one seat measured from the top left of the plan. */
export interface LumenSeatMapGeometry {
  /**
   * Headers such as A B C D E F, for the lettered seats of `rows` and `cabin` maps. Each one stands above
   * a run of rows whose columns agree, so a section that changes its columns gets a new header there.
   */
  columnLabels: LumenSeatMark[]
  height: number
  layout: LumenSeatMapLayout
  rowLabels: LumenSeatRowMark[]
  /** Each row's note twice, once at each outer side. */
  rowNotes: LumenSeatRowMark[]
  seats: LumenSeatPosition[]
  tables: LumenSeatTablePosition[]
  width: number
}

/** Room for a walkway and between sections. */
const walkwaySpace = 0.8

/** Just over one unit, so rounded positions never bring curved neighbors closer than one. */
const seatSpacing = 1.002

/** Markup, tests and native ports share these numbers, so they stay short and exact. `|| 0` drops a negative zero. */
const round = (value: number): number => Math.round(value * 1000) / 1000 || 0

interface SeatLine {
  cells: readonly (LumenNormalizedSeat | null)[]
  label: string
  note: string
  row: number
  section: string
  walkway: boolean
}

const readLines = (sections: readonly LumenNormalizedSeatSection[]): SeatLine[] =>
  sections.flatMap((section, index) =>
    section.rows.map((row, position) => ({
      cells: row.seats,
      label: row.label,
      note: row.note ?? '',
      row: position,
      section: section.id,
      walkway: position === 0 ? index > 0 : row.spaceBefore === true
    }))
  )

/** Horizontal seat centers in one row, before the plan moves them to its left edge. */
type PlacedSeat = readonly [seat: LumenNormalizedSeat, x: number]

const placeSeats = (line: SeatLine, columnOf: (cell: number) => number): PlacedSeat[] =>
  line.cells.flatMap((seat, cell): PlacedSeat[] => (seat ? [[seat, columnOf(cell)]] : []))

const seatColumns = (line: SeatLine): number[] => line.cells.flatMap((seat, column) => (seat ? [column] : []))

const isWholeNumber = (text: string): boolean => {
  for (const character of text) if (character < '0' || character > '9') return false

  return true
}

/** A section whose columns change more often than this gets no headers; they would only add noise. */
const maxHeaders = 6

/** Rows that follow each other and whose columns agree, from one line on. */
interface ColumnRun {
  columns: Map<number, string>
  line: number
}

const readLabels = (row: readonly PlacedSeat[]): (readonly [x: number, text: string])[] =>
  row.flatMap(([seat, x]) => (seat.label === seat.id ? [] : [[x, seat.label] as const]))

/** Two labels closer than one unit would overlap, so such columns don't agree either. */
const agreesWith = (columns: ReadonlyMap<number, string>, labels: ReturnType<typeof readLabels>): boolean =>
  labels.every(([x, text]) => {
    const known = columns.get(x)

    return known === undefined ? [...columns.keys()].every(column => Math.abs(column - x) >= 1) : known === text
  })

/** Letters above the columns by the line they stand on: one header per run, none for numbered seats. */
const readHeaders = (
  lines: readonly SeatLine[],
  rows: readonly (readonly PlacedSeat[])[]
): Map<number, ReadonlyMap<number, string>> => {
  const sections = new Map<string, ColumnRun[]>()

  for (const [index, { section }] of lines.entries()) {
    const labels = readLabels(rows[index] ?? [])
    const runs = sections.get(section) ?? []
    const run = runs.at(-1)

    sections.set(section, runs)

    if (run && agreesWith(run.columns, labels)) for (const [x, text] of labels) run.columns.set(x, text)
    else runs.push({ columns: new Map(labels), line: index })
  }

  return new Map(
    [...sections.values()].flatMap(runs => {
      const headers = runs.filter(run => run.columns.size > 0)
      const isNumbered = headers.some(run => [...run.columns.values()].some(isWholeNumber))

      return isNumbered || headers.length > maxHeaders ? [] : headers.map(run => [run.line, run.columns] as const)
    })
  )
}

/** Straight rows. Row labels use the aisle when no seat is in the way, and a column on the left otherwise. */
const layoutStraight = (
  layout: 'cabin' | 'rows',
  lines: readonly SeatLine[],
  rows: readonly (readonly PlacedSeat[])[],
  aisle?: number
): LumenSeatMapGeometry => {
  const columns = rows.flat().map(([, x]) => x)
  const first = columns.reduce((least, x) => Math.min(least, x), Number.POSITIVE_INFINITY)
  const last = columns.reduce((most, x) => Math.max(most, x), Number.NEGATIVE_INFINITY)
  const isAisleFree = aisle !== undefined && columns.every(x => Math.abs(x - aisle) >= 1)
  const sideRoom = lines.some(line => line.note) ? 1 : 0
  const labelRoom = !isAisleFree && lines.some(line => line.label) ? 1 : 0
  const shift = sideRoom + labelRoom + 0.5 - first
  const width = last - first + 1 + sideRoom * 2 + labelRoom
  const labelX = isAisleFree ? aisle + shift : sideRoom + 0.5
  const headers = readHeaders(lines, rows)

  const geometry: LumenSeatMapGeometry = {
    columnLabels: [],
    height: 0,
    layout,
    rowLabels: [],
    rowNotes: [],
    seats: [],
    tables: [],
    width: round(width)
  }

  let top = 0

  for (const [index, line] of lines.entries()) {
    const header = headers.get(index)

    if (header) {
      const columnLabels = [...header].map(([x, text]) => ({ text, x: round(x + shift), y: round(top + 0.5) }))

      geometry.columnLabels.push(...columnLabels.sort((left, right) => left.x - right.x))

      // The header's own row is room enough for a walkway.
      top += 1
    } else if (line.walkway) {
      top += walkwaySpace
    }

    const { row, section } = line
    const y = round(top + 0.5)

    if (line.label) geometry.rowLabels.push({ row, section, text: line.label, x: round(labelX), y })

    if (line.note) {
      geometry.rowNotes.push(
        { row, section, text: line.note, x: 0.5, y },
        { row, section, text: line.note, x: round(width - 0.5), y }
      )
    }

    for (const [seat, x] of rows[index] ?? []) {
      geometry.seats.push({ id: seat.id, row, section, x: round(x + shift), y })
    }

    top += 1
  }

  geometry.height = round(top)

  return geometry
}

const layoutRows = (lines: readonly SeatLine[]): LumenSeatMapGeometry => {
  const widest = lines.reduce((most, line) => Math.max(most, line.cells.length), 0)

  return layoutStraight(
    'rows',
    lines,
    lines.map(line => placeSeats(line, cell => (widest - line.cells.length) / 2 + cell))
  )
}

interface SeatBlock {
  size: number
  start: number
}

/** A seat arrangement that rows share. Its gaps are the aisles; a row may lack some of its seats. */
interface CabinTemplate {
  blocks: readonly SeatBlock[]
  cells: number
  columns: ReadonlySet<number>
}

const seatBlocks = (columns: readonly number[]): SeatBlock[] => {
  const blocks: SeatBlock[] = []

  for (const column of columns) {
    const block = blocks.at(-1)

    if (block && column === block.start + block.size) block.size += 1
    else blocks.push({ size: 1, start: column })
  }

  return blocks
}

/**
 * Whether a row is this arrangement with seats missing. Rows of the same length always share columns.
 * A shorter row does when it crosses one of the same aisles, or when it is a single block, such as a row
 * that has seats on one side only. Any other row has its own arrangement.
 */
const fitsTemplate = (columns: readonly number[], cells: number, template: CabinTemplate): boolean => {
  if (!columns.every(column => template.columns.has(column))) return false

  if (cells === template.cells) return true

  const first = columns[0] ?? 0
  const last = columns.at(-1) ?? 0

  if (last - first + 1 === columns.length) return template.blocks.length > 1

  return template.blocks.some(({ size, start }) => start + size > first && start + size < last)
}

/** Gives each row its arrangement. The fullest rows define them, so a row that lacks seats adds none. */
const findTemplates = (lines: readonly SeatLine[]): CabinTemplate[] => {
  const templates: CabinTemplate[] = []
  const known = new Map<string, CabinTemplate>()
  const result = new Map<SeatLine, CabinTemplate>()
  const rows = lines.map(line => ({ columns: seatColumns(line), line }))

  rows.sort((first, second) => second.columns.length - first.columns.length)

  for (const { columns, line } of rows) {
    const cells = line.cells.length
    const key = `${cells}:${columns.join()}`
    let template = known.get(key) ?? templates.find(candidate => fitsTemplate(columns, cells, candidate))

    if (!template) {
      template = { blocks: seatBlocks(columns), cells, columns: new Set(columns) }

      templates.push(template)
    }

    known.set(key, template)

    result.set(line, template)
  }

  return lines.flatMap(line => result.get(line) ?? [])
}

/** The cabin that the arrangements with the most aisles agree on, as columns of cells. */
interface CabinPlan {
  aisles: readonly number[]
  blocks: readonly SeatBlock[]
  width: number
}

const planCabin = (templates: ReadonlySet<CabinTemplate>, blockCount: number): CabinPlan => {
  const widest = [...templates].filter(template => template.blocks.length === blockCount)
  const aisles: number[] = []
  const blocks: SeatBlock[] = []
  let start = 0

  for (let index = 0; index < blockCount; index += 1) {
    let aisle = 0
    let size = 0

    for (const { blocks: own } of widest) {
      const block = own[index]
      const following = own[index + 1]

      if (!block) continue

      size = Math.max(size, block.size)

      if (following) aisle = Math.max(aisle, following.start - block.start - block.size)
    }

    blocks.push({ size, start })

    start += size

    if (index < blockCount - 1) {
      aisles.push(start + (aisle - 1) / 2)

      start += aisle
    }
  }

  return { aisles, blocks, width: start }
}

/**
 * Moves an arrangement into the cabin. With every aisle present, the outer blocks sit against their
 * aisle and the others are centered between two. With fewer aisles, the whole row moves together and
 * one of its aisles meets the cabin aisle that keeps the row closest to the middle.
 */
const placeTemplate = (template: CabinTemplate, cabin: CabinPlan): ((column: number) => number) => {
  const { blocks } = template

  if (blocks.length === cabin.blocks.length) {
    const shifts = blocks.map((block, index) => {
      const room = cabin.blocks[index] ?? block
      const spare = room.size - block.size
      let inset = spare / 2

      if (blocks.length > 1 && index === 0) inset = spare
      else if (blocks.length > 1 && index === blocks.length - 1) inset = 0

      return room.start + inset - block.start
    })

    return column => column + (shifts[blocks.filter(block => block.start <= column).length - 1] ?? 0)
  }

  const first = blocks[0]?.start ?? 0
  const last = blocks.at(-1)
  const end = last ? last.start + last.size - 1 : first
  const centered = (cabin.width - 1 - first - end) / 2
  let shift: number | undefined

  for (const [index, block] of blocks.entries()) {
    const following = blocks[index + 1]

    if (!following) break

    const own = (block.start + block.size + following.start - 1) / 2

    for (const aisle of cabin.aisles) {
      if (shift === undefined || Math.abs(aisle - own - centered) < Math.abs(shift - centered)) shift = aisle - own
    }
  }

  return column => column + (shift ?? centered)
}

const layoutCabin = (lines: readonly SeatLine[]): LumenSeatMapGeometry => {
  const templates = findTemplates(lines)
  const distinct = new Set(templates)
  const blockCount = templates.reduce((most, template) => Math.max(most, template.blocks.length), 0)
  const cabin = planCabin(distinct, blockCount)
  const places = new Map([...distinct].map(template => [template, placeTemplate(template, cabin)]))

  return layoutStraight(
    'cabin',
    lines,
    lines.map((line, index) => {
      const template = templates[index]

      return placeSeats(line, (template && places.get(template)) ?? (cell => cell))
    }),
    cabin.aisles[0]
  )
}

/** Every full row spans this angle around the stage, so the sides of the plan are straight. */
const arcFan = 2.1
const arcRowSpace = 1.12
const arcMinRadius = 4

/** Short rows keep together instead of spreading over the whole fan. */
const arcMaxSpacing = 1.5

/** The free place for a stage at the bottom center: 6 units wide and 1.2 high, with some air around it. */
const arcStage = { clearance: 0.4, height: 1.2, width: 6 } as const

/** Rows around a stage at the bottom, the first one nearest to it. */
const layoutArc = (lines: readonly SeatLine[]): LumenSeatMapGeometry => {
  let depth = 0
  let radius = arcMinRadius

  const rows = lines.map((line, index) => {
    // Outer gaps would push the row off center.
    const columns = seatColumns(line)
    const first = columns[0] ?? 0
    const last = columns.at(-1) ?? first
    const steps = last - first

    if (index > 0) depth += arcRowSpace + (line.walkway ? walkwaySpace : 0)

    if (steps > 0) radius = Math.max(radius, seatSpacing / 2 / Math.sin(arcFan / steps / 2) - depth)

    return { center: (first + last) / 2, depth, line, steps }
  })

  const seats: LumenSeatPosition[] = []
  const rowLabels: LumenSeatRowMark[] = []
  const rowNotes: LumenSeatRowMark[] = []

  // Until the plan's size is known, x is measured from the center line and y is the height above the stage.
  for (const { center, depth: distance, line, steps } of rows) {
    const reach = radius + distance
    const step = steps > 0 ? Math.min(arcFan / steps, arcMaxSpacing / reach) : 0
    const side = (steps / 2) * step
    const { row, section } = line

    const at = (angle: number) => ({ row, section, x: reach * Math.sin(angle), y: reach * Math.cos(angle) })

    for (const [cell, seat] of line.cells.entries()) {
      if (seat) seats.push({ ...at((cell - center) * step), id: seat.id })
    }

    if (line.label) rowLabels.push({ ...at(-side - 1.05 / reach), text: line.label })

    if (line.note) {
      rowNotes.push(
        { ...at(-side - (line.label ? 2.1 : 1.05) / reach), text: line.note },
        { ...at(side + 1.05 / reach), text: line.note }
      )
    }
  }

  let half = arcStage.width / 2 - 0.5
  let top = 0
  let bottom = Number.POSITIVE_INFINITY

  for (const { x, y } of [...seats, ...rowLabels, ...rowNotes]) {
    const isAboveStage = Math.abs(x) < arcStage.width / 2 + 0.5 + arcStage.clearance

    half = Math.max(half, Math.abs(x))

    top = Math.max(top, y + 0.5)

    bottom = Math.min(bottom, y - 0.5 - (isAboveStage ? arcStage.height + arcStage.clearance : 0))
  }

  const settle = <Mark extends { x: number; y: number }>(mark: Mark): Mark => ({
    ...mark,
    x: round(half + 0.5 + mark.x),
    y: round(top - mark.y)
  })

  return {
    columnLabels: [],
    height: round(top - bottom),
    layout: 'arc',
    rowLabels: rowLabels.map(settle),
    rowNotes: rowNotes.map(settle),
    seats: seats.map(settle),
    tables: [],
    width: round(half * 2 + 1)
  }
}

const tableSpacing = 1.15
const tableMinRing = 1.7

/** From the centers of the seats to the edge of the table top. */
const tableInset = 0.7

/** Between the closest seat centers of two tables. */
const tableGap = 1.6

/** One round table per section, its seats evenly around it from the top and clockwise. */
const layoutTables = (sections: readonly LumenNormalizedSeatSection[]): LumenSeatMapGeometry => {
  const tables = sections.map(section => {
    const seats = section.rows.flatMap((row, index) =>
      row.seats.flatMap(seat => (seat ? [{ id: seat.id, row: index }] : []))
    )

    const ring = seats.length > 1 ? tableSpacing / 2 / Math.sin(Math.PI / seats.length) : 0

    return { ring: Math.max(tableMinRing, ring), seats, section: section.id }
  })

  const largest = tables.reduce((most, table) => Math.max(most, table.ring), 0)
  const pitch = largest * 2 + tableGap
  const columns = Math.ceil(Math.sqrt(tables.length))
  const lines = Math.ceil(tables.length / columns)

  const geometry: LumenSeatMapGeometry = {
    columnLabels: [],
    height: round(lines * pitch - tableGap + 1),
    layout: 'tables',
    rowLabels: [],
    rowNotes: [],
    seats: [],
    tables: [],
    width: round(columns * pitch - tableGap + 1)
  }

  for (const [index, { ring, seats, section }] of tables.entries()) {
    const line = Math.floor(index / columns)
    // A last line with fewer tables is centered.
    const spare = Math.max(0, (line + 1) * columns - tables.length)
    const x = ((index % columns) + spare / 2) * pitch + largest + 0.5
    const y = line * pitch + largest + 0.5

    geometry.tables.push({ radius: round(ring - tableInset), section, x: round(x), y: round(y) })

    for (const [place, { id, row }] of seats.entries()) {
      const angle = (place / seats.length) * Math.PI * 2

      geometry.seats.push({
        id,
        row,
        section,
        x: round(x + ring * Math.sin(angle)),
        y: round(y - ring * Math.cos(angle))
      })
    }
  }

  return geometry
}

/**
 * Places every seat. Neighbors in a straight row are 1 apart and no two seats are closer than that in
 * any layout. `rows` centers rows of different lengths, `arc` curves them around a stage at the bottom,
 * `cabin` lines up their aisles and `tables` puts each section around its own table. An arc keeps a free
 * place for the stage at its bottom center; the other layouts start with the first row or its header.
 */
export const layoutLumenSeatMap = (
  sections: readonly LumenSeatSection[],
  layout: LumenSeatMapLayout = 'rows'
): LumenSeatMapGeometry => {
  const normalized = normalizeLumenSeatSections(sections)
  const kind = normalizeLumenSeatMapLayout(layout)

  if (normalized.length === 0) {
    return { columnLabels: [], height: 0, layout: kind, rowLabels: [], rowNotes: [], seats: [], tables: [], width: 0 }
  }

  if (kind === 'tables') return layoutTables(normalized)

  const lines = readLines(normalized)

  if (kind === 'arc') return layoutArc(lines)

  return kind === 'cabin' ? layoutCabin(lines) : layoutRows(lines)
}

export type LumenSeatToggleResult = 'added' | 'full' | 'removed' | 'replaced' | 'unavailable'

export interface LumenSeatToggle {
  result: LumenSeatToggleResult
  /** The new selection in map order, or the same array when nothing changed. */
  selection: readonly string[]
}

/**
 * Adds or removes one seat. With `max: 1` a new seat replaces the old one; otherwise a seat past the
 * maximum is refused, also when `max` was lowered below the current selection. Each change also drops
 * selected seats that have left the map or are no longer available, because a visitor can't reach them.
 */
export const toggleLumenSeat = (
  selection: readonly string[],
  id: string,
  { max, sections }: { max?: number | undefined; sections: readonly LumenSeatSection[] }
): LumenSeatToggle => {
  const selected = new Set(selection)
  const limit = normalizeLumenSeatMax(max)
  const kept: string[] = []
  const withSeat: string[] = []
  let isAvailable = false

  for (const row of normalizeLumenSeatSections(sections).flatMap(section => section.rows)) {
    for (const seat of row.seats) {
      if (seat?.status !== 'available') continue

      if (seat.id === id) {
        isAvailable = true

        withSeat.push(id)
      } else if (selected.has(seat.id)) {
        kept.push(seat.id)

        withSeat.push(seat.id)
      }
    }
  }

  if (selected.has(id)) return { result: 'removed', selection: kept }

  if (!isAvailable) return { result: 'unavailable', selection }

  if (limit === 1 && kept.length > 0) return { result: 'replaced', selection: [id] }

  if (limit !== undefined && kept.length >= limit) return { result: 'full', selection }

  return { result: 'added', selection: withSeat }
}

export type LumenSeatDirection = 'down' | 'left' | 'right' | 'up'

/** Positions this close count as equal, so rounding never decides between two seats. */
const positionTolerance = 0.01

/** The seat closest to a column. A tie goes left on the way up and right on the way down, so going back returns. */
const closestInRow = (
  row: readonly LumenSeatPosition[],
  column: number,
  direction: LumenSeatDirection
): string | undefined => {
  let best = Number.POSITIVE_INFINITY
  let id: string | undefined

  for (const seat of row) {
    const distance = Math.abs(seat.x - column)

    if (distance < best - positionTolerance || (direction === 'down' && distance <= best + positionTolerance)) {
      best = distance

      id = seat.id
    }
  }

  return id
}

/**
 * The closest seat inside the quarter turn that faces the direction, or else the closest one anywhere
 * on that side. The four quarters cover every other seat, which keeps all of them within reach.
 */
const closestAround = (
  seats: readonly LumenSeatPosition[],
  from: LumenSeatPosition,
  direction: LumenSeatDirection
): string | undefined => {
  const isVertical = direction === 'up' || direction === 'down'
  const sign = direction === 'up' || direction === 'left' ? -1 : 1
  let best = Number.POSITIVE_INFINITY
  let bestIsFacing = false
  let id: string | undefined

  for (const seat of seats) {
    const x = seat.x - from.x
    const y = seat.y - from.y
    const ahead = (isVertical ? y : x) * sign
    const aside = Math.abs(isVertical ? x : y)

    if (ahead <= positionTolerance) continue

    // An exact diagonal belongs to left and right.
    const isFacing = isVertical ? aside < ahead - positionTolerance : aside <= ahead + positionTolerance
    const distance = Math.hypot(x, y)

    if (isFacing === bestIsFacing ? distance < best - positionTolerance : isFacing) {
      best = distance

      bestIsFacing = isFacing

      id = seat.id
    }
  }

  return id
}

/**
 * The available seat closest to another one, in its own row when two are as close. It gets the focus
 * when the focused seat is taken.
 */
export const findClosestLumenSeat = (
  { seats }: Pick<LumenSeatMapGeometry, 'seats'>,
  fromId: string,
  isAvailable: (id: string) => boolean
): string | undefined => {
  const from = seats.find(seat => seat.id === fromId)
  let best = Number.POSITIVE_INFINITY
  let closest: string | undefined

  if (!from) return undefined

  for (const seat of seats) {
    const isOwnRow = seat.section === from.section && seat.row === from.row
    const distance = Math.hypot(seat.x - from.x, seat.y - from.y) + (isOwnRow ? 0 : 0.01)

    if (seat.id === fromId || distance >= best || !isAvailable(seat.id)) continue

    best = distance

    closest = seat.id
  }

  return closest
}

/**
 * The seat an arrow key moves to, or `undefined` at an edge. In rows, a cabin and an arc, left and right
 * stay in the row and cross its gaps, and up and down go to the next row that has a seat to focus, at the
 * closest column; in an arc, up leads away from the stage. Around tables it is the closest seat on that
 * side. Every seat that `isFocusable` accepts can be reached from any other.
 *
 * Pass the `column` where a vertical move began to come back to it after a row that has no seat there.
 */
export const moveLumenSeat = (
  { layout, seats }: Pick<LumenSeatMapGeometry, 'layout' | 'seats'>,
  fromId: string,
  direction: LumenSeatDirection,
  isFocusable: (id: string) => boolean = () => true,
  column?: number
): string | undefined => {
  const rows: LumenSeatPosition[][] = []
  let from: LumenSeatPosition | undefined
  let own = -1
  let previous: LumenSeatPosition | undefined

  for (const seat of seats) {
    if (previous?.section !== seat.section || previous.row !== seat.row) rows.push([])

    previous = seat

    if (seat.id === fromId) {
      from = seat

      own = rows.length - 1
    } else if (isFocusable(seat.id)) {
      rows.at(-1)?.push(seat)
    }
  }

  if (!from) return undefined

  if (layout === 'tables') return closestAround(rows.flat(), from, direction)

  const { x } = from

  if (direction === 'left') return rows[own]?.filter(seat => seat.x < x).at(-1)?.id

  if (direction === 'right') return rows[own]?.find(seat => seat.x > x)?.id

  const step = (direction === 'down') === (layout === 'arc') ? -1 : 1

  for (let index = own + step; index >= 0 && index < rows.length; index += step) {
    const id = closestInRow(rows[index] ?? [], column ?? x, direction)

    if (id !== undefined) return id
  }

  return undefined
}

/**
 * Ids of the best free seats together: neighbors in one row with no aisle, missing or unavailable seat
 * between them, closest to the center of the map. Empty when no row has such a block. Wheelchair places
 * are never suggested, so they stay free for the people who need them.
 */
export const suggestLumenSeats = (
  sections: readonly LumenSeatSection[],
  count: number,
  { tier }: { tier?: string | undefined } = {}
): string[] => {
  const size = readCount(count, lumenSeatMapLimits.seats)

  if (size === 0 || size > lumenSeatMapLimits.rowSeats) return []

  const rows = normalizeLumenSeatSections(sections).flatMap(section => section.rows)
  const middle = (rows.length - 1) / 2
  let best = Number.POSITIVE_INFINITY
  let result: string[] = []

  for (const [index, { seats }] of rows.entries()) {
    const center = (seats.length - 1) / 2
    let run: string[] = []

    for (const [cell, seat] of seats.entries()) {
      if (seat?.status !== 'available' || seat.accessible || (tier !== undefined && seat.tier !== tier)) {
        run = []

        continue
      }

      run.push(seat.id)

      if (run.length < size) continue

      const distance = Math.hypot(cell - (size - 1) / 2 - center, index - middle)

      if (distance < best) {
        best = distance

        result = run.slice(-size)
      }
    }
  }

  return result
}

/** English copy. `{name}` placeholders are filled by the functions below. */
export const lumenSeatMapLabels = {
  accessible: 'Wheelchair place',
  available: 'Available',
  blocked: 'Blocked',
  capacity: '{taken} of {total} taken',
  front: 'Front',
  full: 'You can choose up to {max}',
  held: 'Held',
  heldCount: '{count} held',
  none: 'No seats selected',
  required: 'Choose a seat',
  row: 'Row {row}',
  rowSummary: 'Row {row}, {available} of {total} free',
  seat: 'Seat {seat}',
  selected: '{count} selected: {seats}',
  stage: 'Stage',
  tableSummary: 'Table {table}, {available} of {total} free',
  taken: 'Taken'
} as const

export type LumenSeatMapLabels = { [Key in keyof typeof lumenSeatMapLabels]: string }

/** Keeps nonempty label overrides; anything else falls back to the English copy. */
export const resolveLumenSeatMapLabels = (labels?: unknown): LumenSeatMapLabels =>
  resolveLumenMessageOverrides<LumenSeatMapLabels>(lumenSeatMapLabels, labels)

const joinParts = (parts: readonly (string | undefined)[]): string => parts.filter(Boolean).join(', ')

/**
 * A seat's accessible name, such as `Seat A, Window, Extra legroom, $24, Taken`. The status is named
 * only when the seat can't be chosen. Pass the row for its note when no row name speaks it already.
 */
export const describeLumenSeat = (
  seat: LumenSeat,
  row?: Pick<LumenSeatRow, 'note'>,
  tier?: LumenSeatTier,
  labels: LumenSeatMapLabels = lumenSeatMapLabels
): string => {
  const status = normalizeLumenSeatStatus(seat.status)

  return joinParts([
    formatLumenMessageTemplate(labels.seat, { seat: seat.label || seat.id }),
    seat.accessible ? labels.accessible : '',
    seat.note,
    row?.note,
    tier?.label,
    tier?.price,
    status === 'available' ? '' : labels[status]
  ])
}

/** A row's accessible name with its note, such as `Row 12, 3 of 6 free, Exit`. */
export const describeLumenSeatRow = (row: LumenSeatRow, labels: LumenSeatMapLabels = lumenSeatMapLabels): string => {
  const { available, total } = countSeats(normalizeRows([row], new Set()))

  return joinParts([formatLumenMessageTemplate(labels.rowSummary, { available, row: row.label, total }), row.note])
}

/** The summary of a selection, such as `2 selected: 12A, 12B`. */
export const describeLumenSeatSelection = (
  selection: readonly string[],
  labels: Pick<LumenSeatMapLabels, 'none' | 'selected'> = lumenSeatMapLabels
): string =>
  selection.length === 0
    ? labels.none
    : formatLumenMessageTemplate(labels.selected, { count: selection.length, seats: selection.join(', ') })

/** Where the seats come from. The first one given wins, in this order. */
export interface LumenSeatMapInput {
  sections?: readonly LumenSeatSection[] | undefined
  /** One section. */
  rows?: readonly LumenSeatRow[] | undefined
  /** One section drawn as text, see {@link parseLumenSeatPlan}. */
  plan?: string | undefined
  /** A count such as "52 of 80", always read-only. */
  capacity?: LumenSeatCapacityOptions | undefined
}

export interface LumenSeatMapViewOptions extends LumenSeatMapInput {
  /** Belongs on the fieldset. Seats stay as they are, so enabling the fieldset is enough to use them again. */
  disabled?: boolean | undefined
  label: string
  labels?: Partial<LumenSeatMapLabels> | undefined
  layout?: unknown
  max?: unknown
  readOnly?: boolean | undefined
  selected?: readonly string[] | undefined
  /** Defaults to the stage label in `arc` and to nothing in the other layouts. */
  stage?: string | false | undefined
  tiers?: readonly LumenSeatTier[] | undefined
}

/** Text with its center as CSS numbers. */
export interface LumenSeatMapViewMark {
  text: string
  x: string
  y: string
}

/** `brand` is the plain ring, so it has no tone of its own. */
export type LumenSeatMapViewTone = 'accent' | 'neutral'

export interface LumenSeatMapViewSeat {
  accessible: boolean
  checked: boolean
  disabled: boolean
  id: string
  /** Accessible name. */
  name: string
  status: LumenSeatStatus
  tone?: LumenSeatMapViewTone
  x: string
  y: string
}

/** A row, or a whole table in `tables`. */
export interface LumenSeatMapViewGroup {
  key: string
  label?: LumenSeatMapViewMark
  /** Accessible name. */
  name: string
  notes: LumenSeatMapViewMark[]
  seats: LumenSeatMapViewSeat[]
}

export interface LumenSeatMapViewKeyItem {
  accessible: boolean
  status: LumenSeatStatus
  text: string
  tone?: LumenSeatMapViewTone
}

/** Everything an adapter draws and speaks, ready to render in this order. */
export interface LumenSeatMapView {
  columnLabels: LumenSeatMapViewMark[]
  /** Positions as numbers, for {@link moveLumenSeat}. */
  geometry: LumenSeatMapGeometry
  groups: LumenSeatMapViewGroup[]
  height: string
  /** Only the tiers and statuses in use. */
  key: LumenSeatMapViewKeyItem[]
  layout: LumenSeatMapLayout
  max?: number
  /** The accessible name of a read-only plan, such as `Main hall, 52 of 80 taken, 8 held`. */
  planName: string
  /** Asked for, or a map from `capacity`. */
  readOnly: boolean
  /** The clean sections, for {@link toggleLumenSeat}. */
  sections: LumenNormalizedSeatSection[]
  /** Available seats of the selection, in map order. */
  selected: string[]
  stage?: string
  /** The selection, or how many places are taken in a read-only map. */
  summary: string
  tables: (LumenSeatMapViewMark & { radius: string })[]
  width: string
}

interface SeatMapSource {
  counts: LumenSeatCounts
  readOnly: boolean
  sections: LumenNormalizedSeatSection[]
}

const readSource = ({ capacity, plan, readOnly, rows, sections }: LumenSeatMapViewOptions): SeatMapSource => {
  const text = typeof plan === 'string' ? parseLumenSeatPlan(plan) : undefined
  const own = sections ?? (rows || text ? [{ id: 'main', rows: rows ?? text ?? [] }] : undefined)

  if (!own && capacity) {
    // A large total is drawn to scale, and its text keeps the real numbers.
    return {
      counts: readCapacity(capacity),
      readOnly: true,
      sections: normalizeLumenSeatSections([createLumenSeatCapacity(capacity)])
    }
  }

  const normalized = normalizeLumenSeatSections(own)

  return {
    counts: countSeats(normalized.flatMap(section => section.rows)),
    readOnly: readOnly === true,
    sections: normalized
  }
}

const readTiers = (value: unknown): Map<string, LumenSeatTier> => {
  const tiers = new Map<string, LumenSeatTier>()

  for (const tier of readList(value).slice(0, maxTierRanges)) {
    const id = readText(readField(tier, 'id'))
    const price = readText(readField(tier, 'price')).trim()
    const tone = readField(tier, 'tone')

    if (!id || tiers.has(id)) continue

    tiers.set(id, {
      id,
      label: readText(readField(tier, 'label')).trim() || id,
      ...(price ? { price } : {}),
      ...(tone === 'accent' || tone === 'neutral' ? { tone } : {})
    })
  }

  return tiers
}

const readTone = (tier: LumenSeatTier | undefined): { tone?: LumenSeatMapViewTone } =>
  tier?.tone === 'accent' || tier?.tone === 'neutral' ? { tone: tier.tone } : {}

/** Tiers a visitor can still choose from, then the statuses, then the wheelchair mark. */
const readKey = (
  sections: readonly LumenNormalizedSeatSection[],
  tiers: ReadonlyMap<string, LumenSeatTier>,
  labels: LumenSeatMapLabels
): LumenSeatMapViewKeyItem[] => {
  const statuses = new Set<LumenSeatStatus>()
  const used = new Set<LumenSeatTier>()
  let hasAccessible = false

  for (const seat of sections.flatMap(section => section.rows.flatMap(row => row.seats))) {
    if (!seat) continue

    const tier = seat.status === 'available' ? tiers.get(seat.tier ?? '') : undefined

    if (tier) used.add(tier)
    else statuses.add(seat.status)

    if (seat.accessible) hasAccessible = true
  }

  return [
    ...[...tiers.values()]
      .filter(tier => used.has(tier))
      .map(tier => ({
        accessible: false,
        status: 'available' as const,
        text: joinParts([tier.label, tier.price]),
        ...readTone(tier)
      })),
    ...lumenSeatStatuses
      .filter(status => statuses.has(status))
      .map(status => ({ accessible: false, status, text: labels[status] })),
    ...(hasAccessible ? [{ accessible: true, status: 'available' as const, text: labels.accessible }] : [])
  ]
}

const cssNumber = (value: number): string => String(round(value))

const viewMark = ({ text, x, y }: LumenSeatMark): LumenSeatMapViewMark => ({ text, x: cssNumber(x), y: cssNumber(y) })

const readStage = (
  stage: LumenSeatMapViewOptions['stage'],
  layout: LumenSeatMapLayout,
  labels: LumenSeatMapLabels
): string => {
  if (stage === undefined) return layout === 'arc' ? labels.stage : ''

  return stage === false ? '' : readText(stage).trim()
}

/**
 * Turns any input into what an adapter draws: positions as CSS numbers, accessible names, the key, the
 * summary and the name of a read-only plan. Adapters render it as it is, so every framework shows and
 * speaks the same map. Seats that can't be chosen are disabled and never checked.
 */
export const createLumenSeatMapView = (options: LumenSeatMapViewOptions): LumenSeatMapView => {
  const { counts, readOnly, sections } = readSource(options)
  const labels = resolveLumenSeatMapLabels(options.labels)
  const layout = normalizeLumenSeatMapLayout(options.layout)
  const max = normalizeLumenSeatMax(options.max)
  const stage = readStage(options.stage, layout, labels)
  const tiers = readTiers(options.tiers)
  const chosen = new Set(readList(options.selected))
  const geometry = layoutLumenSeatMap(sections, layout)
  const places = new Map(geometry.seats.map(seat => [seat.id, seat]))
  const groups = new Map<string, LumenSeatMapViewGroup>()
  const selected: string[] = []
  const rowKey = (section: string, row: number): string => `${section}-${row}`
  const tableNames = new Map(sections.map(({ id, label }, index) => [id, label ?? String(index + 1)]))

  const viewSeats = (row: LumenNormalizedSeatRow, spokenRow?: LumenNormalizedSeatRow): LumenSeatMapViewSeat[] =>
    row.seats.flatMap(seat => {
      if (!seat) return []

      const place = places.get(seat.id)

      if (!place) return []

      const tier = tiers.get(seat.tier ?? '')
      const isAvailable = seat.status === 'available'
      const checked = isAvailable && chosen.has(seat.id)

      if (checked) selected.push(seat.id)

      return {
        accessible: seat.accessible === true,
        checked,
        disabled: !isAvailable,
        id: seat.id,
        name: describeLumenSeat(seat, spokenRow, tier, labels),
        status: seat.status,
        x: cssNumber(place.x),
        y: cssNumber(place.y),
        ...readTone(tier)
      }
    })

  for (const section of sections) {
    if (layout === 'tables') {
      const { available, total } = countSeats(section.rows)
      const table = tableNames.get(section.id) ?? ''

      groups.set(section.id, {
        key: section.id,
        name: formatLumenMessageTemplate(labels.tableSummary, { available, table, total }),
        notes: [],
        seats: section.rows.flatMap(row => viewSeats(row, row))
      })

      continue
    }

    for (const [index, row] of section.rows.entries()) {
      const key = rowKey(section.id, index)
      const name = describeLumenSeatRow({ ...row, label: row.label || String(index + 1) }, labels)

      // Two sections can both have a row A, so a named section is spoken too.
      groups.set(key, { key, name: joinParts([section.label, name]), notes: [], seats: viewSeats(row) })
    }
  }

  for (const mark of geometry.rowLabels) {
    const group = groups.get(rowKey(mark.section, mark.row))

    if (group) group.label = viewMark(mark)
  }

  for (const mark of geometry.rowNotes) groups.get(rowKey(mark.section, mark.row))?.notes.push(viewMark(mark))

  const { held, taken, total } = counts
  const capacity = joinParts([
    formatLumenMessageTemplate(labels.capacity, { taken, total }),
    held > 0 ? formatLumenMessageTemplate(labels.heldCount, { count: held }) : ''
  ])

  return {
    columnLabels: geometry.columnLabels.map(viewMark),
    geometry,
    groups: [...groups.values()],
    height: cssNumber(geometry.height),
    key: readKey(sections, tiers, labels),
    layout,
    planName: joinParts([readText(options.label).trim(), capacity]),
    readOnly,
    sections,
    selected,
    summary: readOnly ? capacity : describeLumenSeatSelection(selected, labels),
    tables: geometry.tables.map(({ radius, section, x, y }) => ({
      ...viewMark({ text: tableNames.get(section) ?? '', x, y }),
      radius: cssNumber(radius)
    })),
    width: cssNumber(geometry.width),
    ...(max === undefined ? {} : { max }),
    ...(stage ? { stage } : {})
  }
}
