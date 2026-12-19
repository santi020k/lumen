import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { formatGenerated } from './format-generated.mjs'
import { namedThemeOutputs } from './lib/named-themes.mjs'
import { formatOklch, hexToOklch } from './lib/oklch.mjs'
import { syncSanti020kSiteColors } from './lib/santi020k-site-colors.mjs'
import { generateSpacingCss, parseSpacingTokens } from './lib/spacing-tokens.mjs'
import { springDamping, springToCssEasing } from './lib/spring-easing.mjs'
import {
  generatePresetCss,
  generatePresetKotlin,
  generatePresetSwift,
  generatePresetTypeScript,
  readThemePresets
} from './lib/theme-presets.mjs'
import { generateTypeScaleCss, parseTypeScale } from './lib/type-scale.mjs'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const sourcePath = join(repoRoot, 'tokens/lumen.tokens.json')
const checkOnly = process.argv.includes('--check')
const lumenExtension = 'com.santi020k.lumen'

const toCamelCase = value => value.replaceAll(/-([a-z0-9])/g, (_, character) => character.toUpperCase())

const toPascalCase = value => {
  const camel = toCamelCase(value)

  return `${camel.slice(0, 1).toUpperCase()}${camel.slice(1)}`
}

const toNativeCamelCase = value => (/^\d/.test(value) ? `size${value}` : toCamelCase(value))
const toNativePascalCase = value => (/^\d/.test(value) ? `Size${value}` : toPascalCase(value))

const requiredRecord = (value, path) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`Expected an object at ${path}.`)
  }

  return value
}

const requiredString = (value, path) => {
  if (typeof value !== 'string' || value.length === 0) {
    throw new TypeError(`Expected a non-empty string at ${path}.`)
  }

  return value
}

const requiredNumber = (value, path) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`Expected a finite number at ${path}.`)
  }

  return value
}

const tokenEntries = (group, path) =>
  Object.entries(requiredRecord(group, path))
    .filter(([name]) => !name.startsWith('$'))
    .map(([name, token]) => [name, requiredRecord(token, `${path}.${name}`)])

const tokenValue = (token, path) => {
  if (!Object.hasOwn(token, '$value')) throw new TypeError(`Missing $value at ${path}.`)

  return token.$value
}

const colorEntriesAt = (group, path) =>
  tokenEntries(requiredRecord(group, path), path).map(([name, token]) => {
    const tokenPath = `${path}.${name}`
    const extensions = requiredRecord(token.$extensions, `${tokenPath}.$extensions`)

    const lumen = requiredRecord(extensions[lumenExtension], `${tokenPath}.$extensions.${lumenExtension}`)

    const hex = requiredString(tokenValue(token, tokenPath), `${tokenPath}.$value`)

    return {
      css: requiredString(lumen.cssValue, `${tokenPath}.$extensions.${lumenExtension}.cssValue`),
      description: requiredString(token.$description, `${tokenPath}.$description`),
      hex,
      name,
      oklch: formatOklch(hexToOklch(hex, `${tokenPath}.$value`))
    }
  })

const colorEntries = (source, scheme) =>
  colorEntriesAt(requiredRecord(requiredRecord(source.color, 'color')[scheme], `color.${scheme}`), `color.${scheme}`)

const visualizationColorEntries = (source, scheme) =>
  colorEntriesAt(
    requiredRecord(
      requiredRecord(requiredRecord(source.visualization, 'visualization').color, 'visualization.color')[scheme],
      `visualization.color.${scheme}`
    ),
    `visualization.color.${scheme}`
  )

const dimensionEntries = (source, groupName) =>
  tokenEntries(source[groupName], groupName).map(([name, token]) => {
    const value = requiredRecord(tokenValue(token, `${groupName}.${name}`), `${groupName}.${name}.$value`)

    const unit = requiredString(value.unit, `${groupName}.${name}.$value.unit`)

    if (unit !== 'px') throw new TypeError(`Only px dimensions are supported at ${groupName}.${name}.`)

    return {
      name,
      value: requiredNumber(value.value, `${groupName}.${name}.$value.value`)
    }
  })

const nestedEntries = (source, parent, group) =>
  tokenEntries(
    requiredRecord(requiredRecord(source[parent], parent)[group], `${parent}.${group}`),
    `${parent}.${group}`
  )

const nestedDimensionEntries = (source, parent, group) =>
  nestedEntries(source, parent, group).map(([name, token]) => {
    const value = requiredRecord(tokenValue(token, `${parent}.${group}.${name}`), `${parent}.${group}.${name}.$value`)

    if (value.unit !== 'px') {
      throw new TypeError(`Only px dimensions are supported at ${parent}.${group}.${name}.`)
    }

    return {
      name,
      value: requiredNumber(value.value, `${parent}.${group}.${name}.$value.value`)
    }
  })

const pxValue = (value, path) => {
  const dimension = requiredRecord(value, path)

  if (dimension.unit !== 'px') throw new TypeError(`Only px dimensions are supported at ${path}.`)

  return requiredNumber(dimension.value, `${path}.value`)
}

const shadowEntries = (source, scheme) => {
  const path = `shadow.${scheme}`

  return tokenEntries(requiredRecord(requiredRecord(source.shadow, 'shadow')[scheme], path), path).map(
    ([name, token]) => {
      const tokenPath = `${path}.${name}`
      const value = requiredRecord(tokenValue(token, tokenPath), `${tokenPath}.$value`)
      const color = requiredString(value.color, `${tokenPath}.$value.color`)

      if (!/^#[\da-f]{8}$/iu.test(color)) {
        throw new TypeError(`Expected an eight-digit hex shadow color at ${tokenPath}.$value.color.`)
      }

      return {
        blur: pxValue(value.blur, `${tokenPath}.$value.blur`),
        hex: color.slice(0, 7).toUpperCase(),
        name,
        offsetX: pxValue(value.offsetX, `${tokenPath}.$value.offsetX`),
        offsetY: pxValue(value.offsetY, `${tokenPath}.$value.offsetY`),
        // Two decimals recover the authored opacity from its eight-bit alpha channel.
        opacity: Math.round((Number.parseInt(color.slice(7), 16) / 255) * 100) / 100,
        spread: pxValue(value.spread, `${tokenPath}.$value.spread`)
      }
    }
  )
}

const numberToken = (token, path) => requiredNumber(tokenValue(requiredRecord(token, path), path), `${path}.$value`)

