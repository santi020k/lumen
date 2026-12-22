import { isIdentifierChar, isLetter, isWhitespace } from './validation-scan.js'

/** Class-token and color checks that keep generated styling on Lumen tokens. */

const paletteColors = new Set([
  'amber',
  'blue',
  'cyan',
  'emerald',
  'fuchsia',
  'gray',
  'green',
  'indigo',
  'lime',
  'neutral',
  'orange',
  'pink',
  'purple',
  'red',
  'rose',
  'sky',
  'slate',
  'stone',
  'teal',
  'violet',
  'yellow',
  'zinc'
])

const colorUtilityPrefixes = new Set([
  'accent',
  'bg',
  'border',
  'caret',
  'decoration',
  'divide',
  'fill',
  'from',
  'outline',
  'placeholder',
  'ring',
  'shadow',
  'stroke',
  'text',
  'to',
  'via'
])

const colorFunctions = ['color(', 'hsl(', 'hsla(', 'hwb(', 'lab(', 'lch(', 'oklab(', 'oklch(', 'rgb(', 'rgba(']
const classSeparatorPattern = /^[\s"'`{},]$/u
const hexPattern = /^[\da-f]$/iu
const shadePattern = /^\d+$/u
const hexLengths = new Set([3, 4, 6, 8])

export interface RawColor {
  offset: number
  value: string
}

/** Split class text, including class-helper expressions, into candidate class tokens. */
export const classTokens = (text: string): string[] => {
  const tokens: string[] = []
  let start = 0

  for (let index = 0; index <= text.length; index++) {
    if (index < text.length && !classSeparatorPattern.test(text.charAt(index))) continue

    if (index > start) tokens.push(text.slice(start, index))

    start = index + 1
  }

  return tokens
}

const utilityBase = (token: string): string => {
  const base = token.slice(token.lastIndexOf(':') + 1)
  let start = 0

  while (base.charAt(start) === '!' || base.charAt(start) === '-') start++

  return base.slice(start)
}

const utilityColor = (token: string): string | null => {
  const base = utilityBase(token)
  const dash = base.indexOf('-')

  if (dash === -1 || !colorUtilityPrefixes.has(base.slice(0, dash))) return null

  const rest = base.slice(dash + 1)
  const slash = rest.indexOf('/')

  return slash === -1 ? rest : rest.slice(0, slash)
}

const isPaletteColor = (color: string): boolean => {
  if (color === 'white' || color === 'black') return true

  const shadeDash = color.lastIndexOf('-')

  return (
    shadeDash !== -1 && paletteColors.has(color.slice(0, shadeDash)) && shadePattern.test(color.slice(shadeDash + 1))
  )
}

/** Tailwind palette utilities such as `text-gray-500` or `bg-white/50`. */
export const isPaletteUtility = (token: string): boolean => {
  const color = utilityColor(token)

  return color !== null && isPaletteColor(color)
}

const readHexColor = (text: string, start: number): ColorMatch => {
  let end = start + 1

  while (end < text.length && end - start <= 9 && hexPattern.test(text.charAt(end))) end++

  const terminated = !isIdentifierChar(text[end]) && text[end] !== '-'

  return { end, value: terminated && hexLengths.has(end - start - 1) ? text.slice(start, end) : null }
}

interface ColorMatch {
  end: number
  value: string | null
}

const readColorFunction = (text: string, lower: string, start: number): ColorMatch | null => {
  const name = colorFunctions.find(candidate => lower.startsWith(candidate, start))

  if (!name) return null

  let cursor = start + name.length

  while (isWhitespace(text[cursor])) cursor++

  return { end: start + name.length, value: lower.startsWith('var(', cursor) ? null : name.slice(0, -1) }
}

const isWordStart = (text: string, index: number): boolean =>
  !isIdentifierChar(text[index - 1]) && text[index - 1] !== '-'

const readColorAt = (text: string, lower: string, index: number): ColorMatch | null => {
  const char = text[index]

  if (char === '#' && !isIdentifierChar(text[index - 1])) return readHexColor(text, index)

  if (isLetter(char) && isWordStart(text, index)) return readColorFunction(text, lower, index)

  return null
}

/** Raw hex and color-function values that bypass Lumen tokens. Linear in the text length. */
export const rawColors = (text: string): RawColor[] => {
  const found: RawColor[] = []
  const lower = text.toLowerCase()
  let index = 0

  while (index < text.length) {
    const color = readColorAt(text, lower, index)

    if (color?.value) found.push({ offset: index, value: color.value })

    index = color ? Math.max(color.end, index + 1) : index + 1
  }

  return found
}

// --- Literal font sizes and spacing ---------------------------------------------------------------
// Lumen 7 sets type from the --ui-text-* scale and spacing from the --ui-space-* scale. These scans
// find the literal lengths that bypass them, in the same places rawColors looks.

/** Which scale a literal length bypasses. */
export type LengthKind = 'font-size' | 'spacing'

export interface RawLength {
  kind: LengthKind
  /** Where the property name starts in the scanned text. */
  offset: number
  property: string
  value: string
}

interface LengthToken {
  number: number
  unit: string
}

interface DeclarationValue {
  end: number
  quoted: boolean
  text: string
}

const digitPattern = /^\d$/u
const fontSizeUnits = new Set(['em', 'pt', 'px', 'rem'])
const spacingUnits = new Set(['px', 'rem'])
const spacingProperties = new Set(['column-gap', 'gap', 'grid-column-gap', 'grid-gap', 'grid-row-gap', 'row-gap'])
const spacingPropertyPrefixes = ['inset', 'margin', 'padding']
// Tailwind spacing utilities whose arbitrary values, such as p-[13px], set literal spacing.
const spacingUtilities = new Set([
  'gap',
  'gap-x',
  'gap-y',
  'inset',
  'inset-x',
  'inset-y',
  'm',
  'mb',
  'me',
  'ml',
  'mr',
  'ms',
  'mt',
  'mx',
  'my',
  'p',
  'pb',
  'pe',
  'pl',
  'pr',
  'ps',
  'pt',
  'px',
  'py',
  'space-x',
  'space-y'
])
// A value that reads a custom property or environment value, or interpolates, is left alone.
const dynamicValueMarkers = ['${', 'env(', 'var(']
const cssValueTerminators = new Set(['\n', '"', "'", ';', '{', '}'])
const objectValueTerminators = new Set(['\n', ',', ';', '{', '}'])

const isDigit = (char: string | undefined): boolean => digitPattern.test(char ?? '')

const isPropertyChar = (char: string | undefined): boolean => isLetter(char) || isDigit(char) || char === '-'

/** A property name starts a word: `--custom` properties, `.class` and `#id` selectors don't. */
const isPropertyStart = (text: string, index: number): boolean => {
  const previous = text[index - 1]

  return !isIdentifierChar(previous) && previous !== '-' && previous !== '.' && previous !== '#' && previous !== ':'
}

/** A style object's camelCase property in CSS form, such as `row-gap` for `rowGap`; CSS names are lowercased. */
const kebabProperty = (property: string): string => {
  const first = property.charAt(0)

  if (property.includes('-') || first !== first.toLowerCase()) return property.toLowerCase()

  let kebab = ''

  for (const char of property) kebab += char === char.toLowerCase() ? char : `-${char.toLowerCase()}`

  return kebab
}

/** Whether a CSS or camelCase style property sets a font size or spacing, such as `margin-top` or `rowGap`. */
const lengthPropertyKind = (property: string): LengthKind | null => {
  const normalized = kebabProperty(property)

  if (normalized === 'font-size') return 'font-size'

  return spacingProperties.has(normalized) || spacingPropertyPrefixes.some(prefix => normalized.startsWith(prefix))
    ? 'spacing'
    : null
}

/** The `:` after a property name, past a closing key quote and whitespace; -1 when none follows. */
const declarationColon = (text: string, nameEnd: number): number => {
  let cursor = text[nameEnd] === '"' || text[nameEnd] === "'" ? nameEnd + 1 : nameEnd

  while (isWhitespace(text[cursor])) cursor++

  return text[cursor] === ':' ? cursor : -1
}

/** A declaration value: a JavaScript string literal in a style object, otherwise text up to its end. */
const readDeclarationValue = (text: string, start: number, objectSyntax: boolean): DeclarationValue => {
  let cursor = start

  while (isWhitespace(text[cursor])) cursor++

  const quote = text.charAt(cursor)

  if (objectSyntax && (quote === '"' || quote === "'" || quote === '`')) {
    const close = text.indexOf(quote, cursor + 1)
    const end = close === -1 ? text.length : close

    return { end: Math.min(text.length, end + 1), quoted: true, text: text.slice(cursor + 1, end) }
  }

  const terminators = objectSyntax ? objectValueTerminators : cssValueTerminators
  let end = cursor

  while (end < text.length && !terminators.has(text.charAt(end))) end++

  return { end, quoted: false, text: text.slice(cursor, end) }
}

/** The numbers with units in a value, such as `8px` and `1.5rem` in `8px 1.5rem`. One linear pass. */
const lengthTokens = (value: string): LengthToken[] => {
  const tokens: LengthToken[] = []
  let index = 0

  while (index < value.length) {
    const char = value[index]
    const previous = value[index - 1]
    const startsNumber = isDigit(char) || (char === '.' && isDigit(value[index + 1]))

    if (!startsNumber || isIdentifierChar(previous) || previous === '.') {
      index++

      continue
    }

    let end = index

    while (isDigit(value[end]) || value[end] === '.') end++

    const number = Number.parseFloat(value.slice(index, end))
    const unitStart = end

    while (isLetter(value[end]) || value[end] === '%') end++

    tokens.push({ number, unit: value.slice(unitStart, end).toLowerCase() })

    index = end
  }

  return tokens
}

/** A plain number such as `14`, `-8` or `0.5`, which a React style object reads as pixels. */
const isNumberLiteral = (text: string): boolean => {
  const digits = text.startsWith('-') ? text.slice(1) : text
  let dots = 0

  for (const char of digits) {
    if (char === '.') dots++
    else if (!isDigit(char)) return false
  }

  return digits.length > dots && dots <= 1
}

/** Spacing of 0 and hairline 1px values are not part of the spacing scale. */
const isScaleLength = (kind: LengthKind, token: LengthToken): boolean =>
  (kind === 'font-size' ? fontSizeUnits : spacingUnits).has(token.unit) &&
  token.number !== 0 &&
  !(kind === 'spacing' && token.number === 1 && token.unit === 'px')

const hasRawLength = (kind: LengthKind, value: string, bareNumber: boolean): boolean => {
  const lower = value.toLowerCase()

  if (dynamicValueMarkers.some(marker => lower.includes(marker))) return false

  const trimmed = value.trim()

  // A style object reads a bare number such as `fontSize: 14` as pixels.
  if (bareNumber && isNumberLiteral(trimmed))
    return isScaleLength(kind, { number: Math.abs(Number(trimmed)), unit: 'px' })

  return lengthTokens(value).some(token => isScaleLength(kind, token))
}

/**
 * Literal font sizes in px, rem, em or pt, and literal px or rem margins, paddings, gaps and insets
 * other than 0 and 1px, in CSS declarations or a style object (`objectSyntax`), where a bare number
 * means pixels. Values that read a custom property are left alone. Each character is read a bounded
 * number of times, so the scan is linear.
 */
export const rawLengths = (text: string, objectSyntax: boolean): RawLength[] => {
  const found: RawLength[] = []
  let index = 0

  while (index < text.length) {
    if (!isLetter(text[index]) || !isPropertyStart(text, index)) {
      index++

      continue
    }

    let nameEnd = index

    while (isPropertyChar(text[nameEnd])) nameEnd++

    const property = text.slice(index, nameEnd)
    const kind = lengthPropertyKind(property)
    const colon = kind === null ? -1 : declarationColon(text, nameEnd)

    if (kind === null || colon === -1) {
      index = nameEnd

      continue
    }

    const value = readDeclarationValue(text, colon + 1, objectSyntax)

    if (hasRawLength(kind, value.text, objectSyntax && !value.quoted))
      found.push({ kind, offset: index, property, value: value.text.trim() })

    index = Math.max(value.end, colon + 1)
  }

  return found
}

/**
 * The literal length a Tailwind arbitrary value sets, such as `text-[15px]`, `md:p-[13px]` or
 * `-mt-[0.5rem]`. Null for tokens, colors and expressions such as `text-[color:var(--x)]`.
 */
export const arbitraryLength = (token: string): LengthKind | null => {
  let depth = 0
  let start = 0

  // Variants such as `md:` or `[&>*]:` end at the last colon outside brackets.
  for (let index = 0; index < token.length; index++) {
    const char = token[index]

    if (char === '[') depth++
    else if (char === ']') depth = Math.max(0, depth - 1)
    else if (char === ':' && depth === 0) start = index + 1
  }

  while (token.charAt(start) === '!' || token.charAt(start) === '-') start++

  const utility = token.slice(start)
  const dash = utility.indexOf('-[')
  const close = dash === -1 ? -1 : utility.indexOf(']', dash)

  if (close === -1) return null

  const prefix = utility.slice(0, dash)
  const value = utility.slice(dash + 2, close)

  if (value.includes('(')) return null

  if (prefix === 'text') {
    const length = value.startsWith('length:') ? value.slice('length:'.length) : value
    const [single] = lengthTokens(length)

    return !length.includes(':') && single !== undefined && isScaleLength('font-size', single) ? 'font-size' : null
  }

  return spacingUtilities.has(prefix) &&
    !value.includes(':') &&
    value.split('_').some(part => lengthTokens(part).some(length => isScaleLength('spacing', length)))
    ? 'spacing'
    : null
}
