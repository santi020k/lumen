import { describe, expect, test as it } from 'vitest'

import { exportThemeDesignTokens } from './figma.js'
import { lumenCssColorTokens } from './foundations.generated.js'
import { createThemeFromHue, createThemePreset, exportThemeCss, parseThemeCss, scoreThemeContrast } from './theme.js'
import { createThemeBuilderTokens } from './theme-builder.js'

describe('appearance presets', () => {
  it.each(['light', 'dark'] as const)('preserves default semantic colors in %s', scheme => {
    const tokens = createThemePreset('default', { scheme })

    expect(tokens.brand).toBe(lumenCssColorTokens[scheme].brand)
    expect(tokens.canvas).toBe(lumenCssColorTokens[scheme].canvas)
    expect(tokens['ui-radius']).toBe('0.625rem')
  })

  it.each([
    ['default', 'light'],
    ['default', 'dark'],
    ['glass', 'light'],
    ['glass', 'dark']
  ] as const)('keeps %s text and action foregrounds readable in %s', (preset, scheme) => {
    const tokens = createThemePreset(preset, { scheme })

    expect(scoreThemeContrast(tokens).wcagAA).toBe(true)
    expect(scoreThemeContrast(tokens, 'on-brand', 'brand-solid').wcagAA).toBe(true)
    expect(scoreThemeContrast(tokens, 'ink-muted', 'canvas').wcagAA).toBe(true)
    expect(tokens.danger).toBe(lumenCssColorTokens[scheme].danger)
  })

  it('allows independent scoped overrides and retains them through CSS export', () => {
    const tokens = createThemePreset('glass', {
      overrides: { brand: '260 80% 40%', 'ui-radius': '1rem', 'ui-border-width': '2px', 'ui-space-lg': '1.25rem' }
    })
    const css = exportThemeCss(tokens, '[data-product-theme]')
    const imported = parseThemeCss(css)

    expect(css).toContain('[data-product-theme]')
    expect(imported).toEqual(tokens)
    expect(createThemePreset('glass').brand).toBe(lumenCssColorTokens.light.brand)
    expect(exportThemeDesignTokens(tokens).structure?.['ui-border-width']?.$type).toBe('dimension')
    expect(exportThemeDesignTokens(tokens).structure?.['ui-space-lg']?.$value).toBe('1.25rem')
  })

  it('retains legacy generated themes and permits manual branding on a preset', () => {
    expect(createThemeBuilderTokens({ hue: 260 }).tokens).toEqual(createThemeFromHue(260))
    const flat = createThemeBuilderTokens({
      preset: 'default',
      scheme: 'dark',
      mode: 'manual',
      primaryColor: '#ff0000',
      elevation: 'flat'
    })

    expect(flat.preset).toBe('default')
    expect(flat.tokens['brand-solid']).toBe('0 100% 50%')
    expect(flat.tokens.canvas).toBe(lumenCssColorTokens.dark.canvas)
    expect(flat.tokens['ui-shadow-sm']).toBe('none')
  })

  it('coerces retired and unknown preset names to the default preset', () => {
    expect(createThemeBuilderTokens({ preset: 'studio' }).preset).toBe('default')
    expect(createThemeBuilderTokens({ preset: 'glass' }).preset).toBe('glass')
  })

  it('glass preserves opaque semantic surfaces while exposing effect tokens', () => {
    const glass = createThemePreset('glass')

    expect(glass.surface).toBe(createThemePreset('default').surface)
    expect(glass.surface).not.toContain('/')
    expect(glass['glass-blur']).toBe('22px')
  })

  it('validates appearance values and exports each adjusted dimension', () => {
    const result = createThemeBuilderTokens({ preset: 'default', radiusScale: 2, spacingScale: 1.5, borderWidth: 0 })

    expect(Number.parseFloat(result.tokens['ui-radius'] ?? '')).toBeCloseTo(1.25)
    expect(result.tokens['ui-space-lg']).toBe('1.5rem')
    expect(result.tokens['ui-border-width']).toBe('0px')
    expect(
      Number.parseFloat(
        createThemeBuilderTokens({
          preset: 'default',
          radiusScale: -1,
          spacingScale: Number.POSITIVE_INFINITY
        }).tokens['ui-radius'] ?? ''
      )
    ).toBeCloseTo(0.625)
  })
  it.each(['default', 'glass'] as const)('rejects overflowing spacing scales for %s', preset => {
    const baseline = createThemeBuilderTokens({ preset }).tokens
    const tokens = createThemeBuilderTokens({
      preset,
      spacingScale: Number.MAX_VALUE,
      radiusScale: Number.MAX_VALUE
    }).tokens
    for (const name of ['zero', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl']) {
      expect(tokens[`ui-space-${name}`]).toBe(baseline[`ui-space-${name}`])
    }
    for (const name of ['ui-radius-sm', 'ui-radius', 'ui-radius-lg']) {
      expect(Number.isFinite(Number.parseFloat(tokens[name] ?? ''))).toBe(true)
    }
    expect(Object.values(tokens).some(value => value.includes('Infinity') || value.includes('NaN'))).toBe(false)
  })
})
