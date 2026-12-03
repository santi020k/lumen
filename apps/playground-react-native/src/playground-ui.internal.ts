import type { LumenTheme } from '@santi020k/lumen-react-native'
import { type TextStyle, useWindowDimensions } from 'react-native'

/** Widths from which screens use a second column; phones keep one reading column. */
export const wideLayoutMinWidth = 900

export const useWideLayout = (): boolean => useWindowDimensions().width >= wideLayoutMinWidth

/**
 * Heading metrics for a title rendered at `fontSize`. Theme tracking is stored in em, so it is
 * multiplied by the rendered size; display sizes tighten slightly when the theme sets none.
 */
export const headingTextStyle = (theme: LumenTheme, fontSize: number): TextStyle => {
  const tracking = theme.appearance?.headingTracking ?? (fontSize >= 28 ? -0.02 : undefined)

  return {
    fontSize,
    lineHeight: Math.round(fontSize * 1.2),
    ...(tracking !== undefined && { letterSpacing: tracking * fontSize })
  }
}
