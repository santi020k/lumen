import { mixLumenColors } from './recipes.js'
import type { LumenTheme } from './theme.js'
import { type LumenColorScheme, lumenControlMetrics } from './tokens.generated.js'

export interface LumenMenuPositionInput {
  anchorHeight: number
  anchorWidth: number
  anchorX: number
  anchorY: number
  bottomInset?: number
  itemCount: number
  leftInset?: number
  margin: number
  menuWidth: number
  rightInset?: number
  topInset?: number
  windowHeight: number
  windowWidth: number
}

export interface LumenMenuPosition {
  left: number
  top: number
}

export const resolveLumenMenuPosition = ({
  anchorHeight,
  anchorWidth,
  anchorX,
  anchorY,
  bottomInset = 0,
  itemCount,
  leftInset = 0,
  margin,
  menuWidth,
  rightInset = 0,
  topInset = 0,
  windowHeight,
  windowWidth
}: LumenMenuPositionInput): LumenMenuPosition => {
  const minimumLeft = leftInset + margin

  const maximumLeft = Math.max(minimumLeft, windowWidth - rightInset - menuWidth - margin)

  const left = Math.max(minimumLeft, Math.min(anchorX + anchorWidth - menuWidth, maximumLeft))

  const estimatedHeight = Math.max(1, itemCount) * 48 + margin * 2
  const below = anchorY + anchorHeight + 4
  const minimumTop = topInset + margin

  const maximumTop = Math.max(minimumTop, windowHeight - bottomInset - estimatedHeight - margin)

  const preferredTop =
    below + estimatedHeight <= windowHeight - bottomInset - margin ? below : anchorY - estimatedHeight

  const top = Math.max(minimumTop, Math.min(preferredTop, maximumTop))

  return { left, top }
}

/**
 * The one scrim behind every modal overlay. Light schemes use the web `.ui-dialog::backdrop` wash,
 * `hsl(240 16% 8% / 0.48)`; dark schemes use black at 60% so the layer still separates from a
 * near-black canvas.
 */
export const resolveLumenScrimColor = (scheme: LumenColorScheme): string =>
  scheme === 'dark' ? 'rgba(0, 0, 0, 0.6)' : 'rgba(17, 17, 24, 0.48)'

export interface LumenFocusRingStyle {
  outlineColor?: string
  outlineOffset?: number
  outlineStyle?: 'solid'
  outlineWidth: number
}

/** Web `:focus-visible` controls offset their outline 2px from the edge. */
const focusRingOffset = 2

/**
 * The Lumen focus ring for overlay chrome controls (styles.css `:focus-visible`: a 2px brand outline
 * offset 2px). Without visible focus the outline is a zero-width solid line. A zero width alone does not
 * remove the browser's ring on react-native-web: Chrome keeps `outline-style: auto` under `:focus-visible`
 * and draws its ring anyway, so the style is set too and a programmatic or pointer focus never draws a
 * foreign ring. Rows inside a clipped list pass a negative offset to draw the ring inside their edge, as
 * web list options do.
 */
export const resolveLumenFocusRingStyle = (
  theme: LumenTheme,
  visible: boolean,
  offset: number = focusRingOffset
): LumenFocusRingStyle =>
  visible
    ? {
        outlineColor: theme.colors.brand,
        outlineOffset: offset,
        outlineStyle: 'solid',
        outlineWidth: lumenControlMetrics.focusRingWidth
      }
    : { outlineStyle: 'solid', outlineWidth: 0 }

/**
 * Web dialog headings (styles.css `.ui-dialog-title`): an 18pt semibold title at 1.4 over a 14pt
 * description at 1.55, 6pt apart.
 */
export const lumenOverlayHeadingMetrics = {
  descriptionLineHeight: 22,
  gap: 6,
  titleLineHeight: 25
} as const

export interface LumenOverlayScrollMetrics {
  contentHeight: number
  offset: number
  viewportHeight: number
}

export interface LumenOverlayDividers {
  /** The footer divider, shown while content remains below the visible body. */
  bottom: boolean
  /** The header divider, shown once the body scrolls beneath the heading. */
  top: boolean
}

// Sub-point overflow and overscroll bounce never draw a divider.
const overlayDividerTolerance = 1

/**
 * Header and footer dividers appear only while the body scrolls beneath them, like web
 * `.ui-dialog-header` and `.ui-dialog-footer`; a body that fits draws neither.
 */
export const resolveLumenOverlayDividers = ({
  contentHeight,
  offset,
  viewportHeight
}: LumenOverlayScrollMetrics): LumenOverlayDividers => {
  const measured = Number.isFinite(contentHeight) && Number.isFinite(offset) && Number.isFinite(viewportHeight)
  const overflow = measured ? contentHeight - viewportHeight : 0

  if (viewportHeight <= 0 || overflow <= overlayDividerTolerance) return { bottom: false, top: false }

  return {
    bottom: offset < overflow - overlayDividerTolerance,
    top: offset > overlayDividerTolerance
  }
}

/**
 * Web `.ui-menu` geometry: a 4pt panel inset and touch rows at least 44pt tall with 6×8 padding and
 * 20pt lines. The trigger keeps the same 44pt minimum touch target around icon-only content.
 */
export const lumenMenuMetrics = {
  itemLineHeight: 20,
  itemMinHeight: 44,
  itemPaddingHorizontal: 8,
  itemPaddingVertical: 6,
  padding: 4,
  triggerMinSize: 44
} as const

export interface LumenMenuItemState {
  destructive: boolean
  disabled: boolean
  pressed: boolean
}

export interface LumenMenuItemAppearance {
  backgroundColor: string
  color: string
  opacity: number
}

// Web danger copy mixes 65% of the tone into ink so it reads on the surface (styles.css `.ui-phone-input__error`).
const dangerTextWeight = 0.65

/**
 * Menu items are quiet rows: a pressed item fills with the muted surface, destructive items read in
 * danger mixed into ink, and disabled items mute their label and fade.
 */
export const resolveLumenMenuItemAppearance = (
  theme: LumenTheme,
  state: LumenMenuItemState
): LumenMenuItemAppearance => {
  const { colors } = theme

  if (state.disabled) {
    return { backgroundColor: 'transparent', color: colors.inkMuted, opacity: lumenControlMetrics.disabledOpacity }
  }

  const destructiveColor = theme.appearance?.statusText ?? mixLumenColors(colors.danger, colors.ink, dangerTextWeight)

  return {
    backgroundColor: state.pressed ? colors.surfaceMuted : 'transparent',
    color: state.destructive ? destructiveColor : colors.ink,
    opacity: 1
  }
}

/**
 * Web `.ui-tooltip [role="tooltip"]`: inverted 12pt medium copy at 1.35 inside 6×8 padding, at most
 * 16rem wide.
 */
export const lumenTooltipMetrics = {
  lineHeight: 16,
  maxWidth: 256,
  paddingHorizontal: 8,
  paddingVertical: 6
} as const
