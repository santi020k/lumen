/** Complete ES import statements from catalog import text and examples, one single-line statement each. */

interface ParsedImports {
  /** True when the text ends inside an import statement, such as a lone `import {` line. */
  incomplete: boolean
  statements: string[]
}

const isQuote = (char: string): boolean => char === "'" || char === '"'

/**
 * Whether a trimmed line ends an import statement with its module specifier: `… from 'x'`, or a bare
 * `import 'x'` when the line also starts the statement.
 */
const endsStatement = (line: string, startsStatement: boolean): boolean => {
  const body = line.endsWith(';') ? line.slice(0, -1).trimEnd() : line
  const quote = body.charAt(body.length - 1)

  if (!isQuote(quote) || body.length < 2) return false

  const opening = body.lastIndexOf(quote, body.length - 2)

  if (opening === -1) return false

  const head = body.slice(0, opening).trimEnd()

  return (startsStatement && head === 'import') || head === 'from' || head.endsWith(' from') || head.endsWith('}from')
}

const startsImport = (line: string): boolean =>
  line.startsWith('import') &&
  (line.length === 'import'.length ||
    line.startsWith('import ') ||
    line.startsWith('import{') ||
    isQuote(line.charAt('import'.length)))

// Joining trimmed lines with spaces keeps `{ A, B }` spacing; a trailing comma before `}` is dropped.
const joinStatement = (lines: readonly string[]): string => lines.join(' ').replaceAll(', }', ' }')

/**
 * Read the leading import statements of `source`. Multi-line statements are joined into one line.
 * Blank lines are skipped and the first other line that is not part of an import ends the scan.
 */
export const parseImportStatements = (source: string): ParsedImports => {
  const statements: string[] = []
  let pending: string[] = []

  for (const rawLine of source.split('\n')) {
    const line = rawLine.trim()

    if (line === '') continue

    if (pending.length === 0 && !startsImport(line)) break

    pending.push(line)

    if (endsStatement(line, pending.length === 1)) {
      statements.push(joinStatement(pending))

      pending = []
    }
  }

  return { incomplete: pending.length > 0, statements }
}

/**
 * Import statements for a framework contract. Older snapshots kept only the first line of a
 * multi-line import, such as `import {`; those fall back to the imports at the top of the example.
 */
export const resolveImportStatements = (importStatement: string, example = ''): string[] => {
  const declared = parseImportStatements(importStatement)

  if (!declared.incomplete && declared.statements.length > 0) return declared.statements

  const fromExample = parseImportStatements(example)

  if (fromExample.statements.length > 0) return fromExample.statements

  return declared.statements
}

interface NamedImport {
  module: string
  names: string[]
}

/** `import { A, B as C } from 'x'` as its module and specifiers; anything else, such as `import type`, is undefined. */
const readNamedImport = (statement: string): NamedImport | undefined => {
  const body = statement.endsWith(';') ? statement.slice(0, -1).trimEnd() : statement

  if (!body.startsWith('import {') && !body.startsWith('import{')) return undefined

  const close = body.indexOf('}')

  if (close === -1) return undefined

  const rest = body.slice(close + 1).trimStart()

  if (!rest.startsWith('from')) return undefined

  const specifier = rest.slice('from'.length).trim()
  const quote = specifier.charAt(0)

  if (!isQuote(quote) || specifier.length < 2 || !specifier.endsWith(quote)) return undefined

  const names = body
    .slice(body.indexOf('{') + 1, close)
    .split(',')
    .map(name => name.trim())
    .filter(Boolean)

  return { module: specifier.slice(1, -1), names }
}

/**
 * One statement per module for `import { … } from` lines, in first-seen order of modules and names.
 * `keepName` drops named specifiers, and a statement left with none; other statements, such as
 * stylesheet or type-only imports, are deduplicated as written.
 */
export const mergeImportStatements = (
  statements: readonly string[],
  keepName: (module: string, name: string) => boolean = () => true
): string[] => {
  const merged: { module?: string; statement?: string }[] = []
  const named = new Map<string, string[]>()
  const verbatim = new Set<string>()

  for (const raw of statements) {
    const statement = raw.trim()

    if (statement === '') continue

    const read = readNamedImport(statement)
    const parsed = read && { module: read.module, names: read.names.filter(name => keepName(read.module, name)) }

    if (parsed?.names.length === 0) continue

    if (!parsed) {
      if (!verbatim.has(statement)) merged.push({ statement })

      verbatim.add(statement)

      continue
    }

    const names = named.get(parsed.module)

    if (!names) {
      named.set(parsed.module, [...parsed.names])
      merged.push({ module: parsed.module })

      continue
    }

    for (const name of parsed.names) if (!names.includes(name)) names.push(name)
  }

  return merged.map(entry =>
    entry.module === undefined
      ? (entry.statement ?? '')
      : `import { ${(named.get(entry.module) ?? []).join(', ')} } from '${entry.module}'`
  )
}
