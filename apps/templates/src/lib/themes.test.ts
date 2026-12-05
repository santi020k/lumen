import { describe, expect, test as it } from 'vitest'

import { createTemplateTheme, resolveTemplateTheme, templateThemeFamilies } from './themes'

describe('template appearance preferences', () => {
  it('retains the scheme from older mode-only preferences', () => {
    expect(resolveTemplateTheme('dark', 'light').key).toBe('lumen-dark')
    expect(resolveTemplateTheme('light', 'dark').key).toBe('lumen-light')
  })

  it.each([
    null,
    undefined,
    'removed-dark',
    'field-light',
    'clay-dark',
    'kinjar-light',
    '__proto__',
    'constructor',
    12
  ])('falls back to the system scheme for invalid preference %s', preference => {
    expect(resolveTemplateTheme(preference, 'dark').key).toBe('lumen-dark')
  })

  it('restores every supported family in both color modes', () => {
    for (const family of templateThemeFamilies) {
      for (const mode of ['light', 'dark'] as const) {
        const theme = createTemplateTheme(family, mode)

        expect(resolveTemplateTheme(theme.key, mode === 'light' ? 'dark' : 'light')).toEqual(theme)
        expect(theme.rootTheme).toBe(`${family.value.startsWith('santi020k') ? family.value : 'lumen'}-${mode}`)
      }
    }
  })

  it('keeps the named preset when changing the color mode', () => {
    const signal = resolveTemplateTheme('signal-light', 'light')

    expect(createTemplateTheme(signal.family, 'dark')).toMatchObject({
      family: { preset: 'signal' },
      key: 'signal-dark',
      rootTheme: 'lumen-dark'
    })
  })

  it('offers Aura as a named preset on the Lumen root theme', () => {
    expect(resolveTemplateTheme('aura-dark', 'light')).toMatchObject({
      family: { label: 'Aura', preset: 'aura' },
      key: 'aura-dark',
      mode: 'dark',
      rootTheme: 'lumen-dark'
    })
  })
})
