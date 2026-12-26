import {
  clampDot,
  createDotLayer,
  createDotRandom,
  type DotLayer,
  type DotScene,
  easeDot,
  markDots
} from './dot-engine.js'
import { normalizeLumenDotCount } from './dot-options.js'

const maxShapeDots = 5000
/** Seconds until the last dot of a change has landed. */
const flightSeconds = 0.95
const longestDelay = 0.8
/** Seconds an arriving dot takes to appear, so the first frame isn't a full box of loose dots. */
const appearSeconds = 0.35
const pushReach = 96

export interface DotPoint {
  x: number
  y: number
}

/** Whether a point is inside the shape. */
export type DotMask = (x: number, y: number) => boolean

const hexPoints = (mask: DotMask, width: number, height: number, gap: number, limit: number): DotPoint[] => {
  const points: DotPoint[] = []
  const rowGap = gap * 0.866

  for (let row = 0; row * rowGap < height && points.length <= limit; row += 1) {
    const y = row * rowGap + gap / 2

    for (let x = row % 2 === 0 ? gap / 2 : gap; x < width; x += gap) if (mask(x, y)) points.push({ x, y })
  }

  return points
}

/**
 * Fills a shape with a hexagonal lattice. With `count` the lattice tightens until the shape holds
 * exactly that many dots; a shape too small for them gets as many as fit.
 */
export const layoutDotShape = (
  mask: DotMask,
  size: { height: number; width: number },
  options: { count?: number | undefined; gap: number }
): { gap: number; points: DotPoint[] } => {
  const { height, width } = size
  const { count } = options

  if (count === undefined) {
    let { gap } = options
    let points = hexPoints(mask, width, height, gap, maxShapeDots)

    while (points.length > maxShapeDots) {
      gap *= 1.2

      points = hexPoints(mask, width, height, gap, maxShapeDots)
    }

    return { gap, points }
  }

  let low = 1.5
  let high = Math.max(low, Math.sqrt((width * height) / count) * 2)
  let gap = low
  let points: DotPoint[] = []

  for (let step = 0; step < 14; step += 1) {
    const middle = (low + high) / 2
    const found = hexPoints(mask, width, height, middle, maxShapeDots * 4)

    if (found.length >= count) {
      points = found

      gap = middle

      low = middle
    } else high = middle
  }

  if (points.length === 0) points = hexPoints(mask, width, height, gap, maxShapeDots)

  // Remove the few extra dots evenly instead of from one side.
  const extra = points.length - count

  if (extra > 0) {
    const every = points.length / extra

    points = points.filter((_, index) => Math.floor((index + 1) / every) === Math.floor(index / every))

    points.length = Math.min(points.length, count)
  }

  return { gap, points }
}

const maskFrom = (context: CanvasRenderingContext2D, width: number, height: number): DotMask | undefined => {
  try {
    const { data } = context.getImageData(0, 0, width, height)

    return (x, y) => (data[(Math.floor(y) * width + Math.floor(x)) * 4 + 3] ?? 0) > 127
  } catch {
    return undefined
  }
}

const maskContext = (root: HTMLElement): CanvasRenderingContext2D | null => {
  const canvas = root.ownerDocument.createElement('canvas')

  canvas.width = Math.max(1, root.clientWidth)

  canvas.height = Math.max(1, root.clientHeight)

  return canvas.getContext('2d', { willReadFrequently: true })
}

/** Draws the real text in place with its own font, so the dots land exactly where the letters are. */
const drawText = (context: CanvasRenderingContext2D, root: HTMLElement, text: HTMLElement): void => {
  const style = root.ownerDocument.defaultView?.getComputedStyle(text)

  if (!style) return

  const origin = root.getBoundingClientRect()
  const box = text.getBoundingClientRect()

  context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`

  if ('letterSpacing' in context) context.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing

  context.textAlign = 'center'

  const label = text.textContent.trim()
  const metrics = context.measureText(label)
  const middle = box.top - origin.top + box.height / 2

  context.fillText(
    label,
    box.left - origin.left + box.width / 2,
    middle + (metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2
  )
}

/** Turns an inline SVG into an image, since canvas can't draw elements. */
const loadSvg = async (svg: SVGSVGElement): Promise<HTMLImageElement> => {
  const { height, width } = svg.getBoundingClientRect()
  const copy = svg.cloneNode(true) as SVGSVGElement

  copy.setAttribute('height', String(height))

  copy.setAttribute('width', String(width))

  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')

  const image = new Image(width, height)

  image.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`

  await image.decode()

  return image
}

interface ShapeDot {
  bend: number
  delay: number
  fromX: number
  fromY: number
  homeX: number
  homeY: number
  opacity: number
  pushX: number
  pushY: number
  x: number
  y: number
}

/**
 * Runs a DotShape: real text or an inline SVG drawn as dots. The original stays in the page for
 * assistive technology, search and copying. Changing it sends the same dots to the new shape.
 */