const readControl = source => {
  const control = requiredRecord(source.control, 'control')
  const focus = requiredRecord(control.focus, 'control.focus')

  return {
    disabledOpacity: numberToken(control['disabled-opacity'], 'control.disabled-opacity'),
    focusHaloOpacity: numberToken(focus['halo-opacity'], 'control.focus.halo-opacity'),
    focusHaloWidth: pxValue(
      tokenValue(requiredRecord(focus['halo-width'], 'control.focus.halo-width'), 'control.focus.halo-width'),
      'control.focus.halo-width.$value'
    ),
    focusRingWidth: pxValue(
      tokenValue(requiredRecord(focus['ring-width'], 'control.focus.ring-width'), 'control.focus.ring-width'),
      'control.focus.ring-width.$value'
    ),
    heights: nestedDimensionEntries(source, 'control', 'height')
  }
}

const statusTones = ['danger', 'success', 'warning']

const readMix = source => {
  const mix = requiredRecord(source.mix, 'mix')

  const toneWeights = group => {
    const entries = nestedEntries(source, 'mix', group).map(([name, token]) => ({
      name,
      value: numberToken(token, `mix.${group}.${name}`)
    }))

    if (entries.map(entry => entry.name).join() !== statusTones.join()) {
      throw new Error(`mix.${group} must list ${statusTones.join(', ')} in that order.`)
    }

    return entries
  }

  return {
    cardBorder: numberToken(mix['card-border'], 'mix.card-border'),
    invalidBorder: numberToken(mix['invalid-border'], 'mix.invalid-border'),
    toneBorder: toneWeights('tone-border'),
    toneSurface: toneWeights('tone-surface')
  }
}

const readSource = async () => {
  const source = JSON.parse(await readFile(sourcePath, 'utf8'))
  const light = colorEntries(source, 'light')
  const dark = colorEntries(source, 'dark')
  const chartLight = visualizationColorEntries(source, 'light')
  const chartDark = visualizationColorEntries(source, 'dark')

  if (light.map(token => token.name).join() !== dark.map(token => token.name).join()) {
    throw new Error('Light and dark color token names must match and retain the same order.')
  }

  if (chartLight.map(token => token.name).join() !== chartDark.map(token => token.name).join()) {
    throw new Error('Light and dark chart color token names must match and retain the same order.')
  }

  return {
    chartDark,
    chartLight,
    chartOpacities: nestedEntries(source, 'visualization', 'opacity').map(([name, token]) => ({
      name,
      value: requiredNumber(tokenValue(token, `visualization.opacity.${name}`), `visualization.opacity.${name}.$value`)
    })),
    chartStrokeWidths: nestedDimensionEntries(source, 'visualization', 'stroke-width'),
    dark,
    durations: nestedEntries(source, 'motion', 'duration').map(([name, token]) => {
      const value = requiredRecord(tokenValue(token, `motion.duration.${name}`), `motion.duration.${name}.$value`)

      if (value.unit !== 'ms') throw new TypeError(`Only ms durations are supported at motion.duration.${name}.`)

      return {
        name,
        value: requiredNumber(value.value, `motion.duration.${name}.$value.value`)
      }
    }),
    easings: nestedEntries(source, 'motion', 'easing').map(([name, token]) => {
      const value = tokenValue(token, `motion.easing.${name}`)

      if (!Array.isArray(value) || value.length !== 4) {
        throw new TypeError(`Expected four cubic Bézier values at motion.easing.${name}.$value.`)
      }

      return {
        name,
        value: value.map((item, index) => requiredNumber(item, `motion.easing.${name}.$value.${index}`))
      }
    }),
    elevation: tokenEntries(source.elevation, 'elevation').map(([name, token]) => ({
      name,
      value: requiredNumber(tokenValue(token, `elevation.${name}`), `elevation.${name}.$value`)
    })),
    fontFamily: nestedEntries(source, 'typography', 'font-family').map(([name, token]) => {
      const value = tokenValue(token, `typography.font-family.${name}`)

      if (!Array.isArray(value) || value.some(item => typeof item !== 'string')) {
        throw new TypeError(`Expected a font family array at typography.font-family.${name}.$value.`)
      }

      return { name, value }
    }),
    fontSizes: nestedEntries(source, 'typography', 'font-size').map(([name, token]) => {
      const value = requiredRecord(
        tokenValue(token, `typography.font-size.${name}`),
        `typography.font-size.${name}.$value`
      )

      if (value.unit !== 'px') throw new TypeError(`Only px font sizes are supported at typography.font-size.${name}.`)

      return {
        name,
        value: requiredNumber(value.value, `typography.font-size.${name}.$value.value`)
      }
    }),
    fontWeights: nestedEntries(source, 'typography', 'font-weight').map(([name, token]) => ({
      name,
      value: requiredNumber(
        tokenValue(token, `typography.font-weight.${name}`),
        `typography.font-weight.${name}.$value`
      )
    })),
    graphicFrameSizes: nestedDimensionEntries(source, 'graphics', 'frame-size'),
    textStyles: parseTypeScale(source),
    graphicIllustrationSizes: nestedDimensionEntries(source, 'graphics', 'illustration-size'),
    graphicOpacities: nestedEntries(source, 'graphics', 'opacity').map(([name, token]) => ({
      name,
      value: requiredNumber(tokenValue(token, `graphics.opacity.${name}`), `graphics.opacity.${name}.$value`)
    })),
    graphicStrokeWidths: nestedDimensionEntries(source, 'graphics', 'stroke-width'),
    control: readControl(source),
    light,
    mix: readMix(source),
    radii: dimensionEntries(source, 'radius'),
    shadowDark: shadowEntries(source, 'dark'),
    shadowLight: shadowEntries(source, 'light'),
    spacing: dimensionEntries(source, 'space'),
    springs: nestedEntries(source, 'motion', 'spring').map(([name, token]) => {
      const path = `motion.spring.${name}`
      const value = requiredRecord(tokenValue(token, path), `${path}.$value`)

      const spring = {
        dampingRatio: requiredNumber(value.dampingRatio, `${path}.$value.dampingRatio`),
        stiffness: requiredNumber(value.stiffness, `${path}.$value.stiffness`)
      }

      const { durationMs, easing } = springToCssEasing(spring, path)

      return {
        ...spring,
        damping: Number(springDamping(spring).toFixed(4)),
        description: requiredString(token.$description, `${path}.$description`),
        durationMs,
        easing,
        name
      }
    })
  }
}

const assertShadowNames = tokens => {
  if (tokens.shadowLight.map(token => token.name).join() !== tokens.shadowDark.map(token => token.name).join()) {
    throw new Error('Light and dark shadow token names must match and retain the same order.')
  }
}

