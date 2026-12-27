import {
  type LumenMotionIntensity,
  type LumenMotionIntensityModel,
  lumenMotionIntensityModels,
  normalizeLumenMotionIntensity
} from '@santi020k/lumen-core/motion-intensity'

import { dotsTreatment } from './dots-treatment.js'
import {
  type LumenSurfaceMaterial,
  type LumenThemePreset,
  lumenThemePresetDefinitions
} from './theme-presets.generated.js'
import {
  type LumenColorScheme,
  lumenChartColorTokens,
  lumenColorTokens,
  lumenDurations,
  lumenElevation,
  lumenFontFamilies,
  lumenFontSizes,
  lumenFontWeights,
  lumenRadii,
  lumenSpacing
} from './tokens.generated.js'

export type { LumenMotionIntensity } from '@santi020k/lumen-core/motion-intensity'
export type { LumenSurfaceMaterial, LumenThemePreset } from './theme-presets.generated.js'

/** The resolved motion intensity: its name plus the scales and springs components read. */
export interface LumenThemeMotion extends LumenMotionIntensityModel {
  intensity: LumenMotionIntensity
}

type NumberTokens<T> = { [Name in keyof T]: number }

/** Action geometry: `pill` fully rounds buttons; `rounded` keeps the radius scale. */
export type LumenControlShape = 'pill' | 'rounded'

/**
 * Surface depth: diffuse `soft` shadows, hairline `ring` outlines, hard `offset` shadows or `glow`,
 * which lights raised layers with a brand hairline and brand-tinted light.
 */
export type LumenThemeElevation = 'glow' | 'offset' | 'ring' | 'soft'

/** Control rhythm. `compact` tightens vertical padding without shrinking touch targets. */
export type LumenThemeDensity = 'comfortable' | 'compact'

/** A font bundled with `@santi020k/lumen-react-native/fonts`. */
export type LumenThemeFontId = 'bricolage-grotesque' | 'geist' | 'inter' | 'jetbrains-mono' | 'manrope' | 'montserrat'

/**
 * Where themed text gets its font. `system`, the default, renders the platform font, so text shows on
 * the first frame and the app registers no font. `bundled` renders the font a theme names, Inter for
 * the default theme, which the app registers first with `lumenThemeFontSources` from
 * `@santi020k/lumen-react-native/fonts`.
 */
export type LumenThemeFonts = 'bundled' | 'system'

/**
 * Named-theme typography. `family` is the `fontFamily` the app registers, for example with
 * `useFonts(lumenThemeFontSources(definition))`. Typography that names a bundled `font` applies only
 * with `fonts: 'bundled'`; typography without one is the app's own font and always applies.
 * Unregistered families fall back to the system font, and to the token sans stack on the web renderer.
 */
export interface LumenThemeTypography {
  family: string
  /** App-registered heading face. Omit to use the body face. */
  headingFamily?: string
  /** Android heading face registered with static weights. */
  androidHeadingFamily?: string
  /**
   * Family to render on Android. React Native Android cannot select weights from one variable
   * TrueType file, so Android keeps the system font unless the app registers static weights,
   * such as an XML font family added with `ReactFontManager.addCustomFont`, and names it here.
   */
  androidFamily?: string
  /** Bundled font identifier; `lumenThemeFontSources` resolves its asset. */
  font?: LumenThemeFontId
  /** File name of the bundled variable font, for reference. Load it with `lumenThemeFontSources`. */
  file?: string
  headingWeight?: number
  /** Heading letter spacing in em, multiplied by the rendered font size. */
  headingTracking?: number
}

/**
 * A named theme's brand gradient for large filled brand surfaces. The angle follows CSS
 * `linear-gradient`: 0 points up, 90 right and 135 runs from the top-left to the bottom-right corner.
 * Each scheme lists its stops in order; `brandSolid` stays the solid fill wherever no gradient is drawn.
 */
export interface LumenThemeBrandGradient {
  readonly angle: number
  readonly light: readonly string[]
  readonly dark: readonly string[]
}

/** A brand gradient resolved for one scheme. */
export interface LumenBrandGradient {
  readonly angle: number
  readonly stops: readonly string[]
}

