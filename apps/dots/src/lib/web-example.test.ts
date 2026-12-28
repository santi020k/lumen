import { pictureCount, readDotProject } from '@santi020k/lumen-core/dot-studio'
import { expect, test } from 'vitest'
import { imagePalettes } from '../../../docs/src/lib/studio-photo-controls.js'
import { galleryPresets, sculptures } from '../data/art.js'
import { readSharedProject, webExample } from './web-example.js'

test('pasted projects keep private scenes ahead of public presets and retain the sequence', () => {
  const project = readSharedProject(
    'https://dots.example/studio?mode=field#mode=text&word=Hi&next=mode%3Dtext%26word%3DBye'
  )
  expect(project?.scenes.map(scene => scene.text)).toEqual(['Hi', 'Bye'])
  expect(readSharedProject('/dots?mode=field&pattern=orbit')?.scenes[0]?.pattern).toBe('orbit')
  expect(readSharedProject('/dots#mode=text&word=Hola')?.scenes[0]?.text).toBe('Hola')
})

test('ignores unrelated links and quotes untrusted scene text for the code sample', () => {
  expect(readSharedProject('/explore#mode=text')).toBeUndefined()
  expect(readSharedProject('/dots#effects')).toBeUndefined()
  expect(readSharedProject('/studio?mode=nope')).toBeUndefined()
  expect(readSharedProject(`/studio#mode=text&word=${'x'.repeat(600000)}`)).toBeUndefined()
  expect(webExample({ pattern: 'text', text: '</script><script>' })).not.toContain('<')
})

test('previews the same layers and scenes as Studio for both gallery and shared links', () => {
  const portrait = readSharedProject('/studio?preset=afterglow')
  const afterglow = portrait?.scenes[0]
  expect(afterglow).toMatchObject({ pattern: 'image', gesture: 'swirl' })
  expect(afterglow?.pixels.startsWith('p2_')).toBe(true)
  expect(afterglow?.density).toBe(pictureCount(afterglow?.pixels ?? ''))
  expect(afterglow?.density).toBeGreaterThanOrEqual(12000)
  expect(afterglow?.density).toBeLessThanOrEqual(20000)
  expect(portrait?.layers.map(layer => layer.pattern)).toEqual(['fireflies', 'starfield'])
  const art = readSharedProject('/studio?preset=cosmic-lumen')
  expect(art?.layers.map(layer => layer.pattern)).toEqual(['starfield', 'galaxy'])
  expect(readSharedProject('/studio?preset=lumen-in-motion')?.scenes.length).toBeGreaterThan(1)
  const custom = readSharedProject('/dots?preset=cosmic-lumen#mode=text&word=Hi&layer=mode%3Dfield%26pattern%3Dknot')
  expect(custom?.scenes[0]?.text).toBe('Hi')
  expect(custom?.layers.map(layer => layer.pattern)).toEqual(['knot'])
  expect(readSharedProject('/studio?preset=missing')).toBeUndefined()
})

test('each opening sculpture carries its shape and palette into Studio', () => {
  for (const item of sculptures) {
    const scene = readSharedProject(item.href)?.scenes[0]
    expect(scene).toMatchObject({ pattern: item.art.pattern, colors: item.art.colors })
  }
})

test('Solar Tide opens the same full-density ribbon in Studio', () => {
  const tide = galleryPresets.find(item => item.href === '/studio?preset=solar-tide')
  if (!tide) throw new Error('Missing Solar Tide preset')
  const config = readDotProject(tide.config)
  expect(config).toEqual(readSharedProject(tide.href))
  expect(config.scenes[0]).toMatchObject({ pattern: 'ribbon', density: 16800, gesture: 'swirl' })
})

test('the homepage Afterglow matches the Studio preset, including its subtle rightward flow', () => {
  const portrait = galleryPresets.find(item => item.name === 'Afterglow')
  if (!portrait) throw new Error('Missing Afterglow preset')
  expect(portrait.href).toBe('/studio?preset=afterglow')
  const studio = readSharedProject(portrait.href)
  const home = readDotProject(portrait.config)
  expect(home).toEqual(studio)
  expect(home.scenes[0]).toMatchObject({ imageStyle: 'afterglow', flowDirection: 0, flow: 0.22 })
  expect(home.layers.map(layer => layer.pattern)).toEqual(['fireflies', 'starfield'])
  for (const [key, palette] of Object.entries(imagePalettes)) {
    const link = `${portrait.href}&palette=${key}`
    const preview = readSharedProject(link)
    expect(preview).toEqual({ ...home, scenes: [{ ...home.scenes[0], ...palette }] })
    expect(readSharedProject(`${link}&upload=1`)).toEqual(preview)
  }
  expect(readSharedProject(`${portrait.href}&palette=unknown`)).toEqual(home)
})
