import { describe, expect, test as it, test } from 'vitest'

import {
  formatLumenLanguageLabel,
  getLumenLocalePair,
  normalizeLumenLocales,
  resolveLumenLanguageLinks
} from './language.js'

describe('language toggle contracts', () => {
  it('normalizes unique non-empty locale options', () => {
    expect(
      normalizeLumenLocales([
        { label: ' English ', value: ' en ' },
        { label: 'Duplicate', value: 'en' },
        { label: '', value: 'fr' }
      ])
    ).toEqual([{ label: 'English', value: 'en' }])
  })

  it('cycles locale options and formats accessible labels', () => {
    const locales = normalizeLumenLocales([
      { label: 'English', value: 'en' },
      { label: 'Español', value: 'es' }
    ])
    const pair = getLumenLocalePair(locales, 'es')

    expect(pair.next.value).toBe('en')
    expect(formatLumenLanguageLabel('Change from {current} to {next}', pair.current, pair.next)).toBe(
      'Change from Español to English'
    )
  })

  it('substitutes template placeholders without interpreting the inserted labels', () => {
    const current = { label: 'English ({next}) $&', value: 'en' }
    const next = { label: 'Español ({current}) $$', value: 'es' }

    expect(formatLumenLanguageLabel('{current} to {next}; {current} / {next}; {unknown}', current, next)).toBe(
      'English ({next}) $& to Español ({current}) $$; English ({next}) $& / Español ({current}) $$; {unknown}'
    )
  })
})

test('navigates between safe translations without turning bad links into a language change', () => {
  const locales = [
    { href: '/', label: 'English', value: 'en' },
    { href: 'javascript:bad', label: 'Bad', value: 'bad' },
    { href: '/es/', label: 'Español', value: 'es' }
  ]

  expect(resolveLumenLanguageLinks(locales, 'en')).toEqual([{ ...locales[2], current: false }])
  expect(resolveLumenLanguageLinks(locales, 'es')).toEqual([{ ...locales[0], current: false }])
  expect(resolveLumenLanguageLinks(locales, 'es', 'segmented')).toEqual([
    { ...locales[0], current: false },
    { ...locales[2], current: true }
  ])
  expect(resolveLumenLanguageLinks([{ href: 'x'.repeat(100_000), label: 'Bad', value: 'x' }])).toEqual([])
  expect(resolveLumenLanguageLinks([{ label: 'English', value: 'en' }])).toBeUndefined()
})
