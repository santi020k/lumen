import { duplicateMessage, patterns, stylesheet } from '../patterns.js'

const cssImport = new RegExp(`^${stylesheet}$`, 'u')
export const duplicateStyles = {
  meta: { type: 'problem', schema: [], fixable: 'code', messages: { duplicate: duplicateMessage } },
  create(context) {
    const seen = new Set()
    return {
      ImportDeclaration(node) {
        const path = node.source.value
        if (node.specifiers.length || !cssImport.test(path) || node.attributes?.length) return
        if (seen.has(path)) {
          context.report({
            node,
            messageId: 'duplicate',
            fix: context.sourceCode.getCommentsInside(node).length ? undefined : fixer => fixer.remove(node)
          })
        }
        seen.add(path)
      }
    }
  }
}

function rule(name, { pattern, message }) {
  const regex = new RegExp(pattern, 'u')
  const listener =
    { 'require-accessible-name': 'JSXElement', 'no-internal-selectors': 'CallExpression' }[name] ?? 'JSXAttribute'
  return {
    meta: { type: name.startsWith('prefer-') ? 'suggestion' : 'problem', schema: [], messages: { guidance: message } },
    create(context) {
      return {
        [listener](node) {
          if (name === 'prefer-variants') {
            const parent = node.parent
            if (
              parent.name.name !== 'Button' ||
              parent.attributes.some(item => item.type === 'JSXSpreadAttribute' || item.name.name === 'shape')
            )
              return
          }
          if (listener === 'JSXElement' && !['button', 'Button'].includes(node.openingElement.name.name)) return
          if (regex.test(context.sourceCode.getText(node))) context.report({ node, messageId: 'guidance' })
        }
      }
    }
  }
}

export const markupRules = Object.fromEntries(Object.entries(patterns).map(([name, spec]) => [name, rule(name, spec)]))
