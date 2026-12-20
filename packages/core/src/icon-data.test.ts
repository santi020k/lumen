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

test('generated static definitions and lazy modules cover the pinned catalog', () => {
  const definitions = new Map(Object.entries(iconData))
  for (const [name, icon] of Object.entries(icons)) expect(definitions.get(name)).toEqual(icon)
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
