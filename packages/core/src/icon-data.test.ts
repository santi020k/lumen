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
  const loaders = new Map(Object.entries(lumenIconLoaders))

  for (const [name, icon] of Object.entries(icons)) {
    if (!icon.name) throw new Error(`Missing catalog name for ${name}`)

    const definition = definitions.get(name)
    const load = loaders.get(icon.name)

    expect(definition).toEqual(icon)
    if (!load) throw new Error(`Missing lazy loader for ${icon.name}`)

    expect((await load()).default).toBe(definition)
  }

  expect(Object.keys(lumenIconLoaders).sort()).toEqual(
    Object.values(icons)
      .map(icon => icon.name)
      .sort()
  )
})

test('consumers do not need the Lucide generator dependency', () => {
  expect(manifest).toHaveProperty(['devDependencies', '@lucide/icons'])
  for (const section of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
    expect(manifest).not.toHaveProperty([section, '@lucide/icons'])
  }
})
