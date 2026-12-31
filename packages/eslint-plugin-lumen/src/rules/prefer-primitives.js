import { attributeValue, staticStringNode } from '../jsx.js'
import { staticString } from '../module-sources.js'
import { genericElements, primitives } from '../preferences.js'

const elements = new Set(genericElements)
const roles = new Map(Object.entries(primitives))

/** @type {import('eslint').Rule.RuleModule} */
export const preferPrimitives = {
  create(context) {
    return {
      /** @param {import('../jsx.js').JSXOpeningElement & import('estree').BaseNode} node */
      JSXOpeningElement(node) {
        if (node.name.type !== 'JSXIdentifier' || !elements.has(node.name.name)) return

        const value = staticStringNode(attributeValue(node, 'role'))
        // ARIA takes a list of fallback roles; browsers use the first one they support.
        const role = staticString(value)?.trim().split(/\s+/)[0]
        const component = role === undefined ? undefined : roles.get(role)

        if (!value || role === undefined || component === undefined) return

        context.report({
          data: { component, element: node.name.name, role },
          messageId: 'handRolled',
          node: value
        })
      }
    }
  },
  meta: {
    docs: {
      description: 'Prefer Lumen primitives over generic elements that rebuild a control with an ARIA role.',
      recommended: true,
      url: 'https://github.com/santi020k/lumen/tree/main/packages/eslint-plugin-lumen#lumenprefer-primitives'
    },
    messages: {
      handRolled:
        '<{{element}} role="{{role}}"> rebuilds a control that Lumen ships. Use {{component}}, which brings the keyboard, focus and ARIA behavior with it.'
    },
    schema: [],
    type: 'suggestion'
  }
}
