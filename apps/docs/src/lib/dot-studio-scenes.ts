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
  normalizeDotComposition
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

const bounded = (value: string | null, min: number, max: number, fallback: number, step: number) => {
  const n = Number(value)
  return Number.isFinite(n) && n >= min && n <= max ? Number((Math.round(n / step) * step).toFixed(2)) : fallback
}

export const readScene = (params: URLSearchParams): StudioScene => {
  const cells = params.get('cells') ?? ''
  const encoded = params.get('design')
  let design: DotComposition | undefined
  if (encoded && encoded.length <= 52000) {
    try {
      design = normalizeDotComposition(JSON.parse(encoded))
    } catch {
      design = undefined
    }
  }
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

const serializeScene = (scene: StudioScene) => {
  const params = new URLSearchParams({ mode: scene.mode, tone: scene.tone })
  if (scene.design) {
    const { mode, design } = scene
    const picture = mode === 'image' || mode === 'icon' || mode === 'signature'
    params.set(
      'design',
      JSON.stringify({
        ...design,
        text: mode === 'text' || mode === 'signature' ? scene.word : 'Lumen',
        cells: '',
        pixels: picture ? design.pixels : '',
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

const sceneParams = (source: string) => new URLSearchParams(source.slice(0, 590000).replace(/^#/u, ''))

const readScenes = (params: URLSearchParams) => {
  const scenes = [readScene(params)]
  for (const value of params.getAll('next').slice(0, maxStudioScenes - 1)) {
    if (value.startsWith('mode=')) scenes.push(readScene(new URLSearchParams(value.slice(0, 85000))))
  }
  return scenes
}

export const decodeScenes = (hash: string) => readScenes(sceneParams(hash))

/** Only links to public presets use the query string. User scenes stay in the URL fragment. */
export const presetHref = (hash: string) => `/dots?${hash.startsWith('#') ? hash.slice(1) : hash}`

export const decodePresetQuery = (pathname: string, search: string) => {
  if (pathname !== '/dots' && pathname !== '/dots/') return
  const params = sceneParams(search)
  return params.has('mode') ? readScenes(params) : undefined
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
