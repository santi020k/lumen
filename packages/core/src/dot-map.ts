import { createDotLayer, type DotBatch, type DotFrame, type DotPace, type DotScene, markDots } from './dot-engine.js'
import { clampDot, createDotRandom, easeDot, peakDot } from './dot-model.js'
import {
  countDotRoute,
  type DotPath,
  type DotRouteMoment,
  type DotRoutePlacement,
  dotRouteMotion,
  followDotPath,
  measureDotPath,
  placeDotRouteDot
} from './dot-route-model.js'
import { LUMEN_WORLD_MAP_VIEW_BOX } from './world-map.js'
import { getLumenWorldMapRoutePoint } from './world-map-routes.js'

const countrySelector = '.ui-world-map__country'
const selectedSelector = '.ui-world-map__country--selected'
const arrivalSeconds = 1.1
const longestDelay = 1.25
const rippleSeconds = 1.5
const rippleSpeed = 300
const routeSelector = '.ui-world-map__route'
const routeRoomSelector = '.ui-world-map__route-room'
/** Width of the mask under a route in world-map.css. */
const routeRoom = 9
const routeSteps = 32
/** Seconds between two routes that start to draw together, up to the longest wait. */
const routeStagger = 0.12
const longestRouteWait = 0.9

interface MapDot {
  delay: number
  highlighted: boolean
  phase: number
  x: number
  y: number
}

/** Samples the same lattice the dotted SVG pattern draws, so the dots land exactly on it. */
const readMapDots = (root: HTMLElement, step: number, scale: number): MapDot[] => {
  const { height, width } = LUMEN_WORLD_MAP_VIEW_BOX
  const canvas = root.ownerDocument.createElement('canvas')

  canvas.width = width

  canvas.height = height

  const context = canvas.getContext('2d', { willReadFrequently: true })

  if (!context) return []

  for (const path of root.querySelectorAll(countrySelector)) {
    context.fillStyle = path.classList.contains('ui-world-map__country--highlighted') ? '#f00' : '#00f'

    context.fill(new Path2D(path.getAttribute('d') ?? ''), 'evenodd')
  }

  // The land gives way to the routes, as it does in the SVG. Their room is measured on the screen.
  context.globalCompositeOperation = 'destination-out'

  context.lineCap = 'round'

  context.lineWidth = routeRoom / (scale || 1)

  for (const path of root.querySelectorAll(routeRoomSelector)) context.stroke(new Path2D(path.getAttribute('d') ?? ''))

  const { data } = context.getImageData(0, 0, width, height)
  const random = createDotRandom(19)
  const dots: MapDot[] = []

  for (let y = 2; y < height; y += step) {
    for (let x = 2; x < width; x += step) {
      const offset = (y * width + x) * 4

      if ((data[offset + 3] ?? 0) < 128) continue

      dots.push({
        delay: (x / width) * 0.9 + random() * 0.35,
        highlighted: (data[offset] ?? 0) > 127,
        phase: random() * Math.PI * 2,
        x,
        y
      })
    }
  }

  return dots
}

/** The lines the land gives way to, to tell when a page changed them. */
const readRouteRoom = (root: HTMLElement): string =>
  Array.from(root.querySelectorAll(routeRoomSelector), path => path.getAttribute('d') ?? '').join('|')

/** The map's own dot colors, including the ones a page set through custom properties. */
const dotFill = (root: HTMLElement, kind: 'highlight' | 'neutral'): string | undefined => {
  const dot = root.querySelector(`.ui-world-map__dot--${kind}`)

  return dot ? root.ownerDocument.defaultView?.getComputedStyle(dot).fill || undefined : undefined
}

interface MapRipple {
  age: number
  x: number
  y: number
}

const readRipple = (country: Element): MapRipple | undefined => {
  if (typeof SVGGraphicsElement !== 'function' || !(country instanceof SVGGraphicsElement)) return undefined

  const { labelX, labelY } = country.dataset

  if (labelX && labelY) return { age: 0, x: Number(labelX), y: Number(labelY) }

  const { height, width, x, y } = country.getBBox()

  return { age: 0, x: x + width / 2, y: y + height / 2 }
}

/** Where the plot is in the frame, and how many pixels one view box unit takes. */
interface MapView {
  left: number
  scale: number
  top: number
}

interface MapRoute {
  color: string | undefined
  drawn: number
  element: Element
  isDone: boolean
  path: DotPath
  settled: number
  wait: number
}

/** Reads the curve from the path data that `resolveLumenWorldMapRoutes` writes. */
const readRoutePath = (element: Element): DotPath | undefined => {
  const numbers = (element.getAttribute('d') ?? '').match(/-?\d+(?:\.\d+)?/gu)?.map(Number) ?? []
  const [startX, startY, controlX, controlY, endX, endY] = numbers

  if (
    startX === undefined ||
    startY === undefined ||
    controlX === undefined ||
    controlY === undefined ||
    endX === undefined ||
    endY === undefined
  )
    return undefined

  const curve = {
    control: { x: controlX, y: controlY },
    end: { x: endX, y: endY },
    start: { x: startX, y: startY }
  }

  return measureDotPath(
    Array.from({ length: routeSteps + 1 }, (_, step) => getLumenWorldMapRoutePoint(curve, step / routeSteps))
  )
}

