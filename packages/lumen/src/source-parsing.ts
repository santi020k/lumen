import { lstat, readdir } from 'node:fs/promises'
import { extname, resolve } from 'node:path'

// Shared source scanning helpers for the Lumen CLI migrations and diagnostics.
// cspell:words swiftpm

const SOURCE_EXTENSIONS = new Set([
  '.astro',
  '.htm',
  '.html',
  '.js',
  '.jsx',
  '.ts',
  '.tsx'
])

const IGNORED_DIRECTORIES = new Set([
  '.astro',
  '.build',
  '.cache',
  '.expo',
  '.git',
  '.next',
  '.output',
  '.swiftpm',
  '.turbo',
  '.vercel',
  '.wrangler',
  'DerivedData',
  'Pods',
  'build',
  'coverage',
  'dist',
  'node_modules',
  'vendor'
])

interface ImportStatement {
  clause: string
  end: number
  module: string
  quote: '\'' | '"'
  semicolon: boolean
  start: number
}

interface NamedImport {
  imported: string
  local: string
  source: string
  typeOnly: boolean
}

interface ParsedNamedImports {
  close: number
  complete: boolean
  imports: NamedImport[]
  open: number
}

interface MarkupAttribute {
  end: number
  name: string
  nameEnd: number
  nameStart: number
  start: number
  value: string | undefined
  valueKind: 'boolean' | 'expression' | 'literal'
}

interface ParsedMarkupAttribute {
  attribute?: MarkupAttribute
  cursor: number
}

const isIdentifierCharacter = (value: string | undefined): boolean => Boolean(value && /[\w$]/u.test(value))
const isQuote = (value: string | undefined): value is '\'' | '"' | '`' => value === '\'' || value === '"' || value === '`'

const hasKeywordBoundary = (
  source: string,
  start: number,
  keyword: string
): boolean => !isIdentifierCharacter(source[start - 1]) &&
  !isIdentifierCharacter(source[start + keyword.length])

const isSafeImportClause = (clause: string): boolean => !clause.includes(';') &&
  !clause.includes('\'') &&
  !clause.includes('"') &&
  !/\bexport\b/u.test(clause)

const isImportContext = (
  source: string,
  importStart: number,
  fromStart: number,
  moduleStart: number
): boolean => {
  if (fromStart < 0 || importStart < 0) return false

  if (!hasKeywordBoundary(source, importStart, 'import')) return false

  if (!hasKeywordBoundary(source, fromStart, 'from')) return false

  const lineStart = source.lastIndexOf('\n', importStart) + 1

  if (source.slice(lineStart, importStart).trim() !== '') return false

  const clause = source.slice(importStart + 'import'.length, fromStart)

  if (!isSafeImportClause(clause)) return false

  return source.slice(fromStart + 'from'.length, moduleStart).trim() === ''
}

export const findImportStatements = (
  source: string,
  module: string
): ImportStatement[] => {
  const statements: ImportStatement[] = []

  for (const quote of ['\'', '"'] as const) {
    const needle = `${quote}${module}${quote}`
    let moduleStart = source.indexOf(needle)

    while (moduleStart >= 0) {
      const fromStart = source.lastIndexOf('from', moduleStart)

      const importStart =
        fromStart >= 0 ? source.lastIndexOf('import', fromStart) : -1

      if (isImportContext(source, importStart, fromStart, moduleStart)) {
        const afterModule = moduleStart + needle.length
        const semicolon = source[afterModule] === ';'

        statements.push({
          clause: source.slice(importStart + 'import'.length, fromStart).trim(),
          end: afterModule + (semicolon ? 1 : 0),
          module,
          quote,
          semicolon,
          start: importStart
        })
      }

      moduleStart = source.indexOf(needle, moduleStart + needle.length)
    }
  }

  return statements.sort((left, right) => left.start - right.start)
}

