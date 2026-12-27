import { type LumenColorPalette, LumenRadius, LumenSpacing } from '../tokens/Tokens.generated'

import { lumenMixColor, lumenTransparent } from './Styles'

/**
 * How a field draws its frame. `Outline` is the default box; `Filled` tints the field and keeps a
 * full-strength bottom line; `Underline` keeps only that line; `Quiet` shows its frame on focus and
 * error, so use it to edit content that is already there and not for a new form. `Soft` is a
 * brand-tinted field with rounder corners and no frame until focus or error; `Inset` keeps the frame
 * and sets the field into the surface with a darker top edge.
 */
export enum LumenFieldVariant {
  Outline,
  Filled,
  Underline,
  Quiet,
  Soft,
  Inset
}

/** Where a field's visible label sits: above the control, inside its frame, or beside it. */
export enum LumenLabelPlacement {
  Top,
  Inside,
  Start
}

/** The share of a `LumenFieldSet` row that a field takes. */
export enum LumenFieldSpan {
  Full,
  Half,
  Third
}

export interface LumenFieldFrameOptions {
  variant: LumenFieldVariant
  /** The surrounding element draws the frame, such as a `LumenFieldSet` cell. */
  frameless: boolean
  labelInside: boolean
  invalid: boolean
  focused: boolean
  /** Edge color of the default look at rest. */
  restBorder: string
  minHeight: number
  horizontalPadding: number
  verticalPadding: number
}

/** What a field draws around its native control. Numbers are vp; `fp` strings follow the text size. */
export interface LumenFieldFrame {
  readonly background: string
  /** Color of the side edges, transparent while a look hides them. */
  readonly sideColor: string
  /** Color of the top edge. It matches the sides except on an inset field at rest. */
  readonly topColor: string
  readonly bottomColor: string
  readonly sideWidth: number
  readonly bottomWidth: number
  readonly radius: number
  readonly minHeight: number
  readonly horizontalPadding: number
  readonly topPadding: number | string
  readonly bottomPadding: number
}

export interface LumenFieldRing {
  readonly color: string
  readonly width: number
  /** Padding that keeps the content still while the ring width changes. */
  readonly inset: number
}

export interface LumenFieldSetItem {
  id: string
  span?: LumenFieldSpan
}

export interface LumenFieldSetCell {
  field: LumenFieldSetItem
  units: number
}

export interface LumenFieldSetRow {
  key: string
  cells: LumenFieldSetCell[]
  /** Units left empty at the end of the row. */
  remainder: number
}

export interface LumenFormSectionLayout {
  readonly beside: boolean
  readonly headerWidth: number
}

const defaultEdgeWidth = 1
const lineWidth = 1.5
const focusedLineWidth = 3
const ringWidth = 2
const invalidRingWidth = 1.5
const insideLabelMinHeight = 56
const insideLabelGrowth = 12
const insideLabelBottomPadding = 6
const fieldSetUnits = 6
const fieldSetMinWidth = 280
const startLabelMinWidth = 400
const formSectionMinWidth = 640
const formActionsMinWidth = 400
const largeTextScale = 1.5

/** Line height of a label inside its frame, in fp. */
export const lumenFieldInsideLabelLineHeight = 16

/** Space above a label inside its frame. It grows with the text so the label and value never meet. */
export const lumenFieldInsideLabelTop = '7fp'

/** Reserves the inside label's top space and its line. */
const insideLabelTopPadding = '23fp'

/** Gap between a label and the control beside it. */
export const lumenFieldStartGap = 20

/** Gap between a form section's text and the fields beside it. */
export const lumenFormSectionGap = 40

/** Edge of every look other than the default box. It keeps 3:1 contrast on the packaged palettes. */
export const lumenFieldEdgeColor = (colors: LumenColorPalette): string =>
  lumenMixColor(colors.inkMuted, colors.line, 0.7)

export const lumenFieldFillColor = (colors: LumenColorPalette): string =>
  lumenMixColor(colors.surfaceStrong, colors.surfaceMuted, 0.62)

/** The brand tint of a soft field. */
export const lumenFieldSoftColor = (colors: LumenColorPalette): string =>
  lumenMixColor(colors.brandSoft, colors.surfaceMuted, 0.45)

/** The recessed fill of an inset field. */
export const lumenFieldInsetColor = (colors: LumenColorPalette): string =>
  lumenMixColor(colors.surfaceMuted, colors.canvas, 0.7)

/**
 * The top edge of an inset field at rest. ArkUI has no inner shadow, so the edge darkened toward black
 * stands in for the web's `inset 0 1px 2px` shade in both schemes.
 */
export const lumenFieldWellColor = (colors: LumenColorPalette): string =>
  lumenMixColor('#000000', lumenFieldEdgeColor(colors), 0.3)

