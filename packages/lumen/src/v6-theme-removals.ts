import {
  createSourceFile,
  forEachChild,
  isCallExpression,
  isExportDeclaration,
  isIdentifier,
  isImportDeclaration,
  isJsxAttribute,
  isJsxExpression,
  isJsxOpeningElement,
  isJsxSelfClosingElement,
  isNamedImports,
  isNoSubstitutionTemplateLiteral,
  isStringLiteral,
  type Node,
  ScriptKind,
  ScriptTarget,
  type SourceFile,
  SyntaxKind
} from 'typescript'

import { findMarkupTagEnd, getMarkupStart, getTagNameEnd, parseMarkupAttributes } from './source-parsing.js'

type RetiredTheme = 'field' | 'clay' | 'kinjar' | 'studio'

export interface Lumen6ThemeRemoval {
  kind: 'theme-import' | 'theme-preset'
  removed: RetiredTheme
  source: string
  native: boolean
}

const retiredTheme = (value: string | undefined): RetiredTheme | undefined =>
  value === 'field' || value === 'clay' || value === 'kinjar' || value === 'studio' ? value : undefined

const themeImport = (moduleName: string): Lumen6ThemeRemoval[] => {
  const path = moduleName.split(/[?#]/u, 1)[0] ?? moduleName
  const web = /^@santi020k\/lumen(?:-(?:astro|core|elements|react))?\/styles\/themes\/(field|clay|kinjar)\.css$/u.exec(
    path
  )
  const native = /^@santi020k\/lumen-react-native\/themes\/(field|clay|kinjar)$/u.exec(moduleName)
  const removed = retiredTheme(web?.[1] ?? native?.[1])

  return removed ? [{ kind: 'theme-import', native: Boolean(native), removed, source: moduleName }] : []
}

const staticString = (node: Node | undefined): string | undefined => {
  if (!node) return undefined

  if (isStringLiteral(node) || isNoSubstitutionTemplateLiteral(node)) return node.text

  return isJsxExpression(node) ? staticString(node.expression) : undefined
}

const presetRemoval = (
  value: string | undefined,
  source: string,
  context: 'web' | 'factory' | 'native' = 'web'
): Lumen6ThemeRemoval[] => {
  const removed = retiredTheme(value)

  if (!removed) return []

  if (context === 'web' && removed === 'studio') return []

  if (context !== 'web' && removed !== 'studio') return []

  return [{ kind: 'theme-preset', native: context === 'native', removed, source }]
}

const scriptRemovals = (source: string): Lumen6ThemeRemoval[] => {
  let parsed: SourceFile

  try {
    parsed = createSourceFile('consumer.tsx', source, ScriptTarget.Latest, false, ScriptKind.TSX)
  } catch (error: unknown) {
    if (!(error instanceof RangeError)) throw error

    return []
  }

  const factories = new Set<string>()
  const providers = new Set<string>()
  const removals: Lumen6ThemeRemoval[] = []

  for (const statement of parsed.statements) {
    if (!isImportDeclaration(statement) || !isStringLiteral(statement.moduleSpecifier)) continue

    const moduleName = statement.moduleSpecifier.text
    const clause = statement.importClause
    const bindings = clause?.namedBindings

    if (clause?.phaseModifier === SyntaxKind.TypeKeyword || !bindings || !isNamedImports(bindings)) continue

    for (const binding of bindings.elements) {
      if (binding.isTypeOnly) continue

      const name = (binding.propertyName ?? binding.name).text

      if (moduleName === '@santi020k/lumen-core' && name === 'createThemePreset') factories.add(binding.name.text)

      if (
        (moduleName === '@santi020k/lumen-react-native' ||
          moduleName === '@santi020k/lumen-react-native/foundations') &&
        name === 'LumenProvider'
      )
        providers.add(binding.name.text)
    }
  }

  const pending: Node[] = [parsed]

  while (pending.length) {
    const node = pending.pop()

    if (!node) continue

    if ((isImportDeclaration(node) || isExportDeclaration(node)) && node.moduleSpecifier) {
      const moduleName = staticString(node.moduleSpecifier)

      if (moduleName) removals.push(...themeImport(moduleName))
    } else if (isCallExpression(node)) {
      const first = staticString(node.arguments[0])

      if (node.expression.kind === SyntaxKind.ImportKeyword && first) removals.push(...themeImport(first))

      if (isIdentifier(node.expression) && factories.has(node.expression.text) && first === 'studio') {
        removals.push(...presetRemoval(first, `${node.expression.text}('studio')`, 'factory'))
      }
    } else if (isJsxOpeningElement(node) || isJsxSelfClosingElement(node)) {
      const native = isIdentifier(node.tagName) && providers.has(node.tagName.text)

      for (const attribute of node.attributes.properties) {
        if (!isJsxAttribute(attribute) || !isIdentifier(attribute.name)) continue

        const name = attribute.name.text

        if (name === 'data-lumen-preset' || (native && name === 'preset')) {
          const value = staticString(attribute.initializer)

          removals.push(...presetRemoval(value, `${name}="${value ?? ''}"`, name === 'preset' ? 'native' : 'web'))
        }
      }
    }

    const children: Node[] = []

    forEachChild(node, child => {
      children.push(child)
    })

    for (const child of children.reverse()) pending.push(child)
  }

  return removals
}

const skipQuote = (source: string, start: number): number => {
  const quote = source[start]
  let cursor = start + 1

  while (cursor < source.length) {
    if (source[cursor] === quote) return cursor + 1

    cursor += source[cursor] === '\\' ? 2 : 1
  }

  return source.length
}

const skipCssSpace = (source: string, start: number): number => {
  let cursor = start

  while (cursor < source.length) {
    if (/\s/u.test(source[cursor] ?? '')) cursor += 1
    else if (source.startsWith('/*', cursor)) {
      const end = source.indexOf('*/', cursor + 2)

      cursor = end < 0 ? source.length : end + 2
    } else break
  }

  return cursor
}

// Scan each CSS character at most once, skipping comments and unrelated quoted content.
const cssRemovals = (source: string): Lumen6ThemeRemoval[] => {
  const removals: Lumen6ThemeRemoval[] = []
  const lower = source.toLowerCase()
  let cursor = 0

  while (cursor < source.length) {
    if (source.startsWith('/*', cursor)) {
      const end = source.indexOf('*/', cursor + 2)

      cursor = end < 0 ? source.length : end + 2
    } else if (source[cursor] === '"' || source[cursor] === "'") cursor = skipQuote(source, cursor)
    else if (lower.startsWith('@import', cursor) && !/[\w-]/u.test(source[cursor + 7] ?? '')) {
      cursor = skipCssSpace(source, cursor + 7)
      const url = lower.startsWith('url(', cursor)

      if (url) cursor = skipCssSpace(source, cursor + 4)

      if (source[cursor] === '"' || source[cursor] === "'") {
        const end = skipQuote(source, cursor)

        if (source[end - 1] === source[cursor]) removals.push(...themeImport(source.slice(cursor + 1, end - 1)))

        cursor = end
      } else if (url) {
        const start = cursor

        while (cursor < source.length && !/[\s)]/u.test(source[cursor] ?? '')) cursor += 1

        removals.push(...themeImport(source.slice(start, cursor)))
      }
    } else cursor += 1
  }

  return removals
}

const expressionEnd = (source: string, start: number): number => {
  let depth = 1
  let cursor = start + 1

  while (cursor < source.length && depth > 0) {
    const character = source[cursor]

    if (character === '"' || character === "'" || character === '`') cursor = skipQuote(source, cursor)
    else if (source.startsWith('/*', cursor) || source.startsWith('//', cursor)) {
      const marker = source.startsWith('/*', cursor) ? '*/' : '\n'
      const end = source.indexOf(marker, cursor + 2)

      cursor = end < 0 ? source.length : end + marker.length
    } else {
      if (character === '{') depth += 1

      if (character === '}') depth -= 1

      cursor += 1
    }
  }

  return cursor
}

const markupRemovals = (source: string, start: number, astro = false): Lumen6ThemeRemoval[] => {
  const removals: Lumen6ThemeRemoval[] = []
  const lower = source.toLowerCase()
  let cursor = start

  while (cursor < source.length) {
    if (astro && source[cursor] === '{') {
      const end = expressionEnd(source, cursor)

      removals.push(...scriptRemovals(source.slice(cursor + 1, end - 1)))

      cursor = end

      continue
    }

    if (source[cursor] !== '<') {
      cursor += 1

      continue
    }

    const open = cursor

    if (source.startsWith('<!--', open)) {
      const end = source.indexOf('-->', open + 4)

      cursor = end < 0 ? source.length : end + 3

      continue
    }

    const nameEnd = getTagNameEnd(source, open + 1)
    const tag = lower.slice(open + 1, nameEnd)
    const end = findMarkupTagEnd(source, nameEnd)
    const content = source.slice(open, end)

    for (const attribute of parseMarkupAttributes(content, nameEnd - open, content.length)) {
      if (attribute.name !== 'data-lumen-preset') continue

      const value = attribute.valueKind === 'literal' ? attribute.value : undefined

      if (value !== undefined) removals.push(...presetRemoval(value, `data-lumen-preset="${value}"`))
      else if (attribute.valueKind === 'expression' && attribute.value !== undefined) {
        // Reuse the script parser for static Astro expressions, without evaluating consumer code.
        removals.push(...scriptRemovals(`<div data-lumen-preset={${attribute.value}} />`))
      }
    }

    cursor = end + 1

    if (tag === 'style' || tag === 'script') {
      const close = lower.indexOf(`</${tag}`, cursor)
      const body = source.slice(cursor, close < 0 ? source.length : close)

      removals.push(...(tag === 'style' ? cssRemovals(body) : scriptRemovals(body)))

      cursor = close < 0 ? source.length : close + tag.length + 2
    }
  }

  return removals
}

/** Static import and preset diagnostics only; no consumer source is executed or rewritten. */
export const findLumen6ThemeRemovals = (source: string, file: string): Lumen6ThemeRemoval[] => {
  if (file.endsWith('.css')) return cssRemovals(source)

  if (/\.html?$/u.test(file)) return markupRemovals(source, 0)

  if (!file.endsWith('.astro')) return scriptRemovals(source)

  const start = getMarkupStart(source, file)
  const frontmatter = start > 0 ? source.slice(source.indexOf('---') + 3, start - 3) : ''

  return [...scriptRemovals(frontmatter), ...markupRemovals(source, start, true)]
}

export const lumen6ThemeRemediation = (removal: Lumen6ThemeRemoval): string => {
  const { removed, native } = removal
  const base = removed === 'kinjar' ? 'Luminous' : 'the default style'
  const shape = removed === 'studio' ? " Set elevation: 'flat' and radiusScale: 0.6 for the former Studio shape." : ''
  let example = native
    ? `Wrap createLumenPalette(lumenPaletteStarters.${removed}.seeds) with lumenPaletteToThemePack and exportLumenThemePackNative.`
    : `Use exportLumenPaletteCss('${removed}', createLumenPalette(lumenPaletteStarters.${removed}.seeds)) and data-lumen-palette="${removed}" over ${base}.`

  if (removed === 'studio') {
    const productTheme = native
      ? 'Import studioTheme from @santi020k/lumen-react-native/themes/studio and pass definition={studioTheme} to LumenProvider instead of preset="studio".'
      : 'Import styles/themes/studio.css from your Lumen adapter and use data-lumen-preset="studio" for the Studio product theme.'

    example = `${productTheme} Review its density, typography and radii. For a look closer to Lumen 5: ${example}`
  }

  return `${example}${shape} Import the palette helpers from @santi020k/lumen-core. Verify light/dark colors, typography, shape and chart meanings; generated colors approximate the retired theme. See https://github.com/santi020k/lumen/blob/main/docs/migrating-v5-to-v6.md#retired-field-clay-and-kinjar-themes-and-the-studio-preset.`
}
