import type { TextStyle, ViewStyle } from 'react-native'

import type { LumenTheme } from './theme.js'

export interface LumenCountPillStyle {
  container: ViewStyle
  label: TextStyle
}

/**
 * Web `.ui-section-header__count`: a 22pt full-radius pill on the muted surface with a line edge, and
 * 12pt bold ink-soft tabular figures.
 */
export const resolveLumenCountPillStyle = (theme: LumenTheme): LumenCountPillStyle => ({
  container: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: theme.colors.surfaceMuted,
    borderColor: theme.colors.line,
    borderRadius: theme.radii.full,
    borderWidth: 1,
    flexShrink: 0,
    justifyContent: 'center',
    minHeight: 22,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2
  },
  label: {
    color: theme.colors.inkSoft,
    fontSize: theme.fontSizes.xs,
    fontVariant: ['tabular-nums'],
    fontWeight: String(theme.fontWeights.bold) as TextStyle['fontWeight'],
    lineHeight: theme.fontSizes.xs + 2
  }
})