// Springs live on :root because they are foundations, not theme values. Browsers without linear()
// would drop a whole transition declaration, so they fall back to the emphasized curve.
const generateSpringCss = tokens => `/* BEGIN:generated-springs */
@layer lumen.tokens {
  :root {
${tokens.springs
  .map(
    token =>
      `    --ui-spring-${token.name}: ${token.easing};\n    --ui-spring-${token.name}-duration: ${token.durationMs}ms;`
  )
  .join('\n')}
  }

  @supports not (transition-timing-function: linear(0, 1)) {
    :root {
${tokens.springs.map(token => `      --ui-spring-${token.name}: var(--ui-ease-emphasized);`).join('\n')}
    }
  }
}
/* END:generated-springs */`

const colorAliasSelectors =
  ':root,\n  [data-theme],\n  [data-lumen-preset],\n  [data-lumen-scheme],\n  [data-lumen-palette],\n  [data-ui-theme-preview]'

// Aliases resolve on every element that sets a Lumen theme, so nested themes and presets derive
// their own values. Browsers without relative color syntax keep the sRGB value.
const generateColorAliasCss = tokens => `/* BEGIN:generated-color-aliases */
@layer lumen.tokens {
  ${colorAliasSelectors} {
${tokens.light.map(token => `    --ui-color-${token.name}: hsl(var(--${token.name}));`).join('\n')}
  }

  @supports (color: oklch(from red l c h)) {
    ${colorAliasSelectors.replaceAll('\n  ', '\n    ')} {
${tokens.light.map(token => `      --ui-color-${token.name}: oklch(from hsl(var(--${token.name})) l c h);`).join('\n')}
    }
  }
}
/* END:generated-color-aliases */`

const tsProperty = value => (/^[A-Za-z_$][\w$]*$/.test(value) ? value : JSON.stringify(value))

const tsObject = (entries, value, indentation = '  ') =>
  entries.map(entry => `${indentation}${tsProperty(toCamelCase(entry.name))}: ${value(entry)}`).join(',\n')

const generateTypeScript = tokens => `/* This file is generated by scripts/generate-platform-tokens.mjs. */

export const lumenColorTokens = {
  light: {
${tsObject(tokens.light, token => JSON.stringify(token.hex), '    ')}
  },
  dark: {
${tsObject(tokens.dark, token => JSON.stringify(token.hex), '    ')}
  }
} as const

export const lumenCssColorTokens = {
  light: {
${tsObject(tokens.light, token => JSON.stringify(token.css), '    ')}
  },
  dark: {
${tsObject(tokens.dark, token => JSON.stringify(token.css), '    ')}
  }
} as const

export const lumenOklchColorTokens = {
  light: {
${tsObject(tokens.light, token => JSON.stringify(token.oklch), '    ')}
  },
  dark: {
${tsObject(tokens.dark, token => JSON.stringify(token.oklch), '    ')}
  }
} as const

export const lumenChartColorTokens = {
  light: {
${tsObject(tokens.chartLight, token => JSON.stringify(token.hex), '    ')}
  },
  dark: {
${tsObject(tokens.chartDark, token => JSON.stringify(token.hex), '    ')}
  }
} as const

export const lumenChartCssColorTokens = {
  light: {
${tsObject(tokens.chartLight, token => JSON.stringify(token.css), '    ')}
  },
  dark: {
${tsObject(tokens.chartDark, token => JSON.stringify(token.css), '    ')}
  }
} as const

export const lumenChartOklchColorTokens = {
  light: {
${tsObject(tokens.chartLight, token => JSON.stringify(token.oklch), '    ')}
  },
  dark: {
${tsObject(tokens.chartDark, token => JSON.stringify(token.oklch), '    ')}
  }
} as const

export const lumenChartStrokeWidths = {
${tsObject(tokens.chartStrokeWidths, token => String(token.value))}
} as const

export const lumenChartOpacities = {
${tsObject(tokens.chartOpacities, token => String(token.value))}
} as const

export const lumenSpacing = {
${tsObject(tokens.spacing, token => String(token.value))}
} as const

export const lumenRadii = {
${tsObject(tokens.radii, token => String(token.value))}
} as const

export const lumenFontFamilies = {
${tsObject(tokens.fontFamily, token => JSON.stringify(token.value))}
} as const

export const lumenFontSizes = {
${tsObject(tokens.fontSizes, token => String(token.value))}
} as const

export const lumenFontWeights = {
${tsObject(tokens.fontWeights, token => String(token.value))}
} as const

/** Type roles. fontSize is the phone size; maxFontSize is where the web clamp() stops growing. */
export const lumenTextStyles = {
${tsObject(
  tokens.textStyles,
  token =>
    `{ fontSize: ${token.fontSize}, fontWeight: ${token.fontWeight}, heading: ${token.heading}, lineHeight: ${token.lineHeight}${token.fluid ? `, maxFontSize: ${token.fluid.max}` : ''} }`
)}
} as const

export const lumenDurations = {
${tsObject(tokens.durations, token => String(token.value))}
} as const

export const lumenEasings = {
${tsObject(tokens.easings, token => JSON.stringify(token.value))}
} as const

export const lumenSprings = {
${tsObject(
  tokens.springs,
  token =>
    `{ damping: ${token.damping}, dampingRatio: ${token.dampingRatio}, durationMs: ${token.durationMs}, easing: ${JSON.stringify(token.easing)}, mass: 1, stiffness: ${token.stiffness} }`
)}
} as const

export const lumenElevation = {
${tsObject(tokens.elevation, token => String(token.value))}
} as const

export const lumenGraphicFrameSizes = {
${tsObject(tokens.graphicFrameSizes, token => String(token.value))}
} as const

export const lumenIllustrationSizes = {
${tsObject(tokens.graphicIllustrationSizes, token => String(token.value))}
} as const

export const lumenGraphicStrokeWidths = {
${tsObject(tokens.graphicStrokeWidths, token => String(token.value))}
} as const

export const lumenGraphicOpacities = {
${tsObject(tokens.graphicOpacities, token => String(token.value))}
} as const

/** Default surface depth per scheme; draw one layer at \`opacity\` over \`color\`. */
export const lumenShadows = {
  light: {
${tsObject(tokens.shadowLight, token => `{ color: ${JSON.stringify(token.hex)}, opacity: ${token.opacity}, offsetX: ${token.offsetX}, offsetY: ${token.offsetY}, blur: ${token.blur}, spread: ${token.spread} }`, '    ')}
  },
  dark: {
${tsObject(tokens.shadowDark, token => `{ color: ${JSON.stringify(token.hex)}, opacity: ${token.opacity}, offsetX: ${token.offsetX}, offsetY: ${token.offsetY}, blur: ${token.blur}, spread: ${token.spread} }`, '    ')}
  }
} as const

/** Minimum control heights on touch platforms. */
export const lumenControlHeights = {
${tsObject(tokens.control.heights, token => String(token.value))}
} as const

export const lumenControlMetrics = {
  disabledOpacity: ${tokens.control.disabledOpacity},
  focusHaloOpacity: ${tokens.control.focusHaloOpacity},
  focusHaloWidth: ${tokens.control.focusHaloWidth},
  focusRingWidth: ${tokens.control.focusRingWidth}
} as const

/** sRGB color-mix weights: the share of the first color in each derived surface. */
export const lumenColorMix = {
  cardBorder: ${tokens.mix.cardBorder},
  invalidBorder: ${tokens.mix.invalidBorder},
  toneBorder: {
${tsObject(tokens.mix.toneBorder, token => String(token.value), '    ')}
  },
  toneSurface: {
${tsObject(tokens.mix.toneSurface, token => String(token.value), '    ')}
  }
} as const

export type LumenColorScheme = keyof typeof lumenColorTokens
export type LumenChartColor = keyof typeof lumenChartColorTokens.light
export type LumenSemanticColor = keyof typeof lumenColorTokens.light
export type LumenSpringName = keyof typeof lumenSprings
`

