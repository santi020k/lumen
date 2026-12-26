import {
  dotImageSide,
  maxPictureDots,
  normalizeDotComposition,
  pictureCount,
  sampleDotImage
} from '@santi020k/lumen-core/dot-studio'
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
import { exportBackground } from './studio-export.js'
import type { StudioLayer } from './studio-presets.js'

const origin = 'https://docs.example'
const legacy = '#mode=text&word=Luz&next=mode%3Dfield%26pattern%3Dknot'
const packed = (records: number, record = 'AbC-_9xy') => `p1_${record.repeat(records)}`
const packed2 = (records: number, record = 'AbC-_9xyZ') => `p2_${record.repeat(records)}`
/** 36 keyframes, the per-image maximum, alternating density and glow. */
const keyframes = Array.from({ length: 36 }, (_, i) => ({
  property: i % 2 ? 'glow' : 'density',
  at: i / 35,
  value: i % 2 ? i / 3 : 20000 - i * 400
}))

const imageScene = (
  pixels: string,
  mode: StudioScene['mode'] = 'image',
  extra: Record<string, unknown> = {}
): StudioScene => ({
  ...readScene(new URLSearchParams()),
  mode,
  design: normalizeDotComposition({ pattern: 'image', pixels, ...extra })
})
const imageLayer = (
  index: number,
  pixels: string,
  hidden = false,
  extra: Record<string, unknown> = {}
): StudioLayer => ({
  id: `layer-${index}`,
  name: `Portrait ${index + 1}`,
  scene: imageScene(pixels, 'image', extra),
  hidden,
  locked: false
})
const rawScene = (mode: string, pixels: string, extra: Record<string, unknown> = {}) =>
  new URLSearchParams({
    mode,
    tone: 'aurora',
    design: JSON.stringify({ pattern: 'image', pixels, ...extra })
  }).toString()

test('exports only known backgrounds and keeps opaque formats solid', () => {
  for (const format of ['HTML', 'PNG', 'SVG', 'Animated SVG']) {
    expect(exportBackground('transparent', format)).toBe('transparent')
    expect(exportBackground('black', format)).toBe('#000000')
    expect(exportBackground('midnight', format)).toBe('#0b0d1c')
    expect(exportBackground('unexpected', format)).toBe('#0b0d1c')
  }
  for (const format of ['GIF', 'Video', 'Social']) {
    expect(exportBackground('transparent', format)).toBe('#0b0d1c')
    expect(exportBackground('black', format)).toBe('#000000')
  }
})

