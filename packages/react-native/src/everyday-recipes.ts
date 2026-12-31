import type { ViewStyle } from 'react-native'

import { mixLumenColors, resolveLumenBorderWidth } from './recipes.js'
import type { LumenTheme } from './theme.js'

/** Fail closed when a controlled collection cannot identify one distinct item per value. */
export const assertLumenUniqueValues = (items: readonly { value: string }[], component: string): void => {
  const values = new Set<string>()
  for (const item of items) {
    if (values.has(item.value)) throw new Error(`${component} values must be unique.`)
    values.add(item.value)
  }
}

/**
 * How a toggle group frames its buttons. `connected` (default) holds them in one framed row; `separated` drops the
 * frame and gives each button its own edge; `pill` rounds the frame and the buttons fully.
 */
export type LumenToggleGroupAppearance = 'connected' | 'pill' | 'separated'

/** The button edge: the brand mix when on, the line for a resting separated button, and none otherwise. */
export const resolveLumenToggleButtonEdge = (
  theme: LumenTheme,
  appearance: LumenToggleGroupAppearance,
  active: boolean
): string => {
  if (active) return mixLumenColors(theme.colors.brand, theme.colors.surface, 0.28)

  return appearance === 'separated' ? theme.colors.line : 'transparent'
}

/** The group frame for each appearance outside a toolbar. */
export const resolveLumenToggleGroupFrame = (theme: LumenTheme, appearance: LumenToggleGroupAppearance): ViewStyle => {
  if (appearance === 'separated') {
    return { alignSelf: 'flex-start', flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }
  }

  return {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.line,
    borderRadius: appearance === 'pill' ? theme.radii.full : theme.radii.md,
    borderWidth: resolveLumenBorderWidth(theme),
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    padding: 4
  }
}
