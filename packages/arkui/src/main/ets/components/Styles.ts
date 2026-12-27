import { type LumenColorPalette, LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'

export enum LumenTextTone {
  Danger,
  Default,
  Muted,
  Soft,
  Success,
  Warning
}

export enum LumenTextVariant {
  Body,
  Caption,
  Label,
  Title
}

export enum LumenSurfacePadding {
  None,
  Sm,
  Md,
  Lg,
  Xl
}

export enum LumenSurfaceRadius {
  None,
  Sm,
  Md,
  Lg,
  Xl,
  Size2xl,
  Size3xl
}

export enum LumenSurfaceTone {
  Canvas,
  Muted,
  Strong,
  Surface
}

export enum LumenButtonIntent {
  Danger,
  Primary,
  Quiet,
  Secondary,
  Success
}

export enum LumenButtonTone {
  Danger,
  Success
}

export enum LumenControlSize {
  Lg,
  Md,
  Sm
}

export enum LumenCardVariant {
  Accent,
  Default,
  Destructive,
  Muted,
  Success,
  Warning
}

export interface LumenTextStyle {
  readonly fontSize: number
  readonly fontWeight: number
}

export interface LumenButtonPalette {
  readonly background: string
  readonly border: string
  readonly foreground: string
}

export interface LumenControlMetrics {
  readonly horizontalPadding: number
  readonly minHeight: number
}

export interface LumenCardPalette {
  readonly background: string
  readonly border: string
}

/** Recheck action availability when native activation arrives, including in-flight state changes. */
export const lumenActionShouldNotify = (disabled: boolean, loading = false): boolean => !disabled && !loading

/** Opacity applied to disabled and loading controls. */
export const lumenDisabledOpacity = 0.52

/** ArkUI's fully transparent `#AARRGGBB` color. */
export const lumenTransparent = '#00000000'
const opaqueHexLength = 7

const isHexDigit = (code: number): boolean => {
  const isDecimal = code >= 48 && code <= 57
  const isUpper = code >= 65 && code <= 70
  const isLower = code >= 97 && code <= 102

  return isDecimal || isUpper || isLower
}

const isOpaqueHex = (color: string): boolean => {
  if (color.length !== opaqueHexLength || color.charCodeAt(0) !== 35) return false

  for (let index = 1; index < opaqueHexLength; index += 1) {
    if (!isHexDigit(color.charCodeAt(index))) return false
  }

  return true
}

// Keep the core readable-ink policy without importing its web HSL parser into ArkUI.
const linearColorChannel = (color: string, offset: number): number => {
  const channel = Number.parseInt(color.slice(offset, offset + 2), 16) / 255

  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
}

const relativeLuminance = (color: string): number =>
  0.2126 * linearColorChannel(color, 1) + 0.7152 * linearColorChannel(color, 3) + 0.0722 * linearColorChannel(color, 5)

const contrastRatio = (foreground: string, background: string): number => {
  const foregroundLuminance = relativeLuminance(foreground)
  const backgroundLuminance = relativeLuminance(background)

  return (
    (Math.max(foregroundLuminance, backgroundLuminance) + 0.05) /
    (Math.min(foregroundLuminance, backgroundLuminance) + 0.05)
  )
}

/** Keep warning color when readable on base surfaces; custom color notations remain authoritative. */
const readableWarningForeground = (colors: LumenColorPalette): string => {
  if (!isOpaqueHex(colors.warning) || !isOpaqueHex(colors.canvas) || !isOpaqueHex(colors.surface)) {
    return colors.warning
  }

  return contrastRatio(colors.warning, colors.canvas) >= 4.5 && contrastRatio(colors.warning, colors.surface) >= 4.5
    ? colors.warning
    : colors.ink
}

const readableSuccessForeground = (colors: LumenColorPalette): string => {
  if (!isOpaqueHex(colors.success)) return colors.onBrand

  const background = relativeLuminance(colors.success)

  if (isOpaqueHex(colors.onBrand)) {
    const foreground = relativeLuminance(colors.onBrand)
    const contrast = (Math.max(background, foreground) + 0.05) / (Math.min(background, foreground) + 0.05)

    if (contrast >= 4.5) return colors.onBrand
  }

  const blackContrast = (background + 0.05) / 0.05
  const whiteContrast = 1.05 / (background + 0.05)

  return blackContrast >= whiteContrast ? '#000000' : '#FFFFFF'
}

/**
 * Applies an alpha channel to a `#RRGGBB` color and returns ArkUI's `#AARRGGBB` form.
 * Any other color notation is returned unchanged.
 */
export const lumenColorWithAlpha = (color: string, alpha: number): string => {
  if (!isOpaqueHex(color)) return color

  const bounded = Number.isFinite(alpha) ? Math.min(1, Math.max(0, alpha)) : 1
  const channel = Math.round(bounded * 255)
    .toString(16)
    .toUpperCase()
    .padStart(2, '0')

  return `#${channel}${color.slice(1)}`
}

/**
 * Mixes `amount` of one opaque `#RRGGBB` color over another. When either color uses another notation,
 * the first one is returned unchanged, so an edge or fill never disappears.
 */
export const lumenMixColor = (color: string, base: string, amount: number): string => {
  if (!isOpaqueHex(color) || !isOpaqueHex(base)) return color

  const bounded = Number.isFinite(amount) ? Math.min(1, Math.max(0, amount)) : 1
  let mixed = '#'

  for (let offset = 1; offset < opaqueHexLength; offset += 2) {
    const front = Number.parseInt(color.slice(offset, offset + 2), 16)
    const back = Number.parseInt(base.slice(offset, offset + 2), 16)

    mixed += Math.round(front * bounded + back * (1 - bounded))
      .toString(16)
      .toUpperCase()
      .padStart(2, '0')
  }

  return mixed
}

export const lumenTextStyle = (variant: LumenTextVariant): LumenTextStyle => {
  switch (variant) {
    case LumenTextVariant.Caption:
      return { fontSize: LumenTypography.xsSize, fontWeight: LumenTypography.regularWeight }

    case LumenTextVariant.Label:
      return { fontSize: LumenTypography.smSize, fontWeight: LumenTypography.semiboldWeight }

    case LumenTextVariant.Title:
      return { fontSize: LumenTypography.size2xlSize, fontWeight: LumenTypography.boldWeight }

    default:
      return { fontSize: LumenTypography.mdSize, fontWeight: LumenTypography.regularWeight }
  }
}

export const lumenTextColor = (colors: LumenColorPalette, tone: LumenTextTone): string => {
  switch (tone) {
    case LumenTextTone.Danger:
      return colors.danger

    case LumenTextTone.Muted:
      return colors.inkMuted

    case LumenTextTone.Soft:
      return colors.inkSoft

    case LumenTextTone.Success:
      return colors.success

    case LumenTextTone.Warning:
      return readableWarningForeground(colors)

    default:
      return colors.ink
  }
}

export const lumenSurfaceColor = (colors: LumenColorPalette, tone: LumenSurfaceTone): string => {
  switch (tone) {
    case LumenSurfaceTone.Canvas:
      return colors.canvas

    case LumenSurfaceTone.Muted:
      return colors.surfaceMuted

    case LumenSurfaceTone.Strong:
      return colors.surfaceStrong

    default:
      return colors.surface
  }
}

export const lumenSurfacePadding = (padding: LumenSurfacePadding): number => {
  switch (padding) {
    case LumenSurfacePadding.Sm:
      return LumenSpacing.sm

    case LumenSurfacePadding.Md:
      return LumenSpacing.md

    case LumenSurfacePadding.Lg:
      return LumenSpacing.lg

    case LumenSurfacePadding.Xl:
      return LumenSpacing.xl

    default:
      return LumenSpacing.zero
  }
}

export const lumenSurfaceRadius = (radius: LumenSurfaceRadius): number => {
  switch (radius) {
    case LumenSurfaceRadius.Sm:
      return LumenRadius.sm

    case LumenSurfaceRadius.Md:
      return LumenRadius.md

    case LumenSurfaceRadius.Lg:
      return LumenRadius.lg

    case LumenSurfaceRadius.Xl:
      return LumenRadius.xl

    case LumenSurfaceRadius.Size2xl:
      return LumenRadius.size2xl

    case LumenSurfaceRadius.Size3xl:
      return LumenRadius.size3xl

    default:
      return 0
  }
}

export const lumenButtonPalette = (
  colors: LumenColorPalette,
  intent: LumenButtonIntent,
  tone?: LumenButtonTone
): LumenButtonPalette => {
  if (tone !== undefined) {
    const accent = tone === LumenButtonTone.Danger ? colors.danger : colors.success

    if (intent === LumenButtonIntent.Quiet)
      return { background: lumenTransparent, border: lumenTransparent, foreground: accent }

    if (intent === LumenButtonIntent.Secondary) {
      return { background: colors.surfaceMuted, border: accent, foreground: accent }
    }

    return {
      background: accent,
      border: accent,
      foreground: tone === LumenButtonTone.Danger ? colors.onDanger : readableSuccessForeground(colors)
    }
  }

  switch (intent) {
    case LumenButtonIntent.Danger:
      return { background: colors.danger, border: colors.danger, foreground: colors.onDanger }

    case LumenButtonIntent.Quiet:
      return { background: lumenTransparent, border: lumenTransparent, foreground: colors.inkSoft }

    case LumenButtonIntent.Secondary:
      return { background: colors.surfaceMuted, border: colors.line, foreground: colors.ink }

    case LumenButtonIntent.Success:
      return { background: colors.success, border: colors.success, foreground: readableSuccessForeground(colors) }

    default:
      return {
        background: colors.brandSolid,
        border: colors.brandSolid,
        foreground: colors.onBrand
      }
  }
}

export const lumenControlMetrics = (size: LumenControlSize): LumenControlMetrics => {
  switch (size) {
    case LumenControlSize.Lg:
      return { horizontalPadding: LumenSpacing.xl, minHeight: 52 }

    case LumenControlSize.Sm:
      return { horizontalPadding: LumenSpacing.md, minHeight: 36 }

    default:
      return { horizontalPadding: LumenSpacing.lg, minHeight: 44 }
  }
}

/** Keep the decorative band inside the card inset and bound canvas work on wide layouts. */
export const lumenCardHalftone = (variant: LumenCardVariant, dots: boolean, inset: LumenSurfacePadding): number =>
  dots && variant === LumenCardVariant.Default ? Math.min(16, lumenSurfacePadding(inset)) : 0

export const lumenCardDotOpacity = (dark: boolean, y: number, band: number): number =>
  band > 0 && y >= 0 && y < band ? (dark ? 0.38 : 0.3) * (1 - y / band) : 0

const cardAccent = (colors: LumenColorPalette, variant: LumenCardVariant): string => {
  switch (variant) {
    case LumenCardVariant.Accent:
      return colors.accent

    case LumenCardVariant.Destructive:
      return colors.danger

    case LumenCardVariant.Success:
      return colors.success

    default:
      return colors.warning
  }
}

export const lumenCardPalette = (colors: LumenColorPalette, variant: LumenCardVariant): LumenCardPalette => {
  if (variant === LumenCardVariant.Default) {
    return { background: colors.surface, border: colors.line }
  }

  if (variant === LumenCardVariant.Muted) {
    return { background: colors.surfaceMuted, border: colors.line }
  }

  const accent = cardAccent(colors, variant)

  return {
    background: lumenColorWithAlpha(accent, 0.06),
    border: lumenColorWithAlpha(accent, 0.24)
  }
}

/** A field is invalid when it is flagged explicitly or carries an error message. */
export const resolveLumenFieldError = (invalid: boolean, errorMessage: string): boolean => {
  const hasMessage = errorMessage.length > 0

  return invalid || hasMessage
}

/**
 * The accessibility description of a field: its label, then its error message. The visible
 * label and error text are hidden from assistive technology so each is read once, with the input.
 */
export const lumenFieldDescription = (label: string, errorMessage: string): string => {
  if (label.length === 0) return errorMessage

  if (errorMessage.length === 0) return label

  return `${label}. ${errorMessage}`
}
