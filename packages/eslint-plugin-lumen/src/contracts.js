import { inlineStyle } from './design.js'

// Work on ESTree nodes in both engines. Only Lumen imports opt a component into its contracts.
function imports(program) {
  const bindings = new Map()
  for (const statement of program.body) {
    if (statement.type !== 'ImportDeclaration' || statement.importKind === 'type') continue
    const match = /^@santi020k\/lumen-(astro|react)(?:\/(?:components\/)?([\w-]+)(?:\.astro)?)?$/u.exec(
      statement.source.value
    )
    if (!match) continue
    for (const spec of statement.specifiers) {
      if (spec.importKind === 'type') continue
      const name = spec.type === 'ImportDefaultSpecifier' ? match[2] : spec.imported?.name
      bindings.set(spec.local.name, { name, framework: match[1], namespace: spec.type === 'ImportNamespaceSpecifier' })
    }
  }
  return bindings
}

function literal(node) {
  if (node?.type === 'Literal') return node.value
  if (node?.type === 'TemplateLiteral' && !node.expressions.length) return node.quasis[0].value.cooked
  if (node?.type === 'UnaryExpression' && node.operator === '-' && node.argument.type === 'Literal')
    return -node.argument.value
}

function element(node, bindings) {
  const { name, attributes } = node.openingElement
  const binding = bindings.get(name.object?.name ?? name.name)
  const props = new Map()
  let spread = false
  for (const attr of attributes) {
    if (attr.type === 'JSXSpreadAttribute') {
      spread = true
      continue
    }
    const value = attr.value
    if (value?.expression?.type === 'Identifier' && value.expression.name === 'undefined') continue
    props.set(attr.name.name, value ? literal(value.expression ?? value) : true)
  }
  const tag = binding?.namespace ? name.property?.name : binding?.name
  const native = typeof name.name === 'string' && /^[a-z]/u.test(name.name)
  return {
    node,
    tag: native ? name.name : tag,
    framework: binding?.framework,
    props,
    spread,
    children: [],
    uncertain: false
  }
}

const functions = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'])

function collect(program, bindings, report) {
  const items = []
  function visit(node, parent, inFunction = false) {
    if (!node?.type) return
    if (node.type === 'JSXAttribute' && node.name.name === 'style') inlineStyle(node, report)
    if (node.type === 'JSXElement') {
      const item = element(node, bindings)
      item.parent = parent
      // JSX built inside a function can be rendered under ancestors defined elsewhere.
      item.extracted = parent ? parent.extracted : inFunction
      items.push(item)
      parent?.children.push(item)
      for (const child of node.children) visit(child, item, inFunction)
      // A JSX element passed as a prop is not a DOM descendant.
      for (const attribute of node.openingElement.attributes) visit(attribute, undefined, inFunction)
      return
    }
    if (node.type === 'JSXExpressionContainer' && node.expression.type !== 'JSXEmptyExpression' && parent) {
      parent.uncertain = true
    }
    const nested = inFunction || functions.has(node.type)
    for (const [key, child] of Object.entries(node)) {
      if (['parent', 'tokens', 'comments', 'loc', 'range'].includes(key)) continue
      if (Array.isArray(child)) {
        for (const part of child) visit(part, parent, nested)
      } else if (child?.type) visit(child, parent, nested)
    }
  }
  visit(program)
  return items
}

function ancestor(item, predicate) {
  for (let parent = item.parent; parent; parent = parent.parent) {
    if (predicate(parent)) return parent
  }
}
const named = item =>
  ['aria-label', 'aria-labelledby', 'title'].some(key => item.props.has(key) && item.props.get(key) !== '')
const tabParts = new Set(['TabsList', 'TabsTrigger', 'TabsPanel'])
// React exports TabsContent as an alias of TabsPanel.
const tabPanel = item => item.tag === 'TabsPanel' || (item.tag === 'TabsContent' && item.framework === 'react')
const tabPart = item => tabParts.has(item.tag) || tabPanel(item)
const dialogParts = new Set(['DialogTitle', 'DialogBody', 'DialogHeader', 'DialogFooter', 'DialogClose'])
const dialog = item => item.tag === 'Dialog' || item.tag === 'AlertDialog'

