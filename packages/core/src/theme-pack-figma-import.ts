import { hslTokenToFigmaColor, type LumenFigmaColorValue } from './figma.js'
import { type LumenThemeTokenName, lumenColorTokenNames, lumenTokenNames } from './theme.js'
import {
  gradientAngleVariable,
  gradientStopVariables,
  type LumenThemePack,
  parseLumenThemePack,
  themePackDimensionToPixels
} from './theme-pack.js'

export interface LumenThemePackFigmaImportOptions {
  name?: string
  /** Supply when the design-tool collection omits the exported conversion basis. */
  rootFontSize?: number
}

const gradientNames = [...gradientStopVariables, gradientAngleVariable] as const
type VariableToken = LumenThemeTokenName | (typeof gradientNames)[number]

type ImportedVariable = {
  token: VariableToken
  cssValue: string
} & (
  | { type: 'COLOR'; value: LumenFigmaColorValue }
  | { type: 'FLOAT'; value: number }
  | { type: 'STRING'; value: string }
)

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const array = (value: unknown): value is unknown[] => Array.isArray(value)
const colors = new Set<string>([...lumenColorTokenNames, ...gradientStopVariables])

const variableTokens = new Map<string, VariableToken>(
  lumenTokenNames.map(token => [`${colors.has(token) ? 'color' : 'appearance'}/${token.replaceAll('-', '/')}`, token])
)

for (const name of gradientNames) variableTokens.set(name, name)

const channel = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1

const parseColor = (value: unknown): LumenFigmaColorValue => {
  if (!record(value) || !channel(value.r) || !channel(value.g) || !channel(value.b) || !channel(value.a))
    throw new TypeError('Figma COLOR values require finite RGBA channels between zero and one.')

  return { r: value.r, g: value.g, b: value.b, a: value.a }
}

const parseAppearance = (token: VariableToken, cssValue: string, type: unknown, value: unknown): ImportedVariable => {
  if (type === 'STRING' && typeof value === 'string' && value.length <= 2048) return { token, cssValue, type, value }

  if (type === 'FLOAT' && typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1_000_000)
    return { token, cssValue, type, value }

  throw new TypeError('Appearance variables require bounded FLOAT or STRING values.')
}

const parseVariable = (input: unknown): ImportedVariable => {
  if (
    !record(input) ||
    typeof input.name !== 'string' ||
    typeof input.cssValue !== 'string' ||
    input.cssValue.length > 2053
  )
    throw new TypeError('Expected a named Figma variable with its original cssValue.')

  const token = variableTokens.get(input.name)

  if (!token) throw new TypeError('Unknown Lumen Figma variable name.')

  const { cssValue, type, value } = input

  if (token === gradientAngleVariable) {
    if (
      type !== 'FLOAT' ||
      typeof value !== 'number' ||
      cssValue.length > 64 ||
      !/^\d+(?:\.\d+)?(?:e-\d+)?deg$/u.test(cssValue)
    )
      throw new TypeError('Brand gradient angles require FLOAT values and degrees in cssValue.')

    return { token, cssValue, type, value }
  }

  if (colors.has(token)) {
    if (type !== 'COLOR' || !cssValue.startsWith('hsl(') || !cssValue.endsWith(')'))
      throw new TypeError('Semantic color variables require COLOR values and HSL cssValue metadata.')

    return { token, cssValue: cssValue.slice(4, -1), type, value: parseColor(value) }
  }

  return parseAppearance(token, cssValue, type, value)
}

interface ImportedMode {
  name: 'Light' | 'Dark'
  variables: Map<VariableToken, ImportedVariable>
}

const parseMode = (input: unknown): ImportedMode => {
  if (
    !record(input) ||
    (input.name !== 'Light' && input.name !== 'Dark') ||
    !array(input.variables) ||
    input.variables.length > variableTokens.size
  )
    throw new TypeError('Expected bounded Light and Dark Figma variable modes.')

  const variables = new Map<VariableToken, ImportedVariable>()

  for (const entry of input.variables) {
    const variable = parseVariable(entry)

    if (variables.has(variable.token)) throw new TypeError('Duplicate Lumen Figma variable.')

    variables.set(variable.token, variable)
  }

  return { name: input.name, variables }
}

