import { hslTokenToFigmaColor, hslTokenToHexColor } from './figma.js'
import { type LumenThemeTokens, lumenSemanticColorTokenNames } from './theme.js'
import { type LumenThemePack, parseLumenThemePack, themePackDimensionToPixels } from './theme-pack.js'

export type LumenThemePackNativeTarget = 'react-native' | 'swiftui' | 'compose'

export interface LumenThemePackNativeExport {
  target: LumenThemePackNativeTarget
  filename: string
  source: string
  /** These tokens remain in the pack but have no exact mapping in the generated native theme. */
  unsupportedTokens: { scheme: 'light' | 'dark'; token: string }[]
}

const colorNames = new Set<string>(lumenSemanticColorTokenNames)
const radii = [
  ['ui-radius-sm', 'sm'],
  ['ui-radius', 'md'],
  ['ui-radius-lg', 'lg']
] as const
const spacing = ['zero', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl'] as const
const camelCase = (value: string): string =>
  value
    .split('-')
    .map((part, index) => (index === 0 ? part : `${part.charAt(0).toUpperCase()}${part.slice(1)}`))
    .join('')

const dimensions = (
  tokens: LumenThemeTokens,
  entries: readonly (readonly [string, string])[],
  rootFontSize: number
): Record<string, number> => {
  const result: Record<string, number> = {}

  for (const [token, name] of entries) {
    const value = tokens[token]
    const pixels = value === undefined ? null : themePackDimensionToPixels(value, rootFontSize)

    if (pixels !== null) result[name] = pixels
  }

  return result
}

const nativeColor = (value: string, target: LumenThemePackNativeTarget): string => {
  if (target === 'react-native') return JSON.stringify(hslTokenToHexColor(value))

  const { r, g, b, a } = hslTokenToFigmaColor(value)

  if (target === 'swiftui') return `Color(red: ${r}, green: ${g}, blue: ${b}, opacity: ${a})`

  return `Color(red = ${r}f, green = ${g}f, blue = ${b}f, alpha = ${a}f)`
}

const palette = (tokens: LumenThemeTokens, target: LumenThemePackNativeTarget): string =>
  lumenSemanticColorTokenNames
    .map(token => {
      const color = nativeColor(tokens[token] ?? '', target)
      const name = camelCase(token)

      if (target === 'react-native') return `    ${name}: ${color}`

      return `        ${name}${target === 'swiftui' ? ': ' : ' = '}${color}`
    })
    .join(',\n')

/** A named theme takes both sets of stops and the angle for the selected scheme. */
const namedThemeStops = (pack: LumenThemePack, target: 'swiftui' | 'compose'): string => {
  const { brandGradient } = pack

  if (!brandGradient) return ''

  return (['light', 'dark'] as const)
    .map(scheme => {
      const stops = brandGradient[scheme].stops.map(stop => nativeColor(stop, target)).join(',\n        ')

      return target === 'swiftui'
        ? `    private static let ${scheme}Stops = [\n        ${stops}\n    ]\n`
        : `    private val ${scheme}Stops = listOf(\n        ${stops}\n    )\n`
    })
    .join('')
}

const sharedRadii = (tokens: LumenThemeTokens, rootFontSize: number): { sm: number; md: number; lg: number } | null => {
  const { sm, md, lg } = dimensions(tokens, radii, rootFontSize)

  return sm === undefined || md === undefined || lg === undefined ? null : { sm, md, lg }
}

const reactNativeSource = (pack: LumenThemePack): string => {
  const values = (['light', 'dark'] as const).map(scheme => {
    const tokens = pack.modes[scheme]
    const radiusValues = dimensions(tokens, radii, pack.rootFontSize)
    const spacingValues = dimensions(
      tokens,
      spacing.map(name => [`ui-space-${name}`, name]),
      pack.rootFontSize
    )
    const borderWidth =
      tokens['ui-border-width'] === undefined
        ? null
        : themePackDimensionToPixels(tokens['ui-border-width'], pack.rootFontSize)

    const gradient = pack.brandGradient?.[scheme]
    const appearance = borderWidth === null ? [] : [`borderWidth: ${borderWidth}`]

    if (gradient) {
      const stops = gradient.stops.map(stop => nativeColor(stop, 'react-native'))

      appearance.push(`brandGradient: { angle: ${gradient.angle}, stops: [${stops.join(', ')}] }`)
    }

    const options = appearance.length > 0 ? `,\n    appearance: { ${appearance.join(', ')} }` : ''

    return `  ${scheme}: createLumenTheme('${scheme}', {\n    colors: {\n${palette(tokens, 'react-native')}\n    },\n    radii: ${JSON.stringify(radiusValues)},\n    spacing: ${JSON.stringify(spacingValues)}${options}\n  })`
  })

  return `import { createLumenTheme } from '@santi020k/lumen-react-native/foundations'\n\n// Pass lumenThemes.light or lumenThemes.dark to LumenProvider's theme prop.\nexport const lumenThemes = {\n${values.join(',\n')}\n}\n`
}

const swiftSource = (pack: LumenThemePack): string => {
  const values = (['light', 'dark'] as const).map(scheme => {
    const sizes = sharedRadii(pack.modes[scheme], pack.rootFontSize)
    const radius = sizes
      ? `,\n            radii: LumenThemeRadii(sm: ${sizes.sm}, md: ${sizes.md}, lg: ${sizes.lg})`
      : ''

    const gradient = pack.brandGradient
      ? `,\n            brandGradient: LumenBrandGradient(angle: ${pack.brandGradient[scheme].angle}, light: lightStops, dark: darkStops)`
      : ''

    return `    static let ${scheme} = LumenTheme(\n        LumenNamedTheme(light: lightColors, dark: darkColors${radius}${gradient}),\n        scheme: .${scheme}\n    )`
  })

  return `import SwiftUI\nimport LumenUI\n\n// Apply .lumenTheme(AppLumenThemes.light) or .lumenTheme(AppLumenThemes.dark).\nenum AppLumenThemes {\n    private static let lightColors = LumenColorPalette(\n${palette(pack.modes.light, 'swiftui')}\n    )\n    private static let darkColors = LumenColorPalette(\n${palette(pack.modes.dark, 'swiftui')}\n    )\n${namedThemeStops(pack, 'swiftui')}${values.join('\n')}\n}\n`
}

const composeSource = (pack: LumenThemePack): string => {
  const values = (['light', 'dark'] as const).map(scheme => {
    const sizes = sharedRadii(pack.modes[scheme], pack.rootFontSize)
    const radius = sizes
      ? `,\n        radii = LumenThemeRadii(sm = ${sizes.sm}f, md = ${sizes.md}f, lg = ${sizes.lg}f)`
      : ''

    const gradient = pack.brandGradient
      ? `,\n        brandGradient = LumenBrandGradient(angle = ${pack.brandGradient[scheme].angle}f, light = lightStops, dark = darkStops)`
      : ''

    return `    val ${scheme === 'light' ? 'Light' : 'Dark'} = LumenNamedTheme(light = lightColors, dark = darkColors${radius}${gradient})`
  })
  const gradientImport = pack.brandGradient ? 'import com.santi020k.lumen.LumenBrandGradient\n' : ''

  return `import androidx.compose.ui.graphics.Color\n${gradientImport}import com.santi020k.lumen.LumenColorPalette\nimport com.santi020k.lumen.LumenNamedTheme\nimport com.santi020k.lumen.LumenThemeRadii\n\n// Pass Light or Dark to LumenThemeScope with the matching darkTheme value.\nobject AppLumenThemes {\n    private val lightColors = LumenColorPalette(\n${palette(pack.modes.light, 'compose')}\n    )\n    private val darkColors = LumenColorPalette(\n${palette(pack.modes.dark, 'compose')}\n    )\n${namedThemeStops(pack, 'compose')}${values.join('\n')}\n}\n`
}

const hasMapping = (
  token: string,
  tokens: LumenThemeTokens,
  target: LumenThemePackNativeTarget,
  rootFontSize: number
): boolean => {
  if (colorNames.has(token)) return true

  const numeric = themePackDimensionToPixels(tokens[token] ?? '', rootFontSize) !== null

  if (radii.some(([key]) => key === token))
    return target === 'react-native' ? numeric : sharedRadii(tokens, rootFontSize) !== null

  return (
    target === 'react-native' &&
    numeric &&
    (token === 'ui-border-width' || spacing.some(name => token === `ui-space-${name}`))
  )
}

/** Generate editable source against public native theme APIs; never silently approximate CSS effects. */
export const exportLumenThemePackNative = (
  input: LumenThemePack,
  target: LumenThemePackNativeTarget
): LumenThemePackNativeExport => {
  const pack = parseLumenThemePack(input)

  if (!['react-native', 'swiftui', 'compose'].includes(target)) throw new TypeError('Unknown native theme target.')

  const unsupportedTokens = (['light', 'dark'] as const).flatMap(scheme =>
    Object.keys(pack.modes[scheme])
      .filter(token => !hasMapping(token, pack.modes[scheme], target, pack.rootFontSize))
      .map(token => ({ scheme, token }))
  )

  if (target === 'react-native')
    return { target, filename: 'lumen-theme.ts', source: reactNativeSource(pack), unsupportedTokens }

  if (target === 'swiftui')
    return { target, filename: 'AppLumenThemes.swift', source: swiftSource(pack), unsupportedTokens }

  return { target, filename: 'AppLumenThemes.kt', source: composeSource(pack), unsupportedTokens }
}
