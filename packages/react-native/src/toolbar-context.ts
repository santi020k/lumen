import { type Context, createContext, use } from 'react'
import type { Insets, PlatformOSType, TextStyle, ViewStyle } from 'react-native'

import type { LumenTheme } from './theme.js'

export type LumenToolbarOrientation = 'horizontal' | 'vertical'

/** Set by LumenToolbar so the controls inside it render at the compact toolbar size. */
export interface LumenToolbarScope {
  orientation: LumenToolbarOrientation
}

export const LumenToolbarContext: Context<LumenToolbarScope | null> = createContext<LumenToolbarScope | null>(null)

/** The surrounding toolbar, or `null` outside one. Internal to the package. */
export const useLumenToolbarScope = (): LumenToolbarScope | null => use(LumenToolbarContext)

/**
 * Web `.ui-toolbar` metrics: a 4pt inset frame whose controls are 32pt, 2pt apart (4pt between wrapped
 * rows), with 7pt horizontal padding (8pt for toggles, border included), 13pt labels, a 6pt content gap and
 * 16pt icons. Separators are 20pt hairlines with 4pt margins.
 */
export const lumenToolbarMetrics = {
  contentGap: 6,
  controlGap: 2,
  controlSize: 32,
  fontSize: 13,
  iconSize: 16,
  padding: 4,
  paddingHorizontal: 7,
  rowGap: 4,
  separatorLength: 20,
  separatorMargin: 4,
  togglePaddingHorizontal: 8
} as const

/**
 * Compact controls keep the platform touch target (44pt, 48dp on Android) across the toolbar's axis through
 * their hit slop. Along the axis neighbors sit 2pt apart, so the slop stops halfway to the next control
 * instead of taking its presses.
 */
export const resolveLumenToolbarHitSlop = (platform: PlatformOSType, orientation: LumenToolbarOrientation): Insets => {
  const target = platform === 'android' ? 48 : 44
  const across = Math.max(0, Math.ceil((target - lumenToolbarMetrics.controlSize) / 2))
  const along = lumenToolbarMetrics.controlGap / 2

  return orientation === 'horizontal'
    ? { bottom: across, left: along, right: along, top: across }
    : { bottom: along, left: across, right: across, top: along }
}

/** The compact button box: 32pt tall and at least 32pt wide, 7pt side padding and a 6pt gap. */
export const resolveLumenToolbarButtonContainer = (): ViewStyle => ({
  gap: lumenToolbarMetrics.contentGap,
  minHeight: lumenToolbarMetrics.controlSize,
  minWidth: lumenToolbarMetrics.controlSize,
  paddingHorizontal: lumenToolbarMetrics.paddingHorizontal,
  paddingVertical: 0
})

/** Toolbar labels are 13pt; ghost (quiet) actions drop to medium weight like the web toolbar. */
export const resolveLumenToolbarButtonLabel = (quiet: boolean): TextStyle => ({
  fontSize: lumenToolbarMetrics.fontSize,
  ...(quiet && { fontWeight: '500' })
})

/** The frame radius stays concentric with its controls: small radius + inset + hairline. */
export const resolveLumenToolbarRadius = (theme: LumenTheme, borderWidth: number): number =>
  theme.radii.sm + lumenToolbarMetrics.padding + borderWidth

/**
 * A divider that runs across the toolbar splits groups of controls: a centered 20pt hairline with 4pt side
 * margins in a row, and a full-width hairline with 4pt vertical margins in a column.
 */
export const resolveLumenToolbarSeparatorStyle = (
  toolbar: LumenToolbarOrientation,
  divider: LumenToolbarOrientation
): ViewStyle | null => {
  if (toolbar === 'horizontal' && divider === 'vertical') {
    return {
      alignSelf: 'center',
      height: lumenToolbarMetrics.separatorLength,
      marginHorizontal: lumenToolbarMetrics.separatorMargin
    }
  }

  if (toolbar === 'vertical' && divider === 'horizontal') return { marginVertical: lumenToolbarMetrics.separatorMargin }

  return null
}
