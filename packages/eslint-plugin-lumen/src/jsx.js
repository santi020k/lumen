import { staticString } from './module-sources.js'

/**
 * The few JSX shapes the rules read. ESTree has no JSX types, and the plugin takes no dependency for them.
 * @typedef {{ name: string, type: 'JSXIdentifier' } | { type: 'JSXMemberExpression' | 'JSXNamespacedName' }} JSXName
 * @typedef {{ expression: import('estree').Node | { type: 'JSXEmptyExpression' }, type: 'JSXExpressionContainer' }} JSXExpressionContainer
 * @typedef {import('estree').Literal | JSXExpressionContainer | { type: 'JSXElement' | 'JSXFragment' }} JSXValue
 * @typedef {{ name: JSXName, type: 'JSXAttribute', value: JSXValue | null } | { type: 'JSXSpreadAttribute' }} JSXAttributeLike
 * @typedef {{ attributes: JSXAttributeLike[], name: JSXName }} JSXOpeningElement
 */

/**
 * The value of the attribute `name`, written directly on the element, or undefined when it is missing.
 * @param {JSXOpeningElement} element
 * @param {string} name
 * @returns {JSXValue | null | undefined}
 */
export const attributeValue = (element, name) => {
  for (const attribute of element.attributes) {
    if (attribute.type === 'JSXAttribute' && attribute.name.type === 'JSXIdentifier' && attribute.name.name === name) {
      return attribute.value
    }
  }
}

/**
 * The expression inside `{...}`, or undefined for other attribute values.
 * @param {JSXValue | null | undefined} value
 * @returns {import('estree').Node | undefined}
 */
export const containedExpression = value => {
  if (value?.type !== 'JSXExpressionContainer' || value.expression.type === 'JSXEmptyExpression') return

  return value.expression
}

/**
 * The attribute's value as a static string, whether written `x="..."` or `x={'...'}`, or undefined.
 * @param {JSXValue | null | undefined} value
 * @returns {import('estree').Node | undefined}
 */
export const staticStringNode = value => {
  const node = value?.type === 'Literal' ? value : containedExpression(value)

  return staticString(node) === undefined ? undefined : node
}
