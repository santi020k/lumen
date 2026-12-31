import type { Node, ScriptKind, SourceFile } from 'typescript'

import { readCssImportStatements } from './css-imports.js'
import { findMarkupTagEnd } from './source-parsing.js'
import { ts } from './typescript-runtime.js'

/** A live stylesheet import found by a parser, never by matching text inside comments or strings. */
export interface StyleImportStatement {
  specifier: string
  /** Offset of the statement's first character in the source. */
  start: number
  /** Offset after the statement's last character. */
  end: number
  /** A side-effect import with no bindings, attributes, media query, layer, or dynamic call. */
  plain: boolean
  /** The statement is module or stylesheet code, not markup content, so `lumen doctor --fix` may edit it. */
  editable: boolean
}

const scriptKind = (file: string): ScriptKind => {
  if (file.endsWith('.tsx')) return ts().ScriptKind.TSX

  if (file.endsWith('.jsx')) return ts().ScriptKind.JSX

  if (/\.[cm]?js$/u.test(file)) return ts().ScriptKind.JS

  return ts().ScriptKind.TS
}

const readScriptImports = (
  body: string,
  offset: number,
  kind: ScriptKind,
  editable: boolean
): StyleImportStatement[] => {
  const found: StyleImportStatement[] = []

  try {
    const parsed: SourceFile = ts().createSourceFile(
      'lumen-style-imports.tsx',
      body,
      ts().ScriptTarget.Latest,
      false,
      kind
    )

    const visit = (node: Node): void => {
      if (ts().isImportDeclaration(node) && ts().isStringLiteral(node.moduleSpecifier)) {
        found.push({
          editable,
          end: offset + node.end,
          plain: !node.importClause && !node.attributes,
          specifier: node.moduleSpecifier.text,
          start: offset + node.getStart(parsed)
        })
      } else if (ts().isCallExpression(node) && node.expression.kind === ts().SyntaxKind.ImportKeyword) {
        const [argument] = node.arguments

        if (argument && ts().isStringLiteralLike(argument)) {
          found.push({
            editable: false,
            end: offset + node.end,
            plain: false,
            specifier: argument.text,
            start: offset + node.getStart(parsed)
          })
        }
      }

      ts().forEachChild(node, visit)
    }

    visit(parsed)
  } catch (error: unknown) {
    // Pathologically deep input can exhaust the stack. Report nothing rather than guess.
    if (!(error instanceof RangeError)) throw error

    return []
  }

  return found
}

const readStylesheetImports = (body: string, offset: number, editable: boolean): StyleImportStatement[] =>
  readCssImportStatements(body).map(statement => ({
    editable,
    end: offset + statement.end,
    plain: statement.plain,
    specifier: statement.specifier,
    start: offset + statement.start
  }))

const rawTextName = (source: string, open: number): 'script' | 'style' | undefined => {
  for (const name of ['script', 'style'] as const) {
    const after = source[open + 1 + name.length] ?? ''

    if (source.slice(open + 1, open + 1 + name.length).toLowerCase() === name && !/[\w:-]/u.test(after)) return name
  }

  return undefined
}

const closingTag = (source: string, from: number, name: string): number => {
  let index = source.indexOf('</', from)

  while (index >= 0 && source.slice(index + 2, index + 2 + name.length).toLowerCase() !== name) {
    index = source.indexOf('</', index + 2)
  }

  return index < 0 ? source.length : index
}

/** Reads imports inside `<script>` and `<style>` elements, skipping HTML comments and plain text. */
const readMarkupImports = (source: string, start: number): StyleImportStatement[] => {
  const found: StyleImportStatement[] = []
  let cursor = start

  while (cursor < source.length) {
    const open = source.indexOf('<', cursor)

    if (open < 0) break

    if (source.startsWith('<!--', open)) {
      const close = source.indexOf('-->', open + 4)

      if (close < 0) break

      cursor = close + 3
      continue
    }

    const name = rawTextName(source, open)

    if (!name) {
      cursor = open + 1
      continue
    }

    const tagEnd = findMarkupTagEnd(source, open + 1 + name.length)

    if (tagEnd < 0 || tagEnd >= source.length) break

    if (source[tagEnd - 1] === '/') {
      cursor = tagEnd + 1
      continue
    }

    const contentStart = tagEnd + 1
    const contentEnd = closingTag(source, contentStart, name)
    const content = source.slice(contentStart, contentEnd)

    found.push(
      ...(name === 'style'
        ? readStylesheetImports(content, contentStart, false)
        : readScriptImports(content, contentStart, ts().ScriptKind.TS, false))
    )

    cursor = contentEnd + 2
  }

  return found
}

const astroOpening = /^\s*---\s*(?:\r?\n|$)/u

/**
 * Lists the stylesheet imports a file really loads, in source order. TypeScript parses modules and Astro
 * front matter, and a CSS scanner reads stylesheets, so examples in comments, strings, template literals
 * and markup text never count. Only front matter, module and stylesheet statements are editable.
 */
export const readStyleImportStatements = (source: string, file: string): StyleImportStatement[] => {
  if (file.endsWith('.css')) return readStylesheetImports(source, 0, true)

  if (/\.html?$/u.test(file)) return readMarkupImports(source, 0)

  if (!file.endsWith('.astro')) return readScriptImports(source, 0, scriptKind(file), true)

  const opening = astroOpening.exec(source)

  if (!opening) return readMarkupImports(source, 0)

  const bodyStart = opening[0].length
  // Start at the opening newline so an empty front matter block still closes.
  const closing = source.indexOf('\n---', Math.max(0, bodyStart - 1))
  const bodyEnd = closing < 0 ? source.length : Math.max(bodyStart, closing)

  return [
    ...readScriptImports(source.slice(bodyStart, bodyEnd), bodyStart, ts().ScriptKind.TS, true),
    ...(closing < 0 ? [] : readMarkupImports(source, closing + '\n---'.length))
  ]
}
