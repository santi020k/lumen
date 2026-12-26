import { createDotLayer, type DotLayer, type DotScene, markDots } from './dot-engine.js'
import {
  createDotRandom,
  type DotMask,
  type DotShapeDot,
  dotShapeGap,
  dotShapeMotion,
  gatherDotShape,
  layoutDotShape,
  moveDotShapeDot,
  pushDotShape
} from './dot-model.js'
import { mountDotEditor } from './dot-mount.js'
import { normalizeLumenDotCount } from './dot-options.js'

export const maskFrom = (context: CanvasRenderingContext2D, width: number, height: number): DotMask | undefined => {
  try {
    const { data } = context.getImageData(0, 0, width, height)

    return (x, y) => (data[(Math.floor(y) * width + Math.floor(x)) * 4 + 3] ?? 0) > 127
  } catch {
    return undefined
  }
}

export const maskContext = (root: HTMLElement): CanvasRenderingContext2D | null => {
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
export const loadSvg = async (svg: SVGSVGElement): Promise<HTMLImageElement> => {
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

/**
 * Runs a DotShape: real text or an inline SVG drawn as dots. The original stays in the page for
 * assistive technology, search and copying. Changing it sends the same dots to the new shape.
 */
export const bindLumenDotShape = (root: HTMLElement): (() => void) => {
  if (root.hasAttribute('data-composition')) return mountDotEditor(root, true)
  const random = createDotRandom(11)
  let age = 0
  let dots: DotShapeDot[] = []
  let gap = 6
  let requested = ''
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
    requested = source

    try {
      const image = await loadSvg(element)

      if (disposed || requested !== source || element.outerHTML !== source) return

      picture = { image, source }

      layer?.refresh()
    } catch {
      // Without the image, for example under a strict content policy, the SVG itself stays visible.
      if (!disposed && requested === source && element.outerHTML === source) fallBack()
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
      { count: normalizeLumenDotCount(root.dataset.count), gap: dotShapeGap(fontSize) }
    )
    const isNew = drawn.source !== shown

    gap = layout.gap

    shown = drawn.source

    // A resize keeps landed dots in place. A new shape gathers them from where they are now, and so
    // does one that is laid out again in flight, as every shape is when the page's fonts are ready.
    if (isNew || age < dotShapeMotion.flightSeconds + dotShapeMotion.longestDelay) age = 0
    else age = Number.POSITIVE_INFINITY

    dots = gatherDotShape(layout.points, dots, { height, width }, random)

    // A word reads in order. Delay by the letter position, independent of the sampling density.
    const reveal = root.dataset.dotReveal

    if (reveal) {
      for (const dot of dots) {
        const fraction = reveal === 'rise' ? 1 - dot.homeY / height : dot.homeX / width

        dot.delay = fraction * dotShapeMotion.longestDelay
      }
    }

    if (dots.length === 0) fallBack()
  }

  const scene: DotScene = {
    draw: ({ color, elapsed, still }, batch) => {
      if (dots.length > 0) markDots(root, 'live')

      const tone = color('ui-dot-tone')
      const hovering = !still && !Number.isNaN(pointerX)
      const settle = still ? 1 : 1 - Math.exp(-elapsed * dotShapeMotion.pushRate)
      let moving = hovering

      age = still ? Number.POSITIVE_INFINITY : age + elapsed

      radius +=
        (gap * dotShapeMotion.radius - radius) *
        (still || radius === 0 ? 1 : 1 - Math.exp(-elapsed * dotShapeMotion.resizeRate))

      for (const dot of dots) {
        moveDotShapeDot(dot, age)

        const awayX = hovering ? dot.homeX - pointerX : 0
        const awayY = hovering ? dot.homeY - pointerY : 0
        const distance = Math.hypot(awayX, awayY) || 1
        const push = hovering ? pushDotShape(distance) : 0

        dot.pushX += ((awayX / distance) * push - dot.pushX) * settle

        dot.pushY += ((awayY / distance) * push - dot.pushY) * settle

        if (Math.abs(dot.pushX) + Math.abs(dot.pushY) > 0.1) moving = true

        batch.add(tone, dot.opacity, dot.x + dot.pushX, dot.y + dot.pushY, radius)
      }

      // The first frame after a rest has no elapsed time, so a resize needs more frames to reach its size.
      if (Math.abs(gap * dotShapeMotion.radius - radius) > 0.01) moving = true

      return moving || age < dotShapeMotion.flightSeconds + dotShapeMotion.longestDelay ? 'move' : 'rest'
    },
    layout: place
  }

  layer = createDotLayer(root, scene, {
    bleed: 0.12,
    ripple: { area: root, enabled: () => root.hasAttribute('data-interactive') }
  })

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
    attributeFilter: ['data-count', 'data-tone', 'data-dot-reveal', 'd', 'viewBox'],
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
