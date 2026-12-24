import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

import { expect, test } from 'vitest'

import { lumenComponentStyles, styleParts } from '../../../../examples/astro-starter/src/lib/lumen-styles'

const adapter = dirname(createRequire(import.meta.url).resolve('@santi020k/lumen-astro/package.json'))
const plugin = lumenComponentStyles(import.meta.url)
const importer = join(adapter, 'components', 'Button.astro').replaceAll('\\', '/')

const importsFor = (name: string) => {
  const id = plugin.resolveId(`../styles/components/${name}.css`, importer)
  if (!id) throw new Error(`Missing component styles for ${name}`)
  return plugin.load(id)?.split('\n') ?? []
}

test('gives shared button dependencies the same module IDs and preserves adapter overrides', () => {
  const button = importsFor('button')
  const device = importsFor('device-frame')

  expect(button).toHaveLength(2)
  expect(button[0]).toContain('/styles/parts/button.css')
  expect(importsFor('share-links').slice(0, button.length)).toEqual(button)
  expect(device).toHaveLength(2)
  expect(device[0]).toContain('/styles/parts/device-frame.css')
  expect(device[1]).toContain('/styles/parts/device-frame.css')
  expect(device[1]).not.toBe(device[0])
})

test('keeps ordinary stylesheets and unknown entry formats intact', () => {
  const entry = readFileSync(join(adapter, 'styles', 'components', 'button.css'), 'utf8')
  const core = '@santi020k/lumen-core/styles/components/button.css'

  expect(plugin.resolveId('../styles/components/button.css', '/src/Page.astro')).toBeUndefined()
  expect(plugin.resolveId('../styles/lumen.css', importer)).toBeUndefined()
  expect(styleParts(entry, core)).toEqual([])
  expect(styleParts(`${entry}\n.button { color: red }`, core)).toBeUndefined()
  expect(styleParts(entry, `${core}.bak`)).toBeUndefined()
})
