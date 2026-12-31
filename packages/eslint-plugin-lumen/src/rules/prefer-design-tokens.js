import { attributeValue, containedExpression, staticStringNode } from '../jsx.js'
import { quoteLike, staticString } from '../module-sources.js'
import {
  colorFunctions,
  colorProperties,
  neutralLengths,
  radiusProperties,
  radiusTokens,
  spaceProperties,
  spaceTokens
} from '../preferences.js'

/**
 * @typedef {{ end: number, property: string, start: number, value: string }} Declaration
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

const kebabCase = name => name.replaceAll(/[A-Z]/gu, letter => `-${letter.toLowerCase()}`)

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
const inspect = (property, value) => {
  const token = colorByProperty.get(property)

  if (token) return hasHardcodedColor(value) ? { messageId: 'hardcodedColor', token } : undefined

  const spacing = spaceSet.has(property)

  if (!spacing && !radiusSet.has(property)) return

  const replacement = tokenizedLengths(value, spacing ? spaceByLength : radiusByLength)

  if (replacement === undefined) return

  return { messageId: spacing ? 'spacing' : 'radius', replacement }
}

/**
 * Declarations of a style string with the offsets of their values. Each segment is scanned once.
 * @param {string} text
 * @returns {Declaration[]}
 */
const declarations = text => {
  /** @type {Declaration[]} */
  const result = []
  let start = 0

  while (start < text.length) {
    const semicolon = text.indexOf(';', start)
    const end = semicolon === -1 ? text.length : semicolon
    const segment = text.slice(start, end)
    const colon = segment.indexOf(':')

    if (colon !== -1) {
      const raw = segment.slice(colon + 1)
      const value = raw.trim()
      const valueStart = start + colon + 1 + (raw.length - raw.trimStart().length)

      result.push({
        end: valueStart + value.length,
        property: segment.slice(0, colon).trim().toLowerCase(),
        start: valueStart,
        value
      })
    }

    start = end + 1
  }

  return result
}

/** @type {import('eslint').Rule.RuleModule} */
export const preferDesignTokens = {
  create(context) {
    const { sourceCode } = context

    /**
     * @param {import('estree').Node} node
     * @param {string} property
     * @param {string} value
     * @param {((replacement: string) => (fixer: import('eslint').Rule.RuleFixer) => import('eslint').Rule.Fix) | undefined} fixWith
     */
    const check = (node, property, value, fixWith) => {
      const finding = inspect(property, value)

      if (!finding) return

      if (finding.messageId === 'hardcodedColor') {
        context.report({ data: { property, token: finding.token, value }, messageId: 'hardcodedColor', node })

        return
      }

      const { messageId, replacement } = finding

      context.report({
        data: { property, replacement, value },
        messageId,
        node,
        suggest: fixWith ? [{ data: { replacement }, fix: fixWith(replacement), messageId: 'useToken' }] : []
      })
    }

    /** @param {import('estree').ObjectExpression} object */
    const checkObject = object => {
      for (const entry of object.properties) {
        if (entry.type !== 'Property' || entry.computed || entry.kind !== 'init') continue

        const name = entry.key.type === 'Identifier' ? entry.key.name : staticString(entry.key)

        if (name === undefined || name.startsWith('--')) continue

        const node = entry.value
        const text = staticString(node)
        // React reads a bare positive number on a length property as pixels.
        const pixels =
          node.type === 'Literal' && typeof node.value === 'number' && node.value > 0 ? `${node.value}px` : undefined
        const value = text ?? pixels

        if (value === undefined) continue

        check(
          node,
          kebabCase(name),
          value,
          replacement => fixer =>
            fixer.replaceText(
              node,
              text === undefined ? `'${replacement}'` : quoteLike(sourceCode.getText(node), replacement)
            )
        )
      }
    }

    /** @param {import('estree').Node} node A string literal or an expression-free template literal. */
    const checkString = node => {
      const text = staticString(node) ?? ''
      // A semicolon inside a quoted CSS string or URL is not a declaration boundary.
      if (/['"]/u.test(text) || /url\(/iu.test(text)) return

      const [start] = sourceCode.getRange(node)
      // Offsets inside the value only line up with the source when the literal has no escapes.
      const isVerbatim = sourceCode.getText(node).slice(1, -1) === text

      for (const { end, property, start: offset, value } of declarations(text)) {
        /** @type {[number, number]} */
        const range = [start + 1 + offset, start + 1 + end]

        check(
          node,
          property,
          value,
          isVerbatim ? replacement => fixer => fixer.replaceTextRange(range, replacement) : undefined
        )
      }
    }

    return {
      /** @param {import('../jsx.js').JSXOpeningElement & import('estree').BaseNode} node */
      JSXOpeningElement(node) {
        const value = attributeValue(node, 'style')
        const string = staticStringNode(value)

        if (string) {
          checkString(string)

          return
        }

        const expression = containedExpression(value)

        if (expression?.type === 'ObjectExpression') checkObject(expression)
      }
    }
  },
  meta: {
    docs: {
      description: 'Prefer Lumen design tokens over hardcoded colors, spacing and radii in JSX styles.',
      recommended: true,
      url: 'https://github.com/santi020k/lumen/tree/main/packages/eslint-plugin-lumen#lumenprefer-design-tokens'
    },
    hasSuggestions: true,
    messages: {
      hardcodedColor:
        "'{{property}}: {{value}}' hardcodes a color, which ignores theme changes. Consider var({{token}}) or another Lumen color token.",
      radius:
        "'{{property}}: {{value}}' matches Lumen's default radius. Use {{replacement}} so it follows the active style preset.",
      spacing: "'{{property}}: {{value}}' matches Lumen's spacing scale. Use {{replacement}} so it stays on the scale.",
      useToken: 'Replace it with {{replacement}}.'
    },
    schema: [],
    type: 'suggestion'
  }
}