const swiftColorArguments = hex => {
  const value = hex.slice(1)
  const parts = [value.slice(0, 2), value.slice(2, 4), value.slice(4, 6)]
  const labels = ['red', 'green', 'blue']

  return parts.map((part, index) => `${labels[index]}: ${(Number.parseInt(part, 16) / 255).toFixed(6)}`).join(', ')
}

const swiftBezierArguments = values =>
  [`x1: ${values[0]}`, `y1: ${values[1]}`, `x2: ${values[2]}`, `y2: ${values[3]}`].join(', ')

const generateSwift = tokens => `// This file is generated by scripts/generate-platform-tokens.mjs.
import SwiftUI

public struct LumenColorPalette: Sendable {
${tokens.light.map(token => `    public let ${toCamelCase(token.name)}: Color`).join('\n')}

    public init(
${tokens.light
  .map(token => `        ${toCamelCase(token.name)}: Color,`)
  .join('\n')
  .replace(/,$/, '')}
    ) {
${tokens.light.map(token => `        self.${toCamelCase(token.name)} = ${toCamelCase(token.name)}`).join('\n')}
    }
}

public enum LumenColors {
    public static let light = LumenColorPalette(
${tokens.light
  .map(token => `        ${toCamelCase(token.name)}: Color(${swiftColorArguments(token.hex)}),`)
  .join('\n')
  .replace(/,$/, '')}
    )

    public static let dark = LumenColorPalette(
${tokens.dark
  .map(token => `        ${toCamelCase(token.name)}: Color(${swiftColorArguments(token.hex)}),`)
  .join('\n')
  .replace(/,$/, '')}
    )
}

public struct LumenChartColorPalette: Sendable {
${tokens.chartLight.map(token => `    public let ${toCamelCase(token.name)}: Color`).join('\n')}

    public init(
${tokens.chartLight
  .map(token => `        ${toCamelCase(token.name)}: Color,`)
  .join('\n')
  .replace(/,$/, '')}
    ) {
${tokens.chartLight.map(token => `        self.${toCamelCase(token.name)} = ${toCamelCase(token.name)}`).join('\n')}
    }
}

public enum LumenChartColors {
    public static let light = LumenChartColorPalette(
${tokens.chartLight
  .map(token => `        ${toCamelCase(token.name)}: Color(${swiftColorArguments(token.hex)}),`)
  .join('\n')
  .replace(/,$/, '')}
    )

    public static let dark = LumenChartColorPalette(
${tokens.chartDark
  .map(token => `        ${toCamelCase(token.name)}: Color(${swiftColorArguments(token.hex)}),`)
  .join('\n')
  .replace(/,$/, '')}
    )
}

public enum LumenChartMetrics {
${tokens.chartStrokeWidths.map(token => `    public static let ${toCamelCase(token.name)}StrokeWidth: CGFloat = ${token.value}`).join('\n')}
${tokens.chartOpacities.map(token => `    public static let ${toCamelCase(token.name)}Opacity: Double = ${token.value}`).join('\n')}
}

public enum LumenSpacing {
${tokens.spacing.map(token => `    public static let ${toNativeCamelCase(token.name)}: CGFloat = ${token.value}`).join('\n')}
}

public enum LumenRadius {
${tokens.radii.map(token => `    public static let ${toNativeCamelCase(token.name)}: CGFloat = ${token.value}`).join('\n')}
}

public enum LumenTypography {
${tokens.fontSizes.map(token => `    public static let ${toNativeCamelCase(token.name)}Size: CGFloat = ${token.value}`).join('\n')}
${tokens.fontWeights.map(token => `    public static let ${toCamelCase(token.name)}Weight: Font.Weight = .${token.name === 'semibold' ? 'semibold' : token.name}`).join('\n')}
${tokens.textStyles.map(token => `    public static let ${toCamelCase(token.name)}TextSize: CGFloat = ${token.fontSize}\n    public static let ${toCamelCase(token.name)}LineHeight: CGFloat = ${token.lineHeight}`).join('\n')}
}

public struct LumenCubicBezier: Equatable, Sendable {
    public let x1: Double
    public let y1: Double
    public let x2: Double
    public let y2: Double

    public init(x1: Double, y1: Double, x2: Double, y2: Double) {
        self.x1 = x1
        self.y1 = y1
        self.x2 = x2
        self.y2 = y2
    }
}

/// A unit-mass physical spring shared with the web, Compose and React Native adapters.
public struct LumenSpring: Equatable, Sendable {
    public let stiffness: Double
    public let dampingRatio: Double
    public let damping: Double

    public init(stiffness: Double, dampingRatio: Double) {
        self.stiffness = stiffness
        self.dampingRatio = dampingRatio
        self.damping = 2 * dampingRatio * stiffness.squareRoot()
    }

    public var animation: Animation {
        .interpolatingSpring(mass: 1, stiffness: stiffness, damping: damping)
    }
}

public enum LumenMotion {
${tokens.durations.map(token => `    public static let ${toCamelCase(token.name)}Duration: Double = ${(token.value / 1000).toFixed(2)}`).join('\n')}
${tokens.easings.map(token => `    public static let ${toCamelCase(token.name)}Easing = LumenCubicBezier(${swiftBezierArguments(token.value)})`).join('\n')}
${tokens.springs.map(token => `    public static let ${toCamelCase(token.name)}Spring = LumenSpring(stiffness: ${token.stiffness}, dampingRatio: ${token.dampingRatio})`).join('\n')}
}

public enum LumenElevation {
${tokens.elevation.map(token => `    public static let ${toCamelCase(token.name)}: CGFloat = ${token.value}`).join('\n')}
}

/// One shadow layer. SwiftUI draws a radius of half the CSS blur and has no spread.
public struct LumenShadowToken: Equatable, Sendable {
    public let color: Color
    public let opacity: Double
    public let x: CGFloat
    public let y: CGFloat
    public let blur: CGFloat
    public let spread: CGFloat

    public init(color: Color, opacity: Double, x: CGFloat, y: CGFloat, blur: CGFloat, spread: CGFloat) {
        self.color = color
        self.opacity = opacity
        self.x = x
        self.y = y
        self.blur = blur
        self.spread = spread
    }
}

public struct LumenShadowScale: Equatable, Sendable {
${tokens.shadowLight.map(token => `    public let ${toCamelCase(token.name)}: LumenShadowToken`).join('\n')}

    public init(
${tokens.shadowLight
  .map(token => `        ${toCamelCase(token.name)}: LumenShadowToken,`)
  .join('\n')
  .replace(/,$/, '')}
    ) {
${tokens.shadowLight.map(token => `        self.${toCamelCase(token.name)} = ${toCamelCase(token.name)}`).join('\n')}
    }
}

public enum LumenShadows {
    public static let light = LumenShadowScale(
${tokens.shadowLight
  .map(
    token =>
      `        ${toCamelCase(token.name)}: LumenShadowToken(color: Color(${swiftColorArguments(token.hex)}), opacity: ${token.opacity}, x: ${token.offsetX}, y: ${token.offsetY}, blur: ${token.blur}, spread: ${token.spread}),`
  )
  .join('\n')
  .replace(/,$/, '')}
    )

    public static let dark = LumenShadowScale(
${tokens.shadowDark
  .map(
    token =>
      `        ${toCamelCase(token.name)}: LumenShadowToken(color: Color(${swiftColorArguments(token.hex)}), opacity: ${token.opacity}, x: ${token.offsetX}, y: ${token.offsetY}, blur: ${token.blur}, spread: ${token.spread}),`
  )
  .join('\n')
  .replace(/,$/, '')}
    )
}

public enum LumenControlMetrics {
${tokens.control.heights.map(token => `    public static let ${toNativeCamelCase(token.name)}Height: CGFloat = ${token.value}`).join('\n')}
    public static let focusRingWidth: CGFloat = ${tokens.control.focusRingWidth}
    public static let focusHaloWidth: CGFloat = ${tokens.control.focusHaloWidth}
    public static let focusHaloOpacity: Double = ${tokens.control.focusHaloOpacity}
    public static let disabledOpacity: Double = ${tokens.control.disabledOpacity}
}

/// sRGB color-mix weights: the share of the first color in each derived surface.
public enum LumenColorMix {
    public static let cardBorder: Double = ${tokens.mix.cardBorder}
    public static let invalidBorder: Double = ${tokens.mix.invalidBorder}
${tokens.mix.toneSurface.map(token => `    public static let ${toCamelCase(token.name)}ToneSurface: Double = ${token.value}`).join('\n')}
${tokens.mix.toneBorder.map(token => `    public static let ${toCamelCase(token.name)}ToneBorder: Double = ${token.value}`).join('\n')}
}

public enum LumenGraphics {
${tokens.graphicFrameSizes.map(token => `    public static let ${toCamelCase(token.name)}FrameSize: CGFloat = ${token.value}`).join('\n')}
${tokens.graphicIllustrationSizes.map(token => `    public static let ${toCamelCase(token.name)}IllustrationSize: CGFloat = ${token.value}`).join('\n')}
${tokens.graphicStrokeWidths.map(token => `    public static let ${toCamelCase(token.name)}StrokeWidth: CGFloat = ${token.value}`).join('\n')}
${tokens.graphicOpacities.map(token => `    public static let ${toCamelCase(token.name)}Opacity: Double = ${token.value}`).join('\n')}
}
`

