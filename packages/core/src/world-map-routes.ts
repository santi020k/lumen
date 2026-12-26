/**
 * Routes between places on a WorldMap, such as trips that are planned or done. This module holds only
 * the shared model: it validates routes, bends each one into a quadratic curve in the map's view box,
 * and names it for screen readers. It has no DOM code, so every adapter draws the same line.
 *
 * Routes never wrap around the edge of the map. A route from Fiji to Samoa crosses the whole map,
 * because a curve cut in two at the date line would read as two separate routes.
 */
import { formatLumenMessageTemplate, resolveLumenMessageOverrides } from './message-template.js'
import {
  findLumenWorldMapCountry,
  LUMEN_WORLD_MAP_LATITUDE_BOUNDS,
  LUMEN_WORLD_MAP_VIEW_BOX,
  type LumenWorldMapCountryGeometry,
  type LumenWorldMapPoint,
  projectLumenWorldMapCoordinate,
  resolveLumenWorldMapCountryLabel
} from './world-map.js'

export const lumenWorldMapRouteStatuses = ['planned', 'done'] as const

export type LumenWorldMapRouteStatus = (typeof lumenWorldMapRouteStatuses)[number]

/** One end of a route: the id of a country on the map, or a coordinate with an optional spoken name. */
export type LumenWorldMapPlace =
  | string
  | {
      readonly label?: string
      readonly latitude: number
      readonly longitude: number
    }

/** A consumer-supplied route. */
export interface LumenWorldMapRoute {
  readonly from: LumenWorldMapPlace
  /** Defaults to an id made from both places, such as `CO-JP`. */
  readonly id?: string
  /** Names the route instead of its places. The status is still added to the spoken label. */
  readonly label?: string
  /** Defaults to `planned`. */
  readonly status?: LumenWorldMapRouteStatus
  readonly to: LumenWorldMapPlace
}

/**
 * Copy for routes. `route` takes `{from}`, `{to}` and `{status}`. `labeled` takes `{label}` and `{status}`
 * for a route with a label of its own. `coordinates` names a coordinate that has no label and takes
 * `{latitude}` and `{longitude}`. `list` names the list of routes.
 */
export interface LumenWorldMapRouteLabels {
  coordinates: string
  done: string
  labeled: string
  list: string
  planned: string
  route: string
}

export const lumenWorldMapRouteLabels: Readonly<LumenWorldMapRouteLabels> = Object.freeze({
  coordinates: 'latitude {latitude}, longitude {longitude}',
  done: 'done',
  labeled: '{label}, {status}',
  list: 'Routes',
  planned: 'planned',
  route: '{from} to {to}, {status}'
})

/** Fills missing, blank or invalid route copy with the default text. */
export const resolveLumenWorldMapRouteLabels = (overrides?: unknown): LumenWorldMapRouteLabels =>
  resolveLumenMessageOverrides({ ...lumenWorldMapRouteLabels }, overrides)

/** A quadratic Bézier curve in the map's view box. */
export interface LumenWorldMapRouteCurve {
  readonly control: LumenWorldMapPoint
  readonly end: LumenWorldMapPoint
  readonly start: LumenWorldMapPoint
}

export interface LumenResolvedWorldMapRoute extends LumenWorldMapRouteCurve {
  readonly id: string
  /** Spoken label with the status, such as "Colombia to Japan, planned" or "Honeymoon, done". */
  readonly label: string
  /** Length of the curve in view box units. */
  readonly length: number
  /** SVG path data for the same curve. */
  readonly path: string
  readonly status: LumenWorldMapRouteStatus
}

export interface LumenWorldMapRouteOptions {
  /** Country names by id, the same record that `resolveLumenWorldMapCountryLabel` takes. */
  readonly countryLabels?: Readonly<Record<string, string>> | null | undefined
  readonly labels?: Partial<LumenWorldMapRouteLabels> | null | undefined
}

