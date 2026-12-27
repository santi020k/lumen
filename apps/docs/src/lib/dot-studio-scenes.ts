import {
  type LumenDotSnapshotPattern,
  type LumenDotTone,
  lumenDotSnapshotPatterns,
  normalizeLumenDotTone,
  renderLumenDotSnapshot
} from '@santi020k/lumen-core'
import {
  type DotComposition,
  type DotProject,
  dotPlayback,
  normalizeDotComposition,
  pictureCount
} from '@santi020k/lumen-core/dot-studio'

export const maxStudioScenes = 6
export const modes = ['field', 'text', 'svg', 'draw', 'image', 'icon', 'shape', 'audio', 'signature'] as const
const effects = ['fade', 'wipe', 'zoom', 'morph'] as const

export interface StudioScene {
  mode: (typeof modes)[number]
  pattern: LumenDotSnapshotPattern
  speed: number
  tone: LumenDotTone
  word: string
  cells: string
  effect: (typeof effects)[number]
  duration: number
  design?: DotComposition
  playback?: DotProject['playback']
}

/**
 * Any `p<digit>_` value claims packed image data (`p1_` 8-character or `p2_` 9-character records).
 * Core validates the claim; a claim it rejects drops the whole scene instead of leaking or truncating.
 */
const isPackedClaim = (pixels: string) => /^p\d_/u.test(pixels)
/** Decoded `design` JSON limits. Only packed images may use the larger one. */
export const maxDesignChars = 52000
/** Fits 20000 `p2_` records plus 36 keyframes and the editable image fields. */
export const maxImageDesignChars = 190000
/** Encoded scene or layer limits. Only packed images may use the larger one. */
export const maxSceneChars = 85000
export const maxImageSceneChars = 200000
/** Fragment limits. Content beyond the legacy limit must be packed image data. */
export const maxLegacyFragmentChars = 590000
export const maxStudioFragmentChars = 1800000

export const hasPackedImage = (scene: StudioScene) =>
  scene.mode === 'image' && scene.design?.pattern === 'image' && pictureCount(scene.design.pixels) > 0

/** Characters of packed image data a scene carries. Shared links and files may exceed legacy caps only by this. */
export const packedImageChars = (scene: StudioScene) => (hasPackedImage(scene) ? (scene.design?.pixels.length ?? 0) : 0)

const bounded = (value: string | null, min: number, max: number, fallback: number, step: number) => {
  const n = Number(value)
  return Number.isFinite(n) && n >= min && n <= max ? Number((Math.round(n / step) * step).toFixed(2)) : fallback
}

const parseDesign = (encoded: string) => {
  try {
    const raw: unknown = JSON.parse(encoded)
    const pixels = typeof raw === 'object' && raw !== null && 'pixels' in raw ? raw.pixels : undefined
    return { design: normalizeDotComposition(raw), pixels }
  } catch {
    // Ignore malformed design JSON while keeping the other scene settings.
    return null
  }
}

/** `false` marks packed image data that is corrupt, oversized or outside an image scene. */
const readDesign = (mode: string | null, encoded: string | null): DotComposition | undefined | false => {
  if (!encoded) return
  if (encoded.length > (mode === 'image' ? maxImageDesignChars : maxDesignChars)) return false
  const parsed = parseDesign(encoded)
  if (!parsed) return
  const { design, pixels } = parsed
  if (typeof pixels !== 'string' || !isPackedClaim(pixels)) return encoded.length <= maxDesignChars ? design : undefined
  return mode === 'image' && design.pattern === 'image' && design.pixels === pixels ? design : false
}

const buildScene = (params: URLSearchParams, design: DotComposition | undefined): StudioScene => {
  const cells = params.get('cells') ?? ''
  const playback = dotPlayback.find(option => option === params.get('playback'))
  return {
    ...(design ? { design } : {}),
    ...(playback ? { playback } : {}),
    mode: modes.find(mode => mode === params.get('mode')) ?? 'field',
    tone: normalizeLumenDotTone(params.get('tone')),
    pattern: lumenDotSnapshotPatterns.find(pattern => pattern === params.get('pattern')) ?? 'spectrum',
    speed: bounded(params.get('speed'), 0.25, 2, design?.speed ?? 1, 0.01),
    word: Array.from(params.get('word')?.slice(0, 192) ?? design?.text ?? 'Lumen')
      .slice(0, 96)
      .join(''),
    cells: cells.length <= 2592 && cells.length % 2 === 0 && /^[a-z0-9]+$/u.test(cells) ? cells : '',
    effect: effects.find(effect => effect === params.get('effect')) ?? 'fade',
    duration: bounded(params.get('duration'), 200, 1600, 600, 10)
  }
}

