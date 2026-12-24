import { readFileSync } from 'node:fs'

import { describe, expect, test as it } from 'vitest'

import tokenDocument from '../../../../tokens/lumen.tokens.json'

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
    expect(siteTheme(family('glass'), 'dark').rootTheme).toBe('lumen-dark')
  })

  it('saved mono preferences resolve to the mono family', () => {
    expect(siteThemePreferences['santi020k-mono-light']?.family.value).toBe('santi020k-mono')
  })
})

describe('theme catalog coverage', () => {
  it('loads every switchable theme without importing the full component catalog', () => {
    const css = readFileSync(new URL('../styles/global.css', import.meta.url), 'utf8')
    const themes = tokenDocument.$extensions['com.santi020k.lumen'].readingThemes

    for (const name of [...Object.keys(themes), 'santi020k']) {
      expect(css).toContain(`@santi020k/lumen-astro/styles/themes/${name}.css`)
    }

    expect(css).toContain('@santi020k/lumen-astro/styles/effects/glass.css')
    expect(css).toContain('examples/themes/harbor.css')
    expect(css).not.toMatch(/@santi020k\/lumen(?:-\w+)?\/styles\.css/u)
  })

  it('offers every canonical preset and named theme plus the web-only themes', () => {
    const foundation = tokenDocument.$extensions['com.santi020k.lumen']
    const expected = [
      ...Object.keys(foundation.themePresets).map(name => (name === 'default' ? 'lumen' : name)),
      ...Object.keys(foundation.readingThemes),
      'santi020k',
      'santi020k-mono',
      'harbor'
    ]

    expect(siteThemeFamilies.map(option => option.value).toSorted()).toEqual(expected.toSorted())
    expect(new Set(siteThemeFamilies.map(option => option.value)).size).toBe(siteThemeFamilies.length)
  })

  it('every family has descriptions, concrete swatches, and saved keys in both modes', () => {
    for (const option of siteThemeFamilies) {
      expect(option.description.length).toBeGreaterThan(10)

      for (const scheme of ['light', 'dark'] as const) {
        expect(option.colors[scheme]).toHaveLength(5)

        for (const color of option.colors[scheme]) expect(color).toMatch(/^hsl\([\d. %-]+\)$/)

        expect(siteThemePreferences[`${option.value}-${scheme}`]).toEqual(siteTheme(option, scheme))
      }
    }
  })

  it('default previews use the current canonical palette and differ from Classic', () => {
    for (const scheme of ['light', 'dark'] as const) {
      const brand = tokenDocument.color[scheme].brand.$extensions['com.santi020k.lumen'].cssValue

      expect(family('lumen').colors[scheme][2]).toBe(`hsl(${brand})`)
      expect(family('lumen').colors[scheme]).not.toEqual(family('classic').colors[scheme])
    }
  })

  it('Classic preserves its own preset and light/dark preferences', () => {
    for (const scheme of ['light', 'dark'] as const) {
      expect(siteThemePreferences[`classic-${scheme}`]).toMatchObject({
        family: { label: 'Lumen Classic', preset: 'classic' },
        rootTheme: `lumen-${scheme}`,
        mode: scheme
      })
    }

    expect(siteThemePreferences.light?.family.value).toBe('lumen')
    expect(siteThemePreferences.dark?.family.value).toBe('lumen')
  })

  it('web-only mono previews match its actual root declarations', () => {
    const stylesheet = readFileSync(new URL('../../../../packages/lumen/styles.css', import.meta.url), 'utf8')
    const lines = stylesheet.split('\n').map(line => line.trim())
    const roles = ['canvas', 'surface', 'brand', 'accent', 'ink']

    for (const scheme of ['light', 'dark'] as const) {
      // Lumen 6 theme rules match any `[data-theme]` element, not only `:root`.
      const start = lines.indexOf(`[data-theme="santi020k-mono-${scheme}"] {`)
      const end = lines.indexOf('}', start)
      const block = start === -1 || end === -1 ? undefined : lines.slice(start + 1, end).join('\n')

      expect(block).toBeDefined()

      for (const [index, role] of roles.entries()) {
        const value = block?.split(`--${role}: `)[1]?.split(';')[0]

        if (!value) throw new Error(`Missing mono ${scheme} ${role} declaration`)

        expect(family('santi020k-mono').colors[scheme][index]).toBe(`hsl(${value})`)
      }
    }
  })
})
