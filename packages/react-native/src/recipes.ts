import type {
  BoxShadowValue,
  PlatformOSType,
  PressableProps,
  PressableStateCallbackType,
  StyleProp,
  TextStyle,
  ViewStyle
} from 'react-native'

import type {
  LumenButtonIntent,
  LumenButtonTone,
  LumenControlSize,
  LumenIconSize,
  LumenSurfaceTone,
  LumenTextTone,
  LumenTextVariant
} from './primitives.js'
import type { LumenTheme } from './theme.js'

export const resolveLumenTextColor = (
  colors: LumenTheme['colors'],
  tone: LumenTextTone,
  statusText?: string
): string => {
  if (tone === 'danger') return statusText ?? colors.danger

  if (tone === 'muted') return colors.inkMuted

  if (tone === 'soft') return colors.inkSoft

  if (tone === 'success') return statusText ?? colors.success

  if (tone === 'warning') return statusText ?? colors.warning

  return colors.ink
}

const genericFontFamilies = new Set([
  'cursive',
  'fantasy',
  'monospace',
  'sans-serif',
  'serif',
  'system-ui',
  'ui-sans-serif'
])

const cssFontFamily = (family: string): string =>
  genericFontFamilies.has(family) ? family : `"${family.replaceAll('\\', '').replaceAll('"', '')}"`

/**
 * A CSS font stack for react-native-web. A browser renders its default serif for a family that is
 * neither registered nor installed, so the theme family falls back to the token sans stack.
 */
const resolveLumenWebFontStack = (family: string, fallbacks: readonly string[]): string =>
  [...new Set([family, ...fallbacks])].map(cssFontFamily).join(', ')

/**
 * The theme font family, or no family so the platform system font renders. Android uses only
 * `androidFontFamily`: its asset font lookup cannot select weights from one variable font file.
 * The web renderer appends the token sans stack, so an unregistered family still renders sans.
 */
export const resolveLumenFontFamilyStyle = (theme: LumenTheme, platform: PlatformOSType): TextStyle => {
  const fontFamily = platform === 'android' ? theme.appearance?.androidFontFamily : theme.appearance?.fontFamily

  if (!fontFamily) return {}

  if (platform !== 'web') return { fontFamily }

  return { fontFamily: resolveLumenWebFontStack(fontFamily, theme.fontFamilies.sans) }
}

/** Heading weight and tracking; tracking is in em, so it scales with the heading size. */
const resolveLumenHeadingStyle = (theme: LumenTheme, fontSize: number): TextStyle => {
  const weight = theme.appearance?.headingWeight ?? theme.fontWeights.bold
  const tracking = theme.appearance?.headingTracking

  return {
    fontWeight: String(weight) as TextStyle['fontWeight'],
    ...(tracking !== undefined && { letterSpacing: tracking * fontSize })
  }
}

const resolveLumenTextMetrics = (theme: LumenTheme, variant: LumenTextVariant): TextStyle => {
  if (variant === 'caption') {
    return { fontSize: theme.fontSizes.xs, lineHeight: (theme.fontSizes.xs * 4) / 3 }
  }

  if (variant === 'label') {
    return {
      fontSize: theme.fontSizes.sm,
      fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
      lineHeight: (theme.fontSizes.sm * 10) / 7
    }
  }

  if (variant === 'title') {
    return {
      fontSize: theme.fontSizes['2xl'],
      ...resolveLumenHeadingStyle(theme, theme.fontSizes['2xl']),
      lineHeight: (theme.fontSizes['2xl'] * 4) / 3
    }
  }

  return { fontSize: theme.fontSizes.md, lineHeight: theme.fontSizes.md * 1.5 }
}

export const resolveLumenTextStyle = (
  theme: LumenTheme,
  variant: LumenTextVariant,
  platform: PlatformOSType
): TextStyle => ({ ...resolveLumenTextMetrics(theme, variant), ...resolveLumenFontFamilyStyle(theme, platform) })

/** Structural outline width for surfaces. */
export const resolveLumenBorderWidth = (theme: LumenTheme): number => theme.appearance?.borderWidth ?? 1

/** Outline width for controls, set by a named theme's `borderWidth` or `appearance.controlBorderWidth`. */
export const resolveLumenControlBorderWidth = (theme: LumenTheme): number => theme.appearance?.controlBorderWidth ?? 1

/** Button radius: pill themes fully round actions; other themes keep the small radius. */
export const resolveLumenControlRadius = (theme: LumenTheme): number =>
  theme.appearance?.controlShape === 'pill' ? theme.radii.full : theme.radii.sm

