import {
  type LumenDotSnapshotPattern,
  type LumenDotTone,
  lumenDotSnapshotPatterns,
  normalizeLumenDotTone,
  renderLumenDotSnapshot
} from '@santi020k/lumen-core'

export const maxStudioScenes = 6
const modes = ['field', 'text', 'svg', 'draw'] as const
const effects = ['fade', 'wipe', 'zoom'] as const

export interface StudioScene {
  mode: (typeof modes)[number]
  pattern: LumenDotSnapshotPattern
  speed: number
  tone: LumenDotTone
  word: string
  cells: string
  effect: (typeof effects)[number]
  duration: number
}

const bounded = (value: string | null, min: number, max: number, fallback: number, step: number) => {
  const n = Number(value)
  return Number.isFinite(n) && n >= min && n <= max ? Math.round(n / step) * step : fallback
}

export const readScene = (params: URLSearchParams): StudioScene => {
  const cells = params.get('cells') ?? ''
  return {
    mode: modes.find(mode => mode === params.get('mode')) ?? 'field',
    tone: normalizeLumenDotTone(params.get('tone')),
    pattern: lumenDotSnapshotPatterns.find(pattern => pattern === params.get('pattern')) ?? 'spectrum',
    speed: bounded(params.get('speed'), 0.25, 2, 1, 0.25),
    word: Array.from(params.get('word')?.slice(0, 24).trim() || 'Lumen')
      .slice(0, 12)
      .join(''),
    cells: cells.length <= 2592 && cells.length % 2 === 0 && /^[a-z0-9]+$/u.test(cells) ? cells : '',
    effect: effects.find(effect => effect === params.get('effect')) ?? 'fade',
    duration: bounded(params.get('duration'), 200, 1600, 600, 100)
  }
}

const serializeScene = (scene: StudioScene) => {
  const params = new URLSearchParams({ mode: scene.mode, tone: scene.tone })
  if (scene.mode === 'field') {
    params.set('pattern', scene.pattern)
    params.set('speed', String(scene.speed))
  } else if (scene.mode === 'text') params.set('word', scene.word)
  else if (scene.cells) params.set('cells', scene.cells)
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

export const decodeScenes = (hash: string) => {
  const params = new URLSearchParams(hash.slice(0, 20480).replace(/^#/u, ''))
  const scenes = [readScene(params)]
  for (const value of params.getAll('next').slice(0, maxStudioScenes - 1)) {
    if (value.startsWith('mode=')) scenes.push(readScene(new URLSearchParams(value.slice(0, 4096))))
  }
  return scenes
}

export const sceneTitle = (scene: StudioScene) => {
  if (scene.mode === 'text') return scene.word
  if (scene.mode === 'draw') return 'Drawing'
  if (scene.mode === 'svg') return 'SVG'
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

/** Resolve fonts, sizes and colors once, then rasterize the same static frame used for print. */
export const scenePng = async (scene: StudioScene, background: boolean) => {
  const url = URL.createObjectURL(new Blob([sceneSnapshot(scene, background)], { type: 'image/svg+xml' }))
  try {
    const picture = new Image()
    picture.src = url
    await picture.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 630
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Cannot render social image')
    context.drawImage(picture, 0, 0)
    return await new Promise<Blob | null>(resolve => { canvas.toBlob(resolve); })
  } finally {
    URL.revokeObjectURL(url)
  }
}
