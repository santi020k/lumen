// Resolves the Lumen-owned types a React contract names, in its props, propsExtends, parts and hook
// rows, to compact declarations. lumen_get_component and lumen_get_components return them so agents
// can write a component without reading the package's generated .d.ts files.
import { readdir, readFile } from 'node:fs/promises'
import { basename, join, relative } from 'node:path'

import ts from 'typescript'

/** How many reference hops from a contract to follow, such as DialogProps → DialogOptions → ChangeHandler. */
const maxDepth = 4
/** Longer declarations, such as whole chart option bags, stay in the package's own type files. */
const maxDeclarationLength = 1500

const sourceRoots = [
  ['react', 'packages/react/src'],
  ['core', 'packages/core/src']
]

const isTypeSource = name =>
  (name.endsWith('.ts') || name.endsWith('.tsx')) && !name.endsWith('.d.ts') && !name.includes('.test.')

const listSources = async directory => {
  const entries = await readdir(directory, { withFileTypes: true })

  const nested = await Promise.all(
    entries.map(entry => {
      const path = join(directory, entry.name)

      if (entry.isDirectory()) return listSources(path)

      return isTypeSource(entry.name) ? [path] : []
    })
  )

  return nested.flat().sort()
}

const printer = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed, removeComments: true })
const optionalUndefinedSuffix = ' | undefined;'
const strippedModifiers = ['export ', 'declare ']

const withoutLeadingModifiers = text => {
  let current = text

  for (const modifier of strippedModifiers) {
    if (current.startsWith(modifier)) current = current.slice(modifier.length)
  }

  return current
}

// One line per declaration, without comments; `?: T | undefined` reads as `?: T`.
const compactDeclaration = (node, sourceFile) =>
  withoutLeadingModifiers(
    printer
      .printNode(ts.EmitHint.Unspecified, node, sourceFile)
      .split('\n')
      .map(line => {
        const trimmed = line.trim()

        return trimmed.includes('?:') && trimmed.endsWith(optionalUndefinedSuffix)
          ? `${trimmed.slice(0, -optionalUndefinedSuffix.length)};`
          : trimmed
      })
      .filter(Boolean)
      .join(' ')
  )

const isExported = statement =>
  Boolean(statement.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword))

const unwrapInitializer = expression => {
  let current = expression

  while (
    current &&
    (ts.isAsExpression(current) || ts.isSatisfiesExpression(current) || ts.isParenthesizedExpression(current))
  ) {
    current = current.expression
  }

  return current
}

// `const lumenStatTones = ['neutral', …] as const`, which `(typeof lumenStatTones)[number]` unions.
const literalArrayText = (declaration, sourceFile) => {
  const initializer = unwrapInitializer(declaration.initializer)

  if (!initializer || !ts.isArrayLiteralExpression(initializer)) return

  const literal = element => ts.isStringLiteral(element) || ts.isNumericLiteral(element)

  if (initializer.elements.length === 0 || !initializer.elements.every(literal)) return

  const values = initializer.elements.map(element => element.getText(sourceFile)).join(', ')

  return `const ${declaration.name.text} = [${values}] as const`
}

const isLumenModule = specifier => specifier.startsWith('.') || specifier.startsWith('@santi020k/lumen-')

const readImports = (statement, imports) => {
  const bindings = statement.importClause?.namedBindings

  if (!bindings || !ts.isNamedImports(bindings) || !ts.isStringLiteral(statement.moduleSpecifier)) return

  const lumen = isLumenModule(statement.moduleSpecifier.text)

  for (const element of bindings.elements) {
    if (!lumen) imports.external.add(element.name.text)
    else if (element.propertyName) imports.aliases.set(element.name.text, element.propertyName.text)
  }
}

const addEntry = (map, name, entry) => map.set(name, [...(map.get(name) ?? []), entry])

const compareText = (left, right) => {
  if (left === right) return 0

  return left < right ? -1 : 1
}

const readValueStatement = (statement, context) => {
  const { constants, file, pkg, sourceFile, valueFiles } = context

  if (ts.isFunctionDeclaration(statement) && statement.name && !valueFiles.has(statement.name.text)) {
    valueFiles.set(statement.name.text, file)
  }

  if (!ts.isVariableStatement(statement)) return

  for (const declaration of statement.declarationList.declarations) {
    if (!ts.isIdentifier(declaration.name)) continue

    if (!valueFiles.has(declaration.name.text)) valueFiles.set(declaration.name.text, file)

    const text = literalArrayText(declaration, sourceFile)

    if (text) addEntry(constants, declaration.name.text, { exported: isExported(statement), file, pkg, text })
  }
}