const isRouteDone = (element: Element): boolean => element.getAttribute('data-status') === 'done'

/** Hides the SVG line while the canvas draws the same route. */
const markRoute = (element: Element, isMoving: boolean): void => {
  if (element.hasAttribute('data-dots') !== isMoving) element.toggleAttribute('data-dots', isMoving)
}

/** Some adapters draw every line again when one changes, so the id tells which route a line is. */
const routeKey = (element: Element): Element | string => element.getAttribute('data-ui-world-map-route') ?? element

/** The routes on the map. One that was already there keeps its place in the motion. */
const readRoutes = (root: HTMLElement, previous: readonly MapRoute[], arrived: boolean): MapRoute[] => {
  const known = new Map(previous.map(route => [routeKey(route.element), route]))
  const routes: MapRoute[] = []
  let fresh = 0

  for (const element of root.querySelectorAll(routeSelector)) {
    const path = readRoutePath(element)

    if (!path || path.length === 0) continue

    const isDone = isRouteDone(element)
    const current = known.get(routeKey(element))

    if (current) {
      routes.push({ ...current, color: undefined, element, isDone, path })
    } else {
      const wait = Math.min(longestRouteWait, fresh * routeStagger)

      routes.push({ color: undefined, drawn: arrived ? 1 : 0, element, isDone, path, settled: isDone ? 1 : 0, wait })

      fresh += 1
    }
  }

  return routes
}

/**
 * Adds motion to a dotted WorldMap: its dots gather into the countries the first time the map is
 * on screen, and choosing a country sends one ripple out from it. The dots of a planned route drift
 * along it. When the route is done they settle into the line, and a ripple leaves its end. The SVG
 * stays the real map, and a map without planned routes stops drawing once everything has settled.
 */
