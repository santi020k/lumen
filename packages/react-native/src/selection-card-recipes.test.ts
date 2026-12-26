import { describe, expect, test as it } from 'vitest'

import { resolveLumenFieldEdge } from './form-look-recipes.js'
import { resolveLumenCardBorderColor } from './recipes.js'
import {
  type LumenSelectionCardState,
  resolveLumenSelectionCard,
  resolveLumenSelectionCardContentStyle
} from './selection-card-recipes.js'
import { lumenLightTheme } from './theme.js'

const { colors } = lumenLightTheme
const rest: LumenSelectionCardState = { checked: false, disabled: false, invalid: false }

describe('selection card looks', () => {
  it('keeps the outline and soft cards on their own frame', () => {
    expect(resolveLumenSelectionCard(lumenLightTheme, rest, 'outline')).toEqual({
      container: {
        alignItems: 'flex-start',
        backgroundColor: colors.surface,
        borderColor: resolveLumenCardBorderColor(lumenLightTheme),
        borderRadius: lumenLightTheme.radii.lg,
        borderWidth: 1,
        flexDirection: 'row',
        gap: 8,
        opacity: 1,
        padding: 16
      },
      iconColor: colors.inkSoft,
      labelColor: colors.ink
    })
    expect(resolveLumenSelectionCard(lumenLightTheme, rest, 'soft').container.backgroundColor).toBe(colors.surfaceMuted)
  })

  it('marks checked, invalid and disabled cards as before', () => {
    const checked = resolveLumenSelectionCard(lumenLightTheme, { ...rest, checked: true }, 'outline').container
    const invalid = resolveLumenSelectionCard(lumenLightTheme, { ...rest, checked: true, invalid: true }, 'soft')
    const disabled = resolveLumenSelectionCard(lumenLightTheme, { ...rest, checked: true, disabled: true }, 'outline')

    expect(checked).toMatchObject({ backgroundColor: colors.brandSoft, borderColor: colors.brand, borderWidth: 2 })
    expect(invalid.container).toMatchObject({ backgroundColor: colors.brandSoft, borderColor: colors.danger })
    expect(disabled.container).toMatchObject({ backgroundColor: colors.surfaceMuted, opacity: 0.6 })
  })

  it('stacks a tile under a brand icon and clears the corner mark without one', () => {
    const tile = resolveLumenSelectionCard(lumenLightTheme, rest, 'tile')

    expect(tile.container).toMatchObject({ flexDirection: 'column', gap: 12, padding: 16 })
    expect(tile.iconColor).toBe(colors.brand)
    expect(resolveLumenSelectionCardContentStyle('tile', true)).toMatchObject({ paddingEnd: 0 })
    expect(resolveLumenSelectionCardContentStyle('tile', false)).toMatchObject({ paddingEnd: 28 })
  })

  it('fills a checked chip with the solid brand and keeps an error visible', () => {
    const resting = resolveLumenSelectionCard(lumenLightTheme, rest, 'chip')
    const checked = resolveLumenSelectionCard(lumenLightTheme, { ...rest, checked: true }, 'chip')
    const invalid = resolveLumenSelectionCard(lumenLightTheme, { ...rest, checked: true, invalid: true }, 'chip')

    expect(resting.container).toMatchObject({
      backgroundColor: colors.surface,
      borderColor: resolveLumenFieldEdge(colors),
      borderRadius: lumenLightTheme.radii.full
    })
    expect(checked.container).toMatchObject({ backgroundColor: colors.brandSolid, borderColor: colors.brandSolid })
    expect(checked).toMatchObject({ iconColor: colors.onBrand, labelColor: colors.onBrand })
    expect(invalid.container).toMatchObject({ backgroundColor: colors.brandSoft, borderColor: colors.danger })
    expect(invalid.labelColor).toBe(colors.ink)
  })

  it('keeps the choice of a disabled chip visible', () => {
    const disabled = { ...rest, disabled: true }

    expect(resolveLumenSelectionCard(lumenLightTheme, disabled, 'chip').container).toMatchObject({
      backgroundColor: colors.surfaceMuted,
      opacity: 0.6
    })
    expect(resolveLumenSelectionCard(lumenLightTheme, { ...disabled, checked: true }, 'chip').container).toMatchObject({
      backgroundColor: colors.brandSolid,
      opacity: 0.6
    })
  })

  it('draws list rows without a border or radius, and takes an error edge from the padding', () => {
    const checked = resolveLumenSelectionCard(lumenLightTheme, { ...rest, checked: true }, 'row').container
    const invalid = resolveLumenSelectionCard(lumenLightTheme, { ...rest, invalid: true }, 'row').container

    expect(checked).toMatchObject({
      alignItems: 'center',
      backgroundColor: colors.brandSoft,
      borderRadius: 0,
      borderWidth: 0,
      padding: 16
    })
    expect(invalid).toMatchObject({ borderColor: colors.danger, borderWidth: 1, padding: 15 })
  })
})
