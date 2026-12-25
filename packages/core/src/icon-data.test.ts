import { icons } from '@lucide/icons'
import { expect, test } from 'vitest'

import manifest from '../package.json' with { type: 'json' }
import * as iconData from './icon-data.generated.js'
import { lumenIconLoaders } from './icon-loaders.generated.js'

const removedLegacyNames = ['ArchiveRestore', 'Bold', 'CircleAlert', 'Heading', 'Music2', 'Trash2', 'TriangleAlert']
const canonicalNames = [
  'ArchiveArrowUp',
  'LetterB',
  'CircleExclamationPoint',
  'LetterH',
  'EighthNote',
  'Trash',
  'TriangleExclamationPoint'
]

test('static icon exports omit legacy renamed Lucide names', () => {
  for (const name of removedLegacyNames) expect(iconData).not.toHaveProperty(name)
})

test('static icon exports provide the canonical Lucide names', () => {
  for (const name of canonicalNames) expect(iconData).toHaveProperty(name)
})

test('generated static definitions and lazy modules cover the pinned catalog', async () => {
  const definitions = new Map(Object.entries(iconData))
  const lazyDefinitions = new Map(
    await Promise.all(
      Object.entries(lumenIconLoaders).map(async ([name, load]) => [name, (await load()).default] as const)
    )
  )

  for (const [name, icon] of Object.entries(icons)) {
    if (!icon.name) throw new Error(`Missing catalog name for ${name}`)

    const definition = definitions.get(name)

    expect(definition).toEqual(icon)
    expect(lazyDefinitions.get(icon.name)).toEqual(icon)

    // One object would mean one shared file. Vite's development server requests each lazy file by itself,
    // so a page with one static icon would then make 2,200 requests.
    expect(lazyDefinitions.get(icon.name)).not.toBe(definition)
  }

  expect(Object.keys(lumenIconLoaders).sort()).toEqual(
    Object.values(icons)
      .map(icon => icon.name)
      .sort()
  )
  // This test loads each of the 2,199 files.
}, 30_000)

test('consumers do not need the Lucide generator dependency', () => {
  expect(manifest).toHaveProperty(['devDependencies', '@lucide/icons'])
  for (const section of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
    expect(manifest).not.toHaveProperty([section, '@lucide/icons'])
  }
})
