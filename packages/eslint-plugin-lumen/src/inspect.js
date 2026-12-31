import {
  colorFunctions,
  colorProperties,
  neutralLengths,
  radiusProperties,
  radiusTokens,
  spaceProperties,
  spaceTokens
} from './preferences.js'

/**
 * @typedef {{ messageId: 'radius' | 'spacing', replacement: string } | { messageId: 'hardcodedColor', token: string }} Finding
 */

const colorByProperty = new Map(
  Object.entries(colorProperties).flatMap(([token, names]) => names.map(name => [name, token]))
)
const colorFunctionSet = new Set(colorFunctions)
const neutralSet = new Set(neutralLengths)
const radiusSet = new Set(radiusProperties)
const spaceSet = new Set(spaceProperties)

/** @param {Record<string, readonly string[]>} tokens */
const byLength = tokens =>
  new Map(Object.entries(tokens).flatMap(([token, lengths]) => lengths.map(length => [length, token])))

const radiusByLength = byLength(radiusTokens)
const spaceByLength = byLength(spaceTokens)

/** Normalize .5rem and 0.50rem to the spelling in the token table. */
const canonicalLength = text => {
  const match = /^(\d+|\d*\.\d+)(px|rem)$/iu.exec(text)

  if (match) return `${Number(match[1])}${match[2].toLowerCase()}`
}

/**
 * The value with every known length replaced by its token, or undefined unless every part is either a known length
 * or a neutral one such as `0` or `auto`, and at least one is known.
 * @param {string} value
 * @param {Map<string, string>} tokens
 */
const tokenizedLengths = (value, tokens) => {
  const parts = value.trim().split(/\s+/)
  let matched = false

  for (const [index, part] of parts.entries()) {
    if (neutralSet.has(part.toLowerCase())) continue

    const length = canonicalLength(part)
    const token = length === undefined ? undefined : tokens.get(length)

    if (token === undefined) return

    parts[index] = `var(${token})`
    matched = true
  }

  return matched ? parts.join(' ') : undefined
}

/**
 * Whether the value spells a color by hand: a hex color or a color function, in a value with no `var()` or `url()`.
 * @param {string} value
 */
const hasHardcodedColor = value => {
  const lower = value.toLowerCase()

  if (lower.includes('var(') || lower.includes('url(')) return false

  if (/(?<![\w#-])#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})(?![\w-])/u.test(lower)) return true

  for (const match of lower.matchAll(/(?<![\w-])([a-z]+)\(/gu)) {
    if (colorFunctionSet.has(match[1])) return true
  }

  return false
}

/**
 * What, if anything, to report for one declaration.
 * @param {string} property Kebab-case property name.
 * @param {string} value
 * @returns {Finding | undefined}
 */
export const inspect = (property, value) => {
  const token = colorByProperty.get(property)

  if (token) return hasHardcodedColor(value) ? { messageId: 'hardcodedColor', token } : undefined

  const spacing = spaceSet.has(property)

  if (!spacing && !radiusSet.has(property)) return

  const replacement = tokenizedLengths(value, spacing ? spaceByLength : radiusByLength)

  if (replacement === undefined) return

  return { messageId: spacing ? 'spacing' : 'radius', replacement }
}