function tabs(root, report) {
  const triggers = new Map()
  const panels = new Map()
  let uncertain = root.spread
  const duplicates = []
  function scan(item) {
    if (item.uncertain || !item.tag || item.tag === 'slot') uncertain = true
    for (const part of item.children) {
      if (part.tag === 'Tabs') continue
      if (part.tag !== 'TabsTrigger' && !tabPanel(part)) {
        scan(part)
        continue
      }
      const value = part.props.get('value')
      if (part.spread || typeof value !== 'string') {
        uncertain = true
        continue
      }
      const group = part.tag === 'TabsTrigger' ? triggers : panels
      if (group.has(value)) duplicates.push(part)
      group.set(value, part)
    }
  }
  scan(root)
  if (uncertain) return
  for (const part of duplicates) {
    report(part.node, 'no-duplicate-tab-values', `Give each ${part.tag} a different value within this Tabs group.`)
  }
  for (const [group, other] of [
    [triggers, panels],
    [panels, triggers]
  ]) {
    for (const [value, part] of group) {
      if (!other.has(value))
        report(part.node, 'valid-tab-values', 'Pair each TabsTrigger with a TabsPanel using the same value.')
    }
  }
  const key = root.framework === 'astro' ? 'initialValue' : 'defaultValue'
  const initial = root.props.get(key)
  if (typeof initial === 'string' && !triggers.has(initial)) {
    report(root.node, 'valid-initial-value', `Set ${key} to the value of an existing TabsTrigger.`)
  }
}

function astroContract(item, report) {
  const { node, tag, props } = item
  if (tag === 'CoverImage' && typeof props.get('image') === 'string') {
    const invalid = ['imageWidth', 'imageHeight'].some(key => {
      const value = props.get(key)
      return !props.has(key) || (value !== undefined && !(Number.isFinite(value) && value > 0))
    })
    if (invalid)
      report(
        node,
        'require-cover-image-dimensions',
        'Supply positive numeric imageWidth and imageHeight for this URL or import image metadata.'
      )
  }
  if (tag === 'SecretValue' && props.has('value') && (!props.has('embedValue') || props.get('embedValue') === false)) {
    report(
      node,
      'no-implicit-secret-embedding',
      'Supply sensitive values on ui:secret-value-request. Only use embedValue for data safe to include in page source.'
    )
  }
}

function interactive(item) {
  if (!item.tag || item.props.has('asChild') || item.spread) return false
  if (item.tag === 'a') return item.props.has('href')
  return ['button', 'Button', 'Link', 'input', 'Input', 'Select', 'select', 'textarea', 'Textarea'].includes(item.tag)
}

// Submit and reset have browser labels when value is omitted. Dynamic names may be supplied at runtime.
function needsFieldLabel({ tag, props, framework }) {
  if (tag !== 'Input') return tag === 'Textarea' || tag === 'Select'
  const rawType = props.get('type')
  const type = typeof rawType === 'string' ? rawType.toLowerCase() : undefined
  if (type === 'hidden') return false
  if (!['submit', 'reset', 'button', 'image'].includes(type)) return true
  let key = type === 'image' ? 'alt' : 'value'
  if (key === 'value' && framework === 'react' && !props.has(key)) key = 'defaultValue'
  if (!props.has(key)) return type === 'button' || type === 'image'
  const value = props.get(key)
  if (value === undefined || typeof value === 'number') return false
  return typeof value !== 'string' || !value.trim()
}

const hasText = node => node.children.some(child => child.type === 'JSXText' && child.value.trim())
// Inline SVG parts that render no text of their own. `title` and text elements can name an SVG.
const svgParts = new Set([
  'svg',
  'g',
  'path',
  'circle',
  'ellipse',
  'line',
  'polygon',
  'polyline',
  'rect',
  'defs',
  'clipPath',
  'mask',
  'linearGradient',
  'radialGradient',
  'stop',
  'desc'
])

