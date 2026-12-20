import { lstat, readFile, writeFile } from 'node:fs/promises'
import { relative, resolve } from 'node:path'

import type {
  Identifier,
  ImportDeclaration,
  JsxOpeningElement,
  JsxSelfClosingElement,
  Node,
  SymbolFlags,
  TypeChecker
} from 'typescript'

import { discoverSourceFiles } from './source-parsing.js'
import { ts } from './typescript-runtime.js'

const nativeModule = '@santi020k/lumen-react-native'
const components = new Set(['LumenIcon', 'LumenIconButton'])
const extensions = new Set(['.js', '.jsx', '.tsx'])

interface IconReport {
  changes: { file: string; line: number; name: string; graphic: string; module: string }[]
  mode: 'apply' | 'preview'
  skipped: { file: string; line: number; reason: string }[]
}

type Opening = JsxOpeningElement | JsxSelfClosingElement

interface Edit {
  start: number
  end: number
  text: string
}

// Read the adapter's actual named export, including renamed icons. Never execute consumer modules.
const resolveGraphic = (name: string, path: string) => {
  if (name.length > 100 || name.startsWith('brand-') || !/^(?:brand:)?[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(name)) return

  const api = ts()
  const module = `${nativeModule}/icons/${name.replaceAll(':', '-')}`
  const options = { moduleResolution: api.ModuleResolutionKind.Bundler }
  const file = api.resolveModuleName(module, path, options, api.sys).resolvedModule?.resolvedFileName

  if (!file?.endsWith('.d.ts')) return

  const source = api.sys.readFile(file)

  if (!source) return

  for (const statement of api.createSourceFile(file, source, api.ScriptTarget.Latest).statements) {
    if (!api.isExportDeclaration(statement) || statement.isTypeOnly || !statement.exportClause) continue
    if (!api.isNamedExports(statement.exportClause)) continue

    for (const specifier of statement.exportClause.elements) {
      const graphic = specifier.name.text

      if (!specifier.isTypeOnly && /^Lumen[A-Za-z0-9]+IconGraphic$/u.test(graphic)) return { graphic, module }
    }
  }
}

const binding = (checker: TypeChecker, name: string, node: Node) => {
  const flags: SymbolFlags = ts().SymbolFlags.Value | ts().SymbolFlags.Alias
  const declarations = checker.resolveName(name, node, flags, true)?.declarations

  return declarations?.length === 1 ? declarations[0] : undefined
}

const isRootIcon = (checker: TypeChecker, { tagName }: Opening): boolean => {
  const api = ts()

  if (api.isIdentifier(tagName) && !/^[a-z]/u.test(tagName.text)) {
    const specifier = binding(checker, tagName.text, tagName)

    if (!specifier || !api.isImportSpecifier(specifier) || api.isTypeOnlyImportDeclaration(specifier)) return false
    if (!components.has((specifier.propertyName ?? specifier.name).text)) return false

    const { moduleSpecifier } = specifier.parent.parent.parent

    return api.isStringLiteral(moduleSpecifier) && moduleSpecifier.text === nativeModule
  }

  if (!api.isPropertyAccessExpression(tagName) || !api.isIdentifier(tagName.expression)) return false
  if (!components.has(tagName.name.text)) return false

  const namespace = binding(checker, tagName.expression.text, tagName)

  if (!namespace || !api.isNamespaceImport(namespace) || api.isTypeOnlyImportDeclaration(namespace)) return false

  const { moduleSpecifier } = namespace.parent.parent

  return api.isStringLiteral(moduleSpecifier) && moduleSpecifier.text === nativeModule
}

const collectNodes = (root: Node) => {
  const api = ts()
  const identifiers = new Set<string>()
  const tags: Opening[] = []
  const visit = (node: Node) => {
    if (api.isIdentifier(node)) identifiers.add(node.text)
    if (api.isJsxOpeningElement(node) || api.isJsxSelfClosingElement(node)) tags.push(node)

    api.forEachChild(node, visit)
  }

  visit(root)

  return { identifiers, tags }
}

const importedGraphics = (imports: ImportDeclaration[]) => {
  const api = ts()
  const graphics = new Map<string, Identifier>()

  for (const { importClause, moduleSpecifier } of imports) {
    if (!api.isStringLiteral(moduleSpecifier) || !importClause?.namedBindings) continue
    if (!api.isNamedImports(importClause.namedBindings)) continue

    for (const specifier of importClause.namedBindings.elements) {
      if (api.isTypeOnlyImportDeclaration(specifier)) continue

      graphics.set(`${moduleSpecifier.text}#${(specifier.propertyName ?? specifier.name).text}`, specifier.name)
    }
  }

  return graphics
}

const editSource = (source: string, edits: Edit[]) => {
  let cursor = 0
  let result = ''

  for (const edit of edits.sort((a, b) => a.start - b.start)) {
    result += source.slice(cursor, edit.start) + edit.text
    cursor = edit.end
  }

  return result + source.slice(cursor)
}

const rewrite = (path: string, file: string, source: string, report: IconReport) => {
  const api = ts()
  const ast = api.createSourceFile(path, source, api.ScriptTarget.Latest, true)
  const imports = ast.statements.filter(api.isImportDeclaration)
  const anchor = imports.find(
    node => api.isStringLiteral(node.moduleSpecifier) && node.moduleSpecifier.text === nativeModule
  )

  if (!anchor) return source

  // Bind this file alone so a local parameter or variable shadowing an import cannot be rewritten.
  const options = { allowJs: true, noLib: true, noResolve: true, types: [], jsx: api.JsxEmit.Preserve }
  const host = api.createCompilerHost(options)
  const program = api.createProgram([path], options, {
    ...host,
    getSourceFile: () => ast,
    fileExists: () => false,
    readFile: () => undefined
  })
  const lineOf = (start: number) => ast.getLineAndCharacterOfPosition(start).line + 1
  const diagnostic = program.getSyntacticDiagnostics(ast)[0]

  if (diagnostic) {
    report.skipped.push({ file, line: lineOf(diagnostic.start ?? 0), reason: 'Fix syntax errors before rewriting.' })

    return source
  }

  const checker = program.getTypeChecker()
  const { identifiers, tags } = collectNodes(ast)
  const existing = importedGraphics(imports)
  const additions = new Map<string, string>()
  const graphics = new Map<string, ReturnType<typeof resolveGraphic>>()
  const edits: Edit[] = []
  const quote = anchor.moduleSpecifier.getText(ast).charAt(0)
  const terminator = source[anchor.end - 1] === ';' ? ';' : ''
  const newline = source.includes('\r\n') ? '\r\n' : '\n'
  const lines: string[] = []

  for (const tag of tags) {
    if (!isRootIcon(checker, tag)) continue

    const props = tag.attributes.properties
    const attributes = props.filter(api.isJsxAttribute)
    const names = attributes.filter(attr => attr.name.getText(ast) === 'name')
    const prop = names[0]

    if (!prop) continue

    const line = lineOf(prop.getStart(ast))
    const skip = (reason: string) => report.skipped.push({ file, line, reason })

    if (
      names.length > 1 ||
      props.some(api.isJsxSpreadAttribute) ||
      attributes.some(attr => attr.name.getText(ast) === 'icon')
    ) {
      skip('Review duplicate, spread or conflicting icon props.')

      continue
    }

    const initializer = prop.initializer
    const expression = initializer !== undefined && api.isJsxExpression(initializer)
    const literal = expression ? initializer.expression : initializer

    if (!literal || !api.isStringLiteralLike(literal)) {
      skip('Review dynamic names using @santi020k/lumen-react-native/icons.')

      continue
    }

    const name = literal.text

    if (!graphics.has(name)) graphics.set(name, resolveGraphic(name, path))

    const graphic = graphics.get(name)

    if (!graphic) {
      skip('No matching static graphic in the installed React Native adapter.')

      continue
    }

    const { graphic: exported, module } = graphic
    const imported = existing.get(`${module}#${exported}`)

    if (imported && binding(checker, imported.text, tag) !== imported.parent) {
      skip('Review the locally shadowed graphic import.')

      continue
    }

    let local = imported?.text ?? additions.get(module)

    if (!local) {
      local = exported

      for (let index = 2; identifiers.has(local); index += 1) local = `${exported}${index}`

      identifiers.add(local)
      additions.set(module, local)
      const specifier = local === exported ? exported : `${exported} as ${local}`

      lines.push(`import { ${specifier} } from ${quote}${module}${quote}${terminator}${newline}`)
    }

    edits.push(
      { start: prop.name.getStart(ast), end: prop.name.end, text: 'icon' },
      { start: literal.getStart(ast), end: literal.end, text: expression ? local : `{${local}}` }
    )
    report.changes.push({ file, line, name, graphic: local, module })
  }

  if (lines.length) edits.push({ start: anchor.getStart(ast), end: anchor.getStart(ast), text: lines.join('') })

  return editSource(source, edits)
}

export const runIconCodemod = async (cwd: string, apply = false): Promise<IconReport> => {
  const root = resolve(cwd)
  const report: IconReport = { changes: [], mode: apply ? 'apply' : 'preview', skipped: [] }
  const writes: { path: string; source: string; updated: string }[] = []

  for (const path of await discoverSourceFiles(root, extensions)) {
    const source = await readFile(path, 'utf8')

    if (!source.includes(nativeModule) || !source.includes('name')) continue

    const file = relative(root, path)
    const updated = rewrite(path, file, source, report)

    if (apply && source !== updated) writes.push({ path, source, updated })
  }

  for (const { path, source, updated } of writes) {
    const details = await lstat(path)

    if (!details.isFile() || details.nlink !== 1 || !(await readFile(path)).equals(Buffer.from(source)))
      throw new Error(`Cannot safely edit ${path}. Review links or concurrent changes and retry.`)

    await writeFile(path, updated)
  }

  return report
}

export const formatIconCodemod = ({ mode, changes, skipped }: IconReport): string =>
  [
    `${mode === 'apply' ? 'Applied' : 'Preview'}: ${changes.length} React Native icon changes, ${skipped.length} to review.`,
    ...changes.map(
      ({ file, line, name, graphic, module }) => `${file}:${line}  ${name} → icon={${graphic}} from ${module}`
    ),
    ...skipped.map(({ file, line, reason }) => `${file}:${line}  ${reason}`)
  ].join('\n')