test('image import keeps isolated highlights, ignores transparency and bounds full photos', () => {
  const frame = new Uint8ClampedArray(dotImageSide * dotImageSide * 4)
  expect(() => sampleDotImage(frame)).toThrow('no visible dots')
  frame.set([255, 5, 10, 255], 0)
  frame.set([255, 255, 255, 0], 100)
  frame.set([12, 200, 40, 255], frame.length - 4)
  const result = sampleDotImage(frame)
  expect(result.density).toBe(2)
  expect(sampleDotImage(frame)).toEqual(result)
  const full = sampleDotImage(frame.fill(255))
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

test('six full p2 image scenes and three layers with 36 keyframes each fit the fragment limit', () => {
  const extra = { keyframes, brilliance: 0.35, bloom: 0.8, exposure: 1.4 }
  const scenes = Array.from({ length: maxStudioScenes }, (_, i) =>
    imageScene(packed2(maxPictureDots, `Scene${i}-_9`), 'image', extra)
  )
  const layers = Array.from({ length: maxStudioLayers }, (_, i) =>
    imageLayer(i, packed2(maxPictureDots, `Layer${i}_-9`), false, extra)
  )
  const project = { scenes, layers, selected: 5, activeLayer: 2 }
  expect(pictureCount(packed2(maxPictureDots))).toBe(maxPictureDots)
  expect(scenes[0]?.design).toMatchObject({ brilliance: 0.35, bloom: 0.8, density: maxPictureDots })
  expect(scenes[0]?.design?.keyframes).toHaveLength(36)
  expect(packedProjectChars(project)).toBe(9 * packed2(maxPictureDots).length)

  const hash = encodeStudioProject(project)
  expect(hash.length).toBeLessThanOrEqual(maxStudioFragmentChars)
  expect(decodeStudioProject(hash)).toEqual({ scenes, layers })

  const links = studioLinks({ studioUrl: '/studio/' }, origin, project)
  expect(links.studio.length).toBeLessThanOrEqual(maxStudioFragmentChars + origin.length + 16)
  expect(openStudioProject({ studioUrl: '/studio/' }, new URL(links.studio))).toEqual({ scenes, layers })
  expect(decodeStudioProject(new URL(links.embed).hash)).toEqual({ scenes, layers })

  const file = saveStudioFile(project)
  expect(file.length).toBeLessThanOrEqual(maxProjectBytes)
  expect(readStudioFile(file)).toEqual(project)
})

test('projects mixing p1 and p2 images round trip each format and color setting unchanged', () => {
  const gray = { saturation: 0, bloomTint: 0 }
  const vivid = { saturation: 1.75, bloomTint: 0.4 }
  const scenes = [
    imageScene(packed(500), 'image', gray),
    imageScene(packed2(500), 'image', { brilliance: 1, bloom: 0, ...vivid })
  ]
  const layers = [
    imageLayer(0, packed2(300, 'Layer0_-9'), false, gray),
    imageLayer(1, packed(300, 'Layer1_-'), false, vivid)
  ]
  const project = { scenes, layers, selected: 1, activeLayer: 0 }
  expect(scenes.map(scene => scene.design?.pixels.slice(0, 3))).toEqual(['p1_', 'p2_'])
  expect(scenes[0]?.design).toMatchObject(gray)
  expect(scenes[1]?.design).toMatchObject(vivid)
  expect(imageScene(packed(10)).design).toMatchObject({ saturation: 1, bloomTint: 1 })
  expect(decodeStudioProject(encodeStudioProject(project))).toEqual({ scenes, layers })
  const links = studioLinks({ studioUrl: '/studio/' }, origin, project)
  expect(openStudioProject({ studioUrl: '/studio/' }, new URL(links.studio))).toEqual({ scenes, layers })
  expect(readStudioFile(saveStudioFile(project))).toEqual(project)
})

test('photo color settings stay within range after decoding untrusted scenes', () => {
  for (const { saturation, ...rest } of [
    { brilliance: 4, bloom: -2, bloomTint: 7, saturation: -3 },
    { brilliance: -1, bloom: 9, bloomTint: -5, saturation: 8 }
  ]) {
    for (const pixels of [packed(10), packed2(10)]) {
      const design = decodeScenes(`#${rawScene('image', pixels, { ...rest, saturation })}`)[0]?.design
      expect(design?.pixels).toBe(pixels)
      for (const value of [design?.brilliance, design?.bloom, design?.bloomTint]) {
        expect(value).toBeTypeOf('number')
        expect(value).toBeGreaterThanOrEqual(0)
        expect(value).toBeLessThanOrEqual(1)
      }
      expect(design?.saturation).toBe(saturation < 0 ? 0 : 2)
    }
  }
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

test('p2 pixels never leak from inactive modes or non-image designs', () => {
  const p2 = packed2(10, 'Secret-_9')
  for (const mode of ['icon', 'signature', 'text', 'field'] as const) {
    expect(encodeScenes([imageScene(p2, mode)])).not.toContain('Secret-_9')
    expect(decodeScenes(`#${rawScene(mode, p2)}`)[0]?.design).toBeUndefined()
    expect(decodeScenes(`${legacy}&next=${encodeURIComponent(rawScene(mode, p2))}`)).toHaveLength(2)
    expect(readStudioFile(JSON.stringify({ version: 2, scenes: legacy, layers: [rawScene(mode, p2)] }))).toBeUndefined()
  }
  const offPattern = rawScene('image', p2, { pattern: 'spectrum' })
  expect(decodeScenes(`#${offPattern}`)[0]?.design).toBeUndefined()
  expect(readStudioFile(JSON.stringify({ version: 2, scenes: legacy, layers: [offPattern] }))).toBeUndefined()
})

test('corrupt, mixed-format or oversized packed data is rejected whole instead of truncated', () => {
  for (const pixels of [
    packed(maxPictureDots + 1),
    `${packed(3)}abc`,
    packed(3, 'AbC+_9xy'),
    packed2(maxPictureDots + 1),
    `${packed2(3)}ab`,
    packed2(3, 'AbC+_9xyZ'),
    `p2_${'AbC-_9xy'.repeat(3)}`,
    `p1_${'AbC-_9xyZ'.repeat(3)}`,
    `p3_${'AbC-_9xyZ'.repeat(3)}`
  ]) {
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
  const image2 = imageScene(packed2(maxPictureDots), 'image', { keyframes })
  const padded2 = `${encodeScenes([image2])}&pad=${'x'.repeat(maxLegacyFragmentChars)}&layer=mode%3Dtext`
  expect(decodeStudioProject(padded2)).toEqual({ scenes: [image2], layers: [] })
  const file2 = JSON.stringify({ version: 1, scenes: encodeScenes([image2]), note: longNote })
  expect(readStudioFile(file2)).toBeUndefined()
})
