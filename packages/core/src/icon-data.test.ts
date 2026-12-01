import { expect, test } from 'vitest'

import * as iconData from './icon-data.generated.js'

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