/** A blank label is never placed inside a frame, so it reserves no room. */
export const lumenFieldLabelInside = (label: string, placement: LumenLabelPlacement, inFieldSet: boolean): boolean =>
  label.trim().length > 0 && (inFieldSet || placement === LumenLabelPlacement.Inside)

/** Whether a field that opens a sheet can stay the standard secondary button. */
export const lumenFieldUsesDefaultControl = (
  variant: LumenFieldVariant,
  labelInside: boolean,
  inFieldSet: boolean
): boolean => variant === LumenFieldVariant.Outline && !labelInside && !inFieldSet

interface LumenFieldEdges {
  background: string
  sideColor: string
  topColor?: string
  bottomColor: string
  sideWidth: number
  bottomWidth: number
  radius: number
  horizontalPadding: number
}

const fieldEdges = (colors: LumenColorPalette, options: LumenFieldFrameOptions): LumenFieldEdges => {
  if (options.frameless) {
    return {
      background: lumenTransparent,
      sideColor: lumenTransparent,
      bottomColor: lumenTransparent,
      sideWidth: 0,
      bottomWidth: 0,
      radius: 0,
      horizontalPadding: options.horizontalPadding
    }
  }

  const active = options.invalid || options.focused
  const activeColor = options.invalid ? colors.danger : colors.brand

  switch (options.variant) {
    case LumenFieldVariant.Filled:
      return {
        background: lumenFieldFillColor(colors),
        sideColor: active ? activeColor : lumenTransparent,
        bottomColor: active ? activeColor : lumenFieldEdgeColor(colors),
        sideWidth: defaultEdgeWidth,
        bottomWidth: lineWidth,
        radius: LumenRadius.sm,
        horizontalPadding: options.horizontalPadding
      }

    case LumenFieldVariant.Underline:
      return {
        background: lumenTransparent,
        sideColor: lumenTransparent,
        bottomColor: active ? activeColor : lumenFieldEdgeColor(colors),
        sideWidth: 0,
        bottomWidth: options.focused ? focusedLineWidth : lineWidth,
        radius: 0,
        horizontalPadding: 0
      }

    case LumenFieldVariant.Quiet:
      return {
        background: colors.surfaceMuted,
        sideColor: active ? activeColor : lumenTransparent,
        bottomColor: active ? activeColor : lumenTransparent,
        sideWidth: defaultEdgeWidth,
        bottomWidth: defaultEdgeWidth,
        radius: LumenRadius.sm,
        horizontalPadding: LumenSpacing.sm
      }

    // Touch screens have no hover, so a soft field keeps its resting tint until focus or an error.
    case LumenFieldVariant.Soft:
      return {
        background: lumenFieldSoftColor(colors),
        sideColor: active ? activeColor : lumenTransparent,
        bottomColor: active ? activeColor : lumenTransparent,
        sideWidth: defaultEdgeWidth,
        bottomWidth: defaultEdgeWidth,
        radius: LumenRadius.md,
        horizontalPadding: options.horizontalPadding
      }

    case LumenFieldVariant.Inset:
      return {
        background: lumenFieldInsetColor(colors),
        sideColor: active ? activeColor : lumenFieldEdgeColor(colors),
        topColor: active ? activeColor : lumenFieldWellColor(colors),
        bottomColor: active ? activeColor : lumenFieldEdgeColor(colors),
        sideWidth: defaultEdgeWidth,
        bottomWidth: defaultEdgeWidth,
        radius: LumenRadius.sm,
        horizontalPadding: options.horizontalPadding
      }

    default:
      return {
        background: colors.surface,
        sideColor: active ? activeColor : options.restBorder,
        bottomColor: active ? activeColor : options.restBorder,
        sideWidth: defaultEdgeWidth,
        bottomWidth: defaultEdgeWidth,
        radius: LumenRadius.sm,
        horizontalPadding: options.horizontalPadding
      }
  }
}

/**
 * The one place that decides how a field looks. Padding and edges add up to the default box, so the
 * value keeps its position when a look or a state changes the edge width.
 */
export const lumenFieldFrame = (colors: LumenColorPalette, options: LumenFieldFrameOptions): LumenFieldFrame => {
  const edges = fieldEdges(colors, options)
  const bottomPadding = options.labelInside ? insideLabelBottomPadding : options.verticalPadding

  return {
    background: edges.background,
    sideColor: edges.sideColor,
    topColor: edges.topColor ?? edges.sideColor,
    bottomColor: edges.bottomColor,
    sideWidth: edges.sideWidth,
    bottomWidth: edges.bottomWidth,
    radius: edges.radius,
    minHeight: options.labelInside
      ? Math.max(insideLabelMinHeight, options.minHeight + insideLabelGrowth)
      : options.minHeight,
    horizontalPadding: edges.horizontalPadding,
    topPadding: options.labelInside
      ? insideLabelTopPadding
      : options.verticalPadding + defaultEdgeWidth - edges.sideWidth,
    bottomPadding: Math.max(0, bottomPadding + defaultEdgeWidth - edges.bottomWidth)
  }
}

