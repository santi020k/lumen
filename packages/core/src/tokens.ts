import {
  lumenChartCssColorTokens,
  lumenCssColorTokens,
  lumenDurations,
  lumenEasings,
  lumenFontFamilies,
  lumenRadii
} from './foundations.generated.js'

export {
  type LumenChartColor,
  lumenChartColorTokens,
  lumenChartCssColorTokens,
  lumenChartOpacities,
  lumenChartStrokeWidths,
  type LumenColorScheme,
  lumenColorTokens,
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
  lumenRadii,
  type LumenSemanticColor,
  lumenSpacing } from './foundations.generated.js'

export const lumenThemeAttribute = 'data-theme'
export const lumenDarkTheme = 'dark'
export const lumenLightTheme = 'light'

export const lumenColors = lumenCssColorTokens.light
export const lumenDarkColors = lumenCssColorTokens.dark

export const lumenChart = lumenChartCssColorTokens.light
export const lumenDarkChart = lumenChartCssColorTokens.dark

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
  lg: '0 16px 40px -10px hsl(240 16% 12% / 0.2)',
  md: '0 4px 12px -3px hsl(240 16% 12% / 0.14)',
  sm: '0 1px 2px hsl(240 16% 12% / 0.05)'
} as const

export const lumenFont = lumenFontFamilies.sans
  .map(family => ['ui-sans-serif', 'system-ui', 'sans-serif'].includes(family) ? family : `"${family}"`)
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
  easeAccelerate: `cubic-bezier(${lumenEasings.accelerate.join(', ')})`
} as const

export const composeClassName = (...classes: (boolean | null | string | undefined)[]) => classes.filter(Boolean).join(' ')
