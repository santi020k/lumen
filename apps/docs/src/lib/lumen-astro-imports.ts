import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'

import ts from 'typescript'

const barrel = '@santi020k/lumen-astro'

/** The Astro adapter's runtime exports that aren't components, mapped to their public subpath. */
export const lumenAstroHelperEntries: Readonly<Record<string, string>> = {
  normalizeAstroActionErrors: `${barrel}/forms`
}

const componentExport = /^export \{ default as ([A-Z]\w*) \} from '\.\/components\/\1\.astro'$/gmu

/** List the components the Astro barrel re-exports from `components/<Name>.astro`. */
export const readLumenAstroComponents = (barrelSource: string): ReadonlySet<string> =>
  new Set(Array.from(barrelSource.matchAll(componentExport)).flatMap(([, name]) => (name ? [name] : [])))

const quote = (specifier: string) => `'${specifier}'`

/**
 * Point each named import from the Astro barrel at the module that defines it, or return undefined when
 * the code imports nothing from the barrel. Types and unknown names stay on the barrel import. The
 * replacement keeps the statement's line count.
 */
export const rewriteLumenAstroImports = (
  code: string,
  components: ReadonlySet<string>,
  fileName = 'module.ts'
): string | undefined => {
  if (!code.includes(barrel)) return undefined

  const source = ts.createSourceFile(fileName, code, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS)
  const edits: { start: number; end: number; text: string }[] = []

  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue

    if (statement.moduleSpecifier.text !== barrel) continue

    const clause = statement.importClause
    const bindings = clause?.namedBindings

    // Side-effect, default, namespace and type-only imports keep the barrel.
    if (
      !clause ||
      clause.phaseModifier === ts.SyntaxKind.TypeKeyword ||
      clause.name ||
      !bindings ||
      !ts.isNamedImports(bindings)
    )
      continue

    const direct: string[] = []
    const remaining: string[] = []

    for (const element of bindings.elements) {
      const imported = (element.propertyName ?? element.name).text
      const local = element.name.text
      const helperEntry = lumenAstroHelperEntries[imported]

      if (element.isTypeOnly || (!components.has(imported) && helperEntry === undefined)) {
        remaining.push(element.getText(source))

        continue
      }

      if (helperEntry === undefined) {
        direct.push(`import ${local} from ${quote(`${barrel}/components/${imported}`)}`)

        continue
      }

      const binding = imported === local ? imported : `${imported} as ${local}`

      direct.push(`import { ${binding} } from ${quote(helperEntry)}`)
    }

    if (!direct.length) continue

    if (remaining.length) direct.push(`import { ${remaining.join(', ')} } from ${quote(barrel)}`)

    const start = statement.getStart(source)
    // One line per replaced line keeps the original line numbers, so the unchanged source map still holds.
    const lineBreaks = code.slice(start, statement.end).split('\n').length - 1

    edits.push({ start, end: statement.end, text: `${direct.join('; ')};${'\n'.repeat(lineBreaks)}` })
  }

  if (!edits.length) return undefined

  return edits.reduceRight((result, { start, end, text }) => result.slice(0, start) + text + result.slice(end), code)
}

/**
 * Astro assigns a component's CSS to every page whose module graph reaches it. Through the barrel, that is
 * every page importing any Lumen component, so each page would load the CSS of all the components the site
 * uses. Importing each component from its own module keeps a page's CSS to the components it imports.
 */
export const lumenAstroComponentImports = () => {
  const manifest = createRequire(import.meta.url).resolve(`${barrel}/package.json`)
  const components = readLumenAstroComponents(readFileSync(path.join(path.dirname(manifest), 'index.ts'), 'utf8'))

  return {
    name: 'lumen-docs:astro-component-imports',
    // After Astro compiles its files, so only real import statements are rewritten.
    enforce: 'post' as const,
    transform(code: string, id: string) {
      const [file = id] = id.split('?')

      if (!/\.(?:astro|[cm]?[jt]sx?)$/u.test(file) || file.includes('/packages/astro/')) return

      const rewritten = rewriteLumenAstroImports(code, components, file)

      return rewritten === undefined ? undefined : { code: rewritten, map: null }
    }
  }
}
