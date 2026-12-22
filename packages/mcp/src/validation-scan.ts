/** Linear scanners for markup and imports in Astro, JSX/TSX and HTML snippets. */

export interface TagAttribute {
  end: number
  expression: boolean
  name: string
  raw: string
  start: number
  value: string | null
}

export interface ScannedTag {
  attributes: TagAttribute[]
  name: string
  openEnd: number
  selfClosing: boolean
  spread: boolean
  start: number
}

interface StyleBlock {
  start: number
  text: string
}

/** A closing tag such as `</span>`, with the element name as written. */
interface ScannedClosingTag {
  name: string
  start: number
}

export interface MarkupScan {
  closingTags: ScannedClosingTag[]
  styleBlocks: StyleBlock[]
  tags: ScannedTag[]
}

interface ImportBinding {
  imported: string
  source: string
}

/** One named import specifier and the offset of its imported name. */
interface ImportSpecifier {
  imported: string
  source: string
  start: number
}

export interface ImportScan {
  bindings: Map<string, ImportBinding>
  namespaces: Map<string, string>
  sources: { source: string; start: number }[]
  /** Named specifiers, type-only ones included, for removed-export checks. */
  specifiers: ImportSpecifier[]
}

interface TagState {
  attributes: TagAttribute[]
  index: number
  spread: boolean
}

