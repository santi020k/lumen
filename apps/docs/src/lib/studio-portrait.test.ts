import {
  type DotInk,
  dotImageSide,
  maxPictureDots,
  normalizeDotComposition,
  pictureCount,
  readDotProject,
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
import { exportBackground, stillPortrait, svgLayers } from './studio-export.js'
import {
  flowDirectionKey,
  imagePalette,
  imagePalettes,
  matchImagePalette,
  photoControls,
  photoControlText,
  readImagePalette
} from './studio-photo-controls.js'
import { photoImport, readImageStyle, readUploadIntent, withoutUploadIntent } from './studio-photo-import.js'
import { afterglowImageStyle, presetProject, presets, type StudioLayer, studioArt } from './studio-presets.js'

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

test('animated SVG can hold a detailed still portrait over moving layers, but keeps motion in the timeline', () => {
  const art = { pattern: 'image', pixels: packed2(12000), gesture: 'swirl' }
  const project = readDotProject({ scenes: [art], layers: [{ pattern: 'fireflies' }] })
  expect(stillPortrait(project)).toBe(project.scenes[0])
  expect(stillPortrait(readDotProject({ scenes: [art, art] }))).toBeUndefined()
  expect(stillPortrait(readDotProject({ ...art, gravity: 0.5 }))).toBeUndefined()
  expect(stillPortrait(readDotProject({ ...art, turbulence: 0.25 }))).toBeUndefined()
  expect(stillPortrait(readDotProject({ ...art, keyframes }))).toBeUndefined()
  expect(stillPortrait(readDotProject({ ...art, pixels: '' }))).toBeUndefined()
})

test('vector lighting stays on its layer and reuses one definition across animation frames', () => {
  const dot: DotInk = { x: 10, y: 20, radius: 2, alpha: 1, paint: '#ff6633', shape: 'circle' }
  const lighting = { span: 4, glow: 0.25, bloom: 0.8, tint: 0.5, color: 0xff9900 }
  const lit = { ...dot, lighting }
  const filters = new Map<string, string>()
  const plain = svgLayers([dot], filters)
  expect(filters.size).toBe(0)
  const group = svgLayers([lit, lit], filters)
  expect(group).toBe(`<g filter="url(#light-0)">${plain}${plain}</g>`)
  expect(svgLayers([dot, lit, lit, dot], filters)).toBe(plain + group + plain)
  expect(svgLayers([lit, { ...dot, lighting: { ...lighting } }], filters)).toBe(svgLayers([lit], filters).repeat(2))
  expect(filters.size).toBe(1)
  const [definition] = filters.keys()
  expect(definition).toContain('feGaussianBlur')
  expect(definition).toContain('feColorMatrix')
  expect(definition).not.toContain('<image')
  svgLayers([{ ...dot, lighting: { ...lighting, bloom: 0 } }], filters)
  expect(filters.size).toBe(2)
  expect([...filters.keys()][1]).not.toContain('feColorMatrix')
})

test('vector network strokes follow their layer and keep width, opacity, paint and geometry', () => {
  const dot: DotInk = { x: 10, y: 20, radius: 2, alpha: 1, paint: '#ff6633', shape: 'circle' }
  const later: DotInk = { ...dot, x: 30 }
  const network: NonNullable<DotInk['network']> = {
    segments: [
      [1, 2, 3, 4],
      [5.5, 6, 7, 8]
    ],
    paint: '#33ccff',
    alpha: 0.5,
    width: 1.5
  }
  const filters = new Map<string, string>()
  const before = svgLayers([dot], filters)
  const after = svgLayers([later], filters)
  const output = svgLayers([{ ...dot, network }, later], filters)
  expect(output.startsWith(before)).toBe(true)
  expect(output.endsWith(after)).toBe(true)
  const stroke = output.slice(before.length, output.length - after.length)
  expect(stroke.match(/<path /gu)).toHaveLength(1)
  expect(stroke).toContain('d="M1.0 2.0L3.0 4.0M5.5 6.0L7.0 8.0"')
  expect(stroke).toContain('fill="none"')
  expect(stroke).toContain('stroke="#33ccff"')
  expect(stroke).toContain('stroke-width="1.5"')
  expect(stroke).toContain('opacity="0.5"')
  expect(filters.size).toBe(0)
})

test('animated SVG writes each flowing dot once and moves shared drift bands together', () => {
  const dot: DotInk = { x: 10, y: 20, radius: 2, alpha: 1, paint: '#ff6633', shape: 'circle' }
  const drift = (seconds: number) => ({ x: seconds * 2, y: -seconds })
  const lift = (seconds: number) => ({ x: 0, y: seconds })
  const dots = [{ ...dot, drift }, dot, { ...dot, x: 30, drift }, { ...dot, drift: lift }]
  const count = (text: string, part: string) => text.split(part).length - 1
  const moving = svgLayers(dots, new Map(), 2)
  expect(count(moving, '<circle')).toBe(dots.length)
  expect(count(moving, '<animateTransform')).toBe(2)
  expect(count(moving, 'dur="2s"')).toBe(2)
  const values = [...moving.matchAll(/values="([^"]*)"/gu)].map(match => match[1]?.split(';') ?? [])
  expect(values.map(list => list.length)).toEqual([31, 31])
  expect(values[0]?.[0]).toBe('0.00 0.00')
  expect(values[0]?.at(-1)).toBe('4.00 -2.00')
  expect(values[1]?.at(-1)).toBe('0.00 2.00')
  // Without a duration, the same marks stay still and in their original order.
  const still = svgLayers([dot, dot, { ...dot, x: 30 }, dot], new Map())
  expect(svgLayers(dots, new Map())).toBe(still)
  expect(count(still, '<animateTransform')).toBe(0)
  const lighting = { span: 4, glow: 0.25, bloom: 0.8, tint: 0.5, color: 0xff9900 }
  const filters = new Map<string, string>()
  const lit = svgLayers(
    [
      { ...dot, lighting, drift },
      { ...dot, lighting, drift }
    ],
    filters,
    2
  )
  expect(lit.startsWith('<g filter="url(#light-0)"><g><animateTransform')).toBe(true)
  expect(count(lit, '<animateTransform')).toBe(1)
  expect(filters.size).toBe(1)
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

/** Mirrors Studio's image upload: sample, choose settings, merge over the current design. */
const importInto = (scene: StudioScene, style: 'photo' | 'afterglow', count = 800) => {
  const before = studioArt(scene)
  const data = { pixels: packed2(count, 'Fresh0-_9'), density: count }
  return normalizeDotComposition({ ...before, ...photoImport(before, data, style) })
}
const withMotion = (scene: StudioScene): StudioScene => ({ ...scene, effect: 'fade', duration: 600 })
const motionKeys = [{ property: 'glow', at: 0.5, value: 3 }]

test('the import style choice falls back to Photo for unknown values', () => {
  expect(readImageStyle('afterglow')).toBe('afterglow')
  for (const value of ['photo', 'Afterglow', '', undefined]) expect(readImageStyle(value)).toBe('photo')
})

test('a first Afterglow import applies the preset look, clears backdrop and dispersion and keeps motion', () => {
  const empty = withMotion(
    imageScene('', 'image', { backdrop: 0.4, dispersion: 0.3, keyframes: motionKeys, seconds: 5 })
  )
  const design = importInto(empty, 'afterglow')
  expect(design).toMatchObject({
    ...afterglowImageStyle,
    imageStyle: 'afterglow',
    scale: 1.23,
    gesture: 'swirl',
    backdrop: 0,
    dispersion: 0,
    density: 800,
    seconds: 5,
    keyframes: studioArt(empty).keyframes
  })
  expect(design.keyframes).toHaveLength(1)
  expect(design.pixels).toBe(packed2(800, 'Fresh0-_9'))
  expect(studioArt({ ...empty, design })).toMatchObject({ effect: 'fade', duration: 0.6 })
})

test('switching an existing photo to Afterglow on a new upload resets it to the preset look', () => {
  const photo = imageScene(packed2(500), 'image', {
    imageStyle: 'photo',
    exposure: 2,
    tint: 1,
    backdrop: 0.5,
    dispersion: 0.2,
    density: 250,
    keyframes: motionKeys
  })
  expect(importInto(photo, 'afterglow')).toMatchObject({
    ...afterglowImageStyle,
    tint: 0,
    backdrop: 0,
    dispersion: 0,
    density: 800,
    keyframes: studioArt(photo).keyframes
  })
})

test('same-style replacements keep edits and scale density, including customized Afterglow and legacy images', () => {
  const custom = imageScene(packed2(500), 'image', {
    ...afterglowImageStyle,
    exposure: 1.8,
    backdrop: 0.4,
    scale: 1.5,
    density: 250
  })
  expect(importInto(custom, 'afterglow')).toMatchObject({
    imageStyle: 'afterglow',
    exposure: 1.8,
    backdrop: 0.4,
    scale: 1.5,
    density: 400
  })
  // Images saved before import styles existed count as photos.
  const legacyImage = imageScene(packed(500), 'image', { exposure: 1.4, size: 2.2 })
  expect(legacyImage.design?.imageStyle).toBeUndefined()
  expect(importInto(legacyImage, 'photo')).toMatchObject({
    imageStyle: 'photo',
    exposure: 1.4,
    size: 2.2,
    density: 800
  })
})

test('standard imports keep the old defaults and return to neutral grading after Afterglow', () => {
  const defaults = { imageStyle: 'photo', scale: 1.2, size: 1.5, glow: 2, brilliance: 0.5, gesture: 'swirl' }
  expect(importInto(imageScene(''), 'photo')).toMatchObject({ ...defaults, density: 800 })
  const glowing = withMotion(imageScene(packed2(500), 'image', { ...afterglowImageStyle, keyframes: motionKeys }))
  const design = importInto(glowing, 'photo')
  expect(design).toMatchObject({ ...defaults, keyframes: studioArt(glowing).keyframes })
  expect(studioArt({ ...glowing, design })).toMatchObject({ effect: 'fade', duration: 0.6 })
  for (const { key, initial } of photoControls) expect(design[key]).toBe(key === 'brilliance' ? 0.5 : initial)
})

test('image controls offer Direction in degrees, Flow and Dispersion with neutral defaults', () => {
  const control = (key: string) => photoControls.find(item => item.key === key)
  expect(control(flowDirectionKey)).toMatchObject({ label: 'Direction', min: 0, max: 360, step: 1, initial: 0 })
  expect(control('flow')).toMatchObject({ label: 'Flow', min: 0, max: 1, initial: 0 })
  expect(control('dispersion')).toMatchObject({ label: 'Dispersion', min: 0, max: 1, initial: 0 })
  expect(new Set(photoControls.map(item => item.key)).size).toBe(photoControls.length)
  expect(photoControls.map(item => item.label)).not.toContain('Disperse right')
  expect(photoControlText({ unit: '°' }, 89.6)).toBe('90°')
  expect(photoControlText({ unit: '%' }, 0.22)).toBe('22%')
  expect(photoControlText({ unit: '×' }, 1.5)).toBe('1.5×')
})

test('Afterglow starts with subtle rightward flow while photo imports and older images stay still', () => {
  expect(afterglowImageStyle).toMatchObject({ [flowDirectionKey]: 0, flow: 0.22 })
  expect(importInto(imageScene(''), 'afterglow')).toMatchObject({ [flowDirectionKey]: 0, flow: 0.22 })
  const glowing = imageScene(packed2(500), 'image', { ...afterglowImageStyle, [flowDirectionKey]: 135, flow: 0.6 })
  expect(importInto(glowing, 'afterglow')).toMatchObject({ [flowDirectionKey]: 135, flow: 0.6 })
  expect(importInto(glowing, 'photo')).toMatchObject({ [flowDirectionKey]: 0, flow: 0 })
  expect(imageScene(packed(10)).design).toMatchObject({ [flowDirectionKey]: 0, flow: 0 })
  const layers = [imageLayer(0, packed2(200, 'Layer0_-9'), false, { [flowDirectionKey]: 270, flow: 0.4 })]
  const project = { scenes: [glowing], layers, selected: 0, activeLayer: -1 }
  expect(readStudioFile(saveStudioFile(project))).toEqual(project)
  expect(decodeStudioProject(encodeStudioProject(project))).toEqual({ scenes: [glowing], layers })
})

test('image palettes only set grading fields, stay editable and Original restores the import look', () => {
  const afterglow = studioArt(imageScene(packed2(500), 'image', { ...afterglowImageStyle, exposure: 1.4 }))
  expect(matchImagePalette(afterglow)).toBe('original')
  for (const id of ['gold', 'ultraviolet', 'monochrome'] as const) {
    const graded = normalizeDotComposition({ ...afterglow, ...imagePalette(afterglow, id) })
    expect(graded).toMatchObject({ ...imagePalettes[id], exposure: 1.4, flow: 0.22, pixels: afterglow.pixels })
    expect(matchImagePalette(graded)).toBe(id)
    // Any edit after applying a palette reads as Custom.
    expect(matchImagePalette({ ...graded, saturation: 0.5 })).toBe('custom')
    const restored = normalizeDotComposition({ ...graded, ...imagePalette(graded, 'original') })
    expect(restored).toEqual(afterglow)
  }
  const custom = { ...afterglow, colors: ['#112233', '#445566', '#778899'] }
  expect(imagePalette(custom, 'custom')).toEqual({ colors: custom.colors, tint: 0.6 })
  expect(imagePalette({ ...custom, tint: 0.9 }, 'custom').tint).toBe(0.9)

  const photo = importInto(imageScene(''), 'photo')
  expect(matchImagePalette(photo)).toBe('original')
  const gold = normalizeDotComposition({ ...photo, ...imagePalette(photo, 'gold') })
  expect(normalizeDotComposition({ ...gold, ...imagePalette(gold, 'original') })).toMatchObject({
    tint: 0,
    saturation: 1,
    bloomTint: 1
  })
  const gray = normalizeDotComposition({ ...photo, ...imagePalette(photo, 'monochrome') })
  const original = normalizeDotComposition({ ...gray, ...imagePalette(gray, 'original') })
  expect(matchImagePalette(original)).toBe('original')
  expect(imagePalette(original, 'custom').colors).not.toEqual(gray.colors)
  expect(readImagePalette('Gold')).toBe('original')
  expect(readImagePalette('ultraviolet')).toBe('ultraviolet')
})

test('Custom stays selected after each preset, restores color after Monochrome and keeps custom edits', () => {
  const choose = (art: ReturnType<typeof studioArt>, id: Parameters<typeof imagePalette>[1]) =>
    normalizeDotComposition({ ...art, ...imagePalette(art, id) })
  for (const style of ['afterglow', 'photo'] as const) {
    const art = importInto(imageScene(''), style)
    for (const id of ['gold', 'ultraviolet', 'monochrome'] as const) {
      const custom = choose(choose(art, id), 'custom')
      expect(matchImagePalette(custom)).toBe('custom')
      expect(custom).toMatchObject({ saturation: 1, bloomTint: 1, flow: art.flow, pixels: art.pixels })
      expect(custom.tint).toBeGreaterThanOrEqual(0.6)
      expect(custom.colors).toEqual(id === 'monochrome' ? afterglowImageStyle.colors : imagePalettes[id].colors)
      // Choosing Custom again leaves the result alone.
      expect(choose(custom, 'custom')).toEqual(custom)
    }
  }
  const edited = {
    ...choose(importInto(imageScene(''), 'afterglow'), 'custom'),
    colors: ['#102030', '#405060', '#708090'],
    saturation: 1.4,
    bloomTint: 0.3,
    tint: 0.8
  }
  expect(matchImagePalette(edited)).toBe('custom')
  expect(choose(edited, 'custom')).toEqual(edited)
  // Even edits that start from preset stops stay put.
  const goldEdit = { ...choose(importInto(imageScene(''), 'photo'), 'gold'), saturation: 0.4 }
  expect(choose(goldEdit, 'custom')).toMatchObject({ colors: imagePalettes.gold.colors, saturation: 0.4, tint: 0.7 })
})

test('the Try your photo link focuses the picker once and keeps the preset address', () => {
  const url = new URL(`${origin}/studio?preset=afterglow&upload=1#top`)
  expect(readUploadIntent(url)).toBe(true)
  expect(withoutUploadIntent(url)).toBe('/studio?preset=afterglow#top')
  for (const value of ['0', 'true', ''])
    expect(readUploadIntent(new URL(`${origin}/studio?upload=${value}`))).toBe(false)
  const opened = openStudioProject({ studioUrl: '/studio' }, url)
  expect(opened.layers).toHaveLength(2)
  expect(opened.scenes[0]?.design).toMatchObject({ imageStyle: 'afterglow', flow: 0.22 })
  expect(opened).toEqual(openStudioProject({ studioUrl: '/studio' }, new URL(`${origin}/studio?preset=afterglow`)))
})

test('the Afterglow preset uses the shared style and the style marker round trips through links and files', () => {
  const preset = presets.find(item => item.id === 'afterglow')
  if (!preset) throw new Error('Missing Afterglow preset')
  expect(preset.art).toMatchObject({ ...afterglowImageStyle, effect: 'fade', duration: 0.6 })
  expect(presetProject(preset).scenes[0]?.design?.imageStyle).toBe('afterglow')
  expect(imageScene('', 'image', { imageStyle: 'afterglow' }).design?.imageStyle).toBeUndefined()

  const scenes = [
    imageScene(packed2(300), 'image', { imageStyle: 'afterglow' }),
    imageScene(packed2(300, 'Second-_9'), 'image', { imageStyle: 'photo' }),
    imageScene(packed(300))
  ]
  const layers = [imageLayer(0, packed2(200, 'Layer0_-9'), false, { imageStyle: 'afterglow' })]
  const project = { scenes, layers, selected: 0, activeLayer: -1 }
  expect(scenes.map(scene => scene.design?.imageStyle)).toEqual(['afterglow', 'photo', undefined])
  expect(decodeStudioProject(encodeStudioProject(project))).toEqual({ scenes, layers })
  const links = studioLinks({ studioUrl: '/studio/' }, origin, project)
  expect(openStudioProject({ studioUrl: '/studio/' }, new URL(links.studio))).toEqual({ scenes, layers })
  expect(decodeStudioProject(new URL(links.embed).hash)).toEqual({ scenes, layers })
  expect(readStudioFile(saveStudioFile(project))).toEqual(project)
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
