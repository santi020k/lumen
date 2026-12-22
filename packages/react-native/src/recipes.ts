import type {
  BoxShadowValue,
  PlatformOSType,
  PressableProps,
  PressableStateCallbackType,
  StyleProp,
  TextStyle,
  ViewStyle
} from 'react-native'
import { isLumenDefaultAppearance } from './default-appearance.js'
import type { LumenBadgeVariant } from './foundation-primitives.js'
import type {
  LumenBadgeProps,
  LumenButtonIntent,
  LumenButtonTone,
  LumenControlSize,
  LumenIconSize,
  LumenSurfaceTone,
  LumenTextTone,
  LumenTextVariant
} from './primitives.js'
import type { LumenBrandGradient, LumenTheme } from './theme.js'
import {
  type LumenColorScheme,
  lumenColorMix,
  lumenControlHeights,
  lumenControlMetrics,
  lumenShadows,
  lumenTextStyles
} from './tokens.generated.js'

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

/** An explicit heading face takes precedence over the serif treatment and the body family. */
export const resolveLumenHeadingFontFamilyStyle = (theme: LumenTheme, platform: PlatformOSType): TextStyle => {
  const family = platform === 'android' ? theme.appearance?.androidHeadingFamily : theme.appearance?.headingFamily
  if (family) {
    const body = theme.appearance?.fontFamily
    const stack = body ? [body, ...theme.fontFamilies.sans] : theme.fontFamilies.sans
    return { fontFamily: platform === 'web' ? resolveLumenWebFontStack(family, stack) : family }
  }
  return theme.appearance?.serifHeadings
    ? { fontFamily: platform === 'ios' ? 'Georgia' : 'serif' }
    : resolveLumenFontFamilyStyle(theme, platform)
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
  if (variant === 'display' || variant === 'headline' || variant === 'titleSm') {
    const role = lumenTextStyles[variant]
    const fontSize = (role.fontSize * theme.fontSizes.md) / lumenTextStyles.body.fontSize
    return { fontSize, lineHeight: fontSize * role.lineHeight, ...resolveLumenHeadingStyle(theme, fontSize) }
  }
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
): TextStyle => {
  const heading = variant === 'title' || variant === 'titleSm' || variant === 'headline' || variant === 'display'
  const face = heading ? resolveLumenHeadingFontFamilyStyle : resolveLumenFontFamilyStyle
  return { ...resolveLumenTextMetrics(theme, variant), ...face(theme, platform) }
}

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

const hexColorPattern = /^#[\da-f]{6}$/iu

const isHexColor = (color: string): boolean => hexColorPattern.test(color)

const hexChannel = (color: string, start: number): number => Number.parseInt(color.slice(start, start + 2), 16)

const channelOffsets = [1, 3, 5] as const

// Only six-digit hex tokens carry channels; other color strings fall back to a neutral black tint.
const withAlpha = (color: string, alpha: number): string =>
  isHexColor(color)
    ? `rgba(${hexChannel(color, 1)}, ${hexChannel(color, 3)}, ${hexChannel(color, 5)}, ${alpha})`
    : `rgba(0, 0, 0, ${alpha})`

/** A six-digit hex token at `alpha` as `rgba()`; other color strings fall back to a neutral black tint. */
export const withLumenAlpha = (color: string, alpha: number): string => withAlpha(color, alpha)

/**
 * Mixes two opaque `#RRGGBB` colors like CSS `color-mix(in srgb, first weight, second)`: each
 * gamma-encoded channel becomes `round(first * weight + second * (1 - weight))`, and the result is an
 * opaque uppercase `#RRGGBB`. The weight is clamped to 0–1. Any other color string, or a non-finite
 * weight, returns `first` unchanged.
 */
