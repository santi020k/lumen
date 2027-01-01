import { inspect } from '../inspect.js'
import { attributeValue, containedExpression, staticStringNode } from '../jsx.js'
import { quoteLike, staticString } from '../module-sources.js'

/** @typedef {{ end: number, property: string, start: number, value: string }} Declaration */
const kebabCase = name => name.replaceAll(/[A-Z]/gu, letter => `-${letter.toLowerCase()}`)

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

      // ESLint supplies node ranges even on versions without SourceCode#getRange.
      const start = node.range?.[0]
      // Offsets inside the value only line up with the source when the literal has no escapes.
      const isVerbatim = sourceCode.getText(node).slice(1, -1) === text

      for (const { end, property, start: offset, value } of declarations(text)) {
        /** @type {[number, number] | undefined} */
        const range = start === undefined ? undefined : [start + 1 + offset, start + 1 + end]

        check(
          node,
          property,
          value,
          isVerbatim && range ? replacement => fixer => fixer.replaceTextRange(range, replacement) : undefined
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