const generateSwiftWidget = tokens => `// This file is generated by scripts/generate-platform-tokens.mjs.
import SwiftUI

public struct LumenWidgetColorPalette: Sendable {
${tokens.light.map(token => `    public let ${toCamelCase(token.name)}: Color`).join('\n')}

    public init(
${tokens.light
  .map(token => `        ${toCamelCase(token.name)}: Color,`)
  .join('\n')
  .replace(/,$/, '')}
    ) {
${tokens.light.map(token => `        self.${toCamelCase(token.name)} = ${toCamelCase(token.name)}`).join('\n')}
    }
}

public enum LumenWidgetColors {
    public static let light = LumenWidgetColorPalette(
${tokens.light
  .map(token => `        ${toCamelCase(token.name)}: Color(${swiftColorArguments(token.hex)}),`)
  .join('\n')
  .replace(/,$/, '')}
    )

    public static let dark = LumenWidgetColorPalette(
${tokens.dark
  .map(token => `        ${toCamelCase(token.name)}: Color(${swiftColorArguments(token.hex)}),`)
  .join('\n')
  .replace(/,$/, '')}
    )
}

public enum LumenWidgetSpacing {
${tokens.spacing.map(token => `    public static let ${toNativeCamelCase(token.name)}: CGFloat = ${token.value}`).join('\n')}
}

public enum LumenWidgetRadius {
${tokens.radii.map(token => `    public static let ${toNativeCamelCase(token.name)}: CGFloat = ${token.value}`).join('\n')}
}
`

const kotlinColor = hex => `Color(0xFF${hex.slice(1)})`
const kotlinFloat = value => (Number.isInteger(value) ? `${value}f` : `${value}f`)

