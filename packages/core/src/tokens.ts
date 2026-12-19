import { lumenDurations, lumenEasings, lumenFontFamilies, lumenRadii, lumenSprings } from './foundations.generated.js'

export {
  type LumenChartColor,
  type LumenColorScheme,
  type LumenSemanticColor,
  type LumenSpringName,
  lumenChartColorTokens,
  lumenChartCssColorTokens,
  lumenChartOklchColorTokens,
  lumenChartOpacities,
  lumenChartStrokeWidths,
  lumenColorMix,
  lumenColorTokens,
  lumenControlHeights,
  lumenControlMetrics,
  lumenCssColorTokens,
  lumenDurations,
  lumenEasings,
  lumenElevation,
  lumenFontFamilies,
  lumenFontSizes,
  lumenFontWeights,
  lumenGraphicFrameSizes,
  lumenGraphicOpacities,
  lumenGraphicStrokeWidths,
  lumenIllustrationSizes,
  lumenOklchColorTokens,
  lumenRadii,
  lumenShadows,
  lumenSpacing,
  lumenSprings,
  lumenTextStyles
} from './foundations.generated.js'

/**
 * Type roles from largest to smallest. Each role is a `--ui-text-<role>` size and a
 * `--ui-text-<role>-leading` line height in CSS, and a `Typography` variant in every web adapter.
 */
export const lumenTextRoles = [
  'display',
  'headline',
  'title',
  'title-sm',
  'lead',
  'body',
  'body-md',
  'body-sm',
  'label',
  'caption',
  'micro'
] as const

export type LumenTextRole = (typeof lumenTextRoles)[number]

/** Returns a known type role, or undefined for anything else. */
export const normalizeLumenTextRole = (value: unknown): LumenTextRole | undefined =>
  lumenTextRoles.find(role => role === value)

export const lumenThemeAttribute = 'data-theme'
export const lumenDarkTheme = 'dark'
export const lumenLightTheme = 'light'

export const lumenGlass = {
  bg: '0 0% 100% / 0.55',
  bgStrong: '0 0% 100% / 0.72',
  bgSubtle: '0 0% 100% / 0.38',
  blur: '22px',
  border: '220 30% 100% / 0.55',
  brightness: '1.05',
  edge: '0 0% 100% / 0.9',
  edgeSoft: '0 0% 100% / 0.34',
  highlight: '0 0% 100% / 0.85',
  refraction: '201 96% 32% / 0.08',
  saturate: '1.7',
  shade: '222 47% 11% / 0.07',
  shadow: '0 1px 2px hsl(222 47% 11% / 0.08), 0 12px 32px hsl(222 47% 11% / 0.12), 0 32px 80px hsl(222 47% 11% / 0.14)'
} as const

export const lumenRadius = {
  base: `${lumenRadii.md / 16}rem`,
  lg: `${lumenRadii.lg / 16}rem`,
  sm: `${lumenRadii.sm / 16}rem`
} as const

export const lumenShadow = {
  lg: '0 2px 4px hsl(240 16% 12% / 0.04), 0 12px 24px -6px hsl(240 16% 12% / 0.08), 0 32px 64px -16px hsl(240 16% 12% / 0.2)',
  md: '0 1px 2px hsl(240 16% 12% / 0.04), 0 4px 8px -2px hsl(240 16% 12% / 0.06), 0 12px 24px -6px hsl(240 16% 12% / 0.1)',
  sm: '0 1px 2px hsl(240 16% 12% / 0.05), 0 1px 3px -1px hsl(240 16% 12% / 0.06)'
} as const

export const lumenFont = lumenFontFamilies.sans
  .map(family => (['ui-sans-serif', 'system-ui', 'sans-serif'].includes(family) ? family : `"${family}"`))
  .join(', ')

export const lumenMotion = {
  duration: `${lumenDurations.standard}ms`,
  durationFast: `${lumenDurations.fast}ms`,
  durationSlow: `${lumenDurations.slow}ms`,
  durationEntrance: `${lumenDurations.entrance}ms`,
  durationScene: `${lumenDurations.scene}ms`,
  ease: `cubic-bezier(${lumenEasings.standard.join(', ')})`,
  easeEmphasized: `cubic-bezier(${lumenEasings.emphasized.join(', ')})`,
  easeInOut: `cubic-bezier(${lumenEasings.inOut.join(', ')})`,
  easeAccelerate: `cubic-bezier(${lumenEasings.accelerate.join(', ')})`,
  springFast: lumenSprings.fast.easing,
  springFastDuration: `${lumenSprings.fast.durationMs}ms`,
  springStandard: lumenSprings.standard.easing,
  springStandardDuration: `${lumenSprings.standard.durationMs}ms`,
  springSlow: lumenSprings.slow.easing,
  springSlowDuration: `${lumenSprings.slow.durationMs}ms`,
  springBouncy: lumenSprings.bouncy.easing,
  springBouncyDuration: `${lumenSprings.bouncy.durationMs}ms`
} as const

export const composeClassName = (...classes: (boolean | null | string | undefined)[]) =>
  classes.filter(Boolean).join(' ')