export const bindLumenDotShape = (root: HTMLElement): (() => void) => {
  const random = createDotRandom(11)
  let age = 0
  let dots: ShapeDot[] = []
  let gap = 6
  let picture: { image: HTMLImageElement; source: string } | undefined
  let pointerX = Number.NaN
  let pointerY = Number.NaN
  let radius = 0
  let shown = ''
  let disposed = false
  let layer: DotLayer | undefined

  const text = (): HTMLElement | null => root.querySelector<HTMLElement>(':scope > .ui-dot-shape__text')
  const svg = (): SVGSVGElement | null => root.querySelector<SVGSVGElement>(':scope > svg')

  const fallBack = (): void => {
    dots = []

    delete root.dataset.dots
  }

  const requestPicture = async (element: SVGSVGElement, source: string): Promise<void> => {
    try {
      const image = await loadSvg(element)

      if (disposed) return

      picture = { image, source }

      layer?.refresh()
    } catch {
      // Without the image, for example under a strict content policy, the SVG itself stays visible.
      fallBack()
    }
  }

  const readMask = (): { mask: DotMask | undefined; source: string } | undefined => {
    const label = text()
    const drawing = svg()
    const context = maskContext(root)

    if (!context) return undefined

    if (label) drawText(context, root, label)
    else if (drawing) {
      const source = drawing.outerHTML

      if (picture?.source !== source) {
        void requestPicture(drawing, source)

        return undefined
      }

      const origin = root.getBoundingClientRect()
      const box = drawing.getBoundingClientRect()

      context.drawImage(picture.image, box.left - origin.left, box.top - origin.top, box.width, box.height)
    } else return undefined

    const source = label ? label.textContent.trim() : (picture?.source ?? '')

    return { mask: maskFrom(context, context.canvas.width, context.canvas.height), source }
  }

  const place = (width: number, height: number): void => {
    const drawn = readMask()

    if (!drawn?.mask) return

    const fontSize = Number.parseFloat(root.ownerDocument.defaultView?.getComputedStyle(root).fontSize ?? '') || 64
    const layout = layoutDotShape(
      drawn.mask,
      { height, width },
      { count: normalizeLumenDotCount(root.dataset.count), gap: clampDot(fontSize / 22, 3.2, 14) }
    )
    const previous = dots
    const isNew = drawn.source !== shown
    const points = [...layout.points].sort((first, second) => first.x - second.x)

    gap = layout.gap

    shown = drawn.source

    // A resize keeps landed dots in place. A new shape gathers them from where they are now, and so
    // does one that is laid out again in flight, as every shape is when the page's fonts are ready.
    if (isNew || age < flightSeconds + longestDelay) age = 0
    else age = Number.POSITIVE_INFINITY

    dots = points.map((point, index) => {
      const origin = previous[Math.floor((index * previous.length) / points.length)]
      const fromX = origin?.x ?? width * random()
      const fromY = origin?.y ?? height * (random() * 1.6 - 0.3)

      return {
        bend: (random() - 0.5) * height * 0.7,
        delay: random() * 0.45 + (index / points.length) * 0.35,
        fromX,
        fromY,
        homeX: point.x,
        homeY: point.y,
        opacity: origin?.opacity ?? 0,
        pushX: 0,
        pushY: 0,
        x: fromX,
        y: fromY
      }
    })
  }

  const scene: DotScene = {
    draw: ({ color, elapsed, still }, batch) => {
      if (dots.length > 0) markDots(root, 'live')

      const tone = color('ui-dot-tone')
      const hovering = !still && !Number.isNaN(pointerX)
      const settle = still ? 1 : 1 - Math.exp(-elapsed * 10)
      let moving = hovering

      age = still ? Number.POSITIVE_INFINITY : age + elapsed

      radius += (gap * 0.38 - radius) * (still || radius === 0 ? 1 : 1 - Math.exp(-elapsed * 5))

      for (const dot of dots) {
        const travel = easeDot(clampDot((age - dot.delay) / flightSeconds))

        dot.x = dot.fromX + (dot.homeX - dot.fromX) * travel

        dot.y = dot.fromY + (dot.homeY - dot.fromY) * travel + Math.sin(travel * Math.PI) * dot.bend

        const awayX = hovering ? dot.homeX - pointerX : 0
        const awayY = hovering ? dot.homeY - pointerY : 0
        const distance = Math.hypot(awayX, awayY) || 1
        const push = hovering && distance < pushReach ? (1 - distance / pushReach) ** 2 * 40 : 0

        dot.pushX += ((awayX / distance) * push - dot.pushX) * settle

        dot.pushY += ((awayY / distance) * push - dot.pushY) * settle

        if (Math.abs(dot.pushX) + Math.abs(dot.pushY) > 0.1) moving = true

        // A dot appears as it sets off, and then stays: another layout never hides it again.
        dot.opacity = Math.max(dot.opacity, clampDot((age - dot.delay) / appearSeconds))

        batch.add(tone, dot.opacity, dot.x + dot.pushX, dot.y + dot.pushY, radius)
      }

      return moving || age < flightSeconds + longestDelay ? 'move' : 'rest'
    },
    layout: place
  }

  layer = createDotLayer(root, scene, { bleed: 0.12 })

  if (!layer) return () => undefined

  const activeLayer = layer
  const abort = new AbortController()

  root.addEventListener(
    'pointermove',
    event => {
      if (event.pointerType === 'touch' || !root.hasAttribute('data-interactive')) return

      const bounds = root.getBoundingClientRect()

      pointerX = event.clientX - bounds.left

      pointerY = event.clientY - bounds.top

      activeLayer.wake()
    },
    { passive: true, signal: abort.signal }
  )

  root.addEventListener(
    'pointerleave',
    () => {
      pointerX = Number.NaN

      pointerY = Number.NaN

      activeLayer.wake()
    },
    { signal: abort.signal }
  )

  const observer = new MutationObserver(records => {
    if (records.some(record => !(record.target instanceof HTMLCanvasElement))) activeLayer.refresh()
  })

  observer.observe(root, {
    attributeFilter: ['data-count', 'data-tone', 'd', 'viewBox'],
    attributes: true,
    characterData: true,
    childList: true,
    subtree: true
  })

  // The first letters may be drawn before their web font arrives.
  root.ownerDocument.fonts?.ready.then(activeLayer.refresh).catch(() => undefined)

  return () => {
    disposed = true

    abort.abort()

    observer.disconnect()

    activeLayer.destroy()

    fallBack()
  }
}
