/**
 * The DotGlobe model. Routes take the same shape as WorldMap routes, so one list can feed both. It
 * validates them, finds their places, and names them for screen readers, without any DOM code.
 */
import { lumenDotGlobePlaces } from './dot-globe-places.generated.js'
import { formatLumenMessageTemplate, resolveLumenMessageOverrides } from './message-template.js'

export const lumenDotGlobeRouteStatuses = ['planned', 'done'] as const

/** `done` draws a settled line and `planned` a loose one. */
export type LumenDotGlobeRouteStatus = (typeof lumenDotGlobeRouteStatuses)[number]

/** One end of a route: a country by its WorldMap id, or a coordinate with an optional spoken name. */
export type LumenDotGlobePlace =
  | string
  | {
      readonly label?: string
      readonly latitude: number
      readonly longitude: number
    }

export interface LumenDotGlobeRoute {
  readonly from: LumenDotGlobePlace
  /** Defaults to an id made from both places, such as `CO-JP`. */
  readonly id?: string
  /** Names the route instead of its places. The status is still added to the spoken label. */
  readonly label?: string
  /** Defaults to `planned`. */
  readonly status?: LumenDotGlobeRouteStatus
  readonly to: LumenDotGlobePlace
}

/**
 * Copy for the routes. `route` takes `{from}`, `{to}` and `{status}`. `labeled` takes `{label}` and
 * `{status}`, for a route with a label of its own and for the tag on the chosen place. `coordinates`
 * names a coordinate that has no label and takes `{latitude}` and `{longitude}`.
 */
export interface LumenDotGlobeLabels {
  coordinates: string
  done: string
  labeled: string
  list: string
  planned: string
  route: string
}

export const lumenDotGlobeLabels: Readonly<LumenDotGlobeLabels> = Object.freeze({
  coordinates: 'latitude {latitude}, longitude {longitude}',
  done: 'done',
  labeled: '{label}, {status}',
  list: 'Routes',
  planned: 'planned',
  route: '{from} to {to}, {status}'
})

export interface LumenDotGlobeRouteView {
  /** Country or coordinates of the start, as `CO` or `4.6 -74.1`. */
  from: string
  id: string
  /** Spoken label with the status, such as "Colombia to Japan, planned". */
  label: string
  /** Longitude and latitude of both ends, as they travel in the page. */
  points: string
  status: LumenDotGlobeRouteStatus
  /** Text of the tag on the chosen place, such as "Japan, planned". */
  tag: string
  to: string
}

export interface LumenDotGlobeModel {
  labels: LumenDotGlobeLabels
  routes: LumenDotGlobeRouteView[]
}

export interface LumenDotGlobeInput {
  /** Country names by id, for other languages. */
  countryLabels?: Readonly<Record<string, string>> | null | undefined
  labels?: Partial<LumenDotGlobeLabels> | null | undefined
  routes?: unknown
}

/** Room for one route to every country, while untrusted input stays bounded. */
export const lumenDotGlobeRouteLimit = 300

interface GlobePlace {
  key: string
  label: string
  latitude: number
  longitude: number
}

const readText = (value: unknown): string | undefined => (typeof value === 'string' && value.trim()) || undefined

const readCoordinate = (value: unknown, bound: number): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= bound
    ? Math.round(value * 10) / 10
    : undefined

const readPlace = (
  value: unknown,
  labels: LumenDotGlobeLabels,
  countryLabels: LumenDotGlobeInput['countryLabels']
): GlobePlace | undefined => {
  if (typeof value === 'string') {
    const id = value.trim().toUpperCase()
    const place = Object.hasOwn(lumenDotGlobePlaces, id) ? lumenDotGlobePlaces[id] : undefined

    if (!place) return undefined

    const [name, longitude, latitude] = place
    const own = countryLabels && Object.hasOwn(countryLabels, id) ? readText(countryLabels[id]) : undefined

    return { key: id, label: own ?? name, latitude, longitude }
  }

  if (typeof value !== 'object' || value === null) return undefined

  const place = value as { label?: unknown; latitude?: unknown; longitude?: unknown }
  const latitude = readCoordinate(place.latitude, 90)
  const longitude = readCoordinate(place.longitude, 180)

  if (latitude === undefined || longitude === undefined) return undefined

  return {
    key: `${latitude} ${longitude}`,
    label:
      readText(place.label) ??
      formatLumenMessageTemplate(labels.coordinates, { latitude: String(latitude), longitude: String(longitude) }),
    latitude,
    longitude
  }
}

const readRoute = (
  value: unknown,
  labels: LumenDotGlobeLabels,
  countryLabels: LumenDotGlobeInput['countryLabels']
): LumenDotGlobeRouteView | undefined => {
  if (typeof value !== 'object' || value === null) return undefined

  const route = value as Partial<Record<keyof LumenDotGlobeRoute, unknown>>
  const from = readPlace(route.from, labels, countryLabels)
  const to = readPlace(route.to, labels, countryLabels)

  if (!from || !to || from.key === to.key) return undefined

  const status = route.status === 'done' ? 'done' : 'planned'
  const label = readText(route.label)
  const statusLabel = labels[status]

  return {
    from: from.key,
    id: readText(route.id) ?? `${from.key}-${to.key}`,
    label: label
      ? formatLumenMessageTemplate(labels.labeled, { label, status: statusLabel })
      : formatLumenMessageTemplate(labels.route, { from: from.label, status: statusLabel, to: to.label }),
    points: `${from.longitude} ${from.latitude} ${to.longitude} ${to.latitude}`,
    status,
    tag: formatLumenMessageTemplate(labels.labeled, { label: label ?? to.label, status: statusLabel }),
    to: to.key
  }
}

/** Drops routes with an unknown place and repeated ids. A route keeps the first id it claims. */
export const createLumenDotGlobeModel = ({
  countryLabels,
  labels: overrides,
  routes
}: LumenDotGlobeInput): LumenDotGlobeModel => {
  const labels = resolveLumenMessageOverrides({ ...lumenDotGlobeLabels }, overrides)
  const seen = new Set<string>()
  const views: LumenDotGlobeRouteView[] = []

  for (const value of Array.isArray(routes) ? routes.slice(0, lumenDotGlobeRouteLimit) : []) {
    const view = readRoute(value, labels, countryLabels)

    if (!view || seen.has(view.id)) continue

    seen.add(view.id)

    views.push(view)
  }

  return { labels, routes: views }
}
