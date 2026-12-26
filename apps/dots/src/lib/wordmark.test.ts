import { expect, test } from 'vitest'
import { openStudioProject } from '../../../docs/src/lib/studio-document.js'
import { studioArt } from '../../../docs/src/lib/studio-presets.js'
import { palettes, sampleWord, wordmark } from './wordmark.js'

test('a wordmark opens in Studio with the same text and colors without sending them to the server', () => {
  const text = '¡Luz! #2 & 七'
  for (const [index, palette] of palettes.entries()) {
    const { href, config } = wordmark(text, index)
    const url = new URL(href, 'https://dots.example')
    expect(url.pathname).toBe('/studio')
    expect(url.search).toBe('')
    const [scene] = openStudioProject({ studioUrl: '/studio' }, url).scenes
    if (!scene) throw new Error('Missing wordmark')
    expect(scene.mode).toBe('text')
    expect(scene.word).toBe(text)
    expect(new URLSearchParams(url.hash.slice(1)).get('design')).toBe(config)
    expect(studioArt(scene)).toMatchObject({ text, colors: palette.colors, pattern: 'magnet', gesture: 'magnet' })
  }
})

test('clearing the input restores the sample word without losing the selected palette', () => {
  expect(wordmark('    ', 2)).toEqual(wordmark(sampleWord, 2))
  expect(wordmark('A', -1)).toEqual(wordmark('A', 0))
})
