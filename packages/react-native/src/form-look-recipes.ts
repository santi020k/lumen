import type { LumenFieldSpan, LumenFieldVariant } from '@santi020k/lumen-core/form-appearance'
import type { BoxShadowValue, TextStyle, ViewStyle } from 'react-native'

import {
  type LumenFieldState,
  mixLumenColors,
  resolveLumenControlBorderWidth,
  resolveLumenFieldChrome,
  withLumenAlpha
} from './recipes.js'
import type { LumenTheme } from './theme.js'
import { lumenControlHeights, lumenControlMetrics } from './tokens.generated.js'

/** Text scales from here up stack side-by-side form layouts, like the workspace panel rail. */
const largeTextScale = 1.5

// Web looks draw their line 1.5px thick and keep it full strength: 70% ink-muted mixed over the line.
const fieldLineWidth = 1.5
const fieldEdgeWeight = 0.7
const filledFieldWeight = 0.62

/**
 * Inside labels sit 8 below the frame's top edge in a field 56 tall; start labels take a 160 column, 20 from
 * a control, once the field itself is 400 wide.
 */
export const lumenFieldLabelMetrics = {
  columnGap: 20,
  columnWidth: 160,
  insideBottom: 6,
  insideMinHeight: 56,
  insideMultilineMinHeight: 120,
  insideTop: 8,
  startMinWidth: 400
} as const

/** The resting edge of every look but outline, and of joined frames. It keeps 3:1 against the surface. */
export const resolveLumenFieldEdge = (colors: LumenTheme['colors']): string =>
  mixLumenColors(colors.inkMuted, colors.line, fieldEdgeWeight)

/** The tint of a filled field. */
export const resolveLumenFieldFill = (colors: LumenTheme['colors']): string =>
  mixLumenColors(colors.surfaceStrong, colors.surfaceMuted, filledFieldWeight)

/**
 * The look of one text field, which wins over the surrounding form appearance. `outlined` is today's box, `filled`
 * tints the field over a bottom line, and `minimal` keeps only that line.
 */
export type LumenTextFieldAppearance = 'filled' | 'minimal' | 'outlined'

const textFieldVariants = {
  filled: 'filled',
  minimal: 'underline',
  outlined: 'outline'
} as const satisfies Record<LumenTextFieldAppearance, LumenFieldVariant>

/** The shared field look behind a text field appearance; unset keeps the form's look. */
export const resolveLumenTextFieldVariant = (
  appearance: LumenTextFieldAppearance | undefined,
  formVariant: LumenFieldVariant
): LumenFieldVariant => (appearance === undefined ? formVariant : textFieldVariants[appearance])

export interface LumenFieldLook {
  /** The field shares a joined frame, whose cell draws the edge, focus and error for it. */
  grouped: boolean
  /** Fields without a resting border draw their whole border at higher contrast. */
  increasedContrast: boolean
  variant: LumenFieldVariant
}

type LumenFieldFrameStyle = ViewStyle & {
  backgroundColor: string
  borderColor: string
  borderRadius: number
  borderWidth: number
  boxShadow: BoxShadowValue[]
}

export interface LumenFieldFrameRecipe {
  /** Width of the bottom edge, which looks with a line draw thicker than the other sides. */
  bottomEdge: number
  color: string
  /** Fill, edge, corners and depth for the element that draws the frame. */
  container: LumenFieldFrameStyle
  /** Space between the frame's side and its content. */
  inset: number
  /** Space between a leading decoration and the text. */
  prefixGap: number
}

const resolveGroupedFrame = (
  theme: LumenTheme,
  state: LumenFieldState,
  outline: LumenFieldFrameRecipe
): LumenFieldFrameRecipe => ({
  ...outline,
  bottomEdge: 0,
  container: {
    backgroundColor: state.disabled || state.readOnly ? theme.colors.surfaceMuted : 'transparent',
    borderColor: 'transparent',
    borderRadius: 0,
    borderWidth: 0,
    boxShadow: [],
    // The joined frame clips its cells, so a browser focus outline is drawn inside.
    outlineOffset: -lumenControlMetrics.focusRingWidth
  }
})

