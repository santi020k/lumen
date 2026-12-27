// cspell:words Quitar filtro
import { describe, expect, test as it } from 'vitest'

import {
  LumenAvatarSize,
  LumenBannerVariant,
  LumenErrorStateLayout,
  LumenImageRadius,
  LumenMetricTone,
  lumenAvatarFallback,
  lumenAvatarRadius,
  lumenAvatarSize,
  lumenChipRemoveLabel,
  lumenDisclosureDescription,
  lumenDismissLabel,
  lumenDisplayAnnouncement,
  lumenErrorReference,
  lumenErrorStateInset,
  lumenFeedbackPalette,
  lumenImageAspectRatio,
  lumenImageRadius,
  lumenMetricColor,
  lumenSectionHasHelp,
  lumenWorkspaceRail
} from '../src/main/ets/components/Display'
import { LumenColors, LumenRadius } from '../src/main/ets/tokens/Tokens.generated'

describe('native display and feedback contracts', () => {
  it('stacks narrow, unmeasured and large-text panels and keeps help labels meaningful', () => {
    expect(lumenWorkspaceRail(true, 896, 1)).toBe(true)
    expect(lumenWorkspaceRail(false, 1024, 1)).toBe(false)
    expect(lumenWorkspaceRail(true, 1024, 1.5)).toBe(false)
    for (const width of [0, 895, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(lumenWorkspaceRail(true, width, 1)).toBe(false)
    }
    expect(lumenSectionHasHelp('Why?', 'Explanation')).toBe(true)
    expect(lumenSectionHasHelp('  ', 'Explanation')).toBe(false)
    expect(lumenSectionHasHelp('Why?', '')).toBe(false)
  })

  it('keeps warning feedback readable on an opaque surface in both appearances', () => {
    for (const colors of [LumenColors.light, LumenColors.dark]) {
      const palette = lumenFeedbackPalette(colors, LumenBannerVariant.Warning)

      expect(palette.foreground).toBe(colors.ink)
      expect(palette.description).toBe(colors.inkSoft)
      expect(palette.background).toBe(colors.surface)
      expect(palette.accent).toBe(colors.warning)
      expect(lumenMetricColor(colors, LumenMetricTone.Warning)).toBe(colors.ink)
    }
  })

  it('retains useful localized action and disclosure names', () => {
    expect(lumenChipRemoveLabel('Filter', '')).toBe('Remove Filter')
    expect(lumenChipRemoveLabel('', '')).toBe('Remove')
    expect(lumenChipRemoveLabel('Filter', 'Quitar filtro')).toBe('Quitar filtro')
    expect(lumenDismissLabel('  ')).toBe('Dismiss')
    expect(lumenDismissLabel('Cerrar')).toBe('Cerrar')
    expect(lumenDisclosureDescription(true, 'Details', 'Expanded', 'Collapsed')).toBe('Details. Expanded')
    expect(lumenDisclosureDescription(false, '', 'Expanded', 'Collapsed')).toBe('Collapsed')
    expect(lumenDisplayAnnouncement(['Saved', ' ', ' Account updated '])).toBe('Saved. Account updated')
  })

  it('normalizes image geometry and avatar fallback without changing valid input', () => {
    expect([LumenAvatarSize.Sm, LumenAvatarSize.Md, LumenAvatarSize.Lg].map(lumenAvatarSize)).toEqual([32, 40, 56])
    expect(lumenAvatarFallback('  ')).toBe('?')
    expect(lumenAvatarFallback('AM')).toBe('AM')
    expect(lumenAvatarRadius(LumenAvatarSize.Md, false, LumenRadius.md)).toBe(20)
    expect(lumenAvatarRadius(LumenAvatarSize.Md, true, LumenRadius.md)).toBe(Math.min(10, LumenRadius.md))
    expect(lumenAvatarRadius(LumenAvatarSize.Sm, true, 40)).toBe(8)
    expect(lumenAvatarRadius(LumenAvatarSize.Lg, true, -4)).toBe(0)
    expect(lumenAvatarRadius(LumenAvatarSize.Lg, true, Number.NaN)).toBe(14)
    for (const value of [0, -2, Number.NaN, Number.POSITIVE_INFINITY]) expect(lumenImageAspectRatio(value)).toBe(1)
    expect(lumenImageAspectRatio(16 / 9)).toBe(16 / 9)
    expect(lumenImageRadius(LumenImageRadius.None)).toBe(0)
    expect(lumenImageRadius(LumenImageRadius.Full)).toBe(LumenRadius.full)
  })

  it('bounds public references and removes control characters in a linear scan', () => {
    expect(lumenErrorReference('  REF\n-\u0000123  ')).toBe('REF-123')
    expect(lumenErrorReference('a'.repeat(100_000))).toHaveLength(128)
    expect(lumenErrorReference('\u0000'.repeat(100_000))).toBe('')
    expect(lumenErrorStateInset(LumenErrorStateLayout.Compact)).toBeLessThan(
      lumenErrorStateInset(LumenErrorStateLayout.Default)
    )
    expect(lumenErrorStateInset(LumenErrorStateLayout.Page)).toBeGreaterThan(
      lumenErrorStateInset(LumenErrorStateLayout.Default)
    )
  })
})