const generateKotlin = tokens => `// This file is generated by scripts/generate-platform-tokens.mjs.
package com.santi020k.lumen

import androidx.compose.animation.core.SpringSpec
import androidx.compose.animation.core.spring
import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Immutable
data class LumenColorPalette(
${tokens.light
  .map(token => `    val ${toCamelCase(token.name)}: Color,`)
  .join('\n')
  .replace(/,$/, '')}
)

object LumenColors {
    val Light = LumenColorPalette(
${tokens.light
  .map(token => `        ${toCamelCase(token.name)} = ${kotlinColor(token.hex)},`)
  .join('\n')
  .replace(/,$/, '')}
    )

    val Dark = LumenColorPalette(
${tokens.dark
  .map(token => `        ${toCamelCase(token.name)} = ${kotlinColor(token.hex)},`)
  .join('\n')
  .replace(/,$/, '')}
    )
}

@Immutable
data class LumenChartColorPalette(
${tokens.chartLight
  .map(token => `    val ${toCamelCase(token.name)}: Color,`)
  .join('\n')
  .replace(/,$/, '')}
)

object LumenChartColors {
    val Light = LumenChartColorPalette(
${tokens.chartLight
  .map(token => `        ${toCamelCase(token.name)} = ${kotlinColor(token.hex)},`)
  .join('\n')
  .replace(/,$/, '')}
    )

    val Dark = LumenChartColorPalette(
${tokens.chartDark
  .map(token => `        ${toCamelCase(token.name)} = ${kotlinColor(token.hex)},`)
  .join('\n')
  .replace(/,$/, '')}
    )
}

object LumenChartMetrics {
${tokens.chartStrokeWidths.map(token => `    val ${toPascalCase(token.name)}StrokeWidth = ${kotlinFloat(token.value)}.dp`).join('\n')}
${tokens.chartOpacities.map(token => `    const val ${toPascalCase(token.name)}Opacity = ${kotlinFloat(token.value)}`).join('\n')}
}

object LumenSpacing {
${tokens.spacing.map(token => `    val ${toNativePascalCase(token.name)} = ${kotlinFloat(token.value)}.dp`).join('\n')}
}

object LumenRadius {
${tokens.radii.map(token => `    val ${toNativePascalCase(token.name)} = ${kotlinFloat(token.value)}.dp`).join('\n')}
}

object LumenTypography {
${tokens.fontSizes.map(token => `    val ${toNativePascalCase(token.name)}Size = ${kotlinFloat(token.value)}.sp`).join('\n')}
${tokens.fontWeights.map(token => `    const val ${toPascalCase(token.name)}Weight = ${token.value}`).join('\n')}
${tokens.textStyles.map(token => `    val ${toPascalCase(token.name)}TextSize = ${kotlinFloat(token.fontSize)}.sp\n    const val ${toPascalCase(token.name)}LineHeight = ${kotlinFloat(token.lineHeight)}`).join('\n')}
}

@Immutable
data class LumenCubicBezier(
    val x1: Float,
    val y1: Float,
    val x2: Float,
    val y2: Float
)

/** A unit-mass physical spring shared with the web, SwiftUI and React Native adapters. */
@Immutable
data class LumenSpring(
    val dampingRatio: Float,
    val stiffness: Float
) {
    fun <T> spec(visibilityThreshold: T? = null): SpringSpec<T> =
        spring(dampingRatio = dampingRatio, stiffness = stiffness, visibilityThreshold = visibilityThreshold)
}

object LumenMotion {
${tokens.durations.map(token => `    const val ${toPascalCase(token.name)}DurationMillis = ${token.value}`).join('\n')}
${tokens.easings.map(token => `    val ${toPascalCase(token.name)}Easing = LumenCubicBezier(${token.value.map(kotlinFloat).join(', ')})`).join('\n')}
${tokens.springs.map(token => `    val ${toPascalCase(token.name)}Spring = LumenSpring(${kotlinFloat(token.dampingRatio)}, ${kotlinFloat(token.stiffness)})`).join('\n')}
}

object LumenElevation {
${tokens.elevation.map(token => `    val ${toPascalCase(token.name)} = ${kotlinFloat(token.value)}.dp`).join('\n')}
}

/** One shadow layer: draw [color] at [opacity]; [blur] and [spread] follow CSS box-shadow. */
@Immutable
data class LumenShadowToken(
    val color: Color,
    val opacity: Float,
    val offsetX: Dp,
    val offsetY: Dp,
    val blur: Dp,
    val spread: Dp
)

@Immutable
data class LumenShadowScale(
${tokens.shadowLight
  .map(token => `    val ${toCamelCase(token.name)}: LumenShadowToken,`)
  .join('\n')
  .replace(/,$/, '')}
)

object LumenShadows {
    val Light = LumenShadowScale(
${tokens.shadowLight
  .map(
    token =>
      `        ${toCamelCase(token.name)} = LumenShadowToken(${kotlinColor(token.hex)}, ${kotlinFloat(token.opacity)}, ${kotlinFloat(token.offsetX)}.dp, ${kotlinFloat(token.offsetY)}.dp, ${kotlinFloat(token.blur)}.dp, ${kotlinFloat(token.spread)}.dp),`
  )
  .join('\n')
  .replace(/,$/, '')}
    )

    val Dark = LumenShadowScale(
${tokens.shadowDark
  .map(
    token =>
      `        ${toCamelCase(token.name)} = LumenShadowToken(${kotlinColor(token.hex)}, ${kotlinFloat(token.opacity)}, ${kotlinFloat(token.offsetX)}.dp, ${kotlinFloat(token.offsetY)}.dp, ${kotlinFloat(token.blur)}.dp, ${kotlinFloat(token.spread)}.dp),`
  )
  .join('\n')
  .replace(/,$/, '')}
    )
}

object LumenControlMetrics {
${tokens.control.heights.map(token => `    val ${toNativePascalCase(token.name)}Height = ${kotlinFloat(token.value)}.dp`).join('\n')}
    val FocusRingWidth = ${kotlinFloat(tokens.control.focusRingWidth)}.dp
    val FocusHaloWidth = ${kotlinFloat(tokens.control.focusHaloWidth)}.dp
    const val FocusHaloOpacity = ${kotlinFloat(tokens.control.focusHaloOpacity)}
    const val DisabledOpacity = ${kotlinFloat(tokens.control.disabledOpacity)}
}

/** sRGB color-mix weights: the share of the first color in each derived surface. */
object LumenColorMix {
    const val CardBorder = ${kotlinFloat(tokens.mix.cardBorder)}
    const val InvalidBorder = ${kotlinFloat(tokens.mix.invalidBorder)}
${tokens.mix.toneSurface.map(token => `    const val ${toPascalCase(token.name)}ToneSurface = ${kotlinFloat(token.value)}`).join('\n')}
${tokens.mix.toneBorder.map(token => `    const val ${toPascalCase(token.name)}ToneBorder = ${kotlinFloat(token.value)}`).join('\n')}
}

object LumenGraphics {
${tokens.graphicFrameSizes.map(token => `    val ${toPascalCase(token.name)}FrameSize = ${kotlinFloat(token.value)}.dp`).join('\n')}
${tokens.graphicIllustrationSizes.map(token => `    val ${toPascalCase(token.name)}IllustrationSize = ${kotlinFloat(token.value)}.dp`).join('\n')}
${tokens.graphicStrokeWidths.map(token => `    val ${toPascalCase(token.name)}StrokeWidth = ${kotlinFloat(token.value)}.dp`).join('\n')}
${tokens.graphicOpacities.map(token => `    const val ${toPascalCase(token.name)}Opacity = ${kotlinFloat(token.value)}`).join('\n')}
}
`

const arkTsInterface = (name, entries, property, type) => `export interface ${name} {
${entries.map(entry => `  readonly ${property(entry)}: ${type}`).join('\n')}
}`

