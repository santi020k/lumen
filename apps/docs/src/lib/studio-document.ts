import { decodeScenes, encodeScenes, readScene } from './dot-studio-scenes.js'
import { initialScene, presetProject, presets, type StudioLayer, type StudioProject } from './studio-presets.js'

export const maxStudioLayers = 3
export const maxProjectBytes = 650000
const maxFragment = 590000
const maxLayer = 85000

export interface StudioState extends StudioProject {
  selected: number
  activeLayer: number
}

export interface StudioHost {
  studioUrl?: string
  embedUrl?: string
  initialScenes?: string
}

const safeRoute = (value: string | undefined, fallback: string, origin: string) => {
  try {
    const url = new URL(value || fallback, origin)
    if ((url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password) {
      url.hash = ''
      url.search = ''
      return url
    }
  } catch {
    // A bad host option must not stop the editor from opening local projects.
  }
  return new URL(fallback, origin)
}
const studioRoute = (host: StudioHost, origin: string) => safeRoute(host.studioUrl, '/dots', origin)
const path = (url: URL) => url.pathname.replace(/\/$/u, '')

const encodeLayer = (layer: StudioLayer) => {
  const params = new URLSearchParams(encodeScenes([layer.scene]).slice(1))
  params.set('name', layer.name)
  if (layer.locked) params.set('locked', '1')
  if (layer.hidden) params.set('hidden', '1')
  return params.toString()
}

const decodeLayer = (value: string, index: number): StudioLayer | undefined => {
  if (!value.startsWith('mode=') || value.length > maxLayer) return
  const params = new URLSearchParams(value)
  const name = (params.get('name') ?? '').trim().slice(0, 40)
  return {
    id: `layer-${index}`,
    name: name || `Layer ${index + 1}`,
    scene: readScene(params),
    locked: params.get('locked') === '1',
    hidden: params.get('hidden') === '1'
  }
}

/** Preserve the v1 foreground and append ordered backgrounds. Hidden sources stay local. */
export const encodeStudioProject = (project: StudioProject) => {
  const base = encodeScenes(project.scenes)
  const extra = new URLSearchParams()
  for (const layer of project.layers.slice(0, maxStudioLayers))
    if (!layer.hidden) extra.append('layer', encodeLayer(layer))
  return extra.size ? `${base}&${extra.toString()}` : base
}

export const decodeStudioProject = (raw: string): StudioProject => {
  const source = raw.slice(0, maxFragment)
  const params = new URLSearchParams(source.replace(/^#/u, ''))
  const layers: StudioLayer[] = []
  for (const [i, value] of params.getAll('layer').slice(0, maxStudioLayers).entries()) {
    const layer = decodeLayer(value, i)
    if (layer) layers.push(layer)
  }
  return { scenes: decodeScenes(source), layers }
}

export const initialProject = (host: StudioHost, url: URL): StudioProject => {
  if (host.initialScenes) return decodeStudioProject(host.initialScenes)
  const route = studioRoute(host, url.origin)
  if (route.origin === url.origin && path(route) === path(url) && url.search.length <= maxFragment) {
    const preset = presets.find(item => item.id && item.id === url.searchParams.get('preset'))
    if (preset) return presetProject(preset)
    if (url.searchParams.has('mode')) return decodeStudioProject(url.search)
  }
  return { scenes: [initialScene()], layers: [] }
}

export const openStudioProject = (host: StudioHost, url: URL) =>
  url.hash.startsWith('#mode=') ? decodeStudioProject(url.hash) : initialProject(host, url)

export const studioLinks = (host: StudioHost, origin: string, project: StudioProject) => {
  const studio = studioRoute(host, origin)
  const embed = safeRoute(host.embedUrl, '/dots/embed', origin)
  const hash = encodeStudioProject(project)
  studio.hash = hash
  embed.hash = hash
  return { studio: studio.href, embed: embed.href }
}

export const saveStudioFile = ({ scenes, selected, layers, activeLayer }: StudioState) => {
  const base = { scenes: encodeScenes(scenes), selected }
  if (!layers.length) return JSON.stringify({ version: 1, ...base })
  return JSON.stringify({ version: 2, ...base, layers: layers.map(encodeLayer), activeLayer })
}

export const readStudioFile = (text: string): StudioState | undefined => {
  if (text.length > maxProjectBytes) return
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return
  }
  if (
    !data ||
    typeof data !== 'object' ||
    !('version' in data) ||
    (data.version !== 1 && data.version !== 2) ||
    !('scenes' in data) ||
    typeof data.scenes !== 'string' ||
    !data.scenes.startsWith('#mode=') ||
    data.scenes.length > maxFragment
  )
    return
  const scenes = decodeScenes(data.scenes)
  const selected = 'selected' in data && typeof data.selected === 'number' && scenes[data.selected] ? data.selected : 0
  const layers: StudioLayer[] = []
  let activeLayer = -1
  if (data.version === 2) {
    if (!('layers' in data) || !Array.isArray(data.layers) || data.layers.length > maxStudioLayers) return
    for (const item of data.layers) {
      if (typeof item !== 'string') return
      const layer = decodeLayer(item, layers.length)
      if (!layer) return
      layers.push(layer)
    }
    if ('activeLayer' in data && typeof data.activeLayer === 'number') {
      const layer = layers[data.activeLayer]
      if (layer && !layer.hidden && !layer.locked) activeLayer = data.activeLayer
    }
  }
  return { scenes, layers, selected, activeLayer }
}
