import { createDotLayer, type DotFrame, type DotScene, markDots } from './dot-engine.js'
import { dotGlobeLand } from './dot-globe-land.generated.js'
import { clampDot, createDotRandom, easeDot, followDot, peakDot } from './dot-model.js'

const radian = Math.PI / 180
const fullTurn = Math.PI * 2
const turnRate = 2.6
/** Degrees a second while nobody turns the globe. */
const idleSpeed = 4
const steepest = 70
const rippleSeconds = 1.5
/** Seconds until the last dot of the first arrival has landed. */
const arrivalSeconds = 2.1
/** Dots along a route for each radian it covers. */
const routeDensity = 46

interface GlobePoint {
  x: number
  y: number
  z: number
}

interface LandDot extends GlobePoint {
  country: string
  delay: number
  far: number
  phase: number
}

interface GlobeRoute {
  angle: number
  element: HTMLElement
  from: GlobePoint
  id: string
  isDone: boolean
  /** Fades while another route is chosen. */
  presence: number
  steps: { phase: number; scale: number }[]
  tag: string
  to: GlobePoint
}

interface GlobeModel {
  /** Countries at an end of a done route, and countries only planned ones reach. */
  done: Set<string>
  planned: Set<string>
  routes: GlobeRoute[]
}

const toPoint = (longitude: number, latitude: number): GlobePoint => ({
  x: Math.cos(latitude * radian) * Math.cos(longitude * radian),
  y: Math.cos(latitude * radian) * Math.sin(longitude * radian),
  z: Math.sin(latitude * radian)
})

/** Turns the generated run lengths back into one point for each dot on land. */
const readDotGlobeLand = (): LandDot[] => {
  const random = createDotRandom(11)
  const { north, rows, step } = dotGlobeLand
  const dots: LandDot[] = []

  for (const [row, runs] of rows.entries()) {
    const latitude = north - row * step
    const radius = Math.cos(latitude * radian)
    const z = Math.sin(latitude * radian)
    const columns = Math.max(1, Math.round((360 * radius) / step))
    let column = 0

    for (const run of runs.split(' ')) {
      const digits = run.search(/\d/u)
      const country = run.slice(0, digits)
      const length = Number(run.slice(digits))

      if (country) {
        for (let index = 0; index < length; index += 1) {
          const longitude = (-180 + ((column + index + 0.5) * 360) / columns) * radian
          dots.push({
            x: radius * Math.cos(longitude),
            y: radius * Math.sin(longitude),
            z,
            country,
            delay: random() * 0.7,
            far: 0.2 + random() * 0.7,
            phase: random() * fullTurn
          })
        }
      }

      column += length
    }
  }

  return dots
}

/** A point on the great circle between two places, lifted off the ground in the middle. */
const pointOnDotGlobeRoute = (from: GlobePoint, to: GlobePoint, angle: number, progress: number): GlobePoint => {
  const spread = Math.max(1e-6, Math.sin(angle))
  const start = Math.sin((1 - progress) * angle) / spread
  const end = Math.sin(progress * angle) / spread
  const lift = 1 + 0.18 * Math.sin(Math.PI * progress) * Math.min(1, angle / 1.7)

  return {
    x: (start * from.x + end * to.x) * lift,
    y: (start * from.y + end * to.y) * lift,
    z: (start * from.z + end * to.z) * lift
  }
}

const readRoutes = (root: HTMLElement): GlobeModel => {
  const random = createDotRandom(29)
  const done = new Set<string>()
  const planned = new Set<string>()
  const routes: GlobeRoute[] = []

  for (const item of root.querySelectorAll<HTMLElement>('[data-route]')) {
    const [fromLongitude, fromLatitude, toLongitude, toLatitude] = (item.dataset.points ?? '').split(' ').map(Number)

    if (
      fromLongitude === undefined ||
      fromLatitude === undefined ||
      toLongitude === undefined ||
      toLatitude === undefined ||
      Number.isNaN(fromLongitude + fromLatitude + toLongitude + toLatitude)
    )
      continue

    const from = toPoint(fromLongitude, fromLatitude)
    const to = toPoint(toLongitude, toLatitude)
    const angle = Math.acos(clampDot(from.x * to.x + from.y * to.y + from.z * to.z, -1, 1))
    const isDone = item.dataset.status === 'done'

    // Leaving counts as being there, so the start of every route belongs to the settled countries.
    done.add(item.dataset.from ?? '')

    if (isDone) done.add(item.dataset.to ?? '')
    else planned.add(item.dataset.to ?? '')

    routes.push({
      angle,
      element: item,
      from,
      id: item.dataset.route ?? '',
      isDone,
      presence: 0,
      steps: Array.from({ length: Math.max(3, Math.round(angle * routeDensity)) }, () => ({
        phase: random() * fullTurn,
        scale: random()
      })),
      tag: item.dataset.tag ?? '',
      to
    })
  }

  return { done, planned, routes }
}