const resolveUnderlineFrame = (
  theme: LumenTheme,
  state: LumenFieldState,
  outline: LumenFieldFrameRecipe
): LumenFieldFrameRecipe => {
  const { colors } = theme
  const muted = state.disabled || state.readOnly
  const focused = state.focused && !state.disabled
  let line = muted ? colors.line : resolveLumenFieldEdge(colors)

  if (focused) line = colors.brand

  if (state.invalid && !state.disabled) line = colors.danger

  return {
    ...outline,
    bottomEdge: fieldLineWidth,
    container: {
      backgroundColor: muted ? colors.surfaceMuted : 'transparent',
      borderBottomWidth: fieldLineWidth,
      borderColor: line,
      borderRadius: 0,
      borderWidth: 0,
      // The shadow doubles the line below the field, so focus never moves the text.
      boxShadow: focused ? [{ blurRadius: 0, color: line, offsetX: 0, offsetY: fieldLineWidth, spreadDistance: 0 }] : []
    },
    inset: 0,
    prefixGap: theme.spacing.md
  }
}

/** Recessed frames keep their outline when a platform can't draw inset shadows. */
export const lumenFieldInsetShadow = (theme: LumenTheme): BoxShadowValue[] => [
  {
    inset: true,
    offsetX: 0,
    offsetY: 1,
    blurRadius: 3,
    color: withLumenAlpha('#000000', theme.scheme === 'dark' ? 0.32 : 0.12)
  }
]

const resolveSoftFrame = (
  theme: LumenTheme,
  state: LumenFieldState,
  look: LumenFieldLook,
  outline: LumenFieldFrameRecipe
): LumenFieldFrameRecipe => {
  const { colors } = theme
  const filled = look.variant === 'filled'
  const muted = state.disabled || state.readOnly
  const soft = look.variant === 'soft'
  const fill = (filled || soft) && !muted ? resolveLumenFieldFill(colors) : colors.surfaceMuted
  const inset = look.variant === 'quiet' ? theme.spacing.sm : outline.inset
  const borderRadius = soft ? theme.radii.md : outline.container.borderRadius
  // The line keeps its width in every state, so focus and errors don't move the text.
  const bottomEdge = filled ? Math.max(outline.container.borderWidth, fieldLineWidth) : outline.bottomEdge
  const line = filled ? { borderBottomWidth: bottomEdge } : {}

  if (!state.disabled && (state.focused || state.invalid)) {
    return {
      ...outline,
      bottomEdge,
      container: {
        ...outline.container,
        ...line,
        backgroundColor: filled || soft ? fill : outline.container.backgroundColor,
        borderRadius,
        boxShadow: state.focused ? outline.container.boxShadow : []
      },
      inset
    }
  }

  const edge = resolveLumenFieldEdge(colors)
  const borderColor = look.increasedContrast ? edge : 'transparent'

  return {
    ...outline,
    bottomEdge,
    container: {
      backgroundColor: fill,
      ...line,
      ...(filled && !muted ? { borderBottomColor: edge } : {}),
      borderColor,
      borderRadius,
      borderWidth: outline.container.borderWidth,
      boxShadow: []
    },
    inset
  }
}

/**
 * The one resolver behind every framed field. `outline` returns today's box unchanged. `filled` tints the
 * field over a bottom line, `underline` keeps only that line, and `quiet` rests on the muted fill, because a
 * touch screen has no hover to reveal it. Focus and errors always show, and disabled and read-only fields
 * keep the muted fill.
 */
