import { clampDot } from './dot-model.js'
import { maxDotConfigLength, maxPictureDots, pictureCount } from './dot-picture.js'

export const dotArtPatterns = [
  'spectrum',
  'knot',
  'orbit',
  'wave',
  'ribbon',
  'sphere',
  'torus',
  'galaxy',
  'helix',
  'terrain',
  'heart',
  'globe',
  'aurora',
  'black-hole',
  'network',
  'liquid',
  'starfield',
  'fingerprint',
  'fireflies',
  'rain',
  'magnet',
  'breathing',
  'fireworks',
  'audio',
  'text',
  'image',
  'icon',
  'svg',
  'draw',
  'signature',
  'dashboard',
  'code',
  'phone',
  'palette',
  'book',
  'layers'
] as const
export const dotBrushes = ['circle', 'square', 'diamond', 'star', 'cross', 'ring'] as const
export const dotGestures = ['ripple', 'magnet', 'repel', 'explode', 'swirl', 'attract', 'none'] as const
export const dotPlayback = ['loop', 'reverse', 'ping-pong', 'once'] as const
export const dotFrameRanges = {
  size: [0.4, 6, 1.8],
  density: [80, 4000, 1500],
  opacity: [0.05, 1, 1],
  glow: [0, 12, 0],
  gravity: [-1, 1, 0],
  turbulence: [0, 1, 0],
  friction: [0, 1, 0.65],
  elasticity: [0, 1, 0.45],
  rotation: [-2, 2, 0.42],
  amplitude: [0, 2, 1],
  speed: [0.25, 2, 1],
  scale: [0.25, 2, 1]
} as const
export type DotProperty = keyof typeof dotFrameRanges
export type DotParameters = Record<DotProperty, number>
export interface DotKeyframe {
  at: number
  property: DotProperty
  value: number
}
export interface DotComposition extends DotParameters {
  pattern: (typeof dotArtPatterns)[number]
  shape: (typeof dotBrushes)[number]
  gesture: (typeof dotGestures)[number]
  colors: string[]
  text: string
  font: string
  weight: number
  spacing: number
  align: 'left' | 'center' | 'right'
  cells: string
  pixels: string
  /** Import style for the next photo replacement. The project already contains the finished dots. */
  imageStyle?: 'photo' | 'afterglow'
  exposure?: number
  contrast?: number
  /** Detailed images only: 0 is grayscale, 1 keeps the sampled colors, 2 deepens them. */
  saturation?: number
  cutoff?: number
  tint?: number
  brilliance?: number
  bloom?: number
  /** Detailed images only: 0 blooms in each dot's color, 1 in the last palette color. */
  bloomTint?: number
  backdrop?: number
  /** Scatter detailed image dots in the flow direction, from 0 to 1. */
  dispersion?: number
  /** Clockwise angle in degrees for dispersion and flow (0–360, default 0 points right). */
  flowDirection?: number
  /** Strength of the traveling wave on a detailed image (0–1, default 0). */
  flow?: number
  levels: number[]
  seconds: number
  keyframes: DotKeyframe[]
  effect: 'morph' | 'fade' | 'zoom' | 'wipe'
  ease: 'smooth' | 'linear' | 'spring' | 'out'
  direction: 'left' | 'right' | 'center' | 'random'
  scatter: number
  stagger: number
  duration: number
}
export type DotCompositionInput = Partial<DotComposition>
export interface DotProject {
  scenes: DotComposition[]
  layers: DotComposition[]
  playback: (typeof dotPlayback)[number]
}

/** Author a scene or a complete Studio project without filling in renderer defaults. */
export type DotProjectInput = DotCompositionInput & {
  scenes?: readonly DotCompositionInput[]
  layers?: readonly DotCompositionInput[]
  playback?: DotProject['playback']
}

const record = (raw: unknown): Record<string, unknown> =>
  typeof raw === 'object' && raw !== null ? Object.fromEntries(Object.entries(raw)) : {}
const bounded = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? clampDot(value, min, max) : fallback
const option = <const T extends string>(values: readonly T[], value: unknown, fallback: T): T =>
  values.find(item => item === value) ?? fallback