export interface LumenWorldMapRouteNearest {
  /** Distance in view box units; infinite when the point isn't finite. */
  readonly distance: number
  /** Where the nearest point is, from 0 at the start to 1 at the end. */
  readonly progress: number
}

interface RoutePlace {
  readonly key: string
  readonly label: string
  readonly point: LumenWorldMapPoint
}

interface RouteDraft {
  readonly from: RoutePlace
  readonly id: string | undefined
  readonly label: string | undefined
  readonly status: LumenWorldMapRouteStatus
  readonly to: RoutePlace
}

interface RouteContext {
  readonly countries: readonly LumenWorldMapCountryGeometry[]
  readonly countryLabels: Readonly<Record<string, string>> | null | undefined
  readonly labels: LumenWorldMapRouteLabels
}

/** Room for one route to every country, while untrusted input stays bounded. */
const maxRoutes = 300
/** The control point rises by this share of the distance, so the curve itself rises by half of it. */
const routeLift = 0.34
/** Each repeat of a pair moves its control point by this share of the distance, or by `minLaneStep`. */
const laneStep = 0.17
const minLaneStep = 4
const maxLanes = 4
/** Room between a curve and the top edge, so its stroke isn't cut. */
const topMargin = 4
const lengthSteps = 32
const nearestSteps = 16
const nearestRefinements = 20

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Two decimals stay under a tenth of a pixel at the map's largest zoom and keep path data short. */
const round = (value: number): number => Math.round(value * 100) / 100
const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value))
const readText = (value: unknown): string | undefined => (typeof value === 'string' && value.trim()) || undefined

const parseStatus = (value: unknown): LumenWorldMapRouteStatus | undefined => {
  if (value === undefined || value === null) return 'planned'

  return lumenWorldMapRouteStatuses.find(status => status === value)
}

const resolveCountryPlace = (countryId: string, context: RouteContext): RoutePlace | undefined => {
  const country = findLumenWorldMapCountry(context.countries, countryId)

  if (!country) return undefined

  const { height, width } = LUMEN_WORLD_MAP_VIEW_BOX
  const { labelX, labelY } = country
  const isInFrame = labelX >= 0 && labelX <= width && labelY >= 0 && labelY <= height

  if (!isInFrame) return undefined

  return {
    key: country.id,
    label: resolveLumenWorldMapCountryLabel(country, context.countryLabels),
    point: { x: round(labelX), y: round(labelY) }
  }
}

const resolveCoordinatePlace = (
  place: Readonly<Record<string, unknown>>,
  { labels }: RouteContext
): RoutePlace | undefined => {
  const { label, latitude, longitude } = place
  const { max, min } = LUMEN_WORLD_MAP_LATITUDE_BOUNDS

  if (typeof latitude !== 'number' || typeof longitude !== 'number') return undefined

  // NaN fails every comparison, so it is out of the frame too.
  const isInFrame = latitude >= min && latitude <= max && longitude >= -180 && longitude <= 180

  if (!isInFrame) return undefined

  const { x, y } = projectLumenWorldMapCoordinate(longitude, latitude)

  return {
    key: `${round(latitude)},${round(longitude)}`,
    label:
      readText(label) ??
      formatLumenMessageTemplate(labels.coordinates, {
        latitude: Math.round(latitude * 10) / 10,
        longitude: Math.round(longitude * 10) / 10
      }),
    point: { x: round(x), y: round(y) }
  }
}

const resolvePlace = (place: unknown, context: RouteContext): RoutePlace | undefined => {
  if (typeof place === 'string') return resolveCountryPlace(place, context)

  return isRecord(place) ? resolveCoordinatePlace(place, context) : undefined
}

const parseRoute = (route: unknown, context: RouteContext): RouteDraft | undefined => {
  if (!isRecord(route)) return undefined

  const status = parseStatus(route.status)
  const from = status && resolvePlace(route.from, context)
  const to = from && resolvePlace(route.to, context)

  if (!status || !from || !to) return undefined

  if (from.point.x === to.point.x && from.point.y === to.point.y) return undefined

  return { from, id: readText(route.id), label: readText(route.label), status, to }
}

