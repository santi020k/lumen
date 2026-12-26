import { createDotLayer, type DotScene, markDots } from './dot-engine.js'
import { clampDot, createDotRandom, easeDot, peakDot } from './dot-model.js'
import { LUMEN_WORLD_MAP_VIEW_BOX } from './world-map.js'

const countrySelector = '.ui-world-map__country'
const selectedSelector = '.ui-world-map__country--selected'
const arrivalSeconds = 1.1
const longestDelay = 1.25
const rippleSeconds = 1.5
const rippleSpeed = 300

interface MapDot {
  delay: number
  highlighted: boolean
  phase: number
  x: number
  y: number
}

/** Samples the same lattice the dotted SVG pattern draws, so the dots land exactly on it. */
const readMapDots = (root: HTMLElement, step: number): MapDot[] => {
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

/**
 * Adds motion to a dotted WorldMap: its dots gather into the countries the first time the map is
 * on screen, and choosing a country sends one ripple out from it. The SVG stays the real map.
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
  let selected = root.querySelector(selectedSelector)

  const scene: DotScene = {
    draw: ({ color, elapsed, still }, batch) => {
      if (still || (arrived && !ripple)) {
        arrived = true

        ripple = undefined

        markDots(root, 'settled')

        return 'rest'
      }

      // Zoom and pan scale the plot or change its view box, so read both while something is moving.
      const bounds = frame.getBoundingClientRect()
      const plotBounds = plot.getBoundingClientRect()
      const view = plot.viewBox.baseVal
      const scale = plotBounds.width / view.width
      const left = plotBounds.left - view.x * scale - bounds.left - frame.clientLeft
      const top = plotBounds.top - view.y * scale - bounds.top - frame.clientTop
      const highlight = dotFill(root, 'highlight') ?? color('brand')

      if (arrived && ripple) {
        ripple.age += elapsed

        const fade = 1 - ripple.age / rippleSeconds

        for (const dot of dots) {
          const lift = peakDot((Math.hypot(dot.x - ripple.x, dot.y - ripple.y) - ripple.age * rippleSpeed) / 20) * fade

          if (lift > 0.08)
            batch.add(highlight, lift, left + dot.x * scale, top + dot.y * scale, scale * (1.1 + 1.1 * lift))
        }

        if (ripple.age >= rippleSeconds) ripple = undefined

        return ripple ? 'move' : 'rest'
      }

      const land = dotFill(root, 'neutral') ?? color('ink-soft')

      age += elapsed

      markDots(root, 'live')

      for (const dot of dots) {
        const travel = easeDot(clampDot((age - dot.delay) / arrivalSeconds))
        const away = (1 - travel) * 130

        batch.add(
          dot.highlighted ? highlight : land,
          clampDot(travel * 2),
          left + (dot.x + Math.cos(dot.phase) * away) * scale,
          top + (dot.y + Math.sin(dot.phase) * away + away * 0.7) * scale,
          scale * 1.1
        )
      }

      if (age < arrivalSeconds + longestDelay) return 'move'

      arrived = true

      markDots(root, 'settled')

      return 'rest'
    },
    layout: width => {
      // Small maps draw every other row and column while they move; those dots are under half a pixel.
      dots = readMapDots(root, width < 480 ? 8 : 4)
    }
  }

  const layer = createDotLayer(frame, scene)

  if (!layer) return () => undefined

  const observer = new MutationObserver(() => {
    const next = root.querySelector(selectedSelector)

    if (next === selected) return

    selected = next

    if (!arrived || !next) return

    ripple = readRipple(next)

    layer.wake()
  })

  observer.observe(plot, { attributeFilter: ['class'], attributes: true, subtree: true })

  return () => {
    observer.disconnect()

    layer.destroy()

    if (!arrived) delete root.dataset.dots
  }
}