export const parseNamedImports = (clause: string): ParsedNamedImports | undefined => {
  const open = clause.indexOf('{')
  const close = clause.lastIndexOf('}')

  if (open < 0 || close <= open) return undefined

  const sources = clause
    .slice(open + 1, close)
    .split(',')
    .map(source => source.trim())
    .filter(Boolean)

  const imports = sources.flatMap(source => {
    const match =
      /^(type\s+)?([A-Za-z_$][\w$]*)(?:\s+as\s+([A-Za-z_$][\w$]*))?$/u.exec(
        source
      )

    return match?.[2] ?
      [
        {
          imported: match[2],
          local: match[3] ?? match[2],
          source,
          typeOnly: Boolean(match[1])
        }
      ] :
      []
  })

  return { close, complete: imports.length === sources.length, imports, open }
}

export const findBalancedEnd = (
  source: string,
  start: number,
  opening: string,
  closing: string
): number => {
  let depth = 0
  let quote: '\'' | '"' | '`' | undefined

  for (let index = start; index < source.length; index += 1) {
    const character = source[index]

    if (quote) {
      if (character === '\\') {
        index += 1
      } else if (character === quote) {
        quote = undefined
      }

      continue
    }

    if (isQuote(character)) {
      quote = character
    } else if (character === opening) {
      depth += 1
    } else if (character === closing) {
      depth -= 1

      if (depth === 0) return index + 1
    }
  }

  return source.length
}

const skipWhitespace = (source: string, start: number, end: number): number => {
  let cursor = start

  while (cursor < end && /\s/u.test(source[cursor] ?? '')) cursor += 1

  return cursor
}

const findQuotedEnd = (
  source: string,
  start: number,
  end: number,
  quote: '\'' | '"'
): number => {
  let cursor = start

  while (cursor < end && source[cursor] !== quote)
    cursor += source[cursor] === '\\' ? 2 : 1

  return cursor
}

const createAttribute = (
  start: number,
  nameEnd: number,
  name: string,
  end: number,
  value: string | undefined,
  valueKind: MarkupAttribute['valueKind']
): MarkupAttribute => ({
  end,
  name,
  nameEnd,
  nameStart: start,
  start,
  value,
  valueKind
})

const parseMarkupAttributeValue = (
  source: string,
  attributeStart: number,
  nameEnd: number,
  name: string,
  valueStart: number,
  end: number
): ParsedMarkupAttribute => {
  const character = source[valueStart]

  if (character === '\'' || character === '"') {
    const contentStart = valueStart + 1
    const contentEnd = findQuotedEnd(source, contentStart, end, character)
    const cursor = Math.min(contentEnd + 1, end)

    return {
      attribute: createAttribute(
        attributeStart,
        nameEnd,
        name,
        cursor,
        source.slice(contentStart, contentEnd),
        'literal'
      ),
      cursor
    }
  }

  if (character === '{') {
    const cursor = findBalancedEnd(source, valueStart, '{', '}')

    return {
      attribute: createAttribute(
        attributeStart,
        nameEnd,
        name,
        cursor,
        source.slice(valueStart + 1, cursor - 1).trim(),
        'expression'
      ),
      cursor
    }
  }

  let cursor = valueStart

  while (cursor < end && /[^\s>]/u.test(source[cursor] ?? '')) cursor += 1

  return {
    attribute: createAttribute(
      attributeStart,
      nameEnd,
      name,
      cursor,
      source.slice(valueStart, cursor),
      'literal'
    ),
    cursor
  }
}