/** Parses the routes that can be drawn. A repeated id drops the later route, as it does for markers. */
const parseRoutes = (routes: readonly unknown[], context: RouteContext, ids: Set<string>): RouteDraft[] => {
  const drafts: RouteDraft[] = []

  for (const route of routes.slice(0, maxRoutes)) {
    const draft = parseRoute(route, context)

    if (!draft || (draft.id && ids.has(draft.id))) continue

    if (draft.id) ids.add(draft.id)

    drafts.push(draft)
  }

  return drafts
}

const createRouteId = ({ from, to }: RouteDraft, ids: Set<string>): string => {
  const base = `${from.key}-${to.key}`
  let id = base

  for (let copy = 2; ids.has(id); copy += 1) id = `${base}-${copy}`

  ids.add(id)

  return id
}

const formatRouteLabel = ({ from, label, status, to }: RouteDraft, labels: LumenWorldMapRouteLabels): string =>
  label
    ? formatLumenMessageTemplate(labels.labeled, { label, status: labels[status] })
    : formatLumenMessageTemplate(labels.route, { from: from.label, status: labels[status], to: to.label })

/** The same key for both directions, so a way back is counted as a repeat of the way there. */
const createPairKey = ({ from, to }: RouteDraft): string => {
  const start = `${from.point.x},${from.point.y}`
  const end = `${to.point.x},${to.point.y}`

  return start < end ? `${start} ${end}` : `${end} ${start}`
}

/**
 * The highest control point whose curve still stays below the top margin. Measured from that margin,
 * a curve from `a` to `b` touches it when its control point is at `-√(a × b)`. The control point may
 * sit above the view box; the curve doesn't.
 */
const highestControl = (startY: number, endY: number): number => {
  const top = Math.min(topMargin, startY, endY)

  return top - Math.sqrt((startY - top) * (endY - top))
}

const shiftToMiddle = (value: number, size: number, shift: number): number =>
  value < size / 2 ? value + shift : value - shift

/**
 * Bends a route toward the top of the map. A repeat of the same pair, in either direction, takes the
 * next lane: its control point moves across the line rather than along it, toward the middle of the
 * map, where there is always room. After `maxLanes` lines, repeats share a lane again.
 */
const createCurve = (start: LumenWorldMapPoint, end: LumenWorldMapPoint, repeat: number): LumenWorldMapRouteCurve => {
  const { height, width } = LUMEN_WORLD_MAP_VIEW_BOX
  const distance = Math.hypot(end.x - start.x, end.y - start.y)
  const shift = (repeat % maxLanes) * Math.max(minLaneStep, distance * laneStep)
  const isFlat = Math.abs(end.x - start.x) >= Math.abs(end.y - start.y)
  const highest = highestControl(start.y, end.y)
  const x = (start.x + end.x) / 2
  const y = Math.max(highest, (start.y + end.y) / 2 - distance * routeLift)
  const controlX = isFlat ? x : clamp(shiftToMiddle(x, width, shift), 0, width)
  const controlY = isFlat ? clamp(shiftToMiddle(y, height, shift), highest, height) : y

  return { control: { x: round(controlX), y: round(controlY) }, end, start }
}

/**
 * A point on a route, from 0 at its start to 1 at its end. Equal steps are close to evenly spaced along
 * the line, not exactly.
 */
export const getLumenWorldMapRoutePoint = (
  { control, end, start }: LumenWorldMapRouteCurve,
  progress: number
): LumenWorldMapPoint => {
  // NaN counts as the start.
  const along = progress > 0 ? Math.min(1, progress) : 0
  const left = 1 - along

  return {
    x: left * left * start.x + 2 * left * along * control.x + along * along * end.x,
    y: left * left * start.y + 2 * left * along * control.y + along * along * end.y
  }
}

