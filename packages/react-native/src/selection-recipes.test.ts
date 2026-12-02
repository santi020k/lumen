import { describe, expect, test as it } from 'vitest'

import { resolveLumenShadowStyle } from './recipes.js'
import {
  lumenSegmentDisabledOpacity,
  resolveLumenCheckboxBox,
  resolveLumenSegmentAppearance,
  resolveLumenSelectionState,
  resolveLumenTabAppearance
} from './selection-recipes.js'
import { createLumenTheme } from './theme.js'

describe('resolveLumenSelectionState', () => {
  it('preserves selection and enabled state', () => {
    expect(resolveLumenSelectionState(true, false)).toEqual({
      disabled: false,
      opacity: 1,
      selected: true
    })
  })

  it('dims disabled choices without changing selection', () => {
    expect(resolveLumenSelectionState(false, true)).toEqual({
      disabled: true,
      opacity: 0.52,
      selected: false
    })
  })
})

describe('selection appearance', () => {
  const theme = createLumenTheme('light')
  const { colors } = theme

  it('lifts the selected tab onto the surface with the small token shadow', () => {
    expect(resolveLumenTabAppearance(theme, true)).toEqual({
      backgroundColor: colors.surface,
      color: colors.ink,
      shadow: resolveLumenShadowStyle(theme, 'sm')
    })
    expect(resolveLumenTabAppearance(theme, false)).toEqual({
      backgroundColor: 'transparent',
      color: colors.inkSoft,
      shadow: {}
    })
  })

  it('keeps flat themes flat for the selected tab', () => {
    const flat = createLumenTheme('light', { elevation: { resting: 0 } })

    expect(resolveLumenTabAppearance(flat, true).shadow).toEqual({})
  })

  it('sets the selected segment on the surface over a 12% ink shadow', () => {
    const selected = resolveLumenSegmentAppearance(theme, true)

    expect(selected).toMatchObject({ backgroundColor: colors.surface, color: colors.ink })
    expect(selected.shadow).toMatchObject({ boxShadow: [{ blurRadius: 2, offsetX: 0, offsetY: 1 }] })
    expect(JSON.stringify(selected.shadow)).toMatch(/, 0\.12\)"/u)
    expect(resolveLumenSegmentAppearance(theme, false)).toEqual({
      backgroundColor: 'transparent',
      color: colors.inkSoft,
      shadow: {}
    })
    expect(lumenSegmentDisabledOpacity).toBe(0.5)
  })

  it('draws a line-edged box that fills with the solid brand once checked', () => {
    expect(resolveLumenCheckboxBox(theme, false)).toEqual({
      backgroundColor: colors.surface,
      borderColor: colors.line
    })
    expect(resolveLumenCheckboxBox(theme, true)).toEqual({
      backgroundColor: colors.brandSolid,
      borderColor: colors.brandSolid
    })
  })
})