/** Read a scene, or return nothing when it carries corrupt packed image data. */
export const readStudioScene = (params: URLSearchParams): StudioScene | undefined => {
  const design = readDesign(params.get('mode'), params.get('design'))
  return design === false ? undefined : buildScene(params, design)
}

/** Read a scene. Corrupt packed image data is dropped whole, never truncated. */
export const readScene = (params: URLSearchParams): StudioScene =>
  readStudioScene(params) ?? buildScene(params, undefined)

const scenePixels = ({ mode, design }: StudioScene) => {
  if (!design) return ''
  if (isPackedClaim(design.pixels))
    return mode === 'image' && design.pattern === 'image' && pictureCount(design.pixels) ? design.pixels : ''
  return mode === 'image' || mode === 'icon' || mode === 'signature' ? design.pixels : ''
}

const serializeScene = (scene: StudioScene) => {
  const params = new URLSearchParams({ mode: scene.mode, tone: scene.tone })
  if (scene.design) {
    const { mode, design } = scene
    params.set(
      'design',
      JSON.stringify({
        ...design,
        text: mode === 'text' || mode === 'signature' ? scene.word : 'Lumen',
        cells: '',
        pixels: scenePixels(scene),
        levels: mode === 'audio' ? design.levels : []
      })
    )
  }
  if (scene.playback) params.set('playback', scene.playback)
  if (scene.mode === 'field') {
    params.set('pattern', scene.pattern)
    params.set('speed', String(scene.speed))
  } else if (scene.mode === 'text' || scene.mode === 'signature') params.set('word', scene.word)
  else if (scene.cells && (scene.mode === 'draw' || scene.mode === 'svg')) params.set('cells', scene.cells)
  if (scene.effect !== 'fade') params.set('effect', scene.effect)
  if (scene.duration !== 600) params.set('duration', String(scene.duration))
  return params
}

/** Keep the first scene readable by previous versions of Dot Studio. Never share inactive inputs. */
export const encodeScenes = (scenes: readonly StudioScene[]) => {
  const first = scenes[0]
  if (!first) return ''
  const params = serializeScene(first)
  for (const scene of scenes.slice(1, maxStudioScenes)) params.append('next', serializeScene(scene).toString())
  return `#${params.toString()}`
}

const readNextScene = (value: string) => {
  if (!value.startsWith('mode=')) return
  if (value.length <= maxSceneChars) return readStudioScene(new URLSearchParams(value))
  if (value.length <= maxImageSceneChars) {
    const scene = readStudioScene(new URLSearchParams(value))
    if (scene && hasPackedImage(scene)) return scene
  }
  // Oversized image scenes are rejected whole. Other scenes keep the legacy cap.
  if (value.startsWith('mode=image&')) return
  return readScene(new URLSearchParams(value.slice(0, maxSceneChars)))
}

const parseScenes = (source: string) => {
  const params = new URLSearchParams(source.replace(/^#/u, ''))
  const scenes = [readScene(params)]
  for (const value of params.getAll('next').slice(0, maxStudioScenes - 1)) {
    const scene = readNextScene(value)
    if (scene) scenes.push(scene)
  }
  return scenes
}

export const decodeScenes = (hash: string) => {
  const source = hash.slice(0, maxStudioFragmentChars)
  const scenes = parseScenes(source)
  if (source.length <= maxLegacyFragmentChars || scenes.some(hasPackedImage)) return scenes
  return parseScenes(source.slice(0, maxLegacyFragmentChars))
}

export const sceneTitle = (scene: StudioScene) => {
  if (scene.mode === 'text') return scene.word
  if (scene.mode === 'draw') return 'Drawing'
  if (scene.mode === 'svg') return 'SVG'
  if (scene.mode !== 'field' || scene.design) return (scene.design?.pattern ?? scene.mode).replaceAll('-', ' ')
  return scene.pattern.charAt(0).toUpperCase() + scene.pattern.slice(1)
}

export const sceneSnapshot = (scene: StudioScene, background = false) =>
  renderLumenDotSnapshot({
    background,
    pattern: scene.pattern,
    tone: scene.tone,
    word: scene.mode === 'text' ? scene.word : '',
    cells: scene.mode === 'draw' || scene.mode === 'svg' ? scene.cells : ''
  })