export const mixLumenColors = (first: string, second: string, weight: number): string => {
  if (!isHexColor(first) || !isHexColor(second) || !Number.isFinite(weight)) return first

  const share = Math.min(1, Math.max(0, weight))

  const channels = channelOffsets.map(offset =>
    Math.round(hexChannel(first, offset) * share + hexChannel(second, offset) * (1 - share))
      .toString(16)
      .padStart(2, '0')
  )

  return `#${channels.join('')}`.toUpperCase()
}

/** Tints `base` with `tint`, keeping `base` when either color is not a six-digit hex token. */
const tintLumenColor = (base: string, tint: string, weight: number): string =>
  isHexColor(base) && isHexColor(tint) ? mixLumenColors(tint, base, weight) : base

/** Status tones with dedicated mix weights; other tones, such as accent, use the danger and success weights. */
export type LumenToneMixTone = keyof typeof lumenColorMix.toneSurface

export interface LumenToneSurfaceColors {
  backgroundColor: string
  borderColor: string
}

/**
 * An opaque tone surface: the tone mixed into the surface for the fill and into the line for a
 * hairline border, so floating tone surfaces stay opaque over content, like web tone alerts.
 */
export const resolveLumenToneSurface = (
  colors: LumenTheme['colors'],
  toneColor: string,
  tone: LumenToneMixTone = 'success'
): LumenToneSurfaceColors => ({
  backgroundColor: tintLumenColor(colors.surface, toneColor, lumenColorMix.toneSurface[tone]),
  borderColor: tintLumenColor(colors.line, toneColor, lumenColorMix.toneBorder[tone])
})

export type LumenBadgeTone = NonNullable<LumenBadgeProps['tone']>

export interface LumenBadgeColors extends LumenToneSurfaceColors {
  color: string
}

// Web success badges mix 65% of the tone into ink for a legible label (styles.css `.ui-badge--success`).
const successBadgeLabelWeight = 0.65

const badgeLabelColor = (theme: LumenTheme, tone: Exclude<LumenBadgeTone, 'neutral'>): string => {
  const { colors } = theme
  const statusText = theme.appearance?.statusText

  if (tone === 'accent') return colors.accent

  if (tone === 'danger') return statusText ?? colors.danger

  if (tone === 'success') return statusText ?? mixLumenColors(colors.success, colors.ink, successBadgeLabelWeight)

  return statusText ?? colors.ink
}

// Native theme colors are opaque hex tokens. Preserve a supplied readable foreground;
// otherwise choose the higher-contrast black/white ink for a solid semantic fill.
const readableButtonForeground = (background: string, preferred: string): string => {
  if (!isHexColor(background)) return preferred

  const luminance = (color: string): number =>
    [1, 3, 5].reduce((sum, offset, index) => {
      const channel = hexChannel(color, offset) / 255
      const linear = channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4

      return sum + linear * ([0.2126, 0.7152, 0.0722][index] ?? 0)
    }, 0)

  const fill = luminance(background)

  if (isHexColor(preferred)) {
    const ink = luminance(preferred)

    if ((Math.max(fill, ink) + 0.05) / (Math.min(fill, ink) + 0.05) >= 4.5) return preferred
  }

  return (fill + 0.05) / 0.05 >= 1.05 / (fill + 0.05) ? '#000000' : '#FFFFFF'
}

const solidBadgeColors = (theme: LumenTheme, tone: LumenBadgeTone): LumenBadgeColors => {
  const { colors } = theme

  if (tone === 'neutral') {
    return { backgroundColor: colors.brandSolid, borderColor: colors.brandSolid, color: colors.onBrand }
  }

  const fill = colors[tone]

  if (tone === 'danger') return { backgroundColor: fill, borderColor: fill, color: colors.onDanger }

  const preferred = tone === 'success' ? (theme.appearance?.onSuccess ?? colors.onBrand) : colors.onBrand

  return { backgroundColor: fill, borderColor: fill, color: readableButtonForeground(fill, preferred) }
}

/**
 * Soft badges (the default) sit on the muted surface or an opaque tone surface. Solid badges fill
 * with the brand or tone, like web `.ui-badge--default`; outline badges keep only the edge and label,
 * like web `.ui-badge--outline`.
 */