const measureCurve = (curve: LumenWorldMapRouteCurve): number => {
  let length = 0
  let previous = curve.start

  for (let step = 1; step <= lengthSteps; step += 1) {
    const point = getLumenWorldMapRoutePoint(curve, step / lengthSteps)

    length += Math.hypot(point.x - previous.x, point.y - previous.y)

    previous = point
  }

  return length
}

/** Halves a range that starts where `slope` is negative and ends where it isn't. */
const findValley = (slope: (progress: number) => number, from: number, to: number): number => {
  let low = from
  let high = to

  for (let step = 0; step < nearestRefinements; step += 1) {
    const middle = (low + high) / 2

    if (slope(middle) < 0) {
      low = middle
    } else {
      high = middle
    }
  }

  return (low + high) / 2
}

/**
 * The place on a route nearest to a point, such as a land dot that gives way to the line. The squared
 * distance has at most two valleys along the curve. Its slope is a cubic, which is cheap to evaluate,
 * so this looks for each valley instead of measuring many points.
 */
export const getLumenWorldMapRouteNearest = (
  { control, end, start }: LumenWorldMapRouteCurve,
  { x, y }: LumenWorldMapPoint
): LumenWorldMapRouteNearest => {
  // From the point, the curve is at a·t² + 2b·t + c.
  const ax = start.x - 2 * control.x + end.x
  const ay = start.y - 2 * control.y + end.y
  const bx = control.x - start.x
  const by = control.y - start.y
  const cx = start.x - x
  const cy = start.y - y
  const cubic = ax * ax + ay * ay
  const square = 3 * (ax * bx + ay * by)
  const linear = 2 * (bx * bx + by * by) + ax * cx + ay * cy
  const constant = bx * cx + by * cy
  const slope = (t: number): number => ((cubic * t + square) * t + linear) * t + constant
  let distance = Number.POSITIVE_INFINITY
  let progress = 0

  const compare = (t: number): void => {
    const next = Math.hypot((ax * t + 2 * bx) * t + cx, (ay * t + 2 * by) * t + cy)

    if (next < distance) {
      distance = next

      progress = t
    }
  }

  compare(0)

  compare(1)

  let before = slope(0)

  for (let step = 1; step <= nearestSteps; step += 1) {
    const after = slope(step / nearestSteps)

    if (before < 0 && after >= 0) compare(findValley(slope, (step - 1) / nearestSteps, step / nearestSteps))

    before = after
  }

  return { distance, progress }
}

/**
 * Validates consumer-supplied routes and resolves them for drawing. Like markers, a route that can't be
 * drawn is dropped instead of throwing: an unknown country, a place outside the map, the same start and
 * end, an unknown status, or a repeated id. Only the first 300 entries are read.
 */
export const resolveLumenWorldMapRoutes = (
  routes: unknown,
  countries: readonly LumenWorldMapCountryGeometry[],
  { countryLabels, labels: labelOverrides }: LumenWorldMapRouteOptions = {}
): LumenResolvedWorldMapRoute[] => {
  if (!Array.isArray(routes)) return []

  const labels = resolveLumenWorldMapRouteLabels(labelOverrides)
  // Ids from the consumer are collected first, so a generated one never takes theirs.
  const ids = new Set<string>()
  const repeats = new Map<string, number>()

  return parseRoutes(routes, { countries, countryLabels, labels }, ids).map(draft => {
    const { from, status, to } = draft
    const pair = createPairKey(draft)
    const repeat = repeats.get(pair) ?? 0

    repeats.set(pair, repeat + 1)

    const curve = createCurve(from.point, to.point, repeat)
    const { control, end, start } = curve

    return {
      ...curve,
      id: draft.id ?? createRouteId(draft, ids),
      label: formatRouteLabel(draft, labels),
      length: round(measureCurve(curve)),
      path: `M${start.x} ${start.y}Q${control.x} ${control.y} ${end.x} ${end.y}`,
      status
    }
  })
}
