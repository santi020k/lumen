import { expect, test } from 'vitest'

import { resolveLumenOptionalText } from './text.js'

test('treats missing, empty, and whitespace-only text as absent and trims the rest', () => {
  expect(resolveLumenOptionalText(undefined)).toBeUndefined()
  expect(resolveLumenOptionalText(null)).toBeUndefined()
  expect(resolveLumenOptionalText('')).toBeUndefined()
  expect(resolveLumenOptionalText(' \n\t ')).toBeUndefined()
  expect(resolveLumenOptionalText(12)).toBeUndefined()
  expect(resolveLumenOptionalText('  Install Lumen ')).toBe('Install Lumen')
})
