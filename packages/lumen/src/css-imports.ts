const cssWhitespace = new Set([' ', '\t', '\n', '\r', '\f'])

const skipCssWhitespace = (source: string, start: number): number => {
  let index = start

  while (index < source.length && cssWhitespace.has(source.charAt(index))) index += 1

  return index
}

const quoteEnd = (source: string, start: number): number => {
  const quote = source[start]

  for (let index = start + 1; index < source.length; index += 1) {
    if (source[index] === quote) return index
    if (source[index] === '\\') index += 1
  }

  return source.length
}

interface CssImportStatement {
  specifier: string
  /** Offset of `@import`. */
  start: number
  /** Offset after the closing `;`, or after the last character read when the statement is not plain. */
  end: number
  /** True when nothing but `;` follows the path: no media query, layer, or supports condition. */
  plain: boolean
}

// Reads what follows the path. Only `;` or the end of the source keeps the statement unconditional.
const closeStatement = (source: string, cursor: number, url: boolean): { end: number; plain: boolean } => {
  let index = skipCssWhitespace(source, cursor)

  if (url) {
    if (source[index] !== ')') return { end: index, plain: false }

    index = skipCssWhitespace(source, index + 1)
  }

  if (source[index] === ';') return { end: index + 1, plain: true }

  return index === source.length ? { end: index, plain: true } : { end: index, plain: false }
}

// Scan once, skipping comments and strings such as content: '@import "example.css"'.
export const readCssImportStatements = (source: string): CssImportStatement[] => {
  if (!source.includes('@import')) return []

  const statements: CssImportStatement[] = []
  let cursor = 0

  while (cursor < source.length) {
    if (source.startsWith('/*', cursor)) {
      const close = source.indexOf('*/', cursor + 2)

      if (close < 0) break
      cursor = close + 2
      continue
    }

    if (source[cursor] === '"' || source[cursor] === "'") {
      cursor = quoteEnd(source, cursor) + 1
      continue
    }

    if (!source.startsWith('@import', cursor)) {
      cursor += 1
      continue
    }

    const start = cursor

    cursor = skipCssWhitespace(source, cursor + 7)
    const url = source.startsWith('url(', cursor)

    if (url) cursor = skipCssWhitespace(source, cursor + 4)

    if (source[cursor] === '"' || source[cursor] === "'") {
      const end = quoteEnd(source, cursor)

      if (end === source.length) break
      statements.push({ specifier: source.slice(cursor + 1, end), start, ...closeStatement(source, end + 1, url) })
      cursor = end + 1
    } else if (url) {
      const pathStart = cursor

      while (
        cursor < source.length &&
        !cssWhitespace.has(source.charAt(cursor)) &&
        !'();'.includes(source.charAt(cursor))
      ) {
        cursor += 1
      }

      if (cursor > pathStart && source[skipCssWhitespace(source, cursor)] === ')') {
        statements.push({ specifier: source.slice(pathStart, cursor), start, ...closeStatement(source, cursor, true) })
      }
    }
  }

  return statements
}

export const readCssImports = (source: string): string[] =>
  readCssImportStatements(source).map(statement => statement.specifier)