export interface LumenAppearance {
  borderWidth: number
  /**
   * The resolved brand gradient. Primary buttons and icon buttons, solid neutral badges, progress
   * fills, selected calendar days and the web switch track draw it over their `brandSolid` fill.
   */
  brandGradient?: LumenBrandGradient
  material: LumenSurfaceMaterial
  onSuccess?: string
  statusText?: string
  inkActions?: boolean
  serifHeadings?: boolean
  controlShape?: LumenControlShape
  density?: LumenThemeDensity
  /** Keep card borders at full strength and omit card shadows. */
  flatCards?: boolean
  elevation?: LumenThemeElevation
  /** Font family for iOS and other non-Android platforms. */
  fontFamily?: string
  /** Font family for Android; without it Android renders the system font. */
  androidFontFamily?: string
  headingFamily?: string
  androidHeadingFamily?: string
  /** Outline width for buttons, icon buttons, text fields and badges. Defaults to 1. */
  controlBorderWidth?: number
  headingTracking?: number
  headingWeight?: number
}

export type LumenChartColorPalette = {
  [Name in keyof typeof lumenChartColorTokens.light]: string
}

export type LumenColorPalette = {
  [Name in keyof typeof lumenColorTokens.light]: string
}

export interface LumenTheme {
  appearance?: LumenAppearance
  chartColors: LumenChartColorPalette
  colors: LumenColorPalette
  /** Duration tokens in milliseconds, already scaled by the motion intensity. */
  durations: NumberTokens<typeof lumenDurations>
  /** The motion intensity; a theme without one moves at standard intensity. */
  motion?: LumenThemeMotion
  elevation: NumberTokens<typeof lumenElevation>
  fontFamilies: { [Name in keyof typeof lumenFontFamilies]: readonly string[] }
  /** The font choice the theme was created with. `LumenThemeScope` passes it on. */
  fonts?: LumenThemeFonts
  fontSizes: NumberTokens<typeof lumenFontSizes>
  fontWeights: NumberTokens<typeof lumenFontWeights>
  radii: NumberTokens<typeof lumenRadii>
  scheme: LumenColorScheme
  spacing: NumberTokens<typeof lumenSpacing>
}

export const resolveStatusText = (theme: LumenTheme, tone: 'danger' | 'success' | 'warning'): string =>
  theme.appearance?.statusText ?? theme.colors[tone]

/** A portable appearance, resolved against Lumen foundations in each scheme. */
export interface LumenThemeDefinition {
  light: Partial<LumenColorPalette>
  dark: Partial<LumenColorPalette>
  radii?: Partial<LumenTheme['radii']> | null
  inkActions?: boolean
  serifHeadings?: boolean
  chartBrand?: Record<LumenColorScheme, string> | null
  onSuccess?: Record<LumenColorScheme, string> | null
  statusText?: Partial<Record<LumenColorScheme, string>> | null
  /** Set to `null` to keep the system font for a named theme. */
  typography?: LumenThemeTypography | null
  controlShape?: LumenControlShape
  /** Keep card borders at full strength and omit card shadows. */
  flatCards?: boolean
  elevation?: LumenThemeElevation
  borderWidth?: number
  density?: LumenThemeDensity
  /** Default motion for this named appearance, unless the provider chooses an intensity. */
  motionIntensity?: LumenMotionIntensity
  /**
   * Fills primary actions and other large brand surfaces with a gradient. Needs at least two stops in
   * a scheme; set to `null` to keep the solid `brandSolid` fill.
   */
  brandGradient?: LumenThemeBrandGradient | null
}

export interface LumenThemeOptions {
  definition?: LumenThemeDefinition
  /** Renders the bundled font a theme names instead of the system font. Defaults to `system`. */
  fonts?: LumenThemeFonts
  /** Overrides the definition's motion intensity. */
  motionIntensity?: LumenMotionIntensity
  chartColors?: Partial<LumenChartColorPalette>
  preset?: LumenThemePreset
  colors?: Partial<LumenColorPalette>
  radii?: Partial<LumenTheme['radii']>
  spacing?: Partial<LumenTheme['spacing']>
  elevation?: Partial<LumenTheme['elevation']>
  fontFamilies?: Partial<LumenTheme['fontFamilies']>
  fontSizes?: Partial<LumenTheme['fontSizes']>
  fontWeights?: Partial<LumenTheme['fontWeights']>
  appearance?: Partial<LumenAppearance>
}

