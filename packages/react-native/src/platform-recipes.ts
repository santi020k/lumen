import type { LumenTheme } from './theme.js'

export type LumenRefreshIndicatorTone = 'accent' | 'brand' | 'neutral'
export type LumenNavigationBadge = boolean | number | string

export interface LumenResolvedNavigationBadge {
  accessibilityLabel: string
  displayValue?: string
}

/** `adaptive` resolves to `bar` on phones and `rail` from `railMinWidth` up. */
export type LumenNavigationLayout = 'adaptive' | 'bar' | 'rail'

export type LumenResolvedNavigationLayout = Exclude<LumenNavigationLayout, 'adaptive'>

/** The window width where `layout="adaptive"` becomes a rail: the same breakpoint as the playground shell. */
const lumenNavigationRailMinWidth = 768

/** Resolves `adaptive` against a window width. A non-finite or negative minimum falls back to the default. */
export const resolveLumenNavigationLayout = (
  layout: LumenNavigationLayout,
  windowWidth: number,
  railMinWidth: number = lumenNavigationRailMinWidth
): LumenResolvedNavigationLayout => {
  if (layout !== 'adaptive') return layout

  const minimum = Number.isFinite(railMinWidth) && railMinWidth >= 0 ? railMinWidth : lumenNavigationRailMinWidth

  return Number.isFinite(windowWidth) && windowWidth >= minimum ? 'rail' : 'bar'
}

export type LumenNavigationAction = 'reselect' | 'select'

export const resolveLumenNavigationAction = (
  itemValue: string,
  selectedValue: string,
  hasReselectHandler: boolean
): LumenNavigationAction => (itemValue === selectedValue && hasReselectHandler ? 'reselect' : 'select')

export const resolveLumenNavigationBadge = (
  badge: LumenNavigationBadge | undefined
): LumenResolvedNavigationBadge | undefined => {
  if (badge === undefined || badge === false) return undefined

  if (badge === true) return { accessibilityLabel: 'New activity' }

  if (typeof badge === 'number') {
    if (!Number.isFinite(badge)) return undefined

    const count = Math.max(0, Math.trunc(badge))

    return {
      accessibilityLabel: `${count} new items`,
      displayValue: count > 99 ? '99+' : String(count)
    }
  }

  const displayValue = badge.trim()

  if (displayValue.length === 0) return undefined

  return { accessibilityLabel: displayValue, displayValue }
}

export interface LumenNavigationItemState {
  iconColor: string
  /** The pill behind the selected destination's icon, or its label when it has no icon. */
  indicatorColor: string
  labelColor: string
  opacity: number
  selected: boolean
}

/**
 * Destination geometry: a 32pt full-radius pill 64pt wide around the 24pt icon, and a 12pt medium
 * label on a 16pt line, so a destination fits the 64pt bar.
 */
export const lumenNavigationMetrics = {
  indicatorHeight: 32,
  indicatorPaddingHorizontal: 20,
  labelIndicatorPaddingHorizontal: 12,
  labelLineHeight: 16
} as const

export interface LumenNavigationVisibilityState {
  accumulatedDelta: number
  offset: number
  visible: boolean
}

export const createLumenNavigationVisibilityState = (visible = true): LumenNavigationVisibilityState => ({
  accumulatedDelta: 0,
  offset: 0,
  visible
})

const resolveScrollThreshold = (threshold: number): number => {
  if (!Number.isFinite(threshold) || threshold <= 0) return 16

  return threshold
}

const accumulateScrollDelta = (accumulatedDelta: number, delta: number): number => {
  const continuingDirection = Math.sign(accumulatedDelta) === Math.sign(delta)

  return (continuingDirection ? accumulatedDelta : 0) + delta
}

/**
 * Resolves navigation visibility from a native vertical scroll offset.
 * Positive travel hides the bar, reverse travel reveals it, and reaching the top always reveals it.
 */
export const resolveLumenNavigationVisibility = (
  state: LumenNavigationVisibilityState,
  nextOffset: number,
  threshold = 16
): LumenNavigationVisibilityState => {
  if (!Number.isFinite(nextOffset)) return state

  const safeOffset = Math.max(0, nextOffset)

  if (safeOffset === 0) return createLumenNavigationVisibilityState(true)

  const safeThreshold = resolveScrollThreshold(threshold)
  const delta = safeOffset - state.offset

  if (delta === 0) return { ...state, offset: safeOffset }

  const accumulatedDelta = accumulateScrollDelta(state.accumulatedDelta, delta)

  if (accumulatedDelta >= safeThreshold) {
    return { accumulatedDelta: 0, offset: safeOffset, visible: false }
  }

  if (accumulatedDelta <= -safeThreshold) {
    return { accumulatedDelta: 0, offset: safeOffset, visible: true }
  }

  return { accumulatedDelta, offset: safeOffset, visible: state.visible }
}

/**
 * A selected destination sits on a brand-soft pill with a brand icon and an ink label; other
 * destinations stay muted. Disabled and pressed destinations fade.
 */
export const resolveLumenNavigationItemState = (
  colors: LumenTheme['colors'],
  itemValue: string,
  selectedValue: string,
  disabled: boolean,
  pressed: boolean
): LumenNavigationItemState => {
  const selected = itemValue === selectedValue
  let opacity = 1

  if (disabled) opacity = 0.52
  else if (pressed) opacity = 0.72

  return {
    iconColor: selected ? colors.brand : colors.inkMuted,
    indicatorColor: selected ? colors.brandSoft : 'transparent',
    labelColor: selected ? colors.ink : colors.inkMuted,
    opacity,
    selected
  }
}

export interface LumenRefreshColors {
  indicator: string
  surface: string
  title: string
}

const resolveIndicatorColor = (colors: LumenTheme['colors'], tone: LumenRefreshIndicatorTone): string => {
  if (tone === 'accent') return colors.accent

  if (tone === 'neutral') return colors.inkSoft

  return colors.brand
}

export const resolveLumenRefreshColors = (
  colors: LumenTheme['colors'],
  tone: LumenRefreshIndicatorTone
): LumenRefreshColors => ({
  indicator: resolveIndicatorColor(colors, tone),
  surface: colors.surface,
  title: colors.inkMuted
})
