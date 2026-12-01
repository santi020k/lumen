import { describe, expect, test as it } from 'vitest'

import { siteTheme, siteThemeFamilies, siteThemePreferences } from './site-themes'

const family = (value: (typeof siteThemeFamilies)[number]['value']) => {
  const match = siteThemeFamilies.find(option => option.value === value)

  if (!match) throw new Error(`Missing theme family ${value}`)

  return match
}

describe('site themes', () => {
  it('santi020k families select their own root theme', () => {
    expect(siteTheme(family('santi020k'), 'dark').rootTheme).toBe('santi020k-dark')

    expect(siteTheme(family('santi020k-mono'), 'light').rootTheme).toBe('santi020k-mono-light')

    expect(siteTheme(family('santi020k-mono'), 'dark')).toMatchObject({
      key: 'santi020k-mono-dark',
      rootTheme: 'santi020k-mono-dark'
    })
  })

  it('preset families keep the Lumen root theme', () => {
    expect(siteTheme(family('studio'), 'dark').rootTheme).toBe('lumen-dark')
  })

  it('saved mono preferences resolve to the mono family', () => {
    expect(siteThemePreferences['santi020k-mono-light']?.family.value).toBe('santi020k-mono')
  })
})