export const resolveLumenBadgeColors = (
  theme: LumenTheme,
  tone: LumenBadgeTone,
  variant: LumenBadgeVariant = 'soft'
): LumenBadgeColors => {
  const { colors } = theme

  if (variant === 'solid') return solidBadgeColors(theme, tone)

  if (tone === 'neutral') {
    return {
      backgroundColor: variant === 'outline' ? 'transparent' : colors.surfaceMuted,
      borderColor: colors.line,
      color: colors.inkSoft
    }
  }

  const surface = resolveLumenToneSurface(colors, colors[tone], tone === 'accent' ? 'success' : tone)
  const color = badgeLabelColor(theme, tone)

  return variant === 'outline'
    ? { backgroundColor: 'transparent', borderColor: surface.borderColor, color }
    : { ...surface, color }
}

/** Card edges sit a step lighter than controls; named depth treatments keep the full-strength line. */
export const resolveLumenCardBorderColor = (theme: LumenTheme): string =>
  theme.appearance?.elevation || theme.appearance?.flatCards
    ? theme.colors.line
    : mixLumenColors(theme.colors.line, theme.colors.surface, lumenColorMix.cardBorder)

const shadowElevation: Record<LumenShadowLevel, keyof LumenTheme['elevation']> = {
  sm: 'resting',
  md: 'raised',
  lg: 'overlay'
}

const tokenShadow = (scheme: LumenColorScheme, level: LumenShadowLevel): BoxShadowValue => {
  const token = lumenShadows[scheme][level]

  return {
    offsetX: token.offsetX,
    offsetY: token.offsetY,
    blurRadius: token.blur,
    spreadDistance: token.spread,
    color: withAlpha(token.color, token.opacity)
  }
}

// A preset or application that zeroes an elevation step, such as Studio, keeps that step flat.
const isFlatShadowLevel = (theme: LumenTheme, level: LumenShadowLevel): boolean =>
  theme.elevation[shadowElevation[level]] <= 0

const defaultShadows = (theme: LumenTheme, level: LumenShadowLevel): BoxShadowValue[] =>
  isFlatShadowLevel(theme, level) ? [] : [tokenShadow(theme.scheme, level)]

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

/**
 * Web `glow` (`shadowRecipes.glow`): every level draws a brand hairline. Light schemes add a neutral
 * contact shadow and brand ambient light below the larger levels; dark schemes add a lit top edge, a
 * brand bloom with no vertical offset and a dark depth shadow.
 */