/** Compact density removes one spacing step of vertical padding; minimum heights are unchanged. */
export const resolveLumenControlPaddingVertical = (theme: LumenTheme): number =>
  theme.appearance?.density === 'compact' ? theme.spacing.xs : theme.spacing.sm

/** Compact density tightens the gap between stacked surface content by one step. */
export const resolveLumenStackGap = (theme: LumenTheme): number =>
  theme.appearance?.density === 'compact' ? theme.spacing.md : theme.spacing.lg

/** Offset themes outline badges with the structural line in a heavier label weight. */
export const resolveLumenBadgeOutline = (
  theme: LumenTheme
): { container: ViewStyle; fontWeight: TextStyle['fontWeight'] } =>
  theme.appearance?.elevation === 'offset'
    ? {
        container: { borderColor: theme.colors.line, borderWidth: resolveLumenControlBorderWidth(theme) },
        fontWeight: '700'
      }
    : { container: {}, fontWeight: '600' }

export type LumenShadowLevel = 'lg' | 'md' | 'sm'

const hexChannel = (color: string, start: number): number => Number.parseInt(color.slice(start, start + 2), 16)

// Only six-digit hex tokens carry channels; other color strings fall back to a neutral black tint.
const withAlpha = (color: string, alpha: number): string =>
  /^#[\da-f]{6}$/iu.test(color)
    ? `rgba(${hexChannel(color, 1)}, ${hexChannel(color, 3)}, ${hexChannel(color, 5)}, ${alpha})`
    : `rgba(0, 0, 0, ${alpha})`

const softShadows = (theme: LumenTheme): Record<LumenShadowLevel, BoxShadowValue[]> => {
  const { brandSolid, ink } = theme.colors

  return {
    sm: [
      { offsetX: 0, offsetY: 1, blurRadius: 2, color: withAlpha(ink, 0.05) },
      { offsetX: 0, offsetY: 0, blurRadius: 0, spreadDistance: 1, color: withAlpha(ink, 0.03) }
    ],
    md: [
      { offsetX: 0, offsetY: 2, blurRadius: 4, color: withAlpha(ink, 0.04) },
      { offsetX: 0, offsetY: 12, blurRadius: 32, spreadDistance: -8, color: withAlpha(brandSolid, 0.2) }
    ],
    lg: [
      { offsetX: 0, offsetY: 2, blurRadius: 6, color: withAlpha(ink, 0.06) },
      { offsetX: 0, offsetY: 24, blurRadius: 60, spreadDistance: -16, color: withAlpha(brandSolid, 0.3) }
    ]
  }
}

const ringShadows = (theme: LumenTheme): Record<LumenShadowLevel, BoxShadowValue[]> => {
  const ring = (alpha: number): BoxShadowValue => ({
    offsetX: 0,
    offsetY: 0,
    blurRadius: 0,
    spreadDistance: 1,
    color: withAlpha(theme.colors.ink, alpha)
  })

  return {
    sm: [ring(0.06)],
    md: [ring(0.07), { offsetX: 0, offsetY: 6, blurRadius: 16, spreadDistance: -6, color: 'rgba(0, 0, 0, 0.2)' }],
    lg: [ring(0.08), { offsetX: 0, offsetY: 20, blurRadius: 48, spreadDistance: -16, color: 'rgba(0, 0, 0, 0.36)' }]
  }
}

const offsetDistances: Record<LumenShadowLevel, number> = { sm: 2, md: 4, lg: 6 }

/**
 * Theme depth as React Native `boxShadow`, which renders on iOS and Android with the New Architecture.
 * Returns no style when the theme declares no elevation, so default appearances stay flat.
 */
export const resolveLumenShadowStyle = (theme: LumenTheme, level: LumenShadowLevel): ViewStyle => {
  const elevation = theme.appearance?.elevation

  if (elevation === 'soft') return { boxShadow: softShadows(theme)[level] }

  if (elevation === 'ring') return { boxShadow: ringShadows(theme)[level] }

  if (elevation === 'offset') {
    const distance = offsetDistances[level]

    return { boxShadow: [{ offsetX: distance, offsetY: distance, blurRadius: 0, color: theme.colors.line }] }
  }

  return {}
}

export const resolveLumenSurfaceColor = (theme: LumenTheme, tone: LumenSurfaceTone): string => {
  if (tone === 'muted') return theme.colors.surfaceMuted

  if (tone === 'strong') return theme.colors.surfaceStrong

  return theme.colors[tone]
}