const indexSource = (source, file, pkg, index) => {
  const sourceFile = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  )

  const imports = { aliases: new Map(), external: new Set() }

  for (const statement of sourceFile.statements) {
    if (ts.isImportDeclaration(statement)) readImports(statement, imports)

    if (ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement)) {
      addEntry(index.types, statement.name.text, {
        exported: isExported(statement),
        file,
        pkg,
        text: compactDeclaration(statement, sourceFile)
      })
    }

    readValueStatement(statement, { ...index, file, pkg, sourceFile })
  }

  index.imports.set(file, imports)
}

/**
 * Picks the declaration a name means in a file: the file's own declaration first, exported or not,
 * then the first exported one elsewhere, React before core.
 */
const pickDeclaration = (declarations, file) => {
  const local = declarations.find(declaration => declaration.file === file)

  if (local) return local

  return (
    declarations.find(declaration => declaration.exported && declaration.pkg === 'react') ??
    declarations.find(declaration => declaration.exported)
  )
}

// Identifiers in a type text; one after `typeof` names a value, such as a literal array.
const referencedNames = text => {
  const scanner = ts.createScanner(ts.ScriptTarget.Latest, true, ts.LanguageVariant.Standard, text)
  const types = new Set()
  const values = new Set()
  let afterTypeof = false

  for (let kind = scanner.scan(); kind !== ts.SyntaxKind.EndOfFileToken; kind = scanner.scan()) {
    if (kind === ts.SyntaxKind.Identifier) (afterTypeof ? values : types).add(scanner.getTokenValue())

    afterTypeof = kind === ts.SyntaxKind.TypeOfKeyword
  }

  return { types, values }
}

/**
 * Builds the resolver from every non-test source of lumen-react and lumen-core.
 * `resolve(...groups)` takes groups of `{ file, text }` contract texts, such as the props and then
 * the hook rows, and returns the declarations they reach. Each group is followed to its full depth
 * before the next, so a name two modules declare differently keeps its plain key for the earlier group.
 */
export const buildReactTypeResolver = async repoRoot => {
  const index = { constants: new Map(), imports: new Map(), types: new Map(), valueFiles: new Map() }

  for (const [pkg, directory] of sourceRoots) {
    for (const path of await listSources(join(repoRoot, directory))) {
      indexSource(await readFile(path, 'utf8'), relative(repoRoot, path), pkg, index)
    }
  }

  const lookup = (map, name, file) => {
    const imports = index.imports.get(file)

    if (imports?.external.has(name)) return

    const declarations = map.get(imports?.aliases.get(name) ?? name)

    return declarations ? pickDeclaration(declarations, file) : undefined
  }

  /** The source file that declares a component, part or hook, such as packages/react/src/dialog.tsx. */
  const fileOf = name => index.valueFiles.get(name)

  const resolve = (...groups) => {
    const resolved = new Map()
    const keys = new Map()
    const visited = new Set()

    const add = (name, declaration, next) => {
      if (visited.has(declaration) || declaration.text.length > maxDeclarationLength) return

      visited.add(declaration)

      const first = keys.get(name)

      // A copy with the same text, such as a server-component re-declaration, adds no new key.
      if (first?.text !== declaration.text) {
        const key = first ? `${name} (${basename(declaration.file)})` : name

        keys.set(name, first ?? declaration)
        resolved.set(key, declaration.text)
      }

      next?.push({ file: declaration.file, text: declaration.text })
    }

    for (const group of groups) {
      let frontier = group.filter(seed => seed.text)

      for (let depth = 0; depth < maxDepth && frontier.length > 0; depth += 1) {
        const next = []

        for (const seed of frontier) {
          const { types, values } = referencedNames(seed.text)

          for (const name of types) {
            const declaration = lookup(index.types, name, seed.file)

            if (declaration) add(name, declaration, next)
          }

          for (const name of values) {
            const constant = lookup(index.constants, name, seed.file)

            if (constant) add(name, constant)
          }
        }

        frontier = next
      }
    }

    return Object.fromEntries([...resolved].sort(([left], [right]) => compareText(left, right)))
  }

  return { fileOf, resolve }
}