/**
 * A search field's frame. The default keeps the input's own box beside the icon; every other look
 * draws one frame around the icon, the input and the clear action.
 */
export const lumenSearchFieldFrame = (
  colors: LumenColorPalette,
  variant: LumenFieldVariant,
  focused: boolean
): LumenFieldFrame => {
  const outline = variant === LumenFieldVariant.Outline
  const frame = lumenFieldFrame(colors, {
    variant,
    frameless: outline,
    labelInside: false,
    invalid: false,
    focused,
    restBorder: colors.inkMuted,
    minHeight: 0,
    horizontalPadding: LumenSpacing.sm,
    verticalPadding: 0
  })

  return {
    ...frame,
    background: outline ? colors.surface : frame.background,
    radius: outline ? LumenRadius.sm : frame.radius,
    topPadding: 0,
    // The input sets the height, so an underline reserves the room its focused line needs.
    bottomPadding: variant === LumenFieldVariant.Underline ? focusedLineWidth - frame.bottomWidth : 0
  }
}

/** Focus and error ring of a `LumenFieldSet` cell. */
export const lumenFieldSetRing = (colors: LumenColorPalette, invalid: boolean, focused: boolean): LumenFieldRing => {
  if (focused) return { color: invalid ? colors.danger : colors.brand, width: ringWidth, inset: 0 }

  if (invalid) return { color: colors.danger, width: invalidRingWidth, inset: ringWidth - invalidRingWidth }

  return { color: lumenTransparent, width: ringWidth, inset: 0 }
}

/**
 * Every cell needs a fill of its own, because the dividers are the set's background showing through.
 * The tinted looks tint the cells; the others keep the surface.
 */
export const lumenFieldSetFill = (colors: LumenColorPalette, variant: LumenFieldVariant): string => {
  switch (variant) {
    case LumenFieldVariant.Filled:
      return lumenFieldFillColor(colors)
    case LumenFieldVariant.Soft:
      return lumenFieldSoftColor(colors)
    case LumenFieldVariant.Inset:
      return lumenFieldInsetColor(colors)
    default:
      return colors.surface
  }
}

/** Unknown widths and accessibility text sizes never get a side-by-side layout. */
const fitsBeside = (width: number, minimum: number, fontScale: number): boolean =>
  Number.isFinite(width) && width >= minimum && fontScale > 0 && fontScale < largeTextScale

export const lumenFieldLabelBeside = (width: number, fontScale: number): boolean =>
  fitsBeside(width, startLabelMinWidth, fontScale)

/** Width of the label column beside a control: 30% of the field between 96 and 160 vp. */
export const lumenFieldLabelWidth = (width: number): number =>
  Number.isFinite(width) ? Math.min(160, Math.max(96, Math.round(width * 0.3))) : 96

/** Title and description take five parts and the fields eight once the section is 640 vp wide. */
export const lumenFormSectionLayout = (width: number, fontScale: number): LumenFormSectionLayout => {
  if (!fitsBeside(width, formSectionMinWidth, fontScale)) return { beside: false, headerWidth: 0 }

  return { beside: true, headerWidth: Math.round(((width - lumenFormSectionGap) * 5) / 13) }
}

export const lumenFormActionsBeside = (width: number, fontScale: number): boolean =>
  fitsBeside(width, formActionsMinWidth, fontScale)

const spanUnits = (span: LumenFieldSpan | undefined): number => {
  if (span === LumenFieldSpan.Half) return 3

  return span === LumenFieldSpan.Third ? 2 : fieldSetUnits
}

/**
 * Packs fields into rows in order, starting a new row when the next one doesn't fit. Every field takes
 * a full row in a set narrower than 280 vp and at accessibility text sizes. An unmeasured set, with
 * width 0, keeps its spans.
 */
export const lumenFieldSetRows = (
  fields: LumenFieldSetItem[],
  width: number,
  fontScale: number
): LumenFieldSetRow[] => {
  const stacked = fontScale >= largeTextScale || (width > 0 && width < fieldSetMinWidth)
  const seen = new Set<string>()
  const rows: LumenFieldSetRow[] = []
  let row: LumenFieldSetRow | undefined

  for (const field of fields) {
    if (field.id.trim().length === 0 || seen.has(field.id)) {
      throw new RangeError('Field set items require unique nonblank ids.')
    }

    seen.add(field.id)

    const units = stacked ? fieldSetUnits : spanUnits(field.span)

    if (row === undefined || row.remainder < units) {
      row = { key: '', cells: [], remainder: fieldSetUnits }
      rows.push(row)
    }

    row.cells.push({ field, units })
    row.remainder -= units
    row.key += `${field.id}:${units}|`
  }

  return rows
}
