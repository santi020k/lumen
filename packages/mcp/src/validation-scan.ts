/** Linear scanners for markup and imports in Astro, JSX/TSX and HTML snippets. */

export interface TagAttribute {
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

export interface MarkupScan {
  styleBlocks: StyleBlock[]
  tags: ScannedTag[]
}

interface ImportBinding {
  imported: string
  source: string
}

/** One named import specifier and the offset of its imported name. */
export interface ImportSpecifier {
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
    state.attributes.push({ expression: false, name, raw: '', start: nameStart, value: null })

    state.index = index

    return
  }

  const value = readAttributeValue(code, skipWhitespace(code, index + 1))

  state.attributes.push({ expression: value.expression, name, raw: value.raw, start: nameStart, value: value.value })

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
 * Parse one opening tag starting at `<`. Returns null when the text is not a tag, and `eof` when an
 * unterminated attribute runs to the end, so callers stop instead of scanning the same tail again.
 */
const scanTag = (code: string, start: number): ScannedTag | 'eof' | null => {
  let nameEnd = start + 1

  while (tagNamePattern.test(code[nameEnd] ?? '')) nameEnd++

  const name = code.slice(start + 1, nameEnd)
  const state: TagState = { attributes: [], index: nameEnd, spread: false }

  while (state.index < code.length) {
    state.index = skipWhitespace(code, state.index)

    const char = code[state.index]

    if (char === '>') return finishTag(name, start, state, state.index + 1, false)

    if (char === '/' && code[state.index + 1] === '>') return finishTag(name, start, state, state.index + 2, true)

    if (char === '<') return null

    if (char === '{') readSpread(code, state)
    else readAttribute(code, state)
  }

  return 'eof'
}

/** `value<Type>` and `a<b` are TypeScript, not markup. */
const isTagStart = (code: string, index: number): boolean =>
  isLetter(code[index + 1]) && !tagBlockingPreviousPattern.test(code[index - 1] ?? '')

/** Skip `<script>` and `<style>` bodies, collecting style text for color checks. */
const skipRawText = (code: string, tag: ScannedTag, styleBlocks: StyleBlock[]): number => {
  const lowerName = tag.name.toLowerCase()

  if (tag.selfClosing || (lowerName !== 'script' && lowerName !== 'style')) return tag.openEnd

  const close = code.indexOf(`</${tag.name}`, tag.openEnd)
  const end = close === -1 ? code.length : close

  if (lowerName === 'style') styleBlocks.push({ start: tag.openEnd, text: code.slice(tag.openEnd, end) })

  return end
}

const skipComment = (code: string, start: number): number => {
  const end = code.indexOf('-->', start + 4)

  return end === -1 ? code.length : end + 3
}

export const scanMarkup = (code: string): MarkupScan => {
  const scan: MarkupScan = { styleBlocks: [], tags: [] }
  let next = code.indexOf('<')

  while (next !== -1) {
    let index = next + 1

    if (code.startsWith('<!--', next)) index = skipComment(code, next)
    else if (isTagStart(code, next)) {
      const tag = scanTag(code, next)

      if (tag === 'eof') break

      if (tag) {
        scan.tags.push(tag)

        index = skipRawText(code, tag, scan.styleBlocks)
      }
    }

    next = code.indexOf('<', index)
  }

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

const readImport = (code: string, index: number, scan: ImportScan): void => {
  const cursor = skipWhitespace(code, index + 6)
  const quoteAt = findModuleQuote(code, cursor)

  if (quoteAt === -1) return

  const source = innerText(code, quoteAt, skipString(code, quoteAt))
  const clause = code.slice(cursor, quoteAt).trimEnd()

  if (clause.length > 0 && !clause.endsWith('from')) return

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
