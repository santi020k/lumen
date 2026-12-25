import { clampDot, createDotLayer, type DotLayer, type DotScene, markDots, peakDot, rampDot } from './dot-engine.js'
import { type LumenDotDensity, normalizeLumenDotDensity } from './dot-options.js'
import { type DotRect, distanceToDotRects, readDotQuietRects } from './dot-regions.js'

const densityGap: Readonly<Record<LumenDotDensity, number>> = { high: 12, low: 22, medium: 16 }
const maxFieldDots = 6000
const rippleSeconds = 2.2
const rippleSpeed = 340

interface FieldDot {
  /** How visible the dot is, from the calm zone and the edges. */
  presence: number
  pushX: number
  pushY: number
  x: number
  y: number
}

/** Places the lattice and fades it out around text, so the words stay readable. */
export const layoutDotField = (
  width: number,
  height: number,
  density: LumenDotDensity,
  quiet: readonly DotRect[]
): { dots: FieldDot[]; gap: number } => {
  const gap = Math.max(densityGap[density], Math.sqrt((width * height) / maxFieldDots))
  const columns = Math.ceil(width / gap)
  const rows = Math.ceil(height / gap)
  const startX = (width - (columns - 1) * gap) / 2
  const startY = (height - (rows - 1) * gap) / 2
  const dots: FieldDot[] = []

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = startX + column * gap
      const y = startY + row * gap
      const edge = clampDot(Math.min(x, width - x, y, height - y) / 48 + 0.3)
      const presence = edge * rampDot(10, 96, distanceToDotRects(quiet, x, y))

      if (presence > 0.04) dots.push({ presence, pushX: 0, pushY: 0, x, y })
    }
  }

  return { dots, gap }
}

interface Ripple {
  age: number
  x: number
  y: number
}

/** Follows a mouse or pen over an area and reports clicks, including ones made from the keyboard. */
const trackPointer = (
  area: HTMLElement,
  origin: HTMLElement,
  onMove: (x: number, y: number) => void,
  onClick: (x: number, y: number) => void
): (() => void) => {
  const abort = new AbortController()
  const { signal } = abort

  const from = (x: number, y: number): [number, number] => {
    const bounds = origin.getBoundingClientRect()

    return [x - bounds.left, y - bounds.top]
  }

  area.addEventListener(
    'pointermove',
    event => {
      if (event.pointerType !== 'touch') onMove(...from(event.clientX, event.clientY))
    },
    { passive: true, signal }
  )

  area.addEventListener(
    'pointerleave',
    () => {
      onMove(Number.NaN, Number.NaN)
    },
    { signal }
  )

  area.addEventListener(
    'click',
    event => {
      if (event.detail > 0 || !(event.target instanceof Element)) {
        onClick(...from(event.clientX, event.clientY))

        return
      }

      const bounds = event.target.getBoundingClientRect()

      onClick(...from(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2))
    },
    { signal }
  )

  return () => {
    abort.abort()
  }
}

/** Runs `onChange` at most five times a second while an area's content changes. */
const watchContent = (area: HTMLElement, skip: HTMLElement, onChange: () => void): (() => void) => {
  let timer: ReturnType<typeof setTimeout> | undefined

  const observer = new MutationObserver(records => {
    if (timer !== undefined || records.every(record => skip.contains(record.target))) return

    timer = setTimeout(() => {
      timer = undefined

      onChange()
    }, 200)
  })

  observer.observe(area, { characterData: true, childList: true, subtree: true })

  return () => {
    observer.disconnect()

    clearTimeout(timer)
  }
}

/** Runs the lattice background of a DotField. */
export const bindLumenDotField = (root: HTMLElement): (() => void) => {
  // A backdrop fills its parent, so the parent's content and pointer are the ones that matter.
  const area = root.hasAttribute('data-backdrop') ? (root.parentElement ?? root) : root
  const layerHost = root.querySelector<HTMLElement>(':scope > .ui-dot-field__dots') ?? root
  const isOn = (name: 'calm' | 'interactive'): boolean => root.dataset[name] !== 'false'
  let ripples: Ripple[] = []
  let field: ReturnType<typeof layoutDotField> = { dots: [], gap: 16 }
  let pointerX = Number.NaN
  let pointerY = Number.NaN

  const scene: DotScene = {
    draw: ({ color, elapsed, still, time }, batch) => {
      markDots(root, 'live')

      const { dots, gap } = field
      const tone = color('ui-dot-tone')
      const quietColor = color('ink-muted')
      const hovering = !still && !Number.isNaN(pointerX)

      for (const ripple of ripples) ripple.age += elapsed

      ripples = still ? [] : ripples.filter(ripple => ripple.age < rippleSeconds)

      const settle = still ? 1 : 1 - Math.exp(-elapsed * 9)
      let moving = hovering || ripples.length > 0

      for (const dot of dots) {
        const wave =
          0.5 +
          0.5 *
            Math.sin(dot.x * 0.011 + time * 0.55 + 1.6 * Math.sin(dot.y * 0.013 - time * 0.4)) *
            Math.cos(dot.y * 0.012 + time * 0.3)
        let lift = wave * wave * 0.85

        for (const ripple of ripples) {
          const distance = Math.hypot(dot.x - ripple.x, dot.y - ripple.y)

          lift += 0.9 * peakDot((distance - ripple.age * rippleSpeed) / 30) * (1 - ripple.age / rippleSeconds)
        }

        const awayX = hovering ? dot.x - pointerX : 0
        const awayY = hovering ? dot.y - pointerY : 0
        const reach = Math.hypot(awayX, awayY) || 1
        const near = hovering ? peakDot(reach / 85) : 0

        dot.pushX += ((awayX / reach) * near * 9 - dot.pushX) * settle

        dot.pushY += ((awayY / reach) * near * 9 - dot.pushY) * settle

        lift += near * 0.7

        if (Math.abs(dot.pushX) + Math.abs(dot.pushY) > 0.2) moving = true

        const lit = lift > 0.3

        batch.add(
          lit ? tone : quietColor,
          lift > 0.62 ? 0.9 : 0.3 + 0.35 * lift,
          dot.x + dot.pushX,
          dot.y + dot.pushY,
          dot.presence * gap * (0.07 + 0.27 * Math.min(1.25, lift))
        )
      }

      return moving ? 'move' : 'drift'
    },
    layout: (width, height) => {
      const quiet = isOn('calm') ? readDotQuietRects(area, layerHost, area === root ? layerHost : root) : []

      field = layoutDotField(width, height, normalizeLumenDotDensity(root.dataset.density), quiet)
    }
  }

  const layer: DotLayer | undefined = createDotLayer(layerHost, scene)

  if (!layer) return () => undefined

  const cleanups = [
    trackPointer(
      area,
      layerHost,
      (x, y) => {
        if (!isOn('interactive')) return

        pointerX = x

        pointerY = y

        layer.wake()
      },
      (x, y) => {
        if (!isOn('interactive')) return

        ripples = [...ripples.slice(-3), { age: 0, x, y }]

        layer.wake()
      }
    ),
    watchContent(area, layerHost, layer.refresh)
  ]

  // Text lines move when web fonts arrive.
  root.ownerDocument.fonts?.ready.then(layer.refresh).catch(() => undefined)

  const options = new MutationObserver(layer.refresh)

  options.observe(root, { attributeFilter: ['data-calm', 'data-density', 'data-tone'], attributes: true })

  return () => {
    for (const cleanup of cleanups) cleanup()

    options.disconnect()

    layer.destroy()

    delete root.dataset.dots
  }
}
