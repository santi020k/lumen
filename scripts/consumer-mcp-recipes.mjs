import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const snapshotPath = resolve(import.meta.dirname, '../packages/mcp/data/lumen-data.json')

// Linear scans instead of regular expressions: examples are long, and each block is cut by index.
const scriptBlocks = source => {
  const blocks = []
  let open = source.indexOf('<script')
  while (open >= 0) {
    const start = source.indexOf('>', open)
    const close = start < 0 ? -1 : source.indexOf('</script>', start)
    if (close < 0) break
    blocks.push(source.slice(start + 1, close))
    open = source.indexOf('<script', close + '</script>'.length)
  }
  return blocks
}

// Astro examples keep imports in the front matter and in <script> tags; HTML only in <script> tags.
const codeBlocks = source => {
  const trimmed = source.trimStart()
  if (trimmed.startsWith('---')) {
    const body = trimmed.slice(3)
    const end = body.indexOf('\n---')
    return [end < 0 ? body : body.slice(0, end), ...scriptBlocks(end < 0 ? '' : body.slice(end + 4))]
  }
  return trimmed.startsWith('<') ? scriptBlocks(trimmed) : [source]
}

const lumenImports = (ts, source) => {
  const found = []
  for (const code of codeBlocks(source)) {
    const file = ts.createSourceFile('example.tsx', code, ts.ScriptTarget.Latest, false, ts.ScriptKind.TSX)
    for (const statement of file.statements) {
      const isImport = ts.isImportDeclaration(statement)
      if (!isImport && !ts.isExportDeclaration(statement)) continue
      const specifier = statement.moduleSpecifier
      if (!specifier || !ts.isStringLiteral(specifier) || !specifier.text.startsWith('@santi020k/lumen')) continue

      const names = []
      if (isImport) {
        const clause = statement.importClause
        if (clause?.isTypeOnly) continue
        if (clause?.name) names.push('default')
        const bindings = clause?.namedBindings
        if (bindings && ts.isNamedImports(bindings)) {
          for (const element of bindings.elements) {
            if (!element.isTypeOnly) names.push((element.propertyName ?? element.name).text)
          }
        }
      } else {
        if (statement.isTypeOnly) continue
        const clause = statement.exportClause
        if (clause && ts.isNamedExports(clause)) {
          for (const element of clause.elements) {
            if (!element.isTypeOnly) names.push((element.propertyName ?? element.name).text)
          }
        }
      }
      found.push({ names, specifier: specifier.text })
    }
  }
  return found
}

/**
 * Confirms that the MCP snapshot describes the packages the consumer actually installed: its
 * package versions, the recipe names the installed CLI knows, and every Lumen import in each recipe
 * example, down to the named value exports.
 */
export const checkMcpRecipes = async ({ consumerDirectory, run }) => {
  const snapshot = JSON.parse(await readFile(snapshotPath, 'utf8'))
  const modules = join(consumerDirectory, 'node_modules')
  const problems = []

  // A stale snapshot would hand agents examples for a different release than the one installed.
  for (const name of await readdir(join(modules, '@santi020k'))) {
    const packageName = `@santi020k/${name}`
    const expected = snapshot.meta.packageVersions[packageName]
    if (!expected) continue
    const { version } = JSON.parse(await readFile(join(modules, packageName, 'package.json'), 'utf8'))
    if (version !== expected) problems.push(`MCP snapshot lists ${packageName}@${expected}, installed ${version}`)
  }

  const bin = join(modules, '@santi020k/lumen/bin/lumen.mjs')
  // The snapshot includes component sets such as all-components alongside recipes.
  const entries = JSON.parse(run(process.execPath, [bin, 'list', '--json'], consumerDirectory))
  const registry = new Set(
    entries.filter(entry => ['recipe', 'component-set'].includes(entry.type)).map(entry => entry.name)
  )

  const ts = (await import(pathToFileURL(join(modules, 'typescript/lib/typescript.js')).href)).default
  const uses = new Map()
  for (const recipe of snapshot.recipes) {
    if (!registry.has(recipe.name))
      problems.push(`MCP recipe ${recipe.name} is missing from the installed CLI registry`)
    for (const [framework, example] of Object.entries(recipe.examples ?? {})) {
      if (typeof example !== 'string') continue
      for (const { names, specifier } of lumenImports(ts, example)) {
        if (!uses.has(specifier)) uses.set(specifier, new Map())
        // The empty name records a side-effect or namespace import, so the specifier is still resolved.
        for (const name of ['', ...names]) uses.get(specifier).set(name, `${recipe.name} (${framework})`)
      }
    }
  }
  assert.ok(uses.size > 0, 'No Lumen imports found in the MCP recipe examples')

  // Resolve with Node's export conditions from the consumer, then confirm the target file exists.
  const resolved = JSON.parse(
    run(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `
    import { access } from 'node:fs/promises'
    import { fileURLToPath } from 'node:url'
    const result = {}
    for (const specifier of process.argv.slice(1)) {
      try {
        const url = new URL(import.meta.resolve(specifier))
        await access(url)
        result[specifier] = fileURLToPath(url)
      } catch (error) {
        result[specifier] = { error: String(error?.message ?? error) }
      }
    }
    process.stdout.write(JSON.stringify(result))
  `,
        ...uses.keys()
      ],
      consumerDirectory
    )
  )

  const options = {
    jsx: ts.JsxEmit.ReactJSX,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    noEmit: true,
    skipLibCheck: true,
    target: ts.ScriptTarget.ESNext,
    types: []
  }
  const containing = join(consumerDirectory, 'mcp-recipe-imports.ts')
  const typed = new Map()
  for (const [specifier, use] of uses) {
    const target = resolved[specifier]
    const source = [...use.values()][0]
    if (typeof target !== 'string') {
      problems.push(`${source} imports ${specifier}, which does not resolve: ${target?.error}`)
      continue
    }
    const names = [...use.keys()].filter(Boolean)
    if (target.endsWith('.css')) {
      if (names.length) problems.push(`${source} imports names from stylesheet ${specifier}`)
      continue
    }
    if (target.endsWith('.astro')) {
      for (const name of names) {
        if (name !== 'default') problems.push(`${use.get(name)} imports ${name} from component ${specifier}`)
      }
      continue
    }
    if (!names.length) continue
    const declaration = ts.resolveModuleName(specifier, containing, options, ts.sys).resolvedModule
    if (declaration) typed.set(specifier, declaration.resolvedFileName)
    else problems.push(`${source} imports ${specifier}, which has no resolvable type entry`)
  }

  // Export tables come from the installed declarations and TypeScript entries, as an editor sees them.
  const program = ts.createProgram([...new Set(typed.values())], options)
  const checker = program.getTypeChecker()
  for (const [specifier, file] of typed) {
    const sourceFile = program.getSourceFile(file)
    const symbol = sourceFile && checker.getSymbolAtLocation(sourceFile)
    if (!symbol) {
      problems.push(`${specifier} resolved to ${file}, which is not a module`)
      continue
    }
    // Astro re-exports .astro files whose implementations the compiler cannot load directly.
    const exported = new Set(checker.getExportsOfModule(symbol).map(item => item.name))
    for (const [name, source] of uses.get(specifier)) {
      if (name && !exported.has(name)) problems.push(`${source} imports ${name}, which ${specifier} does not export`)
    }
  }

  assert.deepEqual(problems, [], `MCP recipes disagree with the installed packages:\n${problems.join('\n')}`)
  process.stdout.write(`MCP recipes matched ${uses.size} installed Lumen entry points\n`)
}
