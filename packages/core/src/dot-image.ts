import { createDotLayer, type DotFrame, type DotScene, markDots } from './dot-engine.js'
import { normalizeLumenDotImageVariant } from './dot-image-options.js'
import { clampDot, createDotRandom, followDot, rampDot } from './dot-model.js'

/** The arrival sweeps the picture from its upper right; 1.4 leaves room for the last dots to sharpen. */
const arrivalEnd = 1.4
const arrivalRate = 0.75
const lensReach = 170
const touchLensMilliseconds = 1400

interface ImageDot {
  /** When the arrival reaches this dot. */
  delay: number
  light: number
  phase: number
  scale: number
  x: number
  y: number
}

interface ImagePaint {
  /** One averaged color per lattice cell. */
  flat: CanvasPattern
  /** The picture itself. */
  sharp: CanvasPattern
}

/** Cell size of the halftone; small pictures keep enough cells to stay readable. */
const dotImageGap = (width: number): number => clampDot(width / 150, 5, 9)

/** Whether dots sit on a dark page, read from the `hsl(h s% l%)` the layer resolves for the canvas token. */
export const isDarkDotCanvas = (color: string): boolean =>
  Number.parseFloat(color.slice(color.lastIndexOf(' ') + 1)) < 50

const layoutImageDots = (width: number, height: number, gap: number): ImageDot[] => {
  const random = createDotRandom(41)
  const columns = Math.ceil(width / gap)
  const rows = Math.ceil(height / gap)
  const dots: ImageDot[] = []

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const across = (column + 0.5) / columns - 0.62
      const down = ((row + 0.5) / rows - 0.28) * 0.6

      dots.push({
        delay: Math.hypot(across, down) / 0.85 + random() * 0.14,
        light: 0.5,
        phase: random() * Math.PI * 2,
        scale: random(),
        x: (column + 0.5) * gap,
        y: (row + 0.5) * gap
      })
    }
  }

  return dots
}

const createSheet = (root: HTMLElement, width: number, height: number): CanvasRenderingContext2D | null => {
  const canvas = root.ownerDocument.createElement('canvas')

  canvas.width = Math.max(1, Math.round(width))

  canvas.height = Math.max(1, Math.round(height))

  return canvas.getContext('2d', { willReadFrequently: true })
}

/** Draws the picture the way `object-fit: cover` shows it. */
const drawCover = (context: CanvasRenderingContext2D, image: HTMLImageElement, width: number, height: number): void => {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight)
  const drawnWidth = image.naturalWidth * scale
  const drawnHeight = image.naturalHeight * scale

  context.drawImage(image, (width - drawnWidth) / 2, (height - drawnHeight) / 2, drawnWidth, drawnHeight)
}

const createPaint = (context: CanvasRenderingContext2D, scale: number): CanvasPattern | null => {
  const pattern = context.createPattern(context.canvas, 'no-repeat')

  pattern?.setTransform(new DOMMatrix().scale(scale))

  return pattern
}

/**
 * Reads the picture into the lattice. Returns `undefined` when the page may not read its pixels, as
 * for an image from another origin without `crossorigin`.
 */
const readPicture = (
  root: HTMLElement,
  image: HTMLImageElement,
  dots: readonly ImageDot[],
  size: { gap: number; height: number; width: number }
): ImagePaint | undefined => {
  const { gap, height, width } = size
  const columns = Math.ceil(width / gap)
  const rows = Math.ceil(height / gap)
  const ratio = Math.min(root.ownerDocument.defaultView?.devicePixelRatio ?? 1, 2)
  const cells = createSheet(root, columns, rows)
  const enlarged = createSheet(root, columns * 4, rows * 4)
  const full = createSheet(root, width * ratio, height * ratio)

  if (!cells || !enlarged || !full) return undefined

  cells.imageSmoothingQuality = 'high'

  cells.scale(1 / gap, 1 / gap)

  drawCover(cells, image, width, height)

  try {
    const { data } = cells.getImageData(0, 0, columns, rows)

    for (const [index, dot] of dots.entries()) {
      const offset = index * 4

      dot.light = ((data[offset] ?? 0) * 0.3 + (data[offset + 1] ?? 0) * 0.59 + (data[offset + 2] ?? 0) * 0.11) / 255
    }
  } catch {
    return undefined
  }

  enlarged.imageSmoothingEnabled = false

  enlarged.drawImage(cells.canvas, 0, 0, columns * 4, rows * 4)

  full.scale(ratio, ratio)

  drawCover(full, image, width, height)

  const flat = createPaint(enlarged, gap / 4)
  const sharp = createPaint(full, 1 / ratio)

  return flat && sharp ? { flat, sharp } : undefined
}

