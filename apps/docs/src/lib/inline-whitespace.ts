/**
 * Astro 7 compiles templates with JSX whitespace rules (`compressHTML: 'jsx'`, the default): a line
 * break between text and an inline element is removed, so `One\n<code>init</code>` renders as
 * "One<code>init</code>". This module finds those line breaks in a parsed `.astro` template and
 * inserts the explicit `{' '}` that Astro documents as the fix.
 */

export interface InlineWhitespaceGap {
  /** Offset where `{' '}` restores the space: the end of the line that loses it. */
  offset: number
  line: number
  column: number
  /** Readable context, such as `One⏎<code>`. */
  context: string
}

type FoundGap = Pick<InlineWhitespaceGap, 'context' | 'offset'>

interface Located {
  type: string
  start: number
  end: number
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

const isList = (value: unknown): value is readonly unknown[] => Array.isArray(value)

const isLocated = (value: unknown): value is Located =>
  isRecord(value) && typeof value.type === 'string' && typeof value.start === 'number' && typeof value.end === 'number'

// Phrasing elements that sit inside running text. A space before a block element or a line break
// is never visible, so those siblings are ignored.
const inlineTags = new Set([
  'a',
  'abbr',
  'b',
  'bdi',
  'bdo',
  'cite',
  'code',
  'data',
  'del',
  'dfn',
  'em',
  'i',
  'img',
  'ins',
  'kbd',
  'mark',
  'q',
  's',
  'samp',
  'small',
  'span',
  'strong',
  'sub',
  'sup',
  'time',
  'u',
  'var'
])

// Whitespace inside these elements is literal or not rendered as text.
const opaqueTags = new Set(['math', 'pre', 'script', 'style', 'svg', 'template', 'textarea'])
const opaqueAttributes = new Set(['is:raw', 'set:html', 'set:text'])

// No space belongs after an opening bracket or before closing punctuation, so JSX's removal is wanted
// there: `(\n<code>x</code>)` and `</Link>\n, so` render correctly.
const openingPunctuation = new Set(['(', '[', '{', '“', '‘'])
const closingPunctuation = new Set(['.', ',', ';', ':', '!', '?', ')', ']', '}', '”', '’', '"', "'", '%', '…'])
const isSpace = (character: string | undefined): boolean => character !== undefined && /\s/u.test(character)

/** Whether prose ending in `content` (leading whitespace kept) takes a space before the next inline element. */
const takesSpaceAfter = (content: string): boolean => {
  const last = content.at(-1) ?? ''

  if (openingPunctuation.has(last)) return false
  // A slash takes a space only as a spaced separator: `gpui /\n<code>gpui-kit</code>`.
  if (last === '/') return isSpace(content.at(-2))
  // A straight quote after a space opens a quotation; after a word it closes one.
  if (last === '"' || last === "'") return content.length > 1 && !isSpace(content.at(-2))

  return true
}

/** Whether prose starting with `content` (trailing whitespace kept) takes a space after the previous inline element. */
const takesSpaceBefore = (content: string): boolean => {
  const first = content.at(0) ?? ''

  if (first === '/') return isSpace(content.at(1))

  return !closingPunctuation.has(first)
}

const nameOf = (value: unknown): string | undefined => {
  if (!isRecord(value)) return undefined
  if (value.type === 'JSXIdentifier' && typeof value.name === 'string') return value.name
  if (value.type === 'JSXNamespacedName') return `${nameOf(value.namespace) ?? ''}:${nameOf(value.name) ?? ''}`
  if (value.type === 'JSXMemberExpression') return `${nameOf(value.object) ?? ''}.${nameOf(value.property) ?? ''}`

  return undefined
}

const elementName = (node: Record<string, unknown>): string =>
  nameOf(isRecord(node.openingElement) ? node.openingElement.name : undefined) ?? ''

/** `{' '}` and other whitespace-only string expressions already provide the space. */
const isExplicitSpace = (node: Record<string, unknown>): boolean => {
  if (node.type !== 'JSXExpressionContainer' || !isRecord(node.expression)) return false

  const { expression } = node

  if (expression.type === 'Literal' || expression.type === 'StringLiteral') {
    return typeof expression.value === 'string' && expression.value.trim() === '' && expression.value !== ''
  }

  return false
}

const hasAttribute = (node: Record<string, unknown>, name: string): boolean => {
  const opening = node.openingElement
  const attributes = isRecord(opening) && isList(opening.attributes) ? opening.attributes : []

  return attributes.some(attribute => isRecord(attribute) && nameOf(attribute.name) === name)
}

/** Whether a sibling renders inline, so the space next to it is visible. */
const isInlineSibling = (node: unknown): boolean => {
  if (!isRecord(node)) return false
  if (node.type === 'JSXFragment') return true
  if (node.type === 'JSXExpressionContainer') {
    return isRecord(node.expression) && node.expression.type !== 'JSXEmptyExpression' && !isExplicitSpace(node)
  }
  if (node.type !== 'JSXElement') return false

  const name = elementName(node)

  // Slotted content renders elsewhere, and Lumen places an `Icon` beside its label in a flex row
  // whose gap provides the spacing.
  if (name === 'Icon' || hasAttribute(node, 'slot')) return false

  // Components and member expressions such as `<Link>` or `<Icons.Star>` usually render inline in prose.
  return inlineTags.has(name) || /^[A-Z]/u.test(name) || name.includes('.')
}

const textOf = (node: unknown): string | undefined =>
  isRecord(node) && node.type === 'JSXText' && typeof node.raw === 'string' ? node.raw : undefined

const gapsInChildren = (children: readonly unknown[], source: string, gaps: FoundGap[]): void => {
  for (const [index, child] of children.entries()) {
    const raw = textOf(child)

    if (raw === undefined || !isLocated(child) || source.slice(child.start, child.end) !== raw) continue

    const content = raw.trim()

    if (!content) continue

    const trailing = raw.slice(raw.trimEnd().length)
    const leading = raw.slice(0, raw.length - raw.trimStart().length)
    const next = children[index + 1]
    const previous = children[index - 1]

    if (trailing.includes('\n') && isInlineSibling(next) && takesSpaceAfter(raw.trimEnd())) {
      const name = isRecord(next) && next.type === 'JSXElement' ? `<${elementName(next)}>` : '{…}'

      gaps.push({ context: `${content.slice(-24)}⏎${name}`, offset: child.start + raw.trimEnd().length })
    }

    if (leading.includes('\n') && isInlineSibling(previous) && takesSpaceBefore(raw.trimStart())) {
      const name = isRecord(previous) && previous.type === 'JSXElement' ? `</${elementName(previous)}>` : '{…}'

      gaps.push({ context: `${name}⏎${content.slice(0, 24)}`, offset: child.start })
    }
  }
}

/**
 * Lists the line breaks that JSX whitespace rules remove between text and an inline element.
 *
 * @param source The `.astro` file contents.
 * @param ast The `ast` returned by `@astrojs/compiler-rs` `parse(source)`.
 */
export const findInlineWhitespaceGaps = (source: string, ast: unknown): InlineWhitespaceGap[] => {
  const found: FoundGap[] = []
  // An explicit stack keeps deeply nested templates from overflowing the call stack.
  const pending: unknown[] = [ast]

  while (pending.length > 0) {
    const value = pending.pop()

    if (isList(value)) {
      pending.push(...value)
      continue
    }

    if (!isRecord(value)) continue

    const isElement = value.type === 'JSXElement' || value.type === 'JSXFragment'

    if (
      value.type === 'JSXElement' &&
      (opaqueTags.has(elementName(value)) || [...opaqueAttributes].some(name => hasAttribute(value, name)))
    ) {
      continue
    }

    if (isElement && isList(value.children)) gapsInChildren(value.children, source, found)

    // The template root holds top-level text and elements the same way an element does.
    if (value.type === 'AstroRoot' && isList(value.body)) gapsInChildren(value.body, source, found)

    for (const [key, child] of Object.entries(value)) {
      if (key !== 'frontmatter' && typeof child === 'object' && child !== null) pending.push(child)
    }
  }

  found.sort((left, right) => left.offset - right.offset)

  // One pass over the source gives every gap its line and column.
  const gaps: InlineWhitespaceGap[] = []
  let line = 1
  let lineStart = 0
  let index = 0

  for (const { context, offset } of found) {
    for (; index < offset; index++) {
      if (source.charCodeAt(index) === 10) {
        line++
        lineStart = index + 1
      }
    }

    gaps.push({ column: offset - lineStart + 1, context, line, offset })
  }

  return gaps
}

/** Inserts `{' '}` at every gap. The result has no gaps left for the same template. */
export const fixInlineWhitespaceGaps = (source: string, gaps: readonly InlineWhitespaceGap[]): string => {
  const offsets = [...new Set(gaps.map(gap => gap.offset))].sort((left, right) => left - right)
  const parts: string[] = []
  let previous = 0

  for (const offset of offsets) {
    parts.push(source.slice(previous, offset), "{' '}")
    previous = offset
  }

  parts.push(source.slice(previous))

  return parts.join('')
}