const str = (v: unknown, n: number, otherwise = '') => (typeof v === 'string' ? v.slice(0, n) : otherwise)
export const dotProperties = Object.keys(dotFrameRanges).filter((key): key is DotProperty =>
  Object.hasOwn(dotFrameRanges, key)
)
export const dotFonts = ['system-ui', 'Georgia', 'monospace', 'Arial', 'cursive', 'serif'] as const
/** Dense sheets and packed pictures can use the full particle budget. */
export const dotDensityLimit = (pattern: unknown, pixels: string) => {
  if (pattern === 'ribbon') return maxPictureDots
  return (pattern === 'image' && pictureCount(pixels)) || dotFrameRanges.density[1]
}
export const normalizeDotComposition = (value: unknown): DotComposition => {
  const obj = record(value)
  const pixels = typeof obj.pixels === 'string' ? obj.pixels : ''
  const detail = obj.pattern === 'image' ? pictureCount(pixels) : 0
  const scalar = (key: DotProperty, value: unknown) => {
    if (key === 'density' && detail) return bounded(value, Math.min(80, detail), detail, detail)
    if (key === 'density' && obj.pattern === 'ribbon')
      return bounded(value, dotFrameRanges.density[0], maxPictureDots, dotFrameRanges.density[2])
    const [lo, hi, initial] = dotFrameRanges[key]
    return bounded(value, lo, hi, initial)
  }
  const number = (key: DotProperty) => scalar(key, obj[key])
  const keyframes: DotKeyframe[] = []
  if (Array.isArray(obj.keyframes))
    for (const entry of obj.keyframes.slice(0, 36)) {
      const frame = record(entry)
      const property = dotProperties.find(key => key === frame.property)
      if (property) keyframes.push({ property, at: bounded(frame.at, 0, 1, 0), value: scalar(property, frame.value) })
    }
  const colors: string[] = []
  if (Array.isArray(obj.colors))
    for (const color of obj.colors.slice(0, 6)) {
      if (typeof color === 'string' && /^#[0-9a-f]{6}$/iu.test(color)) colors.push(color)
    }
  const cells = str(obj.cells, 2592)
  return {
    pattern: option(dotArtPatterns, obj.pattern, 'spectrum'),
    shape: option(dotBrushes, obj.shape, 'circle'),
    gesture: option(dotGestures, obj.gesture, 'ripple'),
    colors: colors.length ? colors : ['#9281ff', '#ff76cd', '#60efe4'],
    size: number('size'),
    density: Math.round(number('density')),
    opacity: number('opacity'),
    glow: number('glow'),
    gravity: number('gravity'),
    turbulence: number('turbulence'),
    friction: number('friction'),
    elasticity: number('elasticity'),
    rotation: number('rotation'),
    amplitude: number('amplitude'),
    speed: number('speed'),
    scale: number('scale'),
    text: str(obj.text, 96, 'Lumen'),
    font: option(dotFonts, obj.font, 'system-ui'),
    weight: bounded(obj.weight, 100, 900, 800),
    spacing: bounded(obj.spacing, -5, 24, 0),
    align: option(['left', 'center', 'right'], obj.align, 'center'),
    pixels:
      detail || (pixels.length <= 24000 && pixels.length % 10 === 0 && /^[a-f0-9]+$/iu.test(pixels)) ? pixels : '',
    ...(detail
      ? {
          ...(obj.imageStyle === 'afterglow' || obj.imageStyle === 'photo' ? { imageStyle: obj.imageStyle } : {}),
          exposure: bounded(obj.exposure, 0.25, 3, 1),
          contrast: bounded(obj.contrast, 0.5, 2, 1),
          saturation: bounded(obj.saturation, 0, 2, 1),
          cutoff: bounded(obj.cutoff, 0, 1, 0),
          tint: bounded(obj.tint, 0, 1, 0),
          brilliance: bounded(obj.brilliance, 0, 1, 0),
          bloom: bounded(obj.bloom, 0, 1, 0),
          bloomTint: bounded(obj.bloomTint, 0, 1, 1),
          backdrop: bounded(obj.backdrop, 0, 1, 0),
          dispersion: bounded(obj.dispersion, 0, 1, 0),
          flowDirection: bounded(obj.flowDirection, 0, 360, 0),
          flow: bounded(obj.flow, 0, 1, 0)
        }
      : {}),
    cells: cells.length % 2 === 0 && /^[a-z0-9]+$/u.test(cells) ? cells : '',
    levels: Array.isArray(obj.levels) ? obj.levels.slice(0, 2400).map((n: unknown) => bounded(n, 0, 1, 0)) : [],
    seconds: bounded(obj.seconds, 0.5, 240, 3),
    duration: bounded(obj.duration, 0.1, 4, 0.85),
    keyframes: keyframes.sort((a, b) => a.at - b.at),
    effect: option(['morph', 'fade', 'zoom', 'wipe'], obj.effect, 'morph'),
    ease: option(['smooth', 'linear', 'spring', 'out'], obj.ease, 'smooth'),
    direction: option(['left', 'right', 'center', 'random'], obj.direction, 'left'),
    scatter: bounded(obj.scatter, 0, 1, 0.14),
    stagger: bounded(obj.stagger, 0, 0.9, 0.28)
  }
}

export const readDotProject = (raw: unknown): DotProject => {
  let value: unknown = raw
  if (typeof raw === 'string') {
    try {
      value = raw.length <= maxDotConfigLength ? JSON.parse(raw) : {}
    } catch {
      value = {}
    }
  }
  const obj = record(value)
  return {
    scenes:
      Array.isArray(obj.scenes) && obj.scenes.length
        ? obj.scenes.slice(0, 6).map(normalizeDotComposition)
        : [normalizeDotComposition(obj)],
    layers: Array.isArray(obj.layers) ? obj.layers.slice(0, 3).map(normalizeDotComposition) : [],
    playback: option(dotPlayback, obj.playback, 'loop')
  }
}

/** Linear interpolation between sparse keys. A property starts at its base value and holds its final key. */
export const dotFrameAt = (art: DotComposition, position: number): DotComposition => {
  if (!art.keyframes.length) return art
  const frame = { ...art }
  const previous = new Map<DotProperty, number>()
  for (const key of art.keyframes) {
    const name = key.property
    const start = previous.get(name) ?? 0
    if (start > position) continue
    const fraction = key.at <= start ? 1 : clampDot((position - start) / (key.at - start))
    frame[name] += (key.value - frame[name]) * fraction
    previous.set(name, key.at)
  }
  return frame
}
export const dotProjectDuration = (project: DotProject) => project.scenes.reduce((sum, scene) => sum + scene.seconds, 0)
export const dotPlaybackPosition = (time: number, length: number, mode: DotProject['playback']) => {
  const progress = Math.max(0, time) / Math.max(0.001, length)
  if (mode === 'once') return Math.min(progress, 1)
  if (mode === 'reverse') return 1 - (progress % 1)
  if (mode === 'ping-pong') return 1 - Math.abs((progress % 2) - 1)
  return progress % 1
}
