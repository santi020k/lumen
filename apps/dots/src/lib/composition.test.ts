import { expect, test } from 'vitest'
import { openStudioProject } from '../../../docs/src/lib/studio-document'
import { projectFor } from '../../../docs/src/lib/studio-presets'
import { composition, forms } from './composition'
import { palettes, sampleWord } from './wordmark'

test('Studio restores the preview, including the selected shape, palette and private text', () => {
  for (const [index, form] of forms.entries()) {
    const text = 'Luz & 星 #6'
    const { config, href } = composition(text, 1, index)
    const url = new URL(href, 'https://dots.example')
    expect(url.search).toBe('')
    expect(url.pathname).toBe('/studio')
    const { scenes, layers } = openStudioProject({ studioUrl: '/studio' }, url)
    expect(scenes[0]?.word).toBe(text)
    expect(layers[0]?.name).toBe(form.name)
    expect(layers[0]?.scene.design?.colors).toEqual(palettes[1]?.colors)
    expect(JSON.stringify(projectFor(scenes, layers))).toBe(config)
  }
})

test('an empty word uses the same default in the editor and finale', () => {
  expect(composition(' ', 0, 0)).toEqual(composition(sampleWord, 0, 0))
})