const parseMarkupAttribute = (
  source: string,
  start: number,
  end: number
): ParsedMarkupAttribute => {
  if (source[start] === '{') {
    const cursor = findBalancedEnd(source, start, '{', '}')
    const expression = source.slice(start + 1, cursor - 1).trim()

    return expression === 'size' ?
      {
        attribute: createAttribute(
          start,
          start + 1,
          'size',
          cursor,
          expression,
          'expression'
        ),
        cursor
      } :
      { cursor }
  }

  let nameEnd = start

  while (nameEnd < end && /[^\s=/>]/u.test(source[nameEnd] ?? '')) nameEnd += 1

  const name = source.slice(start, nameEnd)
  const equalsStart = skipWhitespace(source, nameEnd, end)

  if (source[equalsStart] !== '=') {
    return {
      attribute: createAttribute(
        start,
        nameEnd,
        name,
        equalsStart,
        undefined,
        'boolean'
      ),
      cursor: equalsStart
    }
  }

  const valueStart = skipWhitespace(source, equalsStart + 1, end)

  return parseMarkupAttributeValue(
    source,
    start,
    nameEnd,
    name,
    valueStart,
    end
  )
}

export const parseMarkupAttributes = (
  source: string,
  start: number,
  end: number
): MarkupAttribute[] => {
  const attributes: MarkupAttribute[] = []
  let cursor = start

  while (cursor < end) {
    cursor = skipWhitespace(source, cursor, end)

    if (cursor >= end || source[cursor] === '/' || source[cursor] === '>')
      break

    const parsed = parseMarkupAttribute(source, cursor, end)

    if (parsed.attribute) attributes.push(parsed.attribute)

    cursor = parsed.cursor
  }

  return attributes
}

const isMarkupQuoteStart = (
  character: string | undefined,
  braceDepth: number
): character is '\'' | '"' | '`' => isQuote(character) && (character !== '`' || braceDepth > 0)

const advanceQuotedSource = (
  character: string | undefined,
  quote: '\'' | '"' | '`'
): { close: boolean, skip: boolean } => ({
  close: character === quote,
  skip: character === '\\'
})

const getMarkupBoundary = (
  character: string | undefined,
  braceDepth: number,
  rejectNestedTags: boolean,
  index: number
): number | undefined => {
  if (braceDepth !== 0) return undefined

  if (character === '>') return index

  return character === '<' && rejectNestedTags ? -1 : undefined
}

export const findMarkupTagEnd = (source: string, start: number, rejectNestedTags = false): number => {
  let braceDepth = 0
  let quote: '\'' | '"' | '`' | undefined

  for (let index = start; index < source.length; index += 1) {
    const character = source[index]

    if (quote) {
      const quoted = advanceQuotedSource(character, quote)

      if (quoted.skip) index += 1

      if (quoted.close) quote = undefined

      continue
    }

    if (isMarkupQuoteStart(character, braceDepth)) quote = character
    else if (character === '{') braceDepth += 1
    else if (character === '}') braceDepth = Math.max(0, braceDepth - 1)
    else {
      const boundary = getMarkupBoundary(character, braceDepth, rejectNestedTags, index)

      if (boundary !== undefined) return boundary
    }
  }

  return source.length
}

export const getTagNameEnd = (source: string, start: number): number => {
  let end = start

  while (/[\w:.-]/u.test(source[end] ?? '')) end += 1

  return end
}

export const getMarkupStart = (source: string, file: string): number => {
  if (!file.endsWith('.astro')) return 0

  const opening = /^(?:\uFEFF)?\s*---\s*(?:\r?\n|$)/u.exec(source)

  if (!opening) return 0

  const closing = source.indexOf('\n---', opening[0].length)

  return closing < 0 ? source.length : closing + '\n---'.length
}

export const discoverSourceFiles = async (
  path: string, extensions: ReadonlySet<string> = SOURCE_EXTENSIONS
): Promise<string[]> => {
  const details = await lstat(path)

  if (details.isSymbolicLink()) return []

  if (details.isFile())
    return extensions.has(extname(path)) ? [path] : []

  const entries = await readdir(path, { withFileTypes: true })

  const nested = await Promise.all(
    entries
      .filter(
        entry => !entry.isDirectory() || !IGNORED_DIRECTORIES.has(entry.name)
      )
      .map(entry => discoverSourceFiles(resolve(path, entry.name), extensions))
  )

  return nested.flat().sort()
}