const arkTsObject = (entries, property, value, indentation = '  ') =>
  entries.map(entry => `${indentation}${property(entry)}: ${value(entry)}`).join(',\n')

const arkTsGroup = (
  name,
  entries,
  property,
  value,
  type = 'number'
) => `${arkTsInterface(`${name}Tokens`, entries, property, type)}

export const ${name}: ${name}Tokens = {
${arkTsObject(entries, property, value)}
}`

const arkTsColorName = token => toCamelCase(token.name)
const arkTsColorValue = token => JSON.stringify(token.hex)
const arkTsShadow = token =>
  `{ color: ${JSON.stringify(token.hex)}, opacity: ${token.opacity}, offsetX: ${token.offsetX}, offsetY: ${token.offsetY}, blur: ${token.blur}, spread: ${token.spread} }`
const arkTsBezier = values => `{ x1: ${values[0]}, y1: ${values[1]}, x2: ${values[2]}, y2: ${values[3]} }`

// ArkTS forbids indexed property access and untyped object literals, so every group is an
// explicitly typed object whose keys are valid identifiers. Lengths are vp and font sizes are fp.
const generateArkTs = tokens => {
  const metricGroups = [
    ...tokens.chartStrokeWidths.map(token => ({ name: `${toCamelCase(token.name)}StrokeWidth`, value: token.value })),
    ...tokens.chartOpacities.map(token => ({ name: `${toCamelCase(token.name)}Opacity`, value: token.value }))
  ]

  const typography = [
    ...tokens.fontSizes.map(token => ({ name: `${toNativeCamelCase(token.name)}Size`, value: token.value })),
    ...tokens.fontWeights.map(token => ({ name: `${toCamelCase(token.name)}Weight`, value: token.value })),
    ...tokens.textStyles.flatMap(token => [
      { name: `${toCamelCase(token.name)}TextSize`, value: token.fontSize },
      { name: `${toCamelCase(token.name)}LineHeight`, value: token.lineHeight }
    ])
  ]

  const graphics = [
    ...tokens.graphicFrameSizes.map(token => ({ name: `${toCamelCase(token.name)}FrameSize`, value: token.value })),
    ...tokens.graphicIllustrationSizes.map(token => ({
      name: `${toCamelCase(token.name)}IllustrationSize`,
      value: token.value
    })),
    ...tokens.graphicStrokeWidths.map(token => ({ name: `${toCamelCase(token.name)}StrokeWidth`, value: token.value })),
    ...tokens.graphicOpacities.map(token => ({ name: `${toCamelCase(token.name)}Opacity`, value: token.value }))
  ]

  const controlMetrics = [
    ...tokens.control.heights.map(token => ({ name: `${toNativeCamelCase(token.name)}Height`, value: token.value })),
    { name: 'focusRingWidth', value: tokens.control.focusRingWidth },
    { name: 'focusHaloWidth', value: tokens.control.focusHaloWidth },
    { name: 'focusHaloOpacity', value: tokens.control.focusHaloOpacity },
    { name: 'disabledOpacity', value: tokens.control.disabledOpacity }
  ]

  const colorMix = [
    { name: 'cardBorder', value: tokens.mix.cardBorder },
    { name: 'invalidBorder', value: tokens.mix.invalidBorder },
    ...tokens.mix.toneSurface.map(token => ({ name: `${toCamelCase(token.name)}ToneSurface`, value: token.value })),
    ...tokens.mix.toneBorder.map(token => ({ name: `${toCamelCase(token.name)}ToneBorder`, value: token.value }))
  ]

  const named = entry => entry.name
  const numeric = entry => String(entry.value)
  const nativeName = token => toNativeCamelCase(token.name)

  return `/* This file is generated by scripts/generate-platform-tokens.mjs. */

${arkTsInterface('LumenColorPalette', tokens.light, arkTsColorName, 'string')}

export interface LumenColorSchemes {
  readonly light: LumenColorPalette
  readonly dark: LumenColorPalette
}

export const LumenColors: LumenColorSchemes = {
  light: {
${arkTsObject(tokens.light, arkTsColorName, arkTsColorValue, '    ')}
  },
  dark: {
${arkTsObject(tokens.dark, arkTsColorName, arkTsColorValue, '    ')}
  }
}

${arkTsInterface('LumenChartColorPalette', tokens.chartLight, arkTsColorName, 'string')}

export interface LumenChartColorSchemes {
  readonly light: LumenChartColorPalette
  readonly dark: LumenChartColorPalette
}

export const LumenChartColors: LumenChartColorSchemes = {
  light: {
${arkTsObject(tokens.chartLight, arkTsColorName, arkTsColorValue, '    ')}
  },
  dark: {
${arkTsObject(tokens.chartDark, arkTsColorName, arkTsColorValue, '    ')}
  }
}

${arkTsGroup('LumenChartMetrics', metricGroups, named, numeric)}

${arkTsGroup('LumenSpacing', tokens.spacing, nativeName, numeric)}

${arkTsGroup('LumenRadius', tokens.radii, nativeName, numeric)}

${arkTsGroup('LumenTypography', typography, named, numeric)}

export interface LumenCubicBezier {
  readonly x1: number
  readonly y1: number
  readonly x2: number
  readonly y2: number
}

export interface LumenSpring {
  readonly stiffness: number
  readonly dampingRatio: number
  readonly damping: number
}

export interface LumenMotionTokens {
${tokens.durations.map(token => `  readonly ${toCamelCase(token.name)}DurationMillis: number`).join('\n')}
${tokens.easings.map(token => `  readonly ${toCamelCase(token.name)}Easing: LumenCubicBezier`).join('\n')}
${tokens.springs.map(token => `  readonly ${toCamelCase(token.name)}Spring: LumenSpring`).join('\n')}
}

export const LumenMotion: LumenMotionTokens = {
${[
  ...tokens.durations.map(token => `  ${toCamelCase(token.name)}DurationMillis: ${token.value}`),
  ...tokens.easings.map(token => `  ${toCamelCase(token.name)}Easing: ${arkTsBezier(token.value)}`),
  ...tokens.springs.map(
    token =>
      `  ${toCamelCase(token.name)}Spring: { stiffness: ${token.stiffness}, dampingRatio: ${token.dampingRatio}, damping: ${token.damping} }`
  )
].join(',\n')}
}

${arkTsGroup('LumenElevation', tokens.elevation, arkTsColorName, numeric)}

export interface LumenShadowToken {
  readonly color: string
  readonly opacity: number
  readonly offsetX: number
  readonly offsetY: number
  readonly blur: number
  readonly spread: number
}

${arkTsInterface('LumenShadowScale', tokens.shadowLight, arkTsColorName, 'LumenShadowToken')}

export interface LumenShadowSchemes {
  readonly light: LumenShadowScale
  readonly dark: LumenShadowScale
}

export const LumenShadows: LumenShadowSchemes = {
  light: {
${arkTsObject(tokens.shadowLight, arkTsColorName, arkTsShadow, '    ')}
  },
  dark: {
${arkTsObject(tokens.shadowDark, arkTsColorName, arkTsShadow, '    ')}
  }
}

${arkTsGroup('LumenControlMetrics', controlMetrics, named, numeric)}

${arkTsGroup('LumenColorMix', colorMix, named, numeric)}

${arkTsGroup('LumenGraphics', graphics, named, numeric)}
`
}