/**
 * Runs a DotGlobe: a turning globe whose land is dots. Done routes are settled lines, planned ones
 * flow as loose dots, and choosing a route turns the globe to it. The list of routes stays in the
 * page as text, because a drawing can't be read.
 */
export const bindLumenDotGlobe = (root: HTMLElement): (() => void) => {
  const tag = root.querySelector<HTMLElement>('.ui-dot-globe__tag')
  let land: LandDot[] = []
  let model = readRoutes(root)
  let chosen: GlobeRoute | undefined
  let longitude = -52
  let latitude = 20
  let targetLongitude: number | undefined
  let targetLatitude = 20
  let speed = 0
  let age = 0
  let ripple = rippleSeconds
  let radius = 0
  let centerX = 0
  let centerY = 0
  let drag: { time: number; x: number; y: number } | undefined

  /** Turns the globe so the chosen route's far half faces the viewer. */
  const choose = (): void => {
    const next = model.routes.find(route => route.id === root.dataset.selected)

    if (chosen?.element !== next?.element) {
      chosen?.element.removeAttribute('aria-current')
      next?.element.setAttribute('aria-current', 'true')
    }

    if (tag && tag.textContent !== (next?.tag ?? '')) tag.textContent = next?.tag ?? ''

    if (next?.id === chosen?.id) {
      chosen = next

      return
    }

    chosen = next

    if (!next) {
      targetLongitude = undefined

      return
    }

    const middle = pointOnDotGlobeRoute(next.from, next.to, next.angle, 0.68)
    const facing = Math.atan2(middle.y, middle.x) / radian
    const length = Math.hypot(middle.x, middle.y, middle.z) || 1

    ripple = -0.5

    targetLongitude = longitude + ((((facing - longitude + 540) % 360) + 360) % 360) - 180

    targetLatitude = clampDot(Math.asin(clampDot(middle.z / length, -1, 1)) / radian + 4, -35, 50)
  }

  const turn = (frame: DotFrame): void => {
    const { elapsed, still } = frame

    if (targetLongitude !== undefined) {
      longitude = followDot(longitude, targetLongitude, frame, turnRate)

      latitude = followDot(latitude, targetLatitude, frame, turnRate)
    } else if (!drag && !still) {
      speed *= Math.exp(-elapsed * 2)

      longitude -= (speed + (chosen ? 0 : idleSpeed)) * elapsed

      latitude = clampDot(latitude, -steepest, steepest)
    }
  }

  const scene: DotScene = {
    draw: (frame, batch) => {
      const { color, context, elapsed, still, time, width } = frame

      markDots(root, 'live')

      if (land.length === 0) land = readDotGlobeLand()

      age = still ? Number.POSITIVE_INFINITY : age + elapsed

      ripple = still ? rippleSeconds : Math.min(rippleSeconds, ripple + elapsed)

      turn(frame)

      const sinLongitude = Math.sin(longitude * radian)
      const cosLongitude = Math.cos(longitude * radian)
      const sinLatitude = Math.sin(latitude * radian)
      const cosLatitude = Math.cos(latitude * radian)
      /** Screen position with the depth toward the viewer, in globe radii. */
      const project = ({ x, y, z }: GlobePoint): [x: number, y: number, depth: number] => {
        const forward = x * cosLongitude + y * sinLongitude

        return [
          y * cosLongitude - x * sinLongitude,
          z * cosLatitude - forward * sinLatitude,
          z * sinLatitude + forward * cosLatitude
        ]
      }

      const ink = color('ink')
      const muted = color('ink-muted')
      const tone = color('ui-dot-tone')
      const loose = color(root.dataset.tone === 'accent' ? 'brand' : 'accent')
      const size = radius * dotGlobeLand.step * radian * 0.37
      const target = chosen && project(chosen.to)

      context.fillStyle = ink

      context.globalAlpha = 0.035

      context.beginPath()

      context.arc(centerX, centerY, radius * 1.012, 0, fullTurn)

      context.fill()

      context.globalAlpha = 1

      for (const dot of land) {
        const arrived = still ? 1 : easeDot(clampDot((age - dot.delay) / 1.3))

        if (arrived === 0) continue

        const [x, y, depth] = project(dot)
        const angle = Math.atan2(-y, x) + Math.PI / 2

        // The far side shows through faintly, so a turning globe never looks empty over an ocean.
        if (depth < 0) {
          if (arrived === 1)
            batch.add(
              muted,
              0.13,
              centerX + x * radius,
              centerY - y * radius,
              size * 0.7,
              Math.max(0.12, -depth),
              angle
            )

          continue
        }

        const away = 1 + (1 - arrived) * dot.far
        const lit = clampDot(0.55 + 0.45 * (depth * 0.7 - x * 0.35 + y * 0.45))
        let fill = muted
        let alpha = 0.32 + 0.5 * lit
        let dotRadius = size * (0.62 + 0.5 * lit)

        if (model.done.has(dot.country)) {
          fill = tone

          alpha = 1

          dotRadius = size * 1.24
        } else if (model.planned.has(dot.country)) {
          fill = loose

          alpha = 0.6 + 0.4 * Math.sin(time * 2 + dot.phase)

          dotRadius = size * (0.85 + 0.25 * Math.sin(time * 2.4 + dot.phase))
        }

        if (target && ripple < rippleSeconds) {
          const distance = Math.hypot(x - target[0], y - target[1])
          const lift = peakDot((distance - ripple * 0.75) / 0.07) * (1 - Math.max(0, ripple) / rippleSeconds)

          dotRadius *= 1 + lift * 0.9

          if (lift > 0.3) {
            fill = tone

            alpha = 1
          }
        }

        batch.add(
          fill,
          alpha * arrived,
          centerX + x * radius * away,
          centerY - y * radius * away,
          dotRadius,
          Math.max(0.14, depth),
          angle
        )
      }

      const grown = still ? 1 : easeDot(clampDot((age - 1.5) / 1.2))

      for (const route of model.routes) {
        const isChosen = route === chosen

        route.presence = followDot(route.presence, chosen === undefined || isChosen ? 1 : 0.25, frame, 5)

        for (const [index, step] of route.steps.entries()) {
          if (!route.isDone && index % 2 === 1) continue

          const start = (index + 0.5) / route.steps.length
          const progress = route.isDone || still ? start : (start + time * 0.045) % 1

          if (progress > grown) continue

          const [x, y, depth] = project(pointOnDotGlobeRoute(route.from, route.to, route.angle, progress))

          if (depth < 0 && Math.hypot(x, y) < 1) continue

          const drift = route.isDone ? 0 : step.scale * 3.5
          const pulse = still || !route.isDone ? 0 : peakDot((((time * 0.3 + route.angle) % 1.6) - progress) * 8) * 0.55
          const alpha = (depth < 0 ? 0.4 : 1) * (route.isDone ? 0.9 : 0.55 + 0.45 * step.scale)

          batch.add(
            route.isDone ? tone : loose,
            route.presence * alpha,
            centerX + x * radius + Math.cos(time * 2 + step.phase) * drift,
            centerY - y * radius + Math.sin(time * 1.7 + step.phase) * drift,
            size * (0.6 + pulse + (route.isDone ? 0 : 0.15)) * (isChosen ? 1.35 : 1)
          )
        }

        // Small countries can fall between the dots, so both ends always show.
        for (const [end, fill] of [
          [route.from, ink],
          [route.to, route.isDone ? tone : loose]
        ] as const) {
          const [x, y, depth] = project(end)

          if (depth > 0) batch.add(fill, grown, centerX + x * radius, centerY - y * radius, size * 1.7)
        }
      }

      if (tag) {
        const isShown = target !== undefined && target[2] > 0.05

        tag.hidden = !isShown

        if (isShown) {
          const half = tag.offsetWidth / 2
          const x = clampDot(centerX + target[0] * radius, half, Math.max(half, width - half))

          tag.style.transform = `translate(${x}px, ${centerY - target[1] * radius - 16}px) translate(-50%, -100%)`
        }
      }

      const isTurning = drag !== undefined || Math.abs(speed) > 1 || (targetLongitude ?? longitude) !== longitude

      return isTurning || age < arrivalSeconds + 1 || ripple < rippleSeconds ? 'move' : 'drift'
    },
    layout: (width, height) => {
      radius = Math.min(width, height) * 0.425

      centerX = width / 2

      centerY = height / 2

      choose()
    }
  }

  const layer = createDotLayer(root, scene)

  if (!layer) return () => undefined

  const abort = new AbortController()
  const { signal } = abort
  const isInteractive = (): boolean => root.hasAttribute('data-interactive')
  // Without this script there is nothing to turn, so only the script adds the tab stop.
  const ownsTabStop = isInteractive() && !root.hasAttribute('tabindex')

  if (ownsTabStop) root.tabIndex = 0

  const release = (event: PointerEvent): void => {
    // A pointer that stopped before it let go leaves the globe where it is.
    if (drag && event.timeStamp - drag.time > 90) speed = 0

    drag = undefined

    layer.wake()
  }

  root.addEventListener(
    'pointerdown',
    event => {
      if (event.button !== 0 || !isInteractive()) return

      root.setPointerCapture(event.pointerId)

      targetLongitude = undefined

      speed = 0

      drag = { time: event.timeStamp, x: event.clientX, y: event.clientY }

      layer.wake()
    },
    { signal }
  )

  root.addEventListener(
    'pointermove',
    event => {
      if (!drag) return

      const scale = 57 / Math.max(1, radius)
      const across = (event.clientX - drag.x) * scale
      const seconds = Math.max(8, event.timeStamp - drag.time) / 1000

      longitude -= across

      latitude = clampDot(latitude + (event.clientY - drag.y) * scale, -steepest, steepest)

      speed = clampDot(across / seconds, -260, 260)

      drag = { time: event.timeStamp, x: event.clientX, y: event.clientY }

      layer.wake()
    },
    { passive: true, signal }
  )

  root.addEventListener('pointerup', release, { signal })

  root.addEventListener('pointercancel', release, { signal })

  root.addEventListener(
    'keydown',
    event => {
      const steps: Readonly<Record<string, readonly [number, number]>> = {
        ArrowDown: [0, -12],
        ArrowLeft: [-18, 0],
        ArrowRight: [18, 0],
        ArrowUp: [0, 12]
      }
      const step = Object.hasOwn(steps, event.key) ? steps[event.key] : undefined

      if (!step || event.target !== root || !isInteractive()) return
      if (event.altKey || event.ctrlKey || event.metaKey) return

      event.preventDefault()

      const isTurning = targetLongitude !== undefined

      targetLongitude = (targetLongitude ?? longitude) + step[0]

      targetLatitude = clampDot((isTurning ? targetLatitude : latitude) + step[1], -steepest, steepest)

      layer.wake()
    },
    { signal }
  )

  const observer = new MutationObserver(records => {
    if (records.some(record => record.target !== root && record.target !== tag)) {
      const previous = new Map(model.routes.map(route => [route.id, route.presence]))

      model = readRoutes(root)

      for (const route of model.routes) route.presence = previous.get(route.id) ?? 0
    }

    choose()

    layer.wake()
  })

  const list = root.querySelector('.ui-dot-globe__routes')

  observer.observe(root, { attributeFilter: ['data-selected', 'data-tone'], attributes: true })

  if (list)
    observer.observe(list, {
      attributeFilter: ['data-from', 'data-points', 'data-route', 'data-status', 'data-tag', 'data-to'],
      attributes: true,
      childList: true,
      subtree: true
    })

  return () => {
    abort.abort()

    observer.disconnect()

    layer.destroy()

    if (ownsTabStop) root.removeAttribute('tabindex')
    chosen?.element.removeAttribute('aria-current')
    if (tag) tag.hidden = true

    delete root.dataset.dots
  }
}