const definitionStatusAppearance = (
  definition: LumenThemeDefinition,
  scheme: LumenColorScheme
): Partial<LumenAppearance> => {
  const onSuccess = definition.onSuccess?.[scheme]
  const statusText = definition.statusText?.[scheme]

  return { ...(onSuccess && { onSuccess }), ...(statusText && { statusText }) }
}

const definitionStructureAppearance = (definition: LumenThemeDefinition): Partial<LumenAppearance> => {
  const { borderWidth, controlShape, density, elevation, flatCards } = definition

  return {
    // A named theme's outline width reaches controls as well as surfaces.
    ...(borderWidth !== undefined && { borderWidth, controlBorderWidth: borderWidth }),
    ...(controlShape && { controlShape }),
    ...(density && { density }),
    ...(elevation && { elevation }),
    ...(flatCards !== undefined && { flatCards })
  }
}

const definitionTypographyAppearance = (
  typography: LumenThemeTypography | null | undefined,
  fonts: LumenThemeFonts
): Partial<LumenAppearance> => {
  // A bundled font needs the app to register it, so it applies only when the app opts in.
  if (!typography || (typography.font !== undefined && fonts !== 'bundled')) return {}

  const { androidFamily, androidHeadingFamily, family, headingFamily, headingTracking, headingWeight } = typography

  return {
    fontFamily: family,
    ...(androidFamily !== undefined && { androidFontFamily: androidFamily }),
    ...(headingFamily && { headingFamily }),
    ...(androidHeadingFamily && { androidHeadingFamily }),
    ...(headingWeight !== undefined && { headingWeight }),
    ...(headingTracking !== undefined && { headingTracking })
  }
}

// A gradient needs two stops and a finite angle; anything else keeps the solid brand fill.
const definitionGradientAppearance = (
  gradient: LumenThemeBrandGradient | null | undefined,
  scheme: LumenColorScheme
): Partial<LumenAppearance> => {
  if (!gradient || !Number.isFinite(gradient.angle) || gradient[scheme].length < 2) return {}

  return { brandGradient: { angle: gradient.angle, stops: gradient[scheme] } }
}

const definitionAppearance = (
  definition: LumenThemeDefinition | undefined,
  scheme: LumenColorScheme,
  { fonts, recolored }: { fonts: LumenThemeFonts; recolored: boolean }
): Partial<LumenAppearance> => {
  if (!definition) return {}

  return {
    inkActions: definition.inkActions ?? false,
    serifHeadings: definition.serifHeadings ?? false,
    ...definitionStatusAppearance(definition, scheme),
    ...definitionStructureAppearance(definition),
    ...definitionTypographyAppearance(definition.typography, fonts),
    ...(recolored ? {} : definitionGradientAppearance(definition.brandGradient, scheme))
  }
}

const sameColor = (left: string, right: string): boolean => left.toLowerCase() === right.toLowerCase()

/**
 * Whether application color overrides replace the brand fill or its label. The definition's gradient
 * was fitted to its own `brandSolid` and `onBrand`, so a new pair drops it, like the web palette reset.
 */
const recolorsBrandFill = (base: LumenColorPalette, overrides: Partial<LumenColorPalette> | undefined): boolean =>
  (overrides?.brandSolid !== undefined && !sameColor(overrides.brandSolid, base.brandSolid)) ||
  (overrides?.onBrand !== undefined && !sameColor(overrides.onBrand, base.onBrand))

type LumenMarkedAppearance = LumenAppearance & { [dotsTreatment]?: true }

/** Whether a resolved theme carries the built-in Dots treatments. Internal to the package. */
export const hasLumenDotsTreatments = (theme: Pick<LumenTheme, 'appearance'>): boolean => {
  const appearance = theme.appearance

  return appearance !== undefined && dotsTreatment in appearance && appearance[dotsTreatment] === true
}

// With bundled fonts, every foundation preset (default and Glass) uses Inter, as on the web; a
// definition brings its own typography.
const defaultFontAppearance = (options: LumenThemeOptions): Pick<LumenAppearance, 'fontFamily'> => {
  if (options.definition || options.fonts !== 'bundled') return {}

  return { fontFamily: 'Inter' }
}

