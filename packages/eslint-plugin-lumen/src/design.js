import { shadows, typography } from './scale.js'

const physical = /^(?:(margin|padding|border|scroll-margin|scroll-padding)-)?(left|right)(-width|-style|-color)?$/u
const privateToken = /^(?:--_ui-|--_ld-ui-)/u

export function design(prop, value, report) {
  if (privateToken.test(prop) || /var\(\s*--_(?:ui-|ld-ui-)/u.test(value)) {
    report('no-private-css-variables', 'Use a documented --ui-* custom property instead of a private Lumen variable.')
  }
  if (prop.startsWith('--')) return
  const match = physical.exec(prop)
  if (match) {
    const side = match[2] === 'left' ? 'start' : 'end'
    const logical = `${match[1] ?? 'inset'}-inline-${side}${match[3] ?? ''}`
    report('prefer-logical-properties', `Consider ${logical} when ${prop} should follow the writing direction.`)
  }
  if (/var\(|url\(/iu.test(value)) return
  if (prop === 'box-shadow') {
    const token = shadows[value.replaceAll(/\s+/gu, ' ')]
    if (typeof token === 'string') report('prefer-shadow-tokens', `Use var(${token}) to follow the theme elevation.`)
  }
  if (prop === 'font-weight' && /^[1-9]00$/u.test(value)) {
    report('prefer-typography-tokens', 'Choose a Lumen typography style or a named theme weight.')
  }
  const token = typography[`${prop}:${value}`]
  if (token) report('prefer-typography-tokens', `Consider var(${token}) on the Lumen typography scale.`)
}

function literal(node) {
  if (node?.type === 'Literal' && ['string', 'number'].includes(typeof node.value)) return String(node.value)
  if (node?.type === 'TemplateLiteral' && !node.expressions.length) return node.quasis[0].value.cooked
}

export function inlineStyle(node, report) {
  const value = node.value?.expression ?? node.value
  if (value?.type === 'ObjectExpression') {
    for (const item of value.properties) {
      if (item.type !== 'Property' || item.computed) continue
      const key = item.key.name ?? literal(item.key)
      const text = literal(item.value)
      if (!key || text === undefined) continue
      const prop = key.replaceAll(/[A-Z]/gu, letter => `-${letter.toLowerCase()}`)
      const cssValue = prop === 'font-size' && typeof item.value.value === 'number' ? `${text}px` : text
      design(prop, cssValue, (name, message) => report(item, name, message))
    }
    return
  }
  const text = literal(value)
  if (!text || /["']|url\(/iu.test(text)) return
  for (const part of text.split(';')) {
    const colon = part.indexOf(':')
    if (colon < 1) continue
    design(part.slice(0, colon).trim(), part.slice(colon + 1).trim(), (name, message) => report(node, name, message))
  }
}
