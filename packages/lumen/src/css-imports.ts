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

// Scan once, skipping comments and strings such as content: '@import "example.css"'.
export const readCssImports = (source: string): string[] => {
  if (!source.includes('@import')) return []

  const specifiers: string[] = []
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

    cursor = skipCssWhitespace(source, cursor + 7)
    const url = source.startsWith('url(', cursor)

    if (url) cursor = skipCssWhitespace(source, cursor + 4)

    if (source[cursor] === '"' || source[cursor] === "'") {
      const end = quoteEnd(source, cursor)

      if (end === source.length) break
      specifiers.push(source.slice(cursor + 1, end))
      cursor = end + 1
    } else if (url) {
      const start = cursor

      while (
        cursor < source.length &&
        !cssWhitespace.has(source.charAt(cursor)) &&
        !'();'.includes(source.charAt(cursor))
      ) {
        cursor += 1
      }

      if (cursor > start && source[skipCssWhitespace(source, cursor)] === ')') {
        specifiers.push(source.slice(start, cursor))
      }
    }
  }

  return specifiers
}