const scaleLumenDurations = (scale: number): LumenTheme['durations'] => ({
  entrance: Math.round(lumenDurations.entrance * scale),
  fast: Math.round(lumenDurations.fast * scale),
  scene: Math.round(lumenDurations.scene * scale),
  slow: Math.round(lumenDurations.slow * scale),
  standard: Math.round(lumenDurations.standard * scale)
})

/** Reads a theme's motion; themes built before motion intensity move at standard intensity. */
export const resolveLumenThemeMotion = (theme: Pick<LumenTheme, 'motion'>): LumenThemeMotion =>
  theme.motion ?? { intensity: 'standard', ...lumenMotionIntensityModels.standard }

export const createLumenTheme = (scheme: LumenColorScheme, options: LumenThemeOptions = {}): LumenTheme => {
  const preset = lumenThemePresetDefinitions[options.preset ?? 'default']
  const intensity = normalizeLumenMotionIntensity(options.motionIntensity ?? options.definition?.motionIntensity)
  const motion: LumenThemeMotion = { intensity, ...lumenMotionIntensityModels[intensity] }
  const radius = preset.radiusScale
  const spacing = preset.spacingScale
  const elevation = preset.elevationScale
  const definition = options.definition
  const baseColors = { ...lumenColorTokens[scheme], ...preset.colors[scheme], ...definition?.[scheme] }
  const colors = { ...baseColors, ...options.colors }
  const recolored = recolorsBrandFill(baseColors, options.colors)
  const chartBrand = definition?.chartBrand?.[scheme]
  const fonts = options.fonts ?? 'system'

  const chartColors = chartBrand
    ? {
        series1: chartBrand,
        series2: colors.accent,
        divergingPositive: chartBrand,
        divergingMid: colors.surfaceStrong,
        sequentialHigh: colors.brandSolid,
        sequentialMid: chartBrand,
        sequentialLow: colors.brandSoft
      }
    : undefined

  const appearance: LumenMarkedAppearance = {
    borderWidth: preset.borderWidth,
    material: preset.material,
    ...defaultFontAppearance(options),
    ...definitionAppearance(definition, scheme, { fonts, recolored }),
    // An explicit `appearance.brandGradient` survives a recolor.
    ...options.appearance
  }

  // Color overrides keep the marker, so a palette over Dots recolors its treatments.
  if (definition && dotsTreatment in definition && definition[dotsTreatment] === true) appearance[dotsTreatment] = true

  return {
    appearance,
    chartColors: { ...lumenChartColorTokens[scheme], ...chartColors, ...options.chartColors },
    colors,
    durations: scaleLumenDurations(motion.durationScale),
    motion,
    elevation: {
      resting: lumenElevation.resting * elevation,
      raised: lumenElevation.raised * elevation,
      overlay: lumenElevation.overlay * elevation,
      ...options.elevation
    },
    fontFamilies: { ...lumenFontFamilies, ...options.fontFamilies },
    fonts,
    fontSizes: { ...lumenFontSizes, ...options.fontSizes },
    fontWeights: { ...lumenFontWeights, ...options.fontWeights },
    radii: {
      ...lumenRadii,
      sm: lumenRadii.sm * radius,
      md: lumenRadii.md * radius,
      lg: lumenRadii.lg * radius,
      xl: lumenRadii.xl * radius,
      '2xl': lumenRadii['2xl'] * radius,
      '3xl': lumenRadii['3xl'] * radius,
      ...definition?.radii,
      ...options.radii
    },
    scheme,
    spacing: {
      ...lumenSpacing,
      xs: lumenSpacing.xs * spacing,
      sm: lumenSpacing.sm * spacing,
      md: lumenSpacing.md * spacing,
      lg: lumenSpacing.lg * spacing,
      xl: lumenSpacing.xl * spacing,
      '2xl': lumenSpacing['2xl'] * spacing,
      '3xl': lumenSpacing['3xl'] * spacing,
      '4xl': lumenSpacing['4xl'] * spacing,
      '5xl': lumenSpacing['5xl'] * spacing,
      ...options.spacing
    }
  }
}

export const lumenLightTheme = createLumenTheme('light')
export const lumenDarkTheme = createLumenTheme('dark')
