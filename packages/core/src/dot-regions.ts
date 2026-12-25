/** Reads what a page already shows, so dots can keep clear of text or take the colors of a surface. */

export interface DotRect {
  bottom: number
  left: number
  right: number
  top: number
}

const maxNodes = 400
const maxRects = 96
const pictureSelector = 'img, svg, video, canvas, input, select, textarea'

const isTextNode = (node: Node): node is Text => node.nodeType === 3

const relativeTo = (origin: DOMRect, rect: DOMRect): DotRect => ({
  bottom: rect.bottom - origin.top,
  left: rect.left - origin.left,
  right: rect.right - origin.left,
  top: rect.top - origin.top
})

/** Visits text and elements below a root in document order, without the ones under `skip`. */
const visitContent = (root: HTMLElement, skip: Element | null, visit: (node: Node) => boolean): void => {
  const walker = root.ownerDocument.createTreeWalker(root, 5, node => (node === skip ? 2 : 1))
  let visited = 0

  for (let node = walker.nextNode(); node && visited < maxNodes; node = walker.nextNode()) {
    visited += 1

    if (!visit(node)) return
  }
}

const textRects = (node: Text): DOMRect[] => {
  if (node.data.trim() === '') return []

  const range = node.ownerDocument.createRange()

  range.selectNodeContents(node)

  return [...range.getClientRects()]
}

const quietRects = (node: Node): readonly DOMRect[] => {
  if (isTextNode(node)) return textRects(node)

  const isPicture =
    node instanceof Element && node.matches(pictureSelector) && !node.classList.contains('ui-dots__canvas')

  return isPicture ? [node.getBoundingClientRect()] : []
}

/** The lines of text and pictures inside `area`, measured from `origin`. */
export const readDotQuietRects = (area: HTMLElement, origin: HTMLElement, skip: Element | null): DotRect[] => {
  const base = origin.getBoundingClientRect()
  const rects: DotRect[] = []

  visitContent(area, skip, node => {
    for (const rect of quietRects(node)) if (rect.width > 1 && rect.height > 1) rects.push(relativeTo(base, rect))

    return rects.length < maxRects
  })

  return rects
}

/** Distance from a point to the nearest rectangle; 0 inside one, infinite without any. */
export const distanceToDotRects = (rects: readonly DotRect[], x: number, y: number): number => {
  let nearest = Number.POSITIVE_INFINITY

  for (const rect of rects) {
    const dx = Math.max(rect.left - x, 0, x - rect.right)
    const dy = Math.max(rect.top - y, 0, y - rect.bottom)

    nearest = Math.min(nearest, Math.hypot(dx, dy))
  }

  return nearest
}

/** Computed styles always serialize gradient stops as color functions, so a linear scan finds them. */
const gradientColors = (image: string): string[] =>
  image.match(/\b(?:rgba?|hsla?|color|oklch|oklab|lab|lch)\([^()]*\)/gu) ?? []

const isPainted = (color: string): boolean => color !== '' && color !== 'transparent' && color !== 'rgba(0, 0, 0, 0)'

const surfaceFill = (
  context: CanvasRenderingContext2D,
  style: CSSStyleDeclaration,
  rect: DotRect
): CanvasGradient | string | undefined => {
  const stops = style.backgroundImage.includes('gradient(') ? gradientColors(style.backgroundImage) : []

  if (stops.length > 1) {
    const gradient = context.createLinearGradient(rect.left, rect.top, rect.right, rect.bottom)

    for (const [index, stop] of stops.entries()) gradient.addColorStop(index / (stops.length - 1), stop)

    return gradient
  }

  return isPainted(style.backgroundColor) ? style.backgroundColor : undefined
}

const isReadableImage = (image: HTMLImageElement): boolean => {
  if (!image.complete || image.naturalWidth === 0) return false

  try {
    return new URL(image.currentSrc || image.src, image.baseURI).origin === new URL(image.baseURI).origin
  } catch {
    return false
  }
}

const paintElement = (context: CanvasRenderingContext2D, element: Element, origin: DOMRect, view: Window): void => {
  const rect = relativeTo(origin, element.getBoundingClientRect())
  const width = rect.right - rect.left
  const height = rect.bottom - rect.top

  if (width < 1 || height < 1) return

  const style = view.getComputedStyle(element)
  const fill = surfaceFill(context, style, rect)

  if (fill) {
    context.fillStyle = fill

    context.beginPath()

    if (typeof context.roundRect === 'function')
      context.roundRect(rect.left, rect.top, width, height, Number.parseFloat(style.borderTopLeftRadius) || 0)
    else context.rect(rect.left, rect.top, width, height)

    context.fill()
  }

  if (element instanceof HTMLImageElement && isReadableImage(element))
    context.drawImage(element, rect.left, rect.top, width, height)
}

/** Text is thinner than its line box, so its color marks the middle of each line. */
const paintText = (context: CanvasRenderingContext2D, node: Text, origin: DOMRect, view: Window): void => {
  if (!node.parentElement) return

  context.fillStyle = view.getComputedStyle(node.parentElement).color

  for (const line of textRects(node)) {
    const rect = relativeTo(origin, line)
    const height = rect.bottom - rect.top

    context.fillRect(rect.left, rect.top + height * 0.3, rect.right - rect.left, height * 0.4)
  }
}

/** Reads the color under a point, or `undefined` where the content shows nothing. */
export type DotColorSampler = (x: number, y: number) => string | undefined

/**
 * Paints the backgrounds, text and same-origin images of an element into a small bitmap and reads
 * colors from it. Hidden content keeps its layout, so this works before the content is shown.
 */
export const createDotColorSampler = (content: HTMLElement, origin: HTMLElement): DotColorSampler => {
  const nothing: DotColorSampler = () => undefined
  const view = content.ownerDocument.defaultView
  const width = Math.ceil(origin.clientWidth)
  const height = Math.ceil(origin.clientHeight)

  if (!view || width === 0 || height === 0) return nothing

  const canvas = content.ownerDocument.createElement('canvas')

  canvas.width = width

  canvas.height = height

  const context = canvas.getContext('2d', { willReadFrequently: true })

  if (!context) return nothing

  const base = origin.getBoundingClientRect()

  visitContent(content, null, node => {
    if (isTextNode(node)) paintText(context, node, base, view)
    else if (node instanceof view.Element) paintElement(context, node, base, view)

    return true
  })

  let pixels: Uint8ClampedArray

  try {
    pixels = context.getImageData(0, 0, width, height).data
  } catch {
    // A redirected image can still be cross-origin; the theme colors stand in for it.
    return nothing
  }

  return (x, y) => {
    const offset = (Math.floor(clampIndex(y, height)) * width + Math.floor(clampIndex(x, width))) * 4

    // Rounded channels keep the number of separate fills small.
    const channel = (index: number): number => Math.min(255, Math.round((pixels[offset + index] ?? 0) / 12) * 12)

    return (pixels[offset + 3] ?? 0) < 128 ? undefined : `rgb(${channel(0)} ${channel(1)} ${channel(2)})`
  }
}

const clampIndex = (value: number, size: number): number => Math.min(size - 1, Math.max(0, value))
