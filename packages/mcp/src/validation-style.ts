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