const decimalString = (value: number): string => {
  const [baseDigits = '', exponent] = String(value).split('e')

  if (exponent === undefined) return baseDigits

  const [integer = '', fraction = ''] = baseDigits.split('.')
  const digits = integer + fraction
  const point = integer.length + Number(exponent)

  if (point <= 0) return `0.${'0'.repeat(-point)}${digits}`

  if (point >= digits.length) return digits + '0'.repeat(point - digits.length)

  return `${digits.slice(0, point)}.${digits.slice(point)}`
}

// Preserve design-tool float precision; the manual hex picker intentionally rounds more coarsely.
const colorChannels = ({ r, g, b, a }: LumenFigmaColorValue): string => {
  const high = Math.max(r, g, b)
  const low = Math.min(r, g, b)
  const delta = high - low
  const lightness = (high + low) / 2
  const saturation = delta === 0 ? 0 : delta / (lightness <= 0.5 ? high + low : 2 - high - low)
  let hue = 0

  if (delta !== 0) {
    if (high === r) hue = ((g - b) / delta) % 6
    else if (high === g) hue = (b - r) / delta + 2
    else hue = (r - g) / delta + 4
  }

  const rounded = (value: number): string => decimalString(Number(value.toFixed(8)))

  return `${rounded((hue * 60 + 360) % 360)} ${rounded(saturation * 100)}% ${rounded(lightness * 100)}%${a === 1 ? '' : ` / ${decimalString(a)}`}`
}

const editedCss = (variable: ImportedVariable, rootFontSize: number): string => {
  if (variable.type === 'STRING') return variable.value

  if (variable.type === 'FLOAT') {
    return themePackDimensionToPixels(variable.cssValue, rootFontSize) === variable.value
      ? variable.cssValue
      : `${decimalString(variable.value)}px`
  }

  const previous = hslTokenToFigmaColor(variable.cssValue)
  const same = (['r', 'g', 'b', 'a'] as const).every(key => previous[key] === variable.value[key])

  return same ? variable.cssValue : colorChannels(variable.value)
}

const parseModePair = (input: unknown) => {
  if (!array(input) || input.length !== 2)
    throw new TypeError('A paired Figma collection requires exactly Light and Dark modes.')

  const modes = input.map(parseMode)
  const light = modes.find(mode => mode.name === 'Light')
  const dark = modes.find(mode => mode.name === 'Dark')

  if (!light || !dark) throw new TypeError('A paired Figma collection requires exactly Light and Dark modes.')

  return { light, dark }
}

/** Read the retained CSS first, then the edited values. Both passes go through pack validation. */
const readMode = ({ variables }: ImportedMode, rootFontSize?: number) => {
  const tokens: Record<string, string> = {}
  const stops = new Map<string, string>()
  let angle: number | undefined

  for (const [token, variable] of variables) {
    if (token === gradientAngleVariable && variable.type === 'FLOAT') {
      angle = rootFontSize === undefined ? Number(variable.cssValue.slice(0, -3)) : variable.value
      continue
    }

    const value = rootFontSize === undefined ? variable.cssValue : editedCss(variable, rootFontSize)

    if (gradientStopVariables.some(name => name === token)) stops.set(token, value)
    else tokens[token] = value
  }

  const gradient =
    angle === undefined && stops.size === 0
      ? undefined
      : { angle, stops: gradientStopVariables.map(name => stops.get(name)) }

  return { tokens, gradient }
}

const readModes = (lightMode: ImportedMode, darkMode: ImportedMode, rootFontSize?: number) => {
  const light = readMode(lightMode, rootFontSize)
  const dark = readMode(darkMode, rootFontSize)

  return {
    modes: { light: light.tokens, dark: dark.tokens },
    ...(light.gradient || dark.gradient ? { brandGradient: { light: light.gradient, dark: dark.gradient } } : {})
  }
}

/** Import the paired collection format; edited design values take precedence over retained CSS metadata. */
export const importLumenThemePackFigma = (
  input: unknown,
  options: LumenThemePackFigmaImportOptions = {}
): LumenThemePack => {
  if (!record(input)) throw new TypeError('Expected a Lumen Figma collection.')

  const { light, dark } = parseModePair(input.modes)

  const original = parseLumenThemePack({
    schemaVersion: 1,
    name: options.name ?? input.collectionName,
    rootFontSize: options.rootFontSize ?? input.rootFontSize,
    ...readModes(light, dark)
  })

  for (const [token, variable] of light.variables) {
    if (dark.variables.get(token)?.type !== variable.type)
      throw new TypeError('Both Figma modes need matching variable types.')
  }

  return parseLumenThemePack({
    ...original,
    ...readModes(light, dark, original.rootFontSize)
  })
}