// True only when this content certainly adds nothing to the button's accessible name. Dynamic
// values, spreads, unknown components and anything that might carry text count as a possible name.
function silent(item) {
  const { node, tag, props, framework } = item
  if (item.spread) return false
  if (props.has('aria-hidden')) {
    const hidden = props.get('aria-hidden')
    if (hidden === true || hidden === 'true') return true
    if (hidden !== false && hidden !== 'false') return false
  }
  if (named(item) || item.uncertain) return false
  if (tag === 'title') return node.children.every(child => child.type === 'JSXText' && !child.value.trim())
  if (framework) {
    // Lumen Icon is decorative unless it receives a label or opts out of decoration.
    if (tag !== 'Icon' || props.has('label') || props.has('living')) return false
    if (props.has('decorative') && props.get('decorative') !== true) return false
  } else if (!svgParts.has(tag)) return false
  return !hasText(node) && item.children.every(silent)
}

function accessibility(item, labels, report) {
  const { node, tag, props } = item
  // Neither framework links DialogTitle to its dialog, so children never supply the accessible name.
  if (dialog(item) && !named(item)) {
    report(node, 'require-dialog-name', 'Name the dialog with aria-label or aria-labelledby pointing to its title.')
  }
  if (needsFieldLabel(item) && !named(item) && !props.has('label')) {
    const label = ancestor(
      item,
      parent => ['Label', 'label'].includes(parent.tag) || (parent.tag === 'Field' && parent.props.has('label'))
    )
    if (!label && !(props.has('id') && (!props.get('id') || labels.has(props.get('id'))))) {
      report(node, 'require-field-label', 'Associate a Label with this field or wrap it in a Field with a label.')
    }
  }
  if (!interactive(item)) return
  const outer = ancestor(item, interactive)
  if (outer && (outer.framework || item.framework)) {
    report(node, 'no-nested-interactive', 'Make these interactive controls siblings so each has its own focus target.')
  }
  if (!['Button', 'button'].includes(tag)) return
  const tooltip = ancestor(item, parent => parent.tag === 'Tooltip')
  if (tooltip && !named(item) && !item.uncertain && !hasText(node) && item.children.every(silent)) {
    report(node, 'no-tooltip-only-label', 'Name the button directly. Tooltip content alone does not label its trigger.')
  }
}

export function contracts(program, report) {
  const bindings = imports(program)
  const items = collect(program, bindings, report)
  const labels = new Set(
    items
      .filter(item => ['Label', 'label'].includes(item.tag))
      .map(item => item.props.get('htmlFor') ?? item.props.get('for'))
  )
  for (const item of items) {
    const { node, props, tag, framework, children } = item
    if (!tag || item.spread) continue
    if (framework === 'astro') astroContract(item, report)
    if (tag === 'Tabs') tabs(item, report)
    // React context reaches parts in extracted components, so their rendered root is unknown here.
    const unknownRoot = framework === 'react' && item.extracted
    if (
      !unknownRoot &&
      ((tabPart(item) && !ancestor(item, parent => parent.tag === 'Tabs')) ||
        (dialogParts.has(tag) && !ancestor(item, dialog)) ||
        (tag === 'TooltipContent' && !ancestor(item, parent => parent.tag === 'Tooltip')))
    ) {
      report(node, 'valid-component-composition', `Place ${tag} inside its matching Lumen root.`)
    }
    accessibility(item, labels, report)
    if (
      tag === 'Button' &&
      !props.has('loading') &&
      !props.has('asChild') &&
      children.some(child => child.tag === 'Spinner')
    ) {
      report(
        node,
        'prefer-loading-prop',
        'Use the Button loading prop to coordinate the spinner, busy state and interaction.'
      )
    }
    const classes = props.get('className') ?? props.get('class')
    if (
      tag === 'div' &&
      typeof classes === 'string' &&
      /^flex\s+flex-col(?:\s+gap-\d+)?$/u.test(classes.trim()) &&
      children.length > 1
    ) {
      report(node, 'prefer-layout-primitives', 'Consider a vertical Lumen Stack with a matching gap.')
    }
  }
}
