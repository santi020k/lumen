/** Media content and persistence remain controlled by the host. */
export interface LumenMediaViewportValue {
  x: number
  y: number
  zoom: number
}
export enum LumenMediaViewportAction {
  ZoomIn,
  ZoomOut,
  Left,
  Right,
  Up,
  Down,
  Fit
}
export enum LumenMediaState {
  Ready = 'ready',
  Loading = 'loading',
  Error = 'error'
}
export enum LumenImageComparisonMode {
  Reveal,
  Before,
  After,
  SideBySide
}
export interface LumenCarouselSlide {
  id: string
  label: string
}
export function lumenCarouselPosition(
  slide: LumenCarouselSlide,
  index: number,
  count: number,
  template: string
): string {
  const suffix = template
    .split('{index}')
    .join(String(index + 1))
    .split('{count}')
    .join(String(count))
  return `${slide.label}, ${suffix}`
}

export interface LumenCarouselState {
  valid: boolean
  count: number
  index: number
  previous: number
  next: number
}
export interface LumenMediaViewportLabels {
  zoomIn: string
  zoomOut: string
  left: string
  right: string
  up: string
  down: string
  fit: string
}
export const lumenMediaMaxZoom = (maxZoom = 4): number =>
  Number.isFinite(maxZoom) ? Math.min(16, Math.max(1, maxZoom)) : 4
const finite = (value: number, fallback: number): number => (Number.isFinite(value) ? value : fallback)
const panFraction = (value: number): number => Math.max(-1, Math.min(1, finite(value, 0)))
export const normalizeLumenMediaViewport = (value: LumenMediaViewportValue, maxZoom = 4): LumenMediaViewportValue => {
  const zoom = Math.min(lumenMediaMaxZoom(maxZoom), Math.max(1, finite(value.zoom, 1)))
  return { x: zoom === 1 ? 0 : panFraction(value.x), y: zoom === 1 ? 0 : panFraction(value.y), zoom }
}
export const applyLumenMediaViewportAction = (
  value: LumenMediaViewportValue,
  action: LumenMediaViewportAction,
  maxZoom = 4
): LumenMediaViewportValue => {
  const current = normalizeLumenMediaViewport(value, maxZoom)
  switch (action) {
    case LumenMediaViewportAction.Fit:
      return { x: 0, y: 0, zoom: 1 }
    case LumenMediaViewportAction.ZoomIn:
      current.zoom += 0.25
      break
    case LumenMediaViewportAction.ZoomOut:
      current.zoom -= 0.25
      break
    case LumenMediaViewportAction.Left:
      current.x -= 0.25
      break
    case LumenMediaViewportAction.Right:
      current.x += 0.25
      break
    case LumenMediaViewportAction.Up:
      current.y -= 0.25
      break
    case LumenMediaViewportAction.Down:
      current.y += 0.25
      break
  }
  return normalizeLumenMediaViewport(current, maxZoom)
}
export const panLumenMediaViewport = (
  value: LumenMediaViewportValue,
  deltaX: number,
  deltaY: number,
  width: number,
  height: number,
  maxZoom = 4
): LumenMediaViewportValue => {
  const current = normalizeLumenMediaViewport(value, maxZoom)
  const extent = (current.zoom - 1) / 2
  if (extent === 0 || !Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return current
  return normalizeLumenMediaViewport(
    {
      x: current.x + finite(deltaX, 0) / width / extent,
      y: current.y + finite(deltaY, 0) / height / extent,
      zoom: current.zoom
    },
    maxZoom
  )
}
export const lumenMediaViewportEqual = (a: LumenMediaViewportValue, b: LumenMediaViewportValue): boolean =>
  a.x === b.x && a.y === b.y && a.zoom === b.zoom
export const lumenComparisonFraction = (value: number): number => Math.max(0, Math.min(1, finite(value, 0.5)))
export const lumenMediaRatio = (value: number): number =>
  Number.isFinite(value) && value > 0 ? Math.min(10, Math.max(0.1, value)) : 16 / 9
export const lumenMediaOrder = (order: number): number => (Number.isSafeInteger(order) && order > 0 ? order : 0)
export const lumenMediaThumbnailDisabled = (disabled: boolean, state: LumenMediaState): boolean =>
  disabled || state !== LumenMediaState.Ready
export const lumenCarouselHeightValid = (height: number): boolean =>
  Number.isFinite(height) && height > 0 && height <= 4096

export const lumenCarouselState = (slides: LumenCarouselSlide[], index: number, height = 200): LumenCarouselState => {
  const ids = new Set<string>()
  let valid =
    lumenCarouselHeightValid(height) &&
    slides.length > 0 &&
    Number.isInteger(index) &&
    index >= 0 &&
    index < slides.length
  for (const slide of slides) {
    if (slide.id.trim().length === 0 || ids.has(slide.id)) valid = false
    ids.add(slide.id)
  }
  return {
    valid,
    count: slides.length,
    index,
    previous: valid && index > 0 ? index - 1 : -1,
    next: valid && index + 1 < slides.length ? index + 1 : -1
  }
}
export const lumenCarouselTarget = (state: LumenCarouselState, requested: number): number =>
  state.valid && Number.isInteger(requested) && requested >= 0 && requested < state.count && requested !== state.index
    ? requested
    : -1