export const resolveLumenFieldFrame = (
  theme: LumenTheme,
  state: LumenFieldState,
  look: LumenFieldLook
): LumenFieldFrameRecipe => {
  const { color, ...chrome } = resolveLumenFieldChrome(theme, state)
  const borderWidth = resolveLumenControlBorderWidth(theme)

  const outline: LumenFieldFrameRecipe = {
    bottomEdge: borderWidth,
    color,
    container: { ...chrome, borderRadius: theme.radii.sm, borderWidth },
    inset: theme.spacing.md,
    prefixGap: theme.spacing.sm
  }

  if (look.grouped) return resolveGroupedFrame(theme, state, outline)

  if (look.variant === 'underline') return resolveUnderlineFrame(theme, state, outline)

  if (look.variant === 'filled' || look.variant === 'quiet' || look.variant === 'soft') {
    return resolveSoftFrame(theme, state, look, outline)
  }

  if (look.variant === 'inset' && !state.disabled && !state.readOnly && !state.focused && !state.invalid) {
    return { ...outline, container: { ...outline.container, boxShadow: lumenFieldInsetShadow(theme) } }
  }

  return outline
}

const captionLineHeight = (theme: LumenTheme): number => (theme.fontSizes.xs * 4) / 3

/** A label inside its field or cell: caption size, medium weight and muted ink. */
export const resolveLumenFieldCaptionStyle = (
  theme: LumenTheme
): TextStyle & { color: string; fontSize: number; lineHeight: number } => ({
  color: theme.colors.inkMuted,
  fontSize: theme.fontSizes.xs,
  fontWeight: String(theme.fontWeights.medium) as TextStyle['fontWeight'],
  lineHeight: captionLineHeight(theme)
})

export interface LumenInsideLabelSpace {
  paddingBottom: number
  paddingTop: number
}

/** Padding that keeps a value clear of the label above it. The label grows with the system text size. */
export const resolveLumenInsideLabelSpace = (theme: LumenTheme, fontScale: number): LumenInsideLabelSpace => ({
  paddingBottom: lumenFieldLabelMetrics.insideBottom,
  paddingTop: lumenFieldLabelMetrics.insideTop + captionLineHeight(theme) * fontScale
})

/** The same space for multiline text, whose label sits above it so scrolled lines never run behind the label. */
export const lumenMultilineLabelSpace: LumenInsideLabelSpace = { paddingBottom: 8, paddingTop: 4 }

/** Centers a start label's first line on a control of the standard height. */
export const resolveLumenStartLabelOffset = (theme: LumenTheme): number =>
  Math.max(0, (lumenControlHeights.md - (theme.fontSizes.sm * 10) / 7) / 2)

/** Side-by-side form layouts need room, and stack at accessibility text sizes. Unmeasured layouts stack. */
export const isLumenFormLayoutWide = (width: number, minWidth: number, fontScale: number): boolean =>
  Number.isFinite(width) && width >= minWidth && fontScale < largeTextScale

/** A form section puts its text beside its fields, 5 to 8, from 640 wide. */
export const lumenFormSectionMetrics = { columnGap: 40, minWidth: 640, padding: 28, rowGap: 20 } as const

// Below this width two fields no longer fit a row of a joined frame.
const fieldSetMinRowWidth = 280

/** Joined fields share rows until the frame is measured too narrow or the text is large. */
export const isLumenFieldSetStacked = (width: number | null, fontScale: number): boolean =>
  fontScale >= largeTextScale || (width !== null && width < fieldSetMinRowWidth)

/**
 * A cell's share of a row. Each basis leaves room for the dividers and the cells grow by their share, so a row
 * always fills the frame.
 */
export const resolveLumenFieldSpanStyle = (span: LumenFieldSpan, stacked: boolean): ViewStyle => {
  if (!stacked && span === 'half') return { flexBasis: '49%', flexGrow: 3, flexShrink: 1 }

  if (!stacked && span === 'third') return { flexBasis: '32%', flexGrow: 2, flexShrink: 1 }

  return { flexBasis: '100%', flexGrow: 6, flexShrink: 1 }
}

export interface LumenFieldCellState {
  focused: boolean
  invalid: boolean
}

/** The ring inside a joined cell: 2 thick while focused and 1.5 for an error at rest. */
export const resolveLumenFieldCellRing = (theme: LumenTheme, state: LumenFieldCellState): ViewStyle | null => {
  const borderColor = state.invalid ? theme.colors.danger : theme.colors.brand

  if (state.focused) return { borderColor, borderWidth: lumenControlMetrics.focusRingWidth }

  return state.invalid ? { borderColor, borderWidth: fieldLineWidth } : null
}