const glowShadows = (theme: LumenTheme): Record<LumenShadowLevel, BoxShadowValue[]> => {
  const { brandSolid, ink } = theme.colors

  const hairline = (alpha: number): BoxShadowValue => ({
    offsetX: 0,
    offsetY: 0,
    blurRadius: 0,
    spreadDistance: 1,
    color: withAlpha(brandSolid, alpha)
  })

  if (theme.scheme === 'dark') {
    const sm: BoxShadowValue[] = [
      hairline(0.22),
      { offsetX: 0, offsetY: 1, blurRadius: 0, color: 'rgba(255, 255, 255, 0.08)', inset: true }
    ]

    const md: BoxShadowValue[] = [
      ...sm,
      { offsetX: 0, offsetY: 0, blurRadius: 24, spreadDistance: -6, color: withAlpha(brandSolid, 0.35) },
      { offsetX: 0, offsetY: 12, blurRadius: 32, spreadDistance: -12, color: 'rgba(0, 0, 0, 0.6)' }
    ]

    return {
      sm,
      md,
      lg: [...md, { offsetX: 0, offsetY: 0, blurRadius: 48, spreadDistance: -12, color: withAlpha(brandSolid, 0.4) }]
    }
  }

  const sm: BoxShadowValue[] = [hairline(0.1), { offsetX: 0, offsetY: 1, blurRadius: 2, color: withAlpha(ink, 0.06) }]

  const md: BoxShadowValue[] = [
    ...sm,
    { offsetX: 0, offsetY: 8, blurRadius: 24, spreadDistance: -8, color: withAlpha(brandSolid, 0.22) }
  ]

  return {
    sm,
    md,
    lg: [...md, { offsetX: 0, offsetY: 24, blurRadius: 56, spreadDistance: -16, color: withAlpha(brandSolid, 0.28) }]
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

/** Theme depth layers for one level; an empty list keeps that level flat. */
const resolveLumenShadowLayers = (theme: LumenTheme, level: LumenShadowLevel): BoxShadowValue[] => {
  const elevation = theme.appearance?.elevation

  // Dark brand fills are near white, so a brand-tinted soft shadow would glow; dark soft themes use the token scale.
  if (elevation === 'soft') return theme.scheme === 'dark' ? [tokenShadow('dark', level)] : softShadows(theme)[level]

  if (elevation === 'ring') return ringShadows(theme)[level]

  if (elevation === 'glow') return glowShadows(theme)[level]

  if (elevation === 'offset') {
    const distance = offsetDistances[level]

    return [{ offsetX: distance, offsetY: distance, blurRadius: 0, color: theme.colors.line }]
  }

  return defaultShadows(theme, level)
}

/**
 * Theme depth as React Native `boxShadow`, which renders on iOS and Android with the New Architecture.
 * Themes without a named treatment use the token shadow scale for their scheme.
 */
export const resolveLumenShadowStyle = (theme: LumenTheme, level: LumenShadowLevel): ViewStyle => {
  const layers = resolveLumenShadowLayers(theme, level)

  return layers.length > 0 ? { boxShadow: layers } : {}
}

/**
 * Floating overlays (menus, dialogs and sheets) layer the small and large depth. Ring, offset and glow
 * treatments draw their edge at every level, so overlays use only their large level.
 */
export const resolveLumenOverlayShadowStyle = (theme: LumenTheme): ViewStyle => {
  const elevation = theme.appearance?.elevation

  const layers =
    elevation === 'ring' || elevation === 'offset' || elevation === 'glow'
      ? resolveLumenShadowLayers(theme, 'lg')
      : [...resolveLumenShadowLayers(theme, 'sm'), ...resolveLumenShadowLayers(theme, 'lg')]

  return layers.length > 0 ? { boxShadow: layers } : {}
}

export interface LumenFieldState {
  disabled: boolean
  focused: boolean
  invalid: boolean
  readOnly: boolean
}

export interface LumenFieldChrome {
  backgroundColor: string
  borderColor: string
  boxShadow: BoxShadowValue[]
  color: string
}

// Web focus is `0 0 0 1px ring, 0 0 0 4px ring / 0.18`: a 2pt edge (border plus ring) and a 3pt halo.
const fieldRingSpread = lumenControlMetrics.focusRingWidth - 1
const fieldHaloSpread = fieldRingSpread + lumenControlMetrics.focusHaloWidth

const fieldFocusRing = (color: string): BoxShadowValue[] => [
  { offsetX: 0, offsetY: 0, blurRadius: 0, spreadDistance: fieldRingSpread, color },
  {
    offsetX: 0,
    offsetY: 0,
    blurRadius: 0,
    spreadDistance: fieldHaloSpread,
    color: withAlpha(color, lumenControlMetrics.focusHaloOpacity)
  }
]

/**
 * Text field colors and depth for each interaction state. Fields rest on the small token shadow, as
 * web fields keep a fixed `0 1px 2px` shadow under every theme. Focus draws a brand edge and halo;
 * invalid fields mix danger into the line at rest and focus in danger. Read-only and disabled fields
 * fill with the muted surface at full opacity; disabled text is muted.
 */
export const resolveLumenFieldChrome = (theme: LumenTheme, state: LumenFieldState): LumenFieldChrome => {
  const { colors } = theme

  if (state.disabled) {
    return { backgroundColor: colors.surfaceMuted, borderColor: colors.line, boxShadow: [], color: colors.inkMuted }
  }

  const backgroundColor = state.readOnly ? colors.surfaceMuted : colors.surface

  if (state.focused) {
    const ring = state.invalid ? colors.danger : colors.brand

    return { backgroundColor, borderColor: ring, boxShadow: fieldFocusRing(ring), color: colors.ink }
  }

  return {
    backgroundColor,
    borderColor: state.invalid ? mixLumenColors(colors.danger, colors.line, lumenColorMix.invalidBorder) : colors.line,
    boxShadow: state.readOnly || isFlatShadowLevel(theme, 'sm') ? [] : [tokenShadow(theme.scheme, 'sm')],
    color: colors.ink
  }
}

export const resolveLumenSurfaceColor = (theme: LumenTheme, tone: LumenSurfaceTone): string => {
  if (tone === 'muted') return theme.colors.surfaceMuted

  if (tone === 'strong') return theme.colors.surfaceStrong

  return theme.colors[tone]
}

export interface LumenButtonColors {
  backgroundColor: string
  borderColor: string
  color: string
}

// Web tonal secondary and quiet actions: the label mixes 55% of the tone into ink and the secondary
// fill mixes 8% of the tone into the surface, with no border (styles.css `.ui-button--tone-*`).
const toneLabelWeight = 0.55
const toneFillWeight = 0.08

const resolveLumenButtonToneColors = (
  colors: LumenTheme['colors'],
  intent: LumenButtonIntent,
  tone: LumenButtonTone,
  appearance?: LumenTheme['appearance']
): LumenButtonColors => {
  const accent = colors[tone]
  const foreground = appearance?.statusText ?? mixLumenColors(accent, colors.ink, toneLabelWeight)

  if (intent === 'quiet') return { backgroundColor: 'transparent', borderColor: 'transparent', color: foreground }

  // Web `.ui-button--outline` with a tone: surface fill and 55% of the tone mixed into the line.
  if (intent === 'outline') {
    return {
      backgroundColor: colors.surface,
      borderColor: tintLumenColor(colors.line, accent, toneLabelWeight),
      color: foreground
    }
  }

  if (intent === 'secondary') {
    return {
      backgroundColor: tintLumenColor(colors.surface, accent, toneFillWeight),
      borderColor: 'transparent',
      color: foreground
    }
  }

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
): LumenButtonColors => {
  if (tone) return resolveLumenButtonToneColors(colors, intent, tone, appearance)

  if (intent === 'danger') {
    return { backgroundColor: colors.danger, borderColor: colors.danger, color: colors.onDanger }
  }

  if (intent === 'quiet') {
    return { backgroundColor: 'transparent', borderColor: 'transparent', color: colors.inkSoft }
  }

  // Web `.ui-button--outline`: a surface fill inside the line border with an ink label.
  if (intent === 'outline') {
    return { backgroundColor: colors.surface, borderColor: colors.line, color: colors.ink }
  }

  // The tinted muted fill carries the secondary action; its edge stays transparent, like web.
  if (intent === 'secondary') {
    return { backgroundColor: colors.surfaceMuted, borderColor: 'transparent', color: colors.ink }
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

/** Disabled actions use flat neutral colors instead of a faded fill; quiet actions only mute their label. */
export const resolveLumenDisabledButtonColors = (
  colors: LumenTheme['colors'],
  intent: LumenButtonIntent
): LumenButtonColors =>
  intent === 'quiet'
    ? { backgroundColor: 'transparent', borderColor: 'transparent', color: colors.inkMuted }
    : { backgroundColor: colors.surfaceMuted, borderColor: colors.line, color: colors.inkMuted }

export const resolveLumenButtonSize = (
  theme: LumenTheme,
  size: LumenControlSize
): { container: ViewStyle; label: TextStyle } => {
  if (size === 'sm') {
    return {
      container: { minHeight: lumenControlHeights.sm, paddingHorizontal: theme.spacing.md },
      label: { fontSize: theme.fontSizes.sm }
    }
  }

  if (size === 'lg') {
    return {
      container: { minHeight: lumenControlHeights.lg, paddingHorizontal: theme.spacing.xl },
      label: { fontSize: theme.fontSizes.md }
    }
  }

  return {
    container: { minHeight: lumenControlHeights.md, paddingHorizontal: theme.spacing.lg },
    label: { fontSize: theme.fontSizes.sm }
  }
}

export const resolveLumenPressableStyle = (
  style: PressableProps['style'],
  state: PressableStateCallbackType
): StyleProp<ViewStyle> => (typeof style === 'function' ? style(state) : style)

const pressedOpacity = 0.84

// Web keeps a busy action's palette and dims it (`.ui-button[aria-busy="true"] { opacity: 0.8 }`).
const loadingActionOpacity = 0.8

/** Press feedback and the token disabled fade for controls without a neutral disabled palette. */
export const resolveLumenButtonOpacity = (disabled: boolean, pressed: boolean): number => {
  if (disabled) return lumenControlMetrics.disabledOpacity

  if (pressed) return pressedOpacity

  return 1
}

export interface LumenActionState {
  disabled: boolean
  intent: LumenButtonIntent
  loading: boolean
  pressed: boolean
  tone?: LumenButtonTone | undefined
}

export interface LumenActionAppearance extends LumenButtonColors {
  /**
   * The brand gradient drawn over `backgroundColor`. Primary actions without a tone or ink fill take
   * it, including while loading; disabled ones don't. Their border turns transparent so the gradient
   * reaches the outer edge.
   */
  brandGradient?: LumenBrandGradient
  opacity: number
  shadow: ViewStyle
}

/**
 * Button and icon button colors, opacity and depth. Disabled actions switch to the neutral palette at
 * full opacity; loading actions keep their palette and dim. Primary actions rest on the small shadow,
 * and offset themes outline every visible action with a hard shadow that settles on press.
 */
// Default Lumen pressed secondary fill: 12% of the brand mixed into the surface (web hover).
const secondaryPressedBrandWeight = 0.12
// Pressed outline actions tint their border with the brand at 48% (web `.ui-button--outline:hover`).
const outlinePressedBorderAlpha = 0.48

/**
 * Enabled action colors, including the pressed treatments: default Lumen secondary actions sit on the
 * brand-soft fill with a brand label (web default `@scope`), and outline actions take a brand border
 * and label while pressed. Tone variants keep their tonal colors.
 */
const resolveLumenEnabledActionColors = (
  theme: LumenTheme,
  state: LumenActionState
): LumenButtonColors & { pressedColors: boolean } => {
  const base = resolveLumenButtonColors(theme.colors, state.intent, theme.appearance, state.tone)
  const { colors } = theme

  if (state.tone) return { ...base, pressedColors: false }

  if (state.intent === 'secondary' && isLumenDefaultAppearance(theme)) {
    return {
      backgroundColor: state.pressed
        ? tintLumenColor(colors.surface, colors.brand, secondaryPressedBrandWeight)
        : colors.brandSoft,
      borderColor: 'transparent',
      color: colors.brand,
      pressedColors: true
    }
  }

  if (state.intent === 'outline') {
    return state.pressed
      ? {
          ...base,
          borderColor: withAlpha(colors.brand, outlinePressedBorderAlpha),
          color: colors.brand,
          pressedColors: true
        }
      : { ...base, pressedColors: true }
  }

  return { ...base, pressedColors: false }
}

/**
 * The brand gradient an action draws over its fill: primary actions without a tone or an ink fill, in
 * a theme with a brand gradient. Like the web `.ui-button--loading`, a loading action keeps the gradient
 * under its loading fade, and pressing keeps it too. A disabled action that isn't loading takes the
 * neutral disabled palette, so it stays solid.
 */
export const resolveLumenActionBrandGradient = (
  theme: LumenTheme,
  state: Pick<LumenActionState, 'disabled' | 'intent' | 'loading' | 'tone'>
): LumenBrandGradient | undefined => {
  const neutral = state.disabled && !state.loading

  if (state.intent !== 'primary' || neutral || state.tone) return undefined

  return theme.appearance?.inkActions ? undefined : theme.appearance?.brandGradient
}

const resolveLumenActionBorderColor = (
  border: string,
  edge: { gradient: boolean; outline: string | undefined }
): string => {
  if (edge.outline !== undefined) return edge.outline

  // Like web `background-origin: border-box`, the gradient runs under a transparent border.
  return edge.gradient ? 'transparent' : border
}

export const resolveLumenActionAppearance = (theme: LumenTheme, state: LumenActionState): LumenActionAppearance => {
  const neutral = state.disabled && !state.loading

  const { pressedColors, ...colors } = neutral
    ? { ...resolveLumenDisabledButtonColors(theme.colors, state.intent), pressedColors: false }
    : resolveLumenEnabledActionColors(theme, state)

  const outlined = theme.appearance?.elevation === 'offset' && state.intent !== 'quiet'
  const raised = !neutral && (outlined ? !state.pressed : state.intent === 'primary')
  const brandGradient = resolveLumenActionBrandGradient(theme, state)

  return {
    ...colors,
    borderColor: resolveLumenActionBorderColor(colors.borderColor, {
      gradient: brandGradient !== undefined,
      outline: outlined && !(pressedColors && state.pressed) ? theme.colors.line : undefined
    }),
    ...(brandGradient && { brandGradient }),
    // Actions with their own pressed colors skip the press fade, so the label stays at full contrast.
    opacity: state.loading ? loadingActionOpacity : resolveLumenButtonOpacity(false, state.pressed && !pressedColors),
    shadow: raised ? resolveLumenShadowStyle(theme, 'sm') : {}
  }
}

/** Solid neutral badges, the web `.ui-badge--default`, take the theme's brand gradient. */
export const resolveLumenBadgeBrandGradient = (
  theme: LumenTheme,
  tone: LumenBadgeTone,
  variant: LumenBadgeVariant = 'soft'
): LumenBrandGradient | undefined =>
  variant === 'solid' && tone === 'neutral' ? theme.appearance?.brandGradient : undefined

/**
 * The CSS `linear-gradient` for a brand gradient, with evenly spaced stops. React Native's
 * `backgroundImage` and the web renderer both take it. Returns `undefined` when the angle isn't finite
 * or there are fewer than two stops, so the host keeps its solid fill.
 */
export const resolveLumenGradientImage = (gradient: LumenBrandGradient): string | undefined => {
  if (!Number.isFinite(gradient.angle) || gradient.stops.length < 2) return undefined

  return `linear-gradient(${gradient.angle}deg, ${gradient.stops.join(', ')})`
}

export const resolveLumenAriaInvalid = (error: boolean | string | undefined): true | undefined =>
  error ? true : undefined

export const resolveLumenValidationHint = (
  errorMessage: string | undefined,
  description: string | undefined,
  consumerHint?: string
): string | undefined => errorMessage ?? consumerHint ?? description

export const resolveLumenControlMinHeight = (size: LumenControlSize): number => lumenControlHeights[size]

export const resolveLumenIconSize = (size: LumenIconSize): number => {
  if (size === 'sm') return 16

  if (size === 'lg') return 24

  return 20
}

export const resolveLumenIconButtonSize = (
  size: LumenControlSize
): { iconSize: LumenIconSize; touchTarget: number } => {
  // Small icon actions keep the 44pt touch target; web large icon buttons match the 48pt control height.
  if (size === 'sm') return { iconSize: 'sm', touchTarget: lumenControlHeights.md }

  if (size === 'lg') return { iconSize: 'lg', touchTarget: lumenControlHeights.lg }

  return { iconSize: 'md', touchTarget: lumenControlHeights.md }
}