const maxImportClauseLength = 2_000
const identifierPattern = /^[\w$]$/u
const letterPattern = /^[a-z]$/iu
const whitespacePattern = /^\s$/u
const tagNamePattern = /^[\w$.:-]$/u
const tagBlockingPreviousPattern = /^[\w$)\]]$/u
const importPreviousPattern = /^[\s;]$/u
const importNextPattern = /^[\s{*"'`]$/u
const attributeTerminatorPattern = /^[\s=>{<]$/u

export const isIdentifierChar = (char: string | undefined): boolean => identifierPattern.test(char ?? '')

export const isLetter = (char: string | undefined): boolean => letterPattern.test(char ?? '')

export const isWhitespace = (char: string | undefined): boolean => whitespacePattern.test(char ?? '')

const isQuote = (char: string | undefined): boolean => char === '"' || char === "'" || char === '`'

const skipWhitespace = (code: string, start: number): number => {
  let index = start

  while (isWhitespace(code[index])) index++

  return index
}

/** Index just past the string that opens at `start`, or the input length when it never closes. */
const skipString = (code: string, start: number): number => {
  const quote = code[start]
  let index = start + 1

  while (index < code.length) {
    const char = code[index]

    if (char === quote) return index + 1

    index += char === '\\' ? 2 : 1
  }

  return code.length
}

/** Index just past the balanced `{...}` expression that opens at `start`. */
const skipExpression = (code: string, start: number): number => {
  let depth = 0
  let index = start

  while (index < code.length) {
    const char = code[index]

    if (isQuote(char)) {
      index = skipString(code, index)

      continue
    }

    if (char === '{') depth++

    if (char === '}') depth--

    if (depth === 0) return index + 1

    index++
  }

  return code.length
}

/** Value of an expression that is only one string literal, such as `{'ghost'}`. */
const stringLiteralValue = (expression: string): string | null => {
  const trimmed = expression.trim()
  const quote = trimmed.slice(0, 1)

  if (trimmed.length < 2 || !isQuote(quote) || !trimmed.endsWith(quote)) return null

  const inner = trimmed.slice(1, -1)

  return inner.includes(quote) || inner.includes('${') ? null : inner
}

const innerText = (code: string, start: number, end: number): string =>
  code.slice(start + 1, Math.max(start + 1, end - 1))

interface AttributeValue {
  end: number
  expression: boolean
  raw: string
  value: string | null
}

const readAttributeValue = (code: string, start: number): AttributeValue => {
  const char = code[start]

  if (char === '"' || char === "'") {
    const end = skipString(code, start)
    const raw = innerText(code, start, end)

    return { end, expression: false, raw, value: raw }
  }

  if (char === '{') {
    const end = skipExpression(code, start)
    const raw = innerText(code, start, end)

    return { end, expression: true, raw, value: stringLiteralValue(raw) }
  }

  let end = start

  while (end < code.length && !isWhitespace(code[end]) && code[end] !== '>') end++

  const raw = code.slice(start, end)

  return { end, expression: false, raw, value: raw }
}

const isAttributeNameEnd = (code: string, index: number): boolean =>
  attributeTerminatorPattern.test(code[index] ?? '') || (code[index] === '/' && code[index + 1] === '>')

const readAttribute = (code: string, state: TagState): void => {
  const nameStart = state.index
  let index = nameStart

  while (index < code.length && !isAttributeNameEnd(code, index)) index++

  if (index === nameStart) {
    state.index = index + 1

    return
  }

  const name = code.slice(nameStart, index)

  index = skipWhitespace(code, index)

  if (code[index] !== '=') {
    state.attributes.push({ end: index, expression: false, name, raw: '', start: nameStart, value: null })

    state.index = index

    return
  }

  const value = readAttributeValue(code, skipWhitespace(code, index + 1))

  state.attributes.push({
    end: value.end,
    expression: value.expression,
    name,
    raw: value.raw,
    start: nameStart,
    value: value.value
  })

  state.index = value.end
}

const readSpread = (code: string, state: TagState): void => {
  const end = skipExpression(code, state.index)

  if (
    code
      .slice(state.index + 1, end)
      .trimStart()
      .startsWith('...')
  )
    state.spread = true

  state.index = end
}

const finishTag = (
  name: string,
  start: number,
  state: TagState,
  openEnd: number,
  selfClosing: boolean
): ScannedTag => ({
  attributes: state.attributes,
  name,
  openEnd,
  selfClosing,
  spread: state.spread,
  start
})

/**
 * Parse one opening tag starting at `<`. When the text is not a tag, returns the offset where the
 * scan stopped instead: the `<` that interrupted it, or the input length when an unterminated
 * attribute runs to the end. The work is linear in the text between `start` and that offset.
 */
const scanTag = (code: string, start: number): ScannedTag | number => {
  let nameEnd = start + 1

  while (tagNamePattern.test(code[nameEnd] ?? '')) nameEnd++

  const name = code.slice(start + 1, nameEnd)
  const state: TagState = { attributes: [], index: nameEnd, spread: false }

  while (state.index < code.length) {
    state.index = skipWhitespace(code, state.index)

    const char = code[state.index]

    if (char === '>') return finishTag(name, start, state, state.index + 1, false)

    if (char === '/' && code[state.index + 1] === '>') return finishTag(name, start, state, state.index + 2, true)

    if (char === '<') return state.index

    if (char === '{') readSpread(code, state)
    else readAttribute(code, state)
  }

  return code.length
}

/** `value<Type>` and `a<b` are TypeScript, not markup. */
const isTagStart = (code: string, index: number): boolean =>
  isLetter(code[index + 1]) && !tagBlockingPreviousPattern.test(code[index - 1] ?? '')

/**
 * The start of the first end tag for `lowerName` from `from`, in any case and followed by whitespace,
 * `/` or `>` as HTML requires, so an end tag with a longer name doesn't end the element; -1 when none
 * follows. `missing` holds, per name, where a search in this slice found none; a later search from
 * there on finds none either, so it returns at once and many unclosed textareas stay linear.
 */
const endTagIndex = (code: string, lowerName: string, from: number, missing: Map<string, number>): number => {
  if (from >= (missing.get(lowerName) ?? Number.POSITIVE_INFINITY)) return -1

  for (let close = code.indexOf('</', from); close !== -1; close = code.indexOf('</', close + 2)) {
    const after = close + 2 + lowerName.length
    const delimiter = code[after]

    if (
      code.slice(close + 2, after).toLowerCase() === lowerName &&
      (isWhitespace(delimiter) || delimiter === '/' || delimiter === '>')
    )
      return close
  }

  missing.set(lowerName, from)

  return -1
}

/**
 * Skip `<script>`, `<style>` and native `<textarea>` bodies, which hold text rather than tags, and
 * collect style text (at `offset` in the whole input) for color checks. A native textarea's name is
 * all one case; a component such as `Textarea` holds markup. A textarea without an end tag is read as
 * markup, so the rest of the snippet is still checked.
 */
const skipRawText = (
  code: string,
  tag: ScannedTag,
  styleBlocks: StyleBlock[],
  missingEndTags: Map<string, number>,
  offset: number
): number => {
  const lowerName = tag.name.toLowerCase()
  const textarea = lowerName === 'textarea' && (tag.name === lowerName || tag.name === tag.name.toUpperCase())

  if (tag.selfClosing || (lowerName !== 'script' && lowerName !== 'style' && !textarea)) return tag.openEnd

  const close = endTagIndex(code, lowerName, tag.openEnd, missingEndTags)

  if (close === -1 && textarea) return tag.openEnd

  const end = close === -1 ? code.length : close

  if (lowerName === 'style') styleBlocks.push({ start: offset + tag.openEnd, text: code.slice(tag.openEnd, end) })

  return end
}

const skipComment = (code: string, start: number): number => {
  const end = code.indexOf('-->', start + 4)

  return end === -1 ? code.length : end + 3
}

/**
 * JSX passed as a prop, such as `actions={<Button>Invite</Button>}`, is scanned this many levels
 * deep. Each level scans a copy of the previous level's attribute values, which never overlap, so
 * the whole scan stays linear.
 */
const maxNestedMarkupDepth = 3

/** Offsets of the code inside an expression attribute value, from after its `{` to its closing `}`. */
const expressionRange = (code: string, attribute: TagAttribute): { end: number; start: number } | null => {
  if (!attribute.expression || !attribute.raw.includes('<')) return null

  const equals = code.indexOf('=', attribute.start + attribute.name.length)
  const open = equals === -1 ? -1 : skipWhitespace(code, equals + 1)

  return code[open] === '{' ? { end: open + 1 + attribute.raw.length, start: open + 1 } : null
}

/** A tag scanned in a slice that starts at `offset` in the whole input, moved to whole-input offsets. */
const shiftTag = (tag: ScannedTag, offset: number): ScannedTag =>
  offset === 0
    ? tag
    : {
        ...tag,
        attributes: tag.attributes.map(attribute => ({
          ...attribute,
          end: attribute.end + offset,
          start: attribute.start + offset
        })),
        openEnd: tag.openEnd + offset,
        start: tag.start + offset
      }

/**
 * Scan the tags in `code`, a slice that starts at `offset` in the whole input, then the markup inside
 * their expression attributes. A nested level scans its own slice, so a tag that doesn't close inside
 * its attribute value can't read the enclosing tag's attributes.
 *
 * When a `<` turns out not to start a tag, the scan looks again for tags inside the text it read,
 * such as JSX after a quote it misread, until the failed scans together have read as much text as the
 * slice holds. Past that budget it carries on from where each failed scan stopped, so input such as
 * `<a {<a {<a {…}}}<b` doesn't read the same expressions again for every nested `<`. Failed scans
 * read at most the budget plus two passes over the slice, and tags never overlap, so the work is linear.
 */
const scanMarkupSlice = (code: string, offset: number, depth: number, scan: MarkupScan): void => {
  const missingEndTags = new Map<string, number>()
  let retryBudget = code.length
  let next = code.indexOf('<')

  while (next !== -1) {
    let index = next + 1

    if (code.startsWith('<!--', next)) index = skipComment(code, next)
    else if (code[next + 1] === '/' && isLetter(code[next + 2])) {
      let nameEnd = next + 2

      while (tagNamePattern.test(code[nameEnd] ?? '')) nameEnd++

      scan.closingTags.push({ name: code.slice(next + 2, nameEnd), start: offset + next })

      index = nameEnd
    } else if (isTagStart(code, next)) {
      const tag = scanTag(code, next)

      // The rest of this slice is one unterminated tag; the enclosing level carries on after it.
      if (tag === code.length) return

      if (typeof tag === 'number') {
        retryBudget -= tag - next

        if (retryBudget < 0) index = tag
      } else {
        scan.tags.push(shiftTag(tag, offset))

        if (depth < maxNestedMarkupDepth)
          for (const attribute of tag.attributes) {
            const nested = expressionRange(code, attribute)

            if (nested) scanMarkupSlice(code.slice(nested.start, nested.end), offset + nested.start, depth + 1, scan)
          }

        index = skipRawText(code, tag, scan.styleBlocks, missingEndTags, offset)
      }
    }

    next = code.indexOf('<', index)
  }
}

/**
 * Opening and closing tags in source order, including JSX passed in attribute expressions, and
 * `<style>` bodies. Text inside comments, attribute values and raw-text bodies holds no tags.
 */
export const scanMarkup = (code: string): MarkupScan => {
  const scan: MarkupScan = { closingTags: [], styleBlocks: [], tags: [] }

  scanMarkupSlice(code, 0, 0, scan)

  return scan
}

const parseNamedSpecifiers = (text: string, source: string, scan: ImportScan): void => {
  for (const specifier of text.split(',')) {
    const [imported = '', keyword, alias] = specifier.trim().split(/\s+/u)

    if (imported === '' || imported === 'type') continue

    scan.bindings.set(keyword === 'as' && alias ? alias : imported, { imported, source })
  }
}

const parseDefaultOrNamespace = (text: string, source: string, scan: ImportScan): void => {
  for (const part of text.split(',')) {
    const [first = '', keyword, alias] = part.trim().split(/\s+/u)

    if (first === '*' && keyword === 'as' && alias) scan.namespaces.set(alias, source)
    else if (keyword === undefined && isIdentifierChar(first.slice(0, 1)))
      scan.bindings.set(first, { imported: 'default', source })
  }
}

const parseImportClause = (clause: string, source: string, scan: ImportScan): void => {
  const text = clause.trim()

  if (text.startsWith('type ') || text.startsWith('type{')) return

  const braceStart = text.indexOf('{')
  const braceEnd = text.indexOf('}')

  if (braceStart !== -1 && braceEnd > braceStart) {
    parseNamedSpecifiers(text.slice(braceStart + 1, braceEnd), source, scan)

    parseDefaultOrNamespace(`${text.slice(0, braceStart)}${text.slice(braceEnd + 1)}`, source, scan)

    return
  }

  parseDefaultOrNamespace(text, source, scan)
}

const findInRange = (code: string, char: string, start: number, end: number): number => {
  for (let index = start; index < end; index++) {
    if (code[index] === char) return index
  }

  return -1
}

const identifierEnd = (code: string, start: number): number => {
  let index = start

  while (isIdentifierChar(code[index])) index++

  return index
}

/**
 * Replace `//` and `/* *\/` comment text with spaces, keeping newlines and every offset, so braces,
 * commas, and names inside comments never read as specifiers. One linear pass over a bounded clause.
 */
const maskComments = (segment: string): string => {
  const parts: string[] = []
  let index = 0

  while (index < segment.length) {
    const lineComment = segment.startsWith('//', index)

    if (lineComment || segment.startsWith('/*', index)) {
      const terminator = lineComment ? segment.indexOf('\n', index) : segment.indexOf('*/', index + 2)
      let stop = segment.length

      if (terminator !== -1) stop = lineComment ? terminator : terminator + 2

      for (let position = index; position < stop; position++) parts.push(segment[position] === '\n' ? '\n' : ' ')

      index = stop

      continue
    }

    parts.push(segment[index] ?? '')

    index++
  }

  return parts.join('')
}

/** Record each named specifier inside the `{ ... }` of one bounded import clause, with offsets. */
const collectSpecifiers = (code: string, start: number, end: number, source: string, scan: ImportScan): void => {
  const clause = maskComments(code.slice(start, end))
  const open = findInRange(clause, '{', 0, clause.length)
  const close = open === -1 ? -1 : findInRange(clause, '}', open + 1, clause.length)

  if (close === -1) return

  let index = open + 1

  while (index < close) {
    let nameStart = skipWhitespace(clause, index)
    let nameEnd = identifierEnd(clause, nameStart)

    if (clause.slice(nameStart, nameEnd) === 'type' && isWhitespace(clause[nameEnd])) {
      nameStart = skipWhitespace(clause, nameEnd)

      nameEnd = identifierEnd(clause, nameStart)
    }

    if (nameEnd > nameStart && nameEnd <= close)
      scan.specifiers.push({ imported: clause.slice(nameStart, nameEnd), source, start: start + nameStart })

    const comma = findInRange(clause, ',', Math.max(nameEnd, index), close)

    index = comma === -1 ? close : comma + 1
  }
}

const isImportKeyword = (code: string, index: number): boolean =>
  (index === 0 || importPreviousPattern.test(code[index - 1] ?? '')) && importNextPattern.test(code[index + 6] ?? '')

const findModuleQuote = (code: string, start: number): number => {
  const limit = Math.min(code.length, start + maxImportClauseLength)

  for (let index = start; index < limit; index++) {
    if (code[index] === '"' || code[index] === "'") return index
  }

  return -1
}

/**
 * Index just past the module specifier that opens at `start`, or -1 when it doesn't close on its
 * line within the clause limit. Bounding it keeps repeated unterminated specifiers, such as
 * `import \' import \' …`, from each scanning to the end of the input.
 */
const moduleSpecifierEnd = (code: string, start: number): number => {
  const quote = code[start]
  const limit = Math.min(code.length, start + 1 + maxImportClauseLength)
  let index = start + 1

  while (index < limit) {
    const char = code[index]

    if (char === quote) return index + 1

    if (char === '\n' || char === '\r') return -1

    index += char === '\\' ? 2 : 1
  }

  return -1
}

const readImport = (code: string, index: number, scan: ImportScan): void => {
  const cursor = skipWhitespace(code, index + 6)
  const quoteAt = findModuleQuote(code, cursor)

  if (quoteAt === -1) return

  const clause = code.slice(cursor, quoteAt).trimEnd()

  if (clause.length > 0 && !clause.endsWith('from')) return

  const specifierEnd = moduleSpecifierEnd(code, quoteAt)

  if (specifierEnd === -1) return

  const source = innerText(code, quoteAt, specifierEnd)

  scan.sources.push({ source, start: index })

  if (clause.length > 0) {
    parseImportClause(clause.slice(0, -4), source, scan)

    collectSpecifiers(code, cursor, quoteAt, source, scan)
  }
}

/** Collect static import bindings; the bounded clause scan keeps repeated `import` text linear. */
export const scanImports = (code: string): ImportScan => {
  const scan: ImportScan = { bindings: new Map(), namespaces: new Map(), sources: [], specifiers: [] }
  let index = code.indexOf('import')

  while (index !== -1) {
    if (isImportKeyword(code, index)) readImport(code, index, scan)

    index = code.indexOf('import', index + 6)
  }

  return scan
}

/** Whether an import source is a Lumen package or one of its subpaths. */
export const isLumenSource = (source: string): boolean =>
  source === '@santi020k/lumen' || source.startsWith('@santi020k/lumen-') || source.startsWith('@santi020k/lumen/')

/**
 * The Lumen export a JSX or Astro tag renders, such as `Button` for `<Action>` after
 * `import { Button as Action }`, or for `<Lumen.Button>` after `import * as Lumen`. Null for
 * application components, default imports and native elements.
 */
export const lumenImportBinding = (imports: ImportScan, tagName: string): ImportBinding | null => {
  const dot = tagName.indexOf('.')
  const binding = dot === -1 ? imports.bindings.get(tagName) : undefined
  const source = binding?.source ?? (dot === -1 ? undefined : imports.namespaces.get(tagName.slice(0, dot)))
  const imported = binding?.imported ?? tagName.slice(dot + 1)

  return source && isLumenSource(source) && imported !== 'default' ? { source, imported } : null
}

export const lumenImportName = (imports: ImportScan, tagName: string): string | null =>
  lumenImportBinding(imports, tagName)?.imported ?? null

const astroComponentPrefix = '@santi020k/lumen-astro/components/'

/** The component a default import from `@santi020k/lumen-astro/components/<Name>.astro` renders. */
const astroComponentName = (imports: ImportScan, tagName: string): string | null => {
  const binding = imports.bindings.get(tagName)

  if (binding?.imported !== 'default' || !binding.source.startsWith(astroComponentPrefix)) return null

  const file = binding.source.slice(astroComponentPrefix.length)

  return file.endsWith('.astro') ? file.slice(0, -'.astro'.length) : file
}

/**
 * The key lumen_get_project and lumen_validate's new-variant rule share for a rendered component:
 * the tag name for `lumen-*` custom elements, otherwise the Lumen export the tag imports.
 */
export const lumenComponentKey = (imports: ImportScan, tagName: string): string | null =>
  tagName.startsWith('lumen-') ? tagName : (lumenImportName(imports, tagName) ?? astroComponentName(imports, tagName))

/** Props whose literal values choose a component's look; lumen_get_project and lumen_validate compare them. */
const variantPropNames = ['appearance', 'density', 'layout', 'size', 'tone', 'variant'] as const

export type VariantPropName = (typeof variantPropNames)[number]

export const isVariantProp = (name: string): name is VariantPropName =>
  variantPropNames.some(candidate => candidate === name)

const maxDynamicValueLength = 40

/**
 * A variant-like value as written: the literal, `{expression}` for a dynamic value, or null for a
 * bare boolean attribute. Dynamic keys start with `{`, which no literal value does.
 */
export const variantValue = (attribute: TagAttribute): string | null => {
  if (attribute.value !== null) return attribute.value

  if (!attribute.expression) return null

  const raw = attribute.raw.trim()

  if (raw.length > maxDynamicValueLength * 4) return '{…}'

  const expression = raw.split(/\s+/u).join(' ')

  return expression.length > maxDynamicValueLength ? '{…}' : `{${expression}}`
}

export const isDynamicValue = (value: string): boolean => value.startsWith('{')

// Elements without content, and class names that keep text for screen readers only.
const voidElements = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'source',
  'track',
  'wbr'
])
const hiddenTextClassMarkers = ['sr-only', 'visually-hidden']
const maxEntityLength = 10

// Text inside these elements is never rendered as visible content.
const unrenderedTextElements = new Set(['desc', 'script', 'style', 'template', 'title'])

const isTextHidden = (tag: ScannedTag): boolean =>
  unrenderedTextElements.has(tag.name) ||
  tag.name === 'VisuallyHidden' ||
  tag.name === 'lumen-visually-hidden' ||
  tag.attributes.some(
    entry =>
      entry.name === 'hidden' ||
      ((entry.name === 'class' || entry.name === 'className') &&
        hiddenTextClassMarkers.some(marker => entry.raw.includes(marker)))
  )

interface OpenElements {
  /** Open elements per name, so a closing tag with no open match returns without a search. */
  counts: Map<string, number>
  hidden: number
  names: { hidden: boolean; name: string }[]
}

/** Index just past `&name;` or `&#123;` starting at `start`, or -1 when no entity starts there. */
const entityEnd = (markup: string, start: number): number => {
  const limit = Math.min(markup.length, start + maxEntityLength)

  for (let index = start + 1; index < limit; index++) {
    const char = markup[index]

    if (char === ';') return index > start + 1 ? index + 1 : -1

    if (!isIdentifierChar(char) && char !== '#') return -1
  }

  return -1
}

/**
 * Close the innermost open element with this name and every element opened inside it. The search
 * runs only when a match is open and walks only over the elements it closes, so each element is
 * visited a bounded number of times.
 */
const closeElement = (open: OpenElements, name: string): void => {
  if ((open.counts.get(name) ?? 0) === 0) return

  let match = open.names.length - 1

  while (match >= 0 && open.names[match]?.name !== name) match--

  if (match === -1) return

  for (const element of open.names.splice(match)) {
    open.counts.set(element.name, (open.counts.get(element.name) ?? 1) - 1)

    if (element.hidden) open.hidden--
  }
}

/** Index just past the closing tag `</name ...>` that starts at `start`. */
const readClosingTag = (markup: string, start: number, open: OpenElements): number => {
  let nameEnd = start + 2

  while (tagNamePattern.test(markup[nameEnd] ?? '')) nameEnd++

  closeElement(open, markup.slice(start + 2, nameEnd))

  const close = markup.indexOf('>', nameEnd)

  return close === -1 ? markup.length : close + 1
}

/** Index just past one opening tag, recording it as open unless it has no content. Null when unreadable. */
const readOpeningTag = (markup: string, start: number, open: OpenElements, parts: string[]): number | null => {
  const tag = scanTag(markup, start)

  if (typeof tag === 'number') return null

  const name = tag.name.toLowerCase()

  if (!tag.selfClosing && !voidElements.has(name)) {
    const hidden = isTextHidden(tag)

    open.names.push({ hidden, name: tag.name })
    open.counts.set(tag.name, (open.counts.get(tag.name) ?? 0) + 1)

    if (hidden) open.hidden++
  }

  if (name === 'br') parts.push(' ')

  return tag.openEnd
}

/** Index just past the markup that starts with `<` at `start`, or null when it isn't readable markup. */
const readAngle = (markup: string, start: number, open: OpenElements, parts: string[]): number | null => {
  if (markup.startsWith('<!--', start)) return skipComment(markup, start)

  // JSX fragments.
  if (markup.startsWith('<>', start)) return start + 2

  if (markup.startsWith('</>', start)) return start + 3

  if (markup[start + 1] === '/' && isLetter(markup[start + 2])) return readClosingTag(markup, start, open)

  return isLetter(markup[start + 1]) ? readOpeningTag(markup, start, open, parts) : null
}

/**
 * The text a reader sees in a bounded markup fragment, such as a button's children: nested element
 * text included, VisuallyHidden and `sr-only` text left out, string literal expressions resolved.
 * Null when the visible text depends on an expression or the markup can't be read. One linear pass;
 * callers bound the fragment.
 */
export const staticTextContent = (markup: string): string | null => {
  const parts: string[] = []
  const open: OpenElements = { counts: new Map(), hidden: 0, names: [] }
  let index = 0

  while (index < markup.length) {
    const char = markup[index] ?? ''

    if (char === '<') {
      const next = readAngle(markup, index, open, parts)

      if (next === null) return null

      index = next

      continue
    }

    if (char === '{') {
      const end = skipExpression(markup, index)
      const expression = markup.slice(index + 1, Math.max(index + 1, end - 1)).trim()
      const isComment = expression.startsWith('/*') && expression.endsWith('*/')

      if (expression !== '' && !isComment && open.hidden === 0) {
        const literal = stringLiteralValue(expression)

        if (literal === null) return null

        parts.push(literal)
      }

      index = end

      continue
    }

    const entity = char === '&' ? entityEnd(markup, index) : -1

    if (open.hidden === 0) parts.push(entity === -1 ? char : ' ')

    index = entity === -1 ? index + 1 : entity
  }

  return parts.join('')
}

/** Lowercase letters and digits separated by single spaces, for comparing accessible names. */
export const normalizedName = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

export const lineStarts = (code: string): number[] => {
  const starts = [0]

  for (let index = code.indexOf('\n'); index !== -1; index = code.indexOf('\n', index + 1)) starts.push(index + 1)

  return starts
}

export const positionOf = (starts: readonly number[], offset: number): { column: number; line: number } => {
  let low = 0
  let high = starts.length - 1

  while (low < high) {
    const middle = Math.ceil((low + high) / 2)

    if ((starts[middle] ?? 0) <= offset) low = middle
    else high = middle - 1
  }

  return { column: offset - (starts[low] ?? 0) + 1, line: low + 1 }
}