// Native theme colors are opaque hex tokens. Preserve a supplied readable foreground;
// otherwise choose the higher-contrast black/white ink for a solid semantic fill.
const readableButtonForeground = (background: string, preferred: string): string => {
  if (!/^#[\da-f]{6}$/iu.test(background)) return preferred

  const luminance = (color: string): number =>
    [1, 3, 5].reduce((sum, offset, index) => {
      const channel = hexChannel(color, offset) / 255
      const linear = channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4

      return sum + linear * ([0.2126, 0.7152, 0.0722][index] ?? 0)
    }, 0)

  const fill = luminance(background)

  if (/^#[\da-f]{6}$/iu.test(preferred)) {
    const ink = luminance(preferred)

    if ((Math.max(fill, ink) + 0.05) / (Math.min(fill, ink) + 0.05) >= 4.5) return preferred
  }

  return (fill + 0.05) / 0.05 >= 1.05 / (fill + 0.05) ? '#000000' : '#FFFFFF'
}

const resolveLumenButtonToneColors = (
  colors: LumenTheme['colors'],
  intent: LumenButtonIntent,
  tone: LumenButtonTone,
  appearance?: LumenTheme['appearance']
) => {
  const accent = colors[tone]
  const foreground = appearance?.statusText ?? accent

  if (intent === 'quiet') return { backgroundColor: 'transparent', borderColor: 'transparent', color: foreground }

  if (intent === 'secondary') return { backgroundColor: colors.surfaceMuted, borderColor: accent, color: foreground }

  return {
    backgroundColor: accent,
    borderColor: accent,
    color:
      tone === 'danger'
        ? colors.onDanger
        : (appearance?.onSuccess ?? readableButtonForeground(colors.success, colors.onBrand))
  }
}

export const resolveLumenButtonColors = (
  colors: LumenTheme['colors'],
  intent: LumenButtonIntent,
  appearance?: LumenTheme['appearance'],
  tone?: LumenButtonTone
) => {
  if (tone) return resolveLumenButtonToneColors(colors, intent, tone, appearance)

  if (intent === 'danger') {
    return { backgroundColor: colors.danger, borderColor: colors.danger, color: colors.onDanger }
  }

  if (intent === 'quiet') {
    return { backgroundColor: 'transparent', borderColor: 'transparent', color: colors.inkSoft }
  }

  if (intent === 'secondary') {
    return { backgroundColor: colors.surfaceMuted, borderColor: colors.line, color: colors.ink }
  }

  if (intent === 'success') {
    return {
      backgroundColor: colors.success,
      borderColor: colors.success,
      color: appearance?.onSuccess ?? readableButtonForeground(colors.success, colors.onBrand)
    }
  }

  if (appearance?.inkActions) return { backgroundColor: colors.ink, borderColor: colors.ink, color: colors.surface }

  return { backgroundColor: colors.brandSolid, borderColor: colors.brandSolid, color: colors.onBrand }
}

export const resolveLumenButtonSize = (
  theme: LumenTheme,
  size: LumenControlSize
): { container: ViewStyle; label: TextStyle } => {
  if (size === 'sm') {
    return {
      container: { minHeight: 36, paddingHorizontal: theme.spacing.md },
      label: { fontSize: theme.fontSizes.sm }
    }
  }

  if (size === 'lg') {
    return {
      container: { minHeight: 52, paddingHorizontal: theme.spacing.xl },
      label: { fontSize: theme.fontSizes.md }
    }
  }

  return {
    container: { minHeight: 44, paddingHorizontal: theme.spacing.lg },
    label: { fontSize: theme.fontSizes.sm }
  }
}

export const resolveLumenPressableStyle = (
  style: PressableProps['style'],
  state: PressableStateCallbackType
): StyleProp<ViewStyle> => (typeof style === 'function' ? style(state) : style)

export const resolveLumenButtonOpacity = (disabled: boolean, pressed: boolean): number => {
  if (disabled) return 0.52

  if (pressed) return 0.84

  return 1
}

export const resolveLumenAriaInvalid = (error: boolean | string | undefined): true | undefined =>
  error ? true : undefined

export const resolveLumenValidationHint = (
  errorMessage: string | undefined,
  description: string | undefined,
  consumerHint?: string
): string | undefined => errorMessage ?? consumerHint ?? description

export const resolveLumenControlMinHeight = (size: LumenControlSize): number => {
  if (size === 'sm') return 36

  if (size === 'lg') return 52

  return 44
}

export const resolveLumenIconSize = (size: LumenIconSize): number => {
  if (size === 'sm') return 16

  if (size === 'lg') return 24

  return 20
}

export const resolveLumenIconButtonSize = (
  size: LumenControlSize
): { iconSize: LumenIconSize; touchTarget: number } => {
  if (size === 'sm') return { iconSize: 'sm', touchTarget: 44 }

  if (size === 'lg') return { iconSize: 'lg', touchTarget: 52 }

  return { iconSize: 'md', touchTarget: 44 }
}
