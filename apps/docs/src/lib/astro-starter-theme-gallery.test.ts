import { describe, expect, test as it } from 'vitest'

import {
  collapsedThemeGalleryValues,
  defaultStarterTheme,
  starterThemeGalleryPreviewCount,
  starterThemes
} from '../../../../examples/astro-starter/src/scripts/themes'

const values = starterThemes.map(theme => theme.value)

describe('Astro starter collapsed theme gallery', () => {
  it('collapses only when there are more families than the preview shows', () => {
    expect(starterThemes.length).toBeGreaterThan(starterThemeGalleryPreviewCount)
    // A multiple of six keeps whole rows in the two-, three- and six-column layouts.
    expect(starterThemeGalleryPreviewCount % 6).toBe(0)
  })

  it('shows the first families when one of them is chosen', () => {
    const shown = collapsedThemeGalleryValues(values, values[1])

    expect(shown).toEqual(values.slice(0, starterThemeGalleryPreviewCount))
  })

  it('keeps the chosen family visible in the last place without changing the count', () => {
    const shown = collapsedThemeGalleryValues(values, defaultStarterTheme.value)

    expect(shown).toHaveLength(starterThemeGalleryPreviewCount)
    expect(shown.at(-1)).toBe(defaultStarterTheme.value)
    expect(shown.slice(0, -1)).toEqual(values.slice(0, starterThemeGalleryPreviewCount - 1))
  })

  it('ignores unknown or missing choices', () => {
    const first = values.slice(0, starterThemeGalleryPreviewCount)

    for (const chosen of [undefined, null, '', 'not-a-family', 'a'.repeat(100_000)]) {
      expect(collapsedThemeGalleryValues(values, chosen)).toEqual(first)
    }
  })

  it('handles counts outside the catalog', () => {
    expect(collapsedThemeGalleryValues(values, 'harbor', 0)).toEqual([])
    expect(collapsedThemeGalleryValues(values, 'harbor', -3)).toEqual([])
    expect(collapsedThemeGalleryValues(values, 'harbor', 1)).toEqual(['harbor'])
    expect(collapsedThemeGalleryValues(values, 'harbor', values.length + 5)).toEqual(values)
    expect(collapsedThemeGalleryValues([], 'harbor')).toEqual([])
  })
})
