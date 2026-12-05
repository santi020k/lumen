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