const addCircle = (path: Path2D, x: number, y: number, radius: number): void => {
  path.moveTo(x + radius, y)

  path.arc(x, y, radius, 0, Math.PI * 2)
}

/**
 * Runs a DotImage: loose dots wait for the picture, take its colors, and settle into it. The `<img>`
 * stays in the page, so its text, size and loading rules are the browser's own.
 */
export const bindLumenDotImage = (root: HTMLElement): (() => void) => {
  const image = root.querySelector('img')
  const view = root.ownerDocument.defaultView

  if (!image || !view) return () => undefined

  const isLoaded = (): boolean => image.complete && image.naturalWidth > 0

  /** Whether enough of the picture is on screen to watch it arrive. */
  const isInView = (): boolean => {
    const { bottom, height, top } = root.getBoundingClientRect()
    const shown = Math.min(bottom, view.innerHeight) - Math.max(top, 0)

    return shown > Math.min(height, view.innerHeight) * 0.3
  }

  let dots: ImageDot[] = []
  let gap = 6
  let paint: ImagePaint | undefined
  let failed = false
  let lens = 0
  let lensX = 0
  let lensY = 0
  let isOver = false
  let sharpness = 0
  let theme = 0
  let own = 0
  let touchTimer = 0
  // A picture that someone is already looking at must not come apart when the script starts.
  let arrival = isLoaded() && isInView() ? arrivalEnd : 0

  if (arrival === arrivalEnd) {
    own = 1

    sharpness = normalizeLumenDotImageVariant(root.dataset.variant) === 'photo' ? 1 : 0
  }

  const drawDots = (
    frame: DotFrame,
    picture: ImagePaint | undefined,
    add: (x: number, y: number, radius: number, landed: number) => void
  ): void => {
    const { color, context, still, time } = frame
    const dark = isDarkDotCanvas(color('canvas'))
    const isHalftone = theme < 0.5
    const near = new Path2D()
    const crisp = new Path2D()

    for (const dot of dots) {
      const tone = rampDot(0.08, 0.86, dark ? dot.light : 1 - dot.light)
      const full = gap * (dark && isHalftone ? 0.21 + 0.32 * tone : 0.1 + 0.45 * tone)
      const landed = still ? Number(picture !== undefined) : rampDot(dot.delay - 0.02, dot.delay + 0.2, arrival)
      const clear = landed * sharpness * (still ? 1 : rampDot(dot.delay + 0.06, dot.delay + 0.34, arrival))
      const loose = 1 - landed
      const x = dot.x + Math.cos(time * (0.7 + dot.scale) + dot.phase) * loose * gap * 0.9
      const y = dot.y + Math.sin(time * (0.8 + dot.scale) + dot.phase) * loose * gap * 0.9
      const wander = gap * (0.12 + 0.13 * dot.scale) * (1 + 0.35 * Math.sin(time * 2 + dot.phase * 3)) * loose
      const radius = (full * landed + wander) * (1 - clear) + gap * 0.74 * clear
      const inTheme = picture ? theme : 1

      if (inTheme > 0.02 || own < 1) add(x, y, radius, landed)
      if (picture && inTheme < 0.98) addCircle(near, x, y, radius * (1 - inTheme))
      if (picture && clear > 0.5) addCircle(crisp, x, y, gap * 0.76 * rampDot(0.5, 1, clear))
    }

    if (!picture) return

    context.globalAlpha = own

    context.fillStyle = picture.flat

    context.fill(near)

    context.fillStyle = picture.sharp

    context.fill(crisp)

    context.globalAlpha = 1
  }

  /** Pulls the settled picture apart around the pointer. */
  const drawLens = ({ color, context, time }: DotFrame, picture: ImagePaint): void => {
    const reach = lensReach * lens
    const near = new Path2D()
    const crisp = new Path2D()

    context.fillStyle = color('canvas')

    context.beginPath()

    context.arc(lensX, lensY, Math.max(0, reach - gap * 1.5), 0, Math.PI * 2)

    context.fill()

    for (const dot of dots) {
      const awayX = dot.x - lensX
      const awayY = dot.y - lensY
      const distance = Math.hypot(awayX, awayY) || 1

      if (distance > reach) continue

      const clear = rampDot(reach * 0.35, reach * 0.98, distance)
      const push = (1 - clear) * 7
      const x = dot.x + (awayX / distance) * push + Math.cos(time * 1.8 + dot.phase) * (1 - clear) * 1.6
      const y = dot.y + (awayY / distance) * push + Math.sin(time * 2 + dot.phase) * (1 - clear) * 1.6

      addCircle(near, x, y, gap * 0.4 * (1 - clear) + gap * 0.74 * clear)

      if (clear > 0.5) addCircle(crisp, x, y, gap * 0.76 * rampDot(0.5, 1, clear))
    }

    context.fillStyle = picture.flat

    context.fill(near)

    context.fillStyle = picture.sharp

    context.fill(crisp)
  }

  const scene: DotScene = {
    draw: (frame, batch) => {
      const { color, elapsed, still } = frame

      if (failed) {
        markDots(root, 'settled')

        return 'rest'
      }

      const variant = normalizeLumenDotImageVariant(root.dataset.variant)
      const isPhoto = variant === 'photo'
      const themeTarget = variant === 'theme' ? 1 : 0

      if (still) arrival = paint ? arrivalEnd : 0
      else if (paint && arrival < arrivalEnd && (arrival > 0 || isInView()))
        arrival = Math.min(arrivalEnd, arrival + Math.max(elapsed, 0.001) * arrivalRate)

      const hasArrived = arrival >= arrivalEnd
      const lensTarget = isOver && isPhoto && hasArrived && !still ? 1 : 0

      sharpness = followDot(sharpness, isPhoto ? 1 : 0, frame, 4)

      theme = followDot(theme, themeTarget, frame, 6)

      own = followDot(own, paint ? 1 : 0, frame, 4)

      lens = followDot(lens, lensTarget, frame, 7)

      const isWhole = paint !== undefined && isPhoto && hasArrived && sharpness === 1 && theme === 0

      markDots(root, isWhole ? 'settled' : 'live')

      if (isWhole && paint) {
        if (lens < 0.01 && lensTarget === 0) {
          lens = 0

          return 'rest'
        }

        drawLens(frame, paint)

        return 'move'
      }

      const tone = color('ui-dot-tone')
      const waiting = color('ink-muted')

      drawDots(frame, paint, (x, y, radius, landed) => {
        if (own < 1) batch.add(waiting, 0.5 * (1 - own), x, y, radius)
        if (paint && theme > 0.02) batch.add(tone, theme * own * (0.3 + 0.7 * landed), x, y, radius)
      })

      if (!hasArrived) return arrival > 0 || (paint && own < 1) ? 'move' : 'drift'

      return sharpness === (isPhoto ? 1 : 0) && theme === themeTarget && own === 1 ? 'rest' : 'move'
    },
    layout: (width, height) => {
      gap = dotImageGap(width)

      dots = layoutImageDots(width, height, gap)

      if (!isLoaded()) return

      paint = readPicture(root, image, dots, { gap, height, width })

      failed = paint === undefined
    }
  }

  const layer = createDotLayer(root, scene, {
    ripple: { area: root, enabled: () => root.hasAttribute('data-interactive') }
  })

  if (!layer) return () => undefined

  const abort = new AbortController()
  const { signal } = abort

  const moveLens = (event: PointerEvent): void => {
    const bounds = root.getBoundingClientRect()

    lensX = event.clientX - bounds.left

    lensY = event.clientY - bounds.top
  }

  const leaveLens = (): void => {
    isOver = false

    layer.wake()
  }

  image.addEventListener('load', layer.refresh, { signal })

  image.addEventListener(
    'error',
    () => {
      failed = true

      layer.wake()
    },
    { signal }
  )

  root.addEventListener(
    'pointermove',
    event => {
      if (event.pointerType === 'touch' || !root.hasAttribute('data-interactive')) return

      moveLens(event)

      isOver = true

      layer.wake()
    },
    { passive: true, signal }
  )

  root.addEventListener('pointerleave', leaveLens, { signal })

  root.addEventListener(
    'pointerdown',
    event => {
      if (event.pointerType !== 'touch' || !root.hasAttribute('data-interactive')) return

      moveLens(event)

      isOver = true

      layer.wake()

      view.clearTimeout(touchTimer)

      touchTimer = view.setTimeout(leaveLens, touchLensMilliseconds)
    },
    { passive: true, signal }
  )

  const observer = new MutationObserver(records => {
    // A new address waits for its own picture; every other change only draws again.
    if (records.some(record => record.target === image)) {
      paint = undefined

      failed = false

      arrival = 0

      if (isLoaded()) layer.refresh()
    }

    layer.wake()
  })

  observer.observe(root, { attributeFilter: ['data-tone', 'data-variant'], attributes: true })

  observer.observe(image, { attributeFilter: ['src', 'srcset'], attributes: true })

  return () => {
    abort.abort()

    view.clearTimeout(touchTimer)

    observer.disconnect()

    layer.destroy()

    delete root.dataset.dots
  }
}