export const bindLumenWorldMapDots = (root: HTMLElement): (() => void) => {
  const frame = root.querySelector<HTMLElement>('.ui-world-map__frame')
  const plot = root.querySelector<SVGSVGElement>('.ui-world-map__plot')

  if (!frame || !plot || root.dataset.variant !== 'dotted') return () => undefined

  let age = 0
  // A map that already arrived, such as one an element renders again, doesn't start over.
  let arrived = root.dataset.dots === 'settled'
  let dots: MapDot[] = []
  let ripple: MapRipple | undefined
  let room = ''
  let routeColors: DotFrame['color'] | undefined
  let routes = readRoutes(root, [], arrived)
  let selected = root.querySelector(selectedSelector)
  let step = 4
  let view: MapView = { left: 0, scale: 0, top: 0 }

  // Zoom and pan scale the plot or change its view box, so read both while something is moving.
  const readView = (): MapView => {
    const bounds = frame.getBoundingClientRect()
    const plotBounds = plot.getBoundingClientRect()
    const box = plot.viewBox.baseVal
    const scale = plotBounds.width / box.width

    return {
      left: plotBounds.left - box.x * scale - bounds.left - frame.clientLeft,
      scale,
      top: plotBounds.top - box.y * scale - bounds.top - frame.clientTop
    }
  }

  /** Puts every route in the state it would reach, with nothing left to draw but planned dots. */
  const finishRoutes = (still: boolean): void => {
    for (const route of routes) {
      route.drawn = 1

      route.settled = route.isDone ? 1 : 0

      markRoute(route.element, !still && !route.isDone)
    }
  }

  const drawLand = ({ color, elapsed }: DotFrame, batch: DotBatch): void => {
    const highlight = dotFill(root, 'highlight') ?? color('brand')
    const land = dotFill(root, 'neutral') ?? color('ink-soft')

    age += elapsed

    markDots(root, 'live')

    for (const dot of dots) {
      const travel = easeDot(clampDot((age - dot.delay) / arrivalSeconds))
      const away = (1 - travel) * 130

      batch.add(
        dot.highlighted ? highlight : land,
        clampDot(travel * 2),
        view.left + (dot.x + Math.cos(dot.phase) * away) * view.scale,
        view.top + (dot.y + Math.sin(dot.phase) * away + away * 0.7) * view.scale,
        view.scale * 1.1
      )
    }

    if (age < arrivalSeconds + longestDelay) return

    arrived = true

    markDots(root, 'settled')
  }

  const readLand = (): void => {
    dots = readMapDots(root, step, readView().scale)

    room = readRouteRoom(root)
  }

  const drawRipple = ({ color, elapsed }: DotFrame, batch: DotBatch, wave: MapRipple): void => {
    // Routes can change after the land arrived, and only a ripple draws the land again.
    if (wave.age === 0 && room !== readRouteRoom(root)) readLand()

    const highlight = dotFill(root, 'highlight') ?? color('brand')

    wave.age += elapsed

    const fade = 1 - wave.age / rippleSeconds

    for (const dot of dots) {
      const lift = peakDot((Math.hypot(dot.x - wave.x, dot.y - wave.y) - wave.age * rippleSpeed) / 20) * fade

      if (lift > 0.08)
        batch.add(
          highlight,
          lift,
          view.left + dot.x * view.scale,
          view.top + dot.y * view.scale,
          view.scale * (1.1 + 1.1 * lift)
        )
    }

    if (wave.age >= rippleSeconds) ripple = undefined
  }

  /** Moves a route on and reports whether it is still changing. */
  const advanceRoute = (route: MapRoute, elapsed: number): boolean => {
    const target = route.isDone ? 1 : 0

    if (route.wait > 0) route.wait -= elapsed
    else if (route.drawn < 1) route.drawn = Math.min(1, route.drawn + elapsed / dotRouteMotion.drawSeconds)
    else if (route.settled !== target) {
      const step = elapsed / dotRouteMotion.settleSeconds

      route.settled = clampDot(route.settled + (target > route.settled ? step : -step))

      const end = route.path.points.at(-1)

      if (route.settled === 1 && end) ripple = { age: 0, x: end.x, y: end.y }
    }

    return route.drawn < 1 || route.settled !== target
  }

  const placed: DotRoutePlacement = { alpha: 0, along: 0, radius: 0, side: 0 }

  const drawRoute = (route: MapRoute, { color, height, time, width }: DotFrame, batch: DotBatch): void => {
    const length = route.path.length * view.scale
    const { gap } = dotRouteMotion
    const moment: DotRouteMoment = { drawn: easeDot(route.drawn), gap, length, settled: easeDot(route.settled), time }
    const tone = route.color ?? color(route.isDone ? 'brand' : 'accent')

    for (let index = 0; index < countDotRoute(length, gap); index += 1) {
      placeDotRouteDot(index, moment, placed)

      if (placed.alpha === 0) continue

      const point = followDotPath(route.path, placed.along / view.scale, placed.side / view.scale)
      const x = view.left + point.x * view.scale
      const y = view.top + point.y * view.scale

      if (x > -gap && x < width + gap && y > -gap && y < height + gap)
        batch.add(tone, placed.alpha, x, y, placed.radius)
    }
  }

  /** Draws the routes the SVG doesn't show yet or that move, and reports how fast they need frames. */
  const drawRoutes = (state: DotFrame, batch: DotBatch): DotPace => {
    let pace: DotPace = 'rest'

    if (routeColors !== state.color) {
      routeColors = state.color

      for (const route of routes) route.color = undefined
    }

    for (const route of routes) {
      const isChanging = advanceRoute(route, state.elapsed)
      const isMoving = isChanging || !route.isDone

      markRoute(route.element, isMoving)

      if (!isMoving) continue

      route.color ??= root.ownerDocument.defaultView?.getComputedStyle(route.element).stroke || undefined

      drawRoute(route, state, batch)

      if (isChanging) pace = 'move'
      else if (pace === 'rest') pace = 'drift'
    }

    return pace
  }

  const scene: DotScene = {
    draw: (state, batch) => {
      if (state.still) {
        arrived = true

        ripple = undefined

        finishRoutes(true)

        markDots(root, 'settled')

        return 'rest'
      }

      const isIdle =
        arrived && !ripple && routes.every(route => route.isDone && route.settled === 1 && route.drawn === 1)

      if (isIdle) {
        finishRoutes(false)

        markDots(root, 'settled')

        return 'rest'
      }

      const previous = view

      view = readView()

      if (!arrived) {
        // A route waits for the land it crosses.
        for (const route of routes) markRoute(route.element, true)

        drawLand(state, batch)

        return 'move'
      }

      const pace = drawRoutes(state, batch)

      if (ripple) drawRipple(state, batch, ripple)

      // While the map pans or zooms, the dots keep up with it instead of drifting at half the rate.
      const isPanning = previous.left !== view.left || previous.top !== view.top || previous.scale !== view.scale

      return ripple || isPanning ? 'move' : pace
    },
    layout: width => {
      // Small maps draw every other row and column while they move; those dots are under half a pixel.
      step = width < 480 ? 8 : 4

      readLand()
    },
    leave: () => {
      if (!arrived) return

      ripple = undefined

      finishRoutes(false)
    }
  }

  const layer = createDotLayer(frame, scene)

  if (!layer) return () => undefined

  const observer = new MutationObserver(() => {
    const next = root.querySelector(selectedSelector)

    if (next !== selected) {
      selected = next

      if (arrived && next) ripple = readRipple(next)
    }

    routes = readRoutes(root, routes, false)

    layer.wake()
  })

  observer.observe(plot, {
    attributeFilter: ['class', 'd', 'data-status'],
    attributes: true,
    childList: true,
    subtree: true
  })

  return () => {
    observer.disconnect()

    layer.destroy()

    for (const route of routes) markRoute(route.element, false)

    if (!arrived) delete root.dataset.dots
  }
}
