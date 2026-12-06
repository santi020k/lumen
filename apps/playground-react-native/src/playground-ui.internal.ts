import type { LumenTheme } from '@santi020k/lumen-react-native'
import { createContext, useContext } from 'react'
import { AccessibilityInfo, type HostInstance, Platform, type TextStyle, useWindowDimensions } from 'react-native'

/** Widths from which screens use a second column; phones keep one reading column. */
const wideLayoutMinWidth = 900

export const PlaygroundContentWidthContext = createContext<number | undefined>(undefined)

/** Screens adapt to their measured space beside navigation, including embedded previews. */
export const usePlaygroundContentWidth = (): number => {
  const contentWidth = useContext(PlaygroundContentWidthContext)
  const { width } = useWindowDimensions()

  return contentWidth ?? width
}

export const useWideLayout = (): boolean => usePlaygroundContentWidth() >= wideLayoutMinWidth

/** Match the adapter's overlay focus behavior for app-owned catalog navigation. */
export const focusPlaygroundControl = (target: HostInstance | null): void => {
  if (!target) return

  target.focus()

  if (Platform.OS !== 'web') AccessibilityInfo.sendAccessibilityEvent(target, 'focus')
}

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

const fontWeights = [100, 200, 300, 400, 500, 600, 700, 800, 900] as const

/** A theme weight token as the nearest weight React Native accepts, without casting a number. */
export const toFontWeight = (weight: number): (typeof fontWeights)[number] =>
  fontWeights.reduce((nearest, candidate) =>
    Math.abs(candidate - weight) < Math.abs(nearest - weight) ? candidate : nearest
  )