const assertStylesMatch = async tokens => {
  const styles = await readFile(join(repoRoot, 'packages/lumen/styles.css'), 'utf8')

  const blocks = [
    ['light', '[data-theme="lumen-light"] {', tokens.light],
    ['dark', '[data-theme="lumen-dark"] {', tokens.dark]
  ]

  for (const [scheme, marker, colors] of blocks) {
    const markerIndex = styles.indexOf(marker)

    if (markerIndex === -1) throw new Error(`Missing ${scheme} theme block in packages/lumen/styles.css.`)

    const blockEnd = styles.indexOf('\n}', markerIndex)

    if (blockEnd === -1) throw new Error(`Unterminated ${scheme} theme block in packages/lumen/styles.css.`)

    const block = styles.slice(markerIndex, blockEnd)

    for (const color of colors) {
      if (!block.includes(`--${color.name}: ${color.css};`)) {
        throw new Error(`CSS token --${color.name} does not match the canonical ${scheme} value.`)
      }
    }

    const chartColors = scheme === 'light' ? tokens.chartLight : tokens.chartDark

    for (const color of chartColors) {
      if (!block.includes(`--chart-${color.name}: ${color.css};`)) {
        throw new Error(`CSS token --chart-${color.name} does not match the canonical ${scheme} value.`)
      }
    }
  }
}

const writeGeneratedFile = async (path, content) => {
  const output = formatGenerated(path, content.endsWith('\n') ? content : `${content}\n`)

  if (checkOnly) {
    const current = await readFile(path, 'utf8').catch(() => '')

    if (current !== output) throw new Error(`${path.slice(repoRoot.length + 1)} is stale.`)

    return
  }

  await mkdir(dirname(path), { recursive: true })

  const temporaryPath = `${path}.${process.pid}.tmp`

  try {
    await writeFile(temporaryPath, output, 'utf8')

    await rename(temporaryPath, path)
  } finally {
    await rm(temporaryPath, { force: true })
  }
}

const replaceMarkedBlock = (styles, startMarker, endMarker, content) => {
  const start = styles.indexOf(startMarker)
  const end = styles.indexOf(endMarker, start)

  if (start < 0 || end < start) throw new Error(`Missing ${startMarker.trim()} block in shared CSS.`)

  return styles.slice(0, start) + content + styles.slice(end + endMarker.length)
}

const main = async () => {
  const tokens = await readSource()

  assertShadowNames(tokens)
  const canonicalSource = await readFile(sourcePath, 'utf8')
  const presetSource = JSON.parse(canonicalSource)
  const presets = readThemePresets(presetSource)
  const spacingCss = generateSpacingCss(parseSpacingTokens(canonicalSource))
  const stylesPath = join(repoRoot, 'packages/lumen/styles.css')
  const styles = await readFile(stylesPath, 'utf8')
  const start = styles.indexOf('  /* BEGIN:generated-spacing */')
  const endMarker = '  /* END:generated-spacing */'
  const end = styles.indexOf(endMarker, start)

  if (start < 0 || end < start) throw new Error('Missing generated spacing block in shared CSS.')

  const spacedStyles = replaceMarkedBlock(
    replaceMarkedBlock(
      styles.slice(0, start) + spacingCss + styles.slice(end + endMarker.length),
      '/* BEGIN:generated-springs */',
      '/* END:generated-springs */',
      generateSpringCss(tokens)
    ),
    '/* BEGIN:generated-color-aliases */',
    '/* END:generated-color-aliases */',
    generateColorAliasCss(tokens)
  )
  const typedStyles = replaceMarkedBlock(
    spacedStyles,
    '/* BEGIN:generated-type-scale */',
    '/* END:generated-type-scale */',
    generateTypeScaleCss(tokens.textStyles)
  )
  const presetStart = typedStyles.indexOf('/* BEGIN:generated-theme-presets */')
  const presetEndMarker = '/* END:generated-theme-presets */'
  const presetEnd = typedStyles.indexOf(presetEndMarker, presetStart)
  const presetCss = generatePresetCss(presetSource, presets)

  const presetStyles =
    presetStart < 0
      ? `${typedStyles.trimEnd()}\n\n${presetCss}\n`
      : typedStyles.slice(0, presetStart) + presetCss + typedStyles.slice(presetEnd + presetEndMarker.length)

  const outputs = [
    ...(await namedThemeOutputs(presetSource, repoRoot)),
    ['packages/core/src/theme-presets.generated.ts', generatePresetTypeScript(presets)],
    ['packages/react-native/src/theme-presets.generated.ts', generatePresetTypeScript(presets, { native: true })],
    ['packages/swift/Sources/LumenUI/ThemePresets.generated.swift', generatePresetSwift(presetSource, presets)],
    [
      'packages/compose/src/main/kotlin/com/santi020k/lumen/ThemePresets.generated.kt',
      generatePresetKotlin(presetSource, presets)
    ],
    ['packages/lumen/styles.css', await syncSanti020kSiteColors(presetStyles)],
    ['packages/tokens/lumen.tokens.json', canonicalSource],
    ['packages/core/src/foundations.generated.ts', generateTypeScript(tokens)],
    ['packages/react-native/src/tokens.generated.ts', generateTypeScript(tokens)],
    ['packages/swift/Sources/LumenUI/Tokens.generated.swift', generateSwift(tokens)],
    ['packages/swift-widget/Sources/LumenWidgetUI/Tokens.generated.swift', generateSwiftWidget(tokens)],
    ['packages/compose/src/main/kotlin/com/santi020k/lumen/Tokens.generated.kt', generateKotlin(tokens)],
    ['packages/arkui/src/main/ets/tokens/Tokens.generated.ts', generateArkTs(tokens)]
  ]

  await Promise.all(outputs.map(([path, content]) => writeGeneratedFile(join(repoRoot, path), content)))

  await assertStylesMatch(tokens)

  process.stdout.write(`lumen-platform-tokens: ${checkOnly ? 'verified' : 'generated'} ${outputs.length} outputs\n`)
}

await main()
