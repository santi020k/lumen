import { maxPictureDots, normalizeDotComposition, pictureCount } from '@santi020k/lumen-core/dot-studio'
import { expect, test } from 'vitest'
import {
  decodeScenes,
  encodeScenes,
  maxImageSceneChars,
  maxLegacyFragmentChars,
  maxStudioFragmentChars,
  maxStudioScenes,
  readScene,
  type StudioScene
} from './dot-studio-scenes.js'
import {
  decodeStudioProject,
  encodeStudioProject,
  maxLegacyProjectBytes,
  maxProjectBytes,
  maxStudioLayers,
  openStudioProject,
  packedProjectChars,
  readStudioFile,
  saveStudioFile,
  studioLinks
} from './studio-document.js'
import type { StudioLayer } from './studio-presets.js'
import { pictureSide, sampleDetail } from './studio-sampling.js'

const origin = 'https://docs.example'
const legacy = '#mode=text&word=Luz&next=mode%3Dfield%26pattern%3Dknot'
const packed = (records: number, record = 'AbC-_9xy') => `p1_${record.repeat(records)}`

const imageScene = (pixels: string, mode: StudioScene['mode'] = 'image'): StudioScene => ({
  ...readScene(new URLSearchParams()),
  mode,
  design: normalizeDotComposition({ pattern: 'image', pixels })
})
const imageLayer = (index: number, pixels: string, hidden = false): StudioLayer => ({
  id: `layer-${index}`,
  name: `Portrait ${index + 1}`,
  scene: imageScene(pixels),
  hidden,
  locked: false
})
const rawScene = (mode: string, pixels: string) =>
  new URLSearchParams({ mode, tone: 'aurora', design: JSON.stringify({ pattern: 'image', pixels }) }).toString()

test('image import keeps isolated highlights, ignores transparency and bounds full photos', () => {
  const frame = new Uint8ClampedArray(pictureSide * pictureSide * 4)
  expect(() => sampleDetail(frame)).toThrow('no visible dots')
  frame.set([255, 5, 10, 255], 0)
  frame.set([255, 255, 255, 0], 100)
  frame.set([12, 200, 40, 255], frame.length - 4)
  const result = sampleDetail(frame)
  expect(result.density).toBe(2)
  expect(sampleDetail(frame)).toEqual(result)
  const full = sampleDetail(frame.fill(255))
  expect(full.density).toBeGreaterThan(10000)
  expect(full.density).toBeLessThanOrEqual(maxPictureDots)
  expect(pictureCount(full.pixels)).toBe(full.density)
})

test('six full image scenes and three image layers round trip through links, embeds and files', () => {
  const scenes = Array.from({ length: maxStudioScenes }, (_, i) => imageScene(packed(maxPictureDots, `Scene${i}-_`)))
  const layers = Array.from({ length: maxStudioLayers }, (_, i) => imageLayer(i, packed(maxPictureDots, `Layer${i}_-`)))
  const project = { scenes, layers, selected: 5, activeLayer: 2 }
  expect(packedProjectChars(project)).toBe(9 * packed(maxPictureDots).length)

  const hash = encodeStudioProject(project)
  expect(hash.length).toBeLessThanOrEqual(maxStudioFragmentChars)
  expect(decodeStudioProject(hash)).toEqual({ scenes, layers })

  const links = studioLinks({ studioUrl: '/studio/' }, origin, project)
  expect(openStudioProject({ studioUrl: '/studio/' }, new URL(links.studio))).toEqual({ scenes, layers })
  expect(decodeStudioProject(new URL(links.embed).hash)).toEqual({ scenes, layers })
  expect(links.studio.length - packedProjectChars(project)).toBeLessThan(maxLegacyFragmentChars)

  const file = saveStudioFile(project)
  expect(file.length).toBeLessThanOrEqual(maxProjectBytes)
  expect(readStudioFile(file)).toEqual(project)
})

test('hidden image layers stay in local files and out of shared links', () => {
  const secret = packed(4000, 'Hidden00')
  const project = {
    scenes: [imageScene(packed(4000))],
    layers: [imageLayer(0, secret, true), imageLayer(1, packed(4000, 'Shown-01'))],
    selected: 0,
    activeLayer: 1
  }
  const hash = encodeStudioProject(project)
  expect(hash).not.toContain('Hidden00')
  expect(decodeStudioProject(hash).layers.map(layer => layer.name)).toEqual(['Portrait 2'])
  expect(readStudioFile(saveStudioFile(project))?.layers[0]?.scene.design?.pixels).toBe(secret)
})

test('packed pixels are shared only from active image scenes', () => {
  const icon = imageScene(packed(10), 'icon')
  const text = imageScene(packed(10), 'text')
  for (const scene of [icon, text]) expect(encodeScenes([scene])).not.toContain('AbC-_9xy')
  expect(decodeScenes(`#${rawScene('icon', packed(10))}`)[0]?.design).toBeUndefined()
})

test('corrupt or oversized packed data is rejected whole instead of truncated', () => {
  for (const pixels of [packed(maxPictureDots + 1), `${packed(3)}abc`, packed(3, 'AbC+_9xy')]) {
    const scene = rawScene('image', pixels)
    expect(decodeScenes(`#${scene}`)[0]?.design).toBeUndefined()
    expect(decodeScenes(`${legacy}&next=${encodeURIComponent(scene)}`)).toHaveLength(2)
    const file = JSON.stringify({ version: 2, scenes: legacy, layers: [scene] })
    expect(readStudioFile(file)).toBeUndefined()
  }
  const oversized = `${rawScene('image', packed(maxPictureDots))}&pad=${'x'.repeat(maxImageSceneChars)}`
  expect(decodeScenes(`${legacy}&next=${encodeURIComponent(oversized)}`)).toHaveLength(2)
  expect(readStudioFile(JSON.stringify({ version: 2, scenes: legacy, layers: [oversized] }))).toBeUndefined()
  const fakeImage = `mode=image&tone=aurora&name=${'x'.repeat(100000)}`
  expect(readStudioFile(JSON.stringify({ version: 2, scenes: legacy, layers: [fakeImage] }))).toBeUndefined()
})

test('inputs without packed images keep the legacy size limits', () => {
  const longNote = 'x'.repeat(maxLegacyProjectBytes)
  expect(readStudioFile(JSON.stringify({ version: 1, scenes: legacy, note: longNote }))).toBeUndefined()
  const longScenes = `${legacy}&pad=${'x'.repeat(maxLegacyFragmentChars)}`
  expect(readStudioFile(JSON.stringify({ version: 1, scenes: longScenes }))).toBeUndefined()
  expect(decodeStudioProject(`${longScenes}&layer=mode%3Dtext`).layers).toEqual([])
  const image = imageScene(packed(maxPictureDots))
  const padded = `${encodeScenes([image])}&pad=${'x'.repeat(maxLegacyFragmentChars)}&layer=mode%3Dtext`
  expect(decodeStudioProject(padded).layers).toEqual([])
  expect(decodeStudioProject(padded).scenes).toEqual([image])
})
