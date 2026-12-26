import { pictureCount } from '@santi020k/lumen-core/dot-studio'
import { expect, test } from 'vitest'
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
