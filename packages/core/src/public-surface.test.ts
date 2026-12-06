import { describe, expect, test as it } from 'vitest'

import * as lumenCoreFigma from './figma.js'
import * as lumenCoreFoundations from './foundations.generated.js'
import * as lumenCore from './index.js'
import * as lumenCoreTokens from './tokens.js'

describe('lumen core v6 public surface', () => {
  it.each([
    'exportThemeFigmaVariables',
    'lumenChart',
    'lumenColors',
    'lumenDarkChart',
    'lumenDarkColors',
    'lumenDateLocales',
    'resolveLumenDateLocale'
  ])('no longer exports the removed %s alias', name => {
    expect(Object.hasOwn(lumenCore, name)).toBe(false)
    expect(Object.hasOwn(lumenCoreFigma, name)).toBe(false)
    expect(Object.hasOwn(lumenCoreTokens, name)).toBe(false)
  })

  it('keeps the canonical replacements for removed aliases', () => {
    expect(lumenCore.lumenCssColorTokens.light.brand).toBeTruthy()
    expect(lumenCore.lumenCssColorTokens.dark.brand).toBeTruthy()
    expect(lumenCore.lumenChartCssColorTokens.light.series1).toBeTruthy()
    expect(lumenCore.lumenChartCssColorTokens.dark.series1).toBeTruthy()
    expect(lumenCore.lumenLocales).toContain('en')
    expect(lumenCore.resolveLumenLocale('es-co')).toBe('es-CO')
  })

  it.each(Object.keys(lumenCoreFoundations))('exposes the generated %s foundation from the token entry', name => {
    expect(Object.hasOwn(lumenCoreTokens, name)).toBe(true)
    expect(Reflect.get(lumenCoreTokens, name)).toBe(Reflect.get(lumenCoreFoundations, name))
  })
})
