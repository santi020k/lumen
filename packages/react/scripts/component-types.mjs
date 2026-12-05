/**
 * Splits the emitted package declarations into one small `.d.ts` file per public component, so an
 * agent that checks a component's props reads about a kilobyte instead of `dist/components.d.ts` or
 * the minified bundles. Each file copies the component's declarations, its parts and their props
 * (JSDoc included), and the local helper types they use, then imports every other referenced type
 * from `react`, another package, or `../index.js`. Types from an inlined package, such as
 * `@santi020k/lumen-core`, are copied too, with the types they use, because a pnpm app can't resolve
 * a package it doesn't depend on directly. A type that needs one from a third package stays an
 * import from the inlined package, so a file never imports a package this one doesn't depend on.
 *
 * Nothing here touches the file system: callers pass the emitted declarations as strings. Name
 * matching walks a trie, so every scan is linear in its input; there are no regular expressions.
 */
import { posix } from 'node:path'

import ts from 'typescript'

const indexSpecifier = '../index.js'

/** @param {number} code */
const isUpper = code => code >= 65 && code <= 90

/** @param {number} code */
const isLower = code => code >= 97 && code <= 122

/** @param {number} code */
const isDigit = code => code >= 48 && code <= 57

/**
 * Converts a component name to its file name, matching `componentCssName` in `@santi020k/lumen-core`:
 * `DropdownMenuItem` becomes `dropdown-menu-item`, `InputOTP` becomes `input-otp`, and `QRCode`
 * becomes `qr-code`.
 *
 * @param {string} name
 * @returns {string}
 */
export const toKebabCase = name => {
  /** @type {string[]} */
  const characters = []

  for (let index = 0; index < name.length; index += 1) {
    const code = name.charCodeAt(index)

    if (index > 0 && isUpper(code)) {
      const previous = name.charCodeAt(index - 1)

      if (isLower(previous) || isDigit(previous) || (isUpper(previous) && isLower(name.charCodeAt(index + 1)))) {
        characters.push('-')
      }
    }

    characters.push(name.charAt(index).toLowerCase())
  }

  return characters.join('')
}

/**
 * @param {string} kebab
 * @returns {string}
 */
const toPascalCase = kebab =>
  kebab
    .split('-')
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')

/**
 * A word ends where the next character starts a new PascalCase word, or at the end of the name.
 *
 * @param {string} name
 * @param {number} index
 */
const isWordBoundary = (name, index) =>
  index >= name.length || isUpper(name.charCodeAt(index)) || isDigit(name.charCodeAt(index))

/**
 * @param {string} name
 * @param {string} prefix
 * @param {number} start
 */
const startsWithWord = (name, prefix, start) =>
  name.startsWith(prefix, start) && name.length > start + prefix.length && isWordBoundary(name, start + prefix.length)

/**
 * @typedef {object} TrieNode
 * @property {Map<number, TrieNode>} children
 * @property {string | undefined} name
 */

/**
 * @param {Iterable<string>} names
 * @returns {TrieNode}
 */
const createTrie = names => {
  /** @type {TrieNode} */
  const root = { children: new Map(), name: undefined }

  for (const name of names) {
    let node = root

    for (let index = 0; index < name.length; index += 1) {
      const code = name.charCodeAt(index)
      let child = node.children.get(code)

      if (child === undefined) {
        child = { children: new Map(), name: undefined }
        node.children.set(code, child)
      }

      node = child
    }

    node.name = name
  }

  return root
}

/**
 * Finds the longest name in the trie that `name` starts with at `start`, ending on a word boundary
 * and before `end`. `capitalize` matches a lowercase first letter as uppercase, so `toast` finds `Toast`.
 *
 * @param {TrieNode} trie
 * @param {string} name
 * @param {number} start
 * @param {{ capitalize?: boolean, end?: number }} [options]
 * @returns {string | undefined}
 */
const longestWordPrefix = (trie, name, start, { capitalize = false, end = name.length } = {}) => {
  /** @type {TrieNode | undefined} */
  let node = trie
  /** @type {string | undefined} */
  let match

  for (let index = start; index < end && node !== undefined; index += 1) {
    const code = name.charCodeAt(index)

    node = node.children.get(capitalize && index === start && isLower(code) ? code - 32 : code)

    if (node?.name !== undefined && isWordBoundary(name, index + 1)) {
      match = node.name
    }
  }

  return match
}

/**
 * Picks the component an export belongs to: the longest component name it starts with. Hooks drop
 * their `use` prefix (`useDialog` belongs to `Dialog`), and re-exported core types drop `Lumen`
 * (`LumenTabsChangeDetail` belongs to `Tabs`).
 *
 * @param {TrieNode} trie
 * @param {string} name
 * @returns {string | undefined}
 */
const findComponent = (trie, name) => {
  const start = startsWithWord(name, 'use', 0) ? 3 : 0
  const direct = longestWordPrefix(trie, name, start, { capitalize: start === 0 })

  if (direct !== undefined || !startsWithWord(name, 'Lumen', start)) {
    return direct
  }

  return longestWordPrefix(trie, name, start + 'Lumen'.length)
}

/**
 * Assigns each exported name to the longest component name it starts with on a word boundary, so
 * `DropdownMenuItem` and `DropdownMenuItemProps` belong to `DropdownMenu`, and `StatusDot` never
 * belongs to `Stat`.
 *
 * @param {readonly string[]} names
 * @param {readonly string[]} components
 * @returns {{ groups: Map<string, string[]>, unassigned: string[] }}
 */
export const groupExportNames = (names, components) => {
  const trie = createTrie(components)
  /** @type {Map<string, string[]>} */
  const groups = new Map()
  /** @type {string[]} */
  const unassigned = []

  for (const name of names) {
    const component = findComponent(trie, name)

    if (component === undefined) {
      unassigned.push(name)
      continue
    }

    const members = groups.get(component)

    if (members === undefined) {
      groups.set(component, [name])
    } else {
      members.push(name)
    }
  }

  return { groups, unassigned }
}

/**
 * @typedef {object} ModuleBinding
 * @property {string} module Module specifier as written in the declaration file.
 * @property {string} imported Imported name, or `*` for a namespace and `default` for a default import.
 */

/**
 * @typedef {object} DeclarationEntry
 * @property {number} index Position among the file's top-level statements.
 * @property {ts.Statement} statement
 */

/**
 * @typedef {object} FileAnalysis
 * @property {ts.SourceFile} source
 * @property {Map<string, DeclarationEntry[]>} declarations Top-level declarations by name.
 * @property {Map<string, string>} localExports Exported name to the local name it exports.
 * @property {Map<string, ModuleBinding>} imports Local name to the module binding it imports.
 * @property {Map<string, ModuleBinding>} reexports Exported name to the module binding it re-exports.
 * @property {string[]} starExports Modules re-exported with `export *`.
 */

/**
 * A declaration in this package, a declaration copied from an inlined package, or a name imported
 * from another module.
 *
 * @typedef {{ kind: 'local', file: string, name: string }
 *   | { kind: 'inlined', package: string, file: string, name: string }
 *   | { kind: 'external', module: string, imported: string }} Target
 */

/** @param {Target} target */
const identityOf = target => {
  if (target.kind === 'external') {
    return `${target.module}#${target.imported}`
  }

  return target.kind === 'local' ? `${target.file}#${target.name}` : `${target.package}:${target.file}#${target.name}`
}

/** @param {string} specifier */
const isRelative = specifier => specifier.startsWith('./') || specifier.startsWith('../')

/**
 * Resolves a relative specifier written in `file` to a path relative to `dist`, keeping its extension.
 *
 * @param {string} file
 * @param {string} specifier
 */
const resolveSpecifier = (file, specifier) => posix.normalize(posix.join(posix.dirname(file), specifier))

/** @param {string} modulePath */
const declarationPathOf = modulePath => {
  if (modulePath.endsWith('.js')) {
    return `${modulePath.slice(0, -'.js'.length)}.d.ts`
  }

  if (modulePath.endsWith('.mjs')) {
    return `${modulePath.slice(0, -'.mjs'.length)}.d.mts`
  }

  return modulePath
}

/** @param {ts.Statement} statement */
const hasExportModifier = statement =>
  ts.canHaveModifiers(statement) &&
  (ts.getModifiers(statement) ?? []).some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword)

/**
 * @param {ts.Statement} statement
 * @returns {ts.Identifier[]}
 */
const declaredNameNodes = statement => {
  if (
    ts.isInterfaceDeclaration(statement) ||
    ts.isTypeAliasDeclaration(statement) ||
    ts.isEnumDeclaration(statement) ||
    ts.isClassDeclaration(statement) ||
    ts.isFunctionDeclaration(statement)
  ) {
    return statement.name === undefined ? [] : [statement.name]
  }

  if (
    ts.isModuleDeclaration(statement) &&
    ts.isIdentifier(statement.name) &&
    (statement.flags & ts.NodeFlags.GlobalAugmentation) === 0
  ) {
    return [statement.name]
  }

  if (ts.isVariableStatement(statement)) {
    return statement.declarationList.declarations.flatMap(declaration =>
      ts.isIdentifier(declaration.name) ? [declaration.name] : []
    )
  }

  return []
}

/**
 * @param {ts.Statement} statement
 * @returns {string[]}
 */
const declaredNames = statement => declaredNameNodes(statement).map(node => node.text)

/** @param {ts.Statement} statement */
const isValueStatement = statement =>
  ts.isVariableStatement(statement) ||
  ts.isFunctionDeclaration(statement) ||
  ts.isClassDeclaration(statement) ||
  ts.isEnumDeclaration(statement) ||
  ts.isModuleDeclaration(statement)

/**
 * @param {FileAnalysis} analysis
 * @param {ts.ImportDeclaration} statement
 */
const readImport = (analysis, statement) => {
  const clause = statement.importClause

  if (clause === undefined || !ts.isStringLiteral(statement.moduleSpecifier)) {
    return
  }

  const specifier = statement.moduleSpecifier.text

  if (clause.name !== undefined) {
    analysis.imports.set(clause.name.text, { imported: 'default', module: specifier })
  }

  const bindings = clause.namedBindings

  if (bindings === undefined) {
    return
  }

  if (ts.isNamespaceImport(bindings)) {
    analysis.imports.set(bindings.name.text, { imported: '*', module: specifier })

    return
  }

  for (const element of bindings.elements) {
    analysis.imports.set(element.name.text, {
      imported: (element.propertyName ?? element.name).text,
      module: specifier
    })
  }
}

/**
 * @param {FileAnalysis} analysis
 * @param {ts.ExportDeclaration} statement
 */
const readExport = (analysis, statement) => {
  const specifier =
    statement.moduleSpecifier !== undefined && ts.isStringLiteral(statement.moduleSpecifier)
      ? statement.moduleSpecifier.text
      : undefined
  const clause = statement.exportClause

  if (clause === undefined) {
    if (specifier !== undefined) {
      analysis.starExports.push(specifier)
    }

    return
  }

  if (ts.isNamespaceExport(clause)) {
    if (specifier !== undefined) {
      analysis.reexports.set(clause.name.text, { imported: '*', module: specifier })
    }

    return
  }

  for (const element of clause.elements) {
    const exported = element.name.text
    const local = (element.propertyName ?? element.name).text

    if (specifier === undefined) {
      analysis.localExports.set(exported, local)
    } else {
      analysis.reexports.set(exported, { imported: local, module: specifier })
    }
  }
}

/**
 * @param {string} file
 * @param {string} text
 * @returns {FileAnalysis}
 */
const analyzeDeclarations = (file, text) => {
  /** @type {FileAnalysis} */
  const analysis = {
    declarations: new Map(),
    imports: new Map(),
    localExports: new Map(),
    reexports: new Map(),
    source: ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS),
    starExports: []
  }

  for (const [index, statement] of analysis.source.statements.entries()) {
    if (ts.isImportDeclaration(statement)) {
      readImport(analysis, statement)
      continue
    }

    if (ts.isExportDeclaration(statement)) {
      readExport(analysis, statement)
      continue
    }

    const exported = hasExportModifier(statement)

    for (const name of declaredNames(statement)) {
      const entries = analysis.declarations.get(name)

      if (entries === undefined) {
        analysis.declarations.set(name, [{ index, statement }])
      } else {
        entries.push({ index, statement })
      }

      if (exported) {
        analysis.localExports.set(name, name)
      }
    }
  }

  return analysis
}

/**
 * Follows imports and re-exports across the emitted declaration files.
 *
 * @param {ReadonlyMap<string, string>} declarations
 * @param {string[]} problems
 * @param {string} [label] Prefix for file names in problems, such as `@santi020k/lumen-core/dist/`.
 */
const createDeclarationGraph = (declarations, problems, label = '') => {
  /** @type {Map<string, FileAnalysis | undefined>} */
  const analyses = new Map()

  /** @param {string} file */
  const analyze = file => {
    if (analyses.has(file)) {
      return analyses.get(file)
    }

    const text = declarations.get(file)
    const analysis = text === undefined ? undefined : analyzeDeclarations(file, text)

    if (analysis === undefined) {
      problems.push(`Missing declaration file ${label}${file}.`)
    }

    analyses.set(file, analysis)

    return analysis
  }

  /**
   * @param {string} file
   * @param {ModuleBinding} binding
   * @param {Set<string>} seen
   * @returns {Target | undefined}
   */
  const resolveBinding = (file, binding, seen) => {
    if (!isRelative(binding.module)) {
      return { imported: binding.imported, kind: 'external', module: binding.module }
    }

    if (binding.imported === '*' || binding.imported === 'default') {
      problems.push(`${file} uses a ${binding.imported} binding of ${binding.module}, which is not supported.`)

      return
    }

    return resolveExport(declarationPathOf(resolveSpecifier(file, binding.module)), binding.imported, seen)
  }

  /**
   * @param {string} file
   * @param {string} name
   * @param {Set<string>} seen
   * @returns {Target | undefined}
   */
  const resolveLocal = (file, name, seen) => {
    const analysis = analyze(file)

    if (analysis === undefined) {
      return
    }

    if (analysis.declarations.has(name)) {
      return { file, kind: 'local', name }
    }

    const binding = analysis.imports.get(name)

    return binding === undefined ? undefined : resolveBinding(file, binding, seen)
  }

  /**
   * @param {string} file
   * @param {string} name
   * @param {Set<string>} seen
   * @returns {Target | undefined}
   */
  const resolveExport = (file, name, seen) => {
    const key = `${file}#${name}`

    if (seen.has(key)) {
      return
    }

    seen.add(key)

    const analysis = analyze(file)

    if (analysis === undefined) {
      return
    }

    const local = analysis.localExports.get(name)

    if (local !== undefined) {
      return resolveLocal(file, local, seen)
    }

    const reexport = analysis.reexports.get(name)

    if (reexport !== undefined) {
      return resolveBinding(file, reexport, seen)
    }

    for (const specifier of analysis.starExports) {
      if (isRelative(specifier)) {
        const target = resolveExport(declarationPathOf(resolveSpecifier(file, specifier)), name, seen)

        if (target !== undefined) {
          return target
        }
      }
    }
  }

  /**
   * @param {string} file
   * @param {Set<string>} seen
   * @param {Set<string>} names
   */
  const collectExports = (file, seen, names) => {
    if (seen.has(file)) {
      return
    }

    seen.add(file)

    const analysis = analyze(file)

    if (analysis === undefined) {
      return
    }

    for (const name of [...analysis.localExports.keys(), ...analysis.reexports.keys()]) {
      names.add(name)
    }

    for (const specifier of analysis.starExports) {
      if (isRelative(specifier)) {
        collectExports(declarationPathOf(resolveSpecifier(file, specifier)), seen, names)
      } else {
        problems.push(`${file} re-exports everything from ${specifier}; list those names explicitly.`)
      }
    }
  }

  return {
    analyze,
    /**
     * Every name a declaration file exports, in declaration order.
     *
     * @param {string} file
     * @returns {string[]}
     */
    listExports: file => {
      /** @type {Set<string>} */
      const names = new Set()

      collectExports(file, new Set(), names)
      names.delete('default')

      return [...names]
    },
    /**
     * @param {string} file
     * @param {string} name
     */
    resolveExport: (file, name) => resolveExport(file, name, new Set()),
    /**
     * @param {string} file
     * @param {string} name
     */
    resolveLocal: (file, name) => resolveLocal(file, name, new Set()),
    /**
     * @param {{ file: string, name: string }} target
     * @returns {DeclarationEntry[]}
     */
    statementsOf: target => analyze(target.file)?.declarations.get(target.name) ?? []
  }
}

/**
 * @param {ts.EntityName | ts.Expression} node
 * @returns {ts.Identifier | undefined}
 */
const leftmostIdentifier = node => {
  let current = node

  while (ts.isQualifiedName(current) || ts.isPropertyAccessExpression(current)) {
    current = ts.isQualifiedName(current) ? current.left : current.expression
  }

  return ts.isIdentifier(current) ? current : undefined
}

/** @param {string} file */
const moduleSpecifierOf = file => {
  if (file.endsWith('.d.ts')) {
    return `${file.slice(0, -'.d.ts'.length)}.js`
  }

  return file.endsWith('.d.mts') ? `${file.slice(0, -'.d.mts'.length)}.mjs` : file
}

/** An inferred return type longer than this many characters is replaced with a reference. */
const maxInferredTypeLength = 400

/**
 * @typedef {object} Elision
 * @property {ts.Node} node
 * @property {string} text
 */

/**
 * `tsc` expands the inferred return type of an unannotated `createElement` call into every HTML
 * attribute, which can reach 20 KB. A component's oversized return type becomes
 * `ReturnType<typeof import(...).Name>`, which names the original declaration instead of repeating
 * it. Hooks keep theirs, because their return type is their API.
 *
 * @param {string} file
 * @param {FileAnalysis} analysis
 * @param {ts.Statement} statement
 * @returns {Elision[]}
 */
const oversizedReturnTypes = (file, analysis, statement) => {
  if (!ts.isVariableStatement(statement)) {
    return []
  }

  const exported = hasExportModifier(statement)

  return statement.declarationList.declarations.flatMap(({ name, type }) => {
    if (
      type === undefined ||
      !ts.isFunctionTypeNode(type) ||
      !ts.isIdentifier(name) ||
      !isUpper(name.text.charCodeAt(0))
    ) {
      return []
    }

    if (type.type.end - type.type.getStart(analysis.source) <= maxInferredTypeLength) {
      return []
    }

    const exportedName = exported ? name.text : [...analysis.localExports].find(([, local]) => local === name.text)?.[0]

    if (exportedName === undefined) {
      return []
    }

    const specifier = JSON.stringify(`../${moduleSpecifierOf(file)}`)

    return [{ node: type.type, text: `ReturnType<typeof import(${specifier}).${exportedName}>` }]
  })
}

/**
 * Follows `value.member.member` through object literal types to the declared type it names.
 *
 * @param {ts.EntityName} name
 * @param {(name: string) => ts.TypeNode | undefined} constantType
 * @returns {ts.TypeNode | undefined}
 */
const memberType = (name, constantType) => {
  /** @type {string[]} */
  const path = []
  let current = name

  while (ts.isQualifiedName(current)) {
    path.push(current.right.text)
    current = current.left
  }

  let type = constantType(current.text)

  for (const member of path.toReversed()) {
    const property =
      type !== undefined && ts.isTypeLiteralNode(type)
        ? type.members.find(node => ts.isPropertySignature(node) && propertyNameText(node.name) === member)
        : undefined

    type = property !== undefined && ts.isPropertySignature(property) ? property.type : undefined
  }

  return type
}

/**
 * @param {ts.PropertyName} name
 * @returns {string | undefined}
 */
const propertyNameText = name =>
  ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name) ? name.text : undefined

/**
 * The literal union that `keyof typeof value` or `(typeof values)[number]` resolves to, when the
 * constant's declared type is an object literal type or a tuple or array of literal types.
 *
 * @param {ts.Node} node
 * @param {(name: string) => ts.TypeNode | undefined} constantType
 * @returns {string[] | undefined}
 */
const constantUnion = (node, constantType) => {
  if (
    ts.isTypeOperatorNode(node) &&
    node.operator === ts.SyntaxKind.KeyOfKeyword &&
    ts.isTypeQueryNode(node.type) &&
    node.type.typeArguments === undefined
  ) {
    const type = memberType(node.type.exprName, constantType)

    if (type === undefined || !ts.isTypeLiteralNode(type)) {
      return
    }

    /** @type {string[]} */
    const keys = []

    for (const member of type.members) {
      const name = ts.isPropertySignature(member) ? member.name : undefined
      const text = name === undefined ? undefined : propertyNameText(name)

      if (name === undefined || text === undefined) {
        return
      }

      keys.push(ts.isNumericLiteral(name) ? text : JSON.stringify(text))
    }

    return keys
  }

  if (!ts.isIndexedAccessTypeNode(node) || node.indexType.kind !== ts.SyntaxKind.NumberKeyword) {
    return
  }

  let object = node.objectType

  while (ts.isParenthesizedTypeNode(object)) {
    object = object.type
  }

  let type =
    ts.isTypeQueryNode(object) && object.typeArguments === undefined
      ? memberType(object.exprName, constantType)
      : undefined

  if (type !== undefined && ts.isTypeOperatorNode(type) && type.operator === ts.SyntaxKind.ReadonlyKeyword) {
    type = type.type
  }

  /** @type {readonly ts.TypeNode[] | undefined} */
  let elements

  if (type !== undefined && ts.isTupleTypeNode(type)) {
    elements = type.elements
  } else if (type !== undefined && ts.isArrayTypeNode(type)) {
    elements = [type.elementType]
  }

  return elements?.every(element => ts.isLiteralTypeNode(element))
    ? [...new Set(elements.map(element => element.getText()))]
    : undefined
}

/**
 * A copied declaration writes a type derived from a constant, such as
 * `keyof typeof lumenThemePresetDefinitions`, as the literal union it resolves to, so the file
 * doesn't carry the constant.
 *
 * @param {ts.Statement} statement
 * @param {(name: string) => ts.TypeNode | undefined} constantType
 * @returns {Elision[]}
 */
const constantUnions = (statement, constantType) => {
  /** @type {Elision[]} */
  const elisions = []

  /** @param {ts.Node} node */
  const visit = node => {
    const members = constantUnion(node, constantType)

    if (members === undefined) {
      ts.forEachChild(node, visit)

      return
    }

    const { parent } = node
    const union = members.length === 0 ? 'never' : members.join(' | ')
    const isolated =
      members.length < 2 ||
      ts.isTypeAliasDeclaration(parent) ||
      ts.isParenthesizedTypeNode(parent) ||
      ts.isUnionTypeNode(parent) ||
      ts.isPropertySignature(parent) ||
      ts.isParameter(parent) ||
      ts.isTypeReferenceNode(parent) ||
      ts.isExpressionWithTypeArguments(parent)

    elisions.push({ node, text: isolated ? union : `(${union})` })
  }

  visit(statement)

  return elisions
}

/**
 * @typedef {object} Reference
 * @property {string} name The name as written: a leftmost identifier, or an import type's qualifier.
 * @property {ts.Identifier} node
 * @property {ts.ImportTypeNode} [importType] The `import("…").Name` type that names it, if any.
 * @property {string} [module] The module of `importType`.
 */

/**
 * Every place a declaration refers to another by name, including `import("…").Name` types, without
 * the type parameters it declares itself or anything inside an elided node.
 *
 * @param {ts.Node} statement
 * @param {readonly Elision[]} elisions
 * @returns {Reference[]}
 */
const collectReferences = (statement, elisions) => {
  const skipped = new Set(elisions.map(({ node }) => node))
  /** @type {Set<string>} */
  const typeParameters = new Set()
  /** @type {Reference[]} */
  const references = []

  /** @param {ts.Node} node */
  const visit = node => {
    /** @type {ts.Identifier | undefined} */
    let identifier

    if (skipped.has(node)) {
      return
    }

    if (ts.isTypeParameterDeclaration(node)) {
      typeParameters.add(node.name.text)
    } else if (ts.isTypeReferenceNode(node)) {
      identifier = leftmostIdentifier(node.typeName)
    } else if (ts.isTypeQueryNode(node)) {
      identifier = leftmostIdentifier(node.exprName)
    } else if (ts.isExpressionWithTypeArguments(node) || ts.isComputedPropertyName(node)) {
      identifier = leftmostIdentifier(node.expression)
    } else if (
      ts.isImportTypeNode(node) &&
      node.qualifier !== undefined &&
      ts.isLiteralTypeNode(node.argument) &&
      ts.isStringLiteral(node.argument.literal)
    ) {
      const qualifier = leftmostIdentifier(node.qualifier)

      if (qualifier !== undefined) {
        references.push({ importType: node, module: node.argument.literal.text, name: qualifier.text, node: qualifier })
      }
    }

    if (identifier !== undefined) {
      references.push({ name: identifier.text, node: identifier })
    }

    ts.forEachChild(node, visit)
  }

  visit(statement)

  return references.filter(({ module, name }) => module !== undefined || !typeParameters.has(name))
}

/**
 * @param {string} text
 * @param {number} position
 */
const skipSpaces = (text, position) => {
  let end = position

  while (text.charCodeAt(end) === 32) {
    end += 1
  }

  return end
}

/**
 * @typedef {object} TextEdit
 * @property {number} start
 * @property {number} end
 * @property {string} text
 */

/**
 * Copies a top-level statement with the JSDoc attached to it. Public declarations keep or gain
 * `export`; helper declarations lose it. `renames` replace references to renamed declarations. A
 * statement from this package also has its relative `import("./x.js")` types rewritten for the
 * `types` directory; an inlined package's are replaced through `renames` instead.
 *
 * @param {EmitRecord} record
 * @param {boolean} isPublic
 * @param {readonly TextEdit[]} renames
 */
const copyStatement = ({ analysis, elisions, file, owner, statement }, isPublic, renames) => {
  const { source } = analysis
  const { text } = source
  const start = statement.getStart(source)
  /** @type {TextEdit[]} */
  const edits = [
    ...elisions.map(({ node, text: replacement }) => ({
      end: node.end,
      start: node.getStart(source),
      text: replacement
    })),
    ...renames
  ]
  const skipped = new Set(elisions.map(({ node }) => node))
  const exportModifier = ts.canHaveModifiers(statement)
    ? (ts.getModifiers(statement) ?? []).find(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword)
    : undefined

  if (!isPublic && exportModifier !== undefined) {
    edits.push({ end: skipSpaces(text, exportModifier.end), start: exportModifier.getStart(source), text: '' })
  }

  /** @param {ts.Node} node */
  const visit = node => {
    if (skipped.has(node)) {
      return
    }

    if (
      owner === undefined &&
      ts.isImportTypeNode(node) &&
      ts.isLiteralTypeNode(node.argument) &&
      ts.isStringLiteral(node.argument.literal) &&
      isRelative(node.argument.literal.text)
    ) {
      const literal = node.argument.literal

      edits.push({
        end: literal.end,
        start: literal.getStart(source),
        text: JSON.stringify(`../${resolveSpecifier(file, literal.text)}`)
      })
    }

    ts.forEachChild(node, visit)
  }

  visit(statement)
  edits.sort((first, second) => first.start - second.start)

  /** @type {string[]} */
  const pieces = []
  let cursor = start

  for (const edit of edits) {
    pieces.push(text.slice(cursor, edit.start), edit.text)
    cursor = edit.end
  }

  pieces.push(text.slice(cursor, statement.end))

  const body = pieces.join('')
  // Only the last JSDoc block documents the statement; an earlier one is a file overview.
  const documentation = (ts.getLeadingCommentRanges(text, statement.pos) ?? [])
    .filter(range => text.startsWith('/**', range.pos))
    .slice(-1)
    .map(range => text.slice(range.pos, range.end))

  return [...documentation, isPublic && exportModifier === undefined ? `export ${body}` : body].join('\n')
}

/**
 * @param {string} first
 * @param {string} second
 */
const compareText = (first, second) => {
  if (first === second) {
    return 0
  }

  return first < second ? -1 : 1
}

/**
 * @param {string} module
 * @param {Map<string, string>} bindings Local name to imported name.
 * @returns {string[]}
 */
const importLines = (module, bindings) => {
  /** @type {string[]} */
  const lines = []
  /** @type {string[]} */
  const named = []

  for (const [local, imported] of [...bindings].sort(([first], [second]) => compareText(first, second))) {
    if (imported === '*') {
      lines.push(`import type * as ${local} from '${module}';`)
    } else if (imported === 'default') {
      lines.push(`import type ${local} from '${module}';`)
    } else {
      named.push(imported === local ? local : `${imported} as ${local}`)
    }
  }

  if (named.length > 0) {
    lines.push(`import type { ${named.join(', ')} } from '${module}';`)
  }

  return lines
}

/**
 * The header import line for a component's runtime exports and props types.
 *
 * @param {string} specifier
 * @param {readonly string[]} names
 * @param {(name: string) => boolean} isValue
 */
const importStatement = (specifier, names, isValue) => {
  const values = names.filter(isValue)
  const props = names.filter(name => !isValue(name) && name.endsWith('Props'))

  if (values.length === 0) {
    return `import type { ${(props.length > 0 ? props : names).join(', ')} } from '${specifier}'`
  }

  const specifiers = [...values, ...props].toSorted(compareText).map(name => (isValue(name) ? name : `type ${name}`))

  return `import { ${specifiers.join(', ')} } from '${specifier}'`
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
const isRecord = value => typeof value === 'object' && value !== null

/**
 * The `./components/*` entries declared by the package manifest, with the names each one exports.
 *
 * @param {Readonly<Record<string, unknown>>} packageExports
 * @param {string} packageName
 * @param {ReturnType<typeof createDeclarationGraph>} graph
 * @param {Map<string, Target>} targets Root exports by name.
 */
const readGranularEntries = (packageExports, packageName, graph, targets) => {
  const prefix = './components/'
  /** @type {{ names: Set<string>, specifier: string, subpath: string }[]} */
  const entries = []

  for (const [key, value] of Object.entries(packageExports)) {
    const types = isRecord(value) ? value.types : undefined

    if (!key.startsWith(prefix) || typeof types !== 'string' || !types.startsWith('./dist/')) {
      continue
    }

    const file = types.slice('./dist/'.length)
    /** @type {Set<string>} */
    const names = new Set()

    for (const name of graph.listExports(file)) {
      const target = graph.resolveExport(file, name)
      const rootTarget = targets.get(name)

      if (target !== undefined && rootTarget !== undefined && identityOf(target) === identityOf(rootTarget)) {
        names.add(name)
      }
    }

    const subpath = key.slice(prefix.length)

    entries.push({ names, specifier: `${packageName}/components/${subpath}`, subpath })
  }

  return entries
}

/**
 * A package whose declarations are copied into the files that use them.
 *
 * @typedef {object} InlinedPackage
 * @property {Map<string, string>} entries Export subpath, such as `.` or `./tokens`, to its declaration file.
 * @property {ReturnType<typeof createDeclarationGraph>} graph
 * @property {string} packageName
 */

/**
 * @typedef {object} EmitRecord
 * @property {FileAnalysis} analysis
 * @property {Elision[]} elisions
 * @property {string} file Path relative to the `dist` of this package, or of `owner`.
 * @property {number} index
 * @property {boolean} isPublic Whether a declaration of this package is a member; see `inlined` for copies.
 * @property {InlinedPackage | undefined} owner The inlined package the statement comes from.
 * @property {ts.Statement} statement
 */

/**
 * A declaration copied from an inlined package, and the names it can be written under.
 *
 * @typedef {object} InlinedDeclaration
 * @property {string[]} aliases Other names this package's declarations use for it.
 * @property {string[]} members Root exports it is, which the file exports.
 * @property {string} name Its name in the inlined package.
 */

/**
 * @typedef {object} InlinedPackageInput
 * @property {ReadonlyMap<string, string>} declarations Declaration text keyed by its path relative to the package's `dist`.
 * @property {Readonly<Record<string, unknown>>} packageExports The package manifest's `exports` map.
 * @property {string} packageName
 */

/**
 * @typedef {object} ComponentTypesInput
 * @property {ReadonlyMap<string, string>} declarations Emitted declaration text keyed by its path relative to `dist`.
 * @property {readonly string[]} componentNames Canonical public component names.
 * @property {string} packageName
 * @property {Readonly<Record<string, unknown>>} packageExports The manifest `exports` map.
 * @property {ReadonlySet<string>} componentCss File names, without `.css`, in `styles/components`.
 * @property {readonly InlinedPackageInput[]} [inlinedPackages] Packages whose types each file copies instead of importing.
 * @property {string} [rootFile] Root declaration file relative to `dist`; defaults to `index.d.ts`.
 */

/**
 * The `types` file of each `exports` entry under `./dist/`, by export subpath.
 *
 * @param {Readonly<Record<string, unknown>>} packageExports
 * @returns {Map<string, string>}
 */
const readTypesEntries = packageExports => {
  /** @type {Map<string, string>} */
  const entries = new Map()

  for (const [key, value] of Object.entries(packageExports)) {
    const types = isRecord(value) ? value.types : undefined

    if (typeof types === 'string' && types.startsWith('./dist/')) {
      entries.set(key, types.slice('./dist/'.length))
    }
  }

  return entries
}

/**
 * Marks a declaration found in an inlined package's own graph as copied from that package.
 *
 * @param {InlinedPackage} owner
 * @param {Target} target
 * @returns {Target}
 */
const toInlined = (owner, target) =>
  target.kind === 'local'
    ? { file: target.file, kind: 'inlined', name: target.name, package: owner.packageName }
    : target

/**
 * The first of `candidates` that is free, else `base` with the lowest free numeric suffix.
 *
 * @param {readonly string[]} candidates
 * @param {string} base
 * @param {ReadonlySet<string>} taken
 */
const freeName = (candidates, base, taken) => {
  const candidate = candidates.find(name => !taken.has(name))

  if (candidate !== undefined) {
    return candidate
  }

  let suffix = 2

  while (taken.has(`${base}${suffix}`)) {
    suffix += 1
  }

  return `${base}${suffix}`
}

/**
 * @typedef {object} ComponentTypeEntry
 * @property {string} file
 * @property {string} entry
 * @property {string[]} exports
 * @property {string[]} [rootExports]
 * @property {string[]} css
 */

/**
 * Builds one declaration file per public component, plus `index.json`.
 *
 * @param {ComponentTypesInput} input
 */
export const buildComponentTypes = ({
  componentCss,
  componentNames,
  declarations,
  inlinedPackages: inlinedPackageInputs = [],
  packageExports,
  packageName,
  rootFile = 'index.d.ts'
}) => {
  /** @type {string[]} */
  const problems = []
  const graph = createDeclarationGraph(declarations, problems)
  /** @type {InlinedPackage[]} */
  const inlinedPackages = inlinedPackageInputs.map(input => ({
    entries: readTypesEntries(input.packageExports),
    graph: createDeclarationGraph(input.declarations, problems, `${input.packageName}/dist/`),
    packageName: input.packageName
  }))
  /** @type {Map<string, Target>} */
  const targets = new Map()

  for (const name of graph.listExports(rootFile)) {
    const target = graph.resolveExport(rootFile, name)

    if (target === undefined) {
      problems.push(`Can't find the declaration of ${name}, exported by ${rootFile}.`)
    } else {
      targets.set(name, target)
    }
  }

  /** @type {Map<string, string>} */
  const publicNames = new Map()

  for (const [name, target] of targets) {
    if (!publicNames.has(identityOf(target))) {
      publicNames.set(identityOf(target), name)
    }
  }

  /** @param {string} name */
  const isValue = name => {
    const target = targets.get(name)

    return target?.kind === 'local' && graph.statementsOf(target).some(({ statement }) => isValueStatement(statement))
  }

  const entries = readGranularEntries(packageExports, packageName, graph, targets)
  const exportNames = [...targets.keys()]
  const components = new Set(componentNames)

  // A granular `./components/*` entry also marks a public React component, such as DataTableView.
  for (const { subpath } of entries) {
    const name = toPascalCase(subpath)

    if (isValue(name)) {
      components.add(name)
    }
  }

  let grouping = groupExportNames(exportNames, [...components])

  // A React-only component, such as ErrorBoundary, gets its own file when no component name covers it.
  const reactOnly = grouping.unassigned.filter(name => isUpper(name.charCodeAt(0)) && isValue(name))

  if (reactOnly.length > 0) {
    for (const name of reactOnly) {
      components.add(name)
    }

    grouping = groupExportNames(exportNames, [...components])
  }

  const hasStylesheet = (/** @type {string} */ name) => componentCss.has(toKebabCase(name))
  const foundation = Object.hasOwn(packageExports, './styles/foundation.css')
    ? [`${packageName}/styles/foundation.css`]
    : []

  /** @param {string} module */
  const ownerOf = module =>
    inlinedPackages.find(({ packageName: name }) => module === name || module.startsWith(`${name}/`))

  /**
   * The declared type of each constant a file of an inlined package can name.
   *
   * @param {InlinedPackage} owner
   * @param {string} file
   * @returns {(name: string) => ts.TypeNode | undefined}
   */
  const constantTypes = (owner, file) => name => {
    const target = owner.graph.resolveLocal(file, name)

    if (target?.kind !== 'local') {
      return
    }

    for (const { statement } of owner.graph.statementsOf(target)) {
      const declaration = ts.isVariableStatement(statement)
        ? statement.declarationList.declarations.find(
            ({ name: binding }) => ts.isIdentifier(binding) && binding.text === target.name
          )
        : undefined

      if (declaration?.type !== undefined) {
        return declaration.type
      }
    }
  }

  /**
   * What a reference in a file of an inlined package names inside that package. A non-relative
   * import type names its module as written.
   *
   * @param {InlinedPackage} owner
   * @param {string} file
   * @param {Reference} reference
   * @returns {Target | undefined}
   */
  const packageReference = (owner, file, { module, name }) => {
    if (module !== undefined && !isRelative(module)) {
      return { imported: name, kind: 'external', module }
    }

    const target =
      module === undefined
        ? owner.graph.resolveLocal(file, name)
        : owner.graph.resolveExport(declarationPathOf(resolveSpecifier(file, module)), name)

    return target === undefined ? undefined : toInlined(owner, target)
  }

  /** @type {Map<string, boolean>} */
  const portability = new Map()

  /**
   * Whether a declaration of an inlined package, and every declaration it uses, needs nothing from a
   * package that isn't inlined. Only those are copied: the file imports any other one from its
   * package, so it never imports a package this one may not be able to resolve.
   *
   * @param {Extract<Target, { kind: 'inlined' }>} root
   */
  const isPortable = root => {
    const known = portability.get(identityOf(root))

    if (known !== undefined) {
      return known
    }

    const seen = new Set([identityOf(root)])
    /** @type {Extract<Target, { kind: 'inlined' }>[]} */
    const pending = [root]
    let portable = true

    for (let target = pending.pop(); portable && target !== undefined; target = pending.pop()) {
      const owner = ownerOf(target.package)
      const { file } = target

      if (owner === undefined) {
        continue
      }

      for (const { statement } of owner.graph.statementsOf(target)) {
        // Uses inside a folded constant union, such as `keyof typeof value`, aren't copied.
        const elisions = constantUnions(statement, constantTypes(owner, file))

        for (const reference of collectReferences(statement, elisions)) {
          const resolved = packageReference(owner, file, reference)

          if (resolved?.kind === 'external' && ownerOf(resolved.module) === undefined) {
            portable = false
          } else if (resolved?.kind === 'inlined' && !seen.has(identityOf(resolved))) {
            seen.add(identityOf(resolved))
            pending.push(resolved)
          }
        }
      }
    }

    // A portable declaration's dependencies are portable too; a non-portable result says nothing about them.
    for (const identity of portable ? seen : [identityOf(root)]) {
      portability.set(identity, portable)
    }

    return portable
  }

  /** @type {Map<string, Target>} */
  const inlinedTargets = new Map()

  /**
   * Follows a name imported from an inlined package to its declaration there when that declaration
   * can be copied. Any other target, and a name the package re-exports from elsewhere, comes back as
   * it is.
   *
   * @param {Target} target
   * @returns {Target}
   */
  const inlineTarget = target => {
    const owner = target.kind === 'external' ? ownerOf(target.module) : undefined

    if (owner === undefined || target.kind !== 'external') {
      return target
    }

    const key = identityOf(target)
    const known = inlinedTargets.get(key)

    if (known !== undefined) {
      return known
    }

    const file = owner.entries.get(`.${target.module.slice(owner.packageName.length)}`)
    /** @type {Target} */
    let result = target

    if (file === undefined) {
      problems.push(`${target.module} has no types entry in the ${owner.packageName} exports map.`)
    } else if (target.imported === '*' || target.imported === 'default') {
      problems.push(`A ${target.imported} binding of ${target.module} can't be inlined; import its names instead.`)
    } else {
      const resolved = owner.graph.resolveExport(file, target.imported)

      if (resolved === undefined) {
        problems.push(`Can't find the declaration of ${target.imported}, exported by ${target.module}.`)
      } else {
        const inlined = toInlined(owner, resolved)

        result = inlined.kind === 'inlined' && !isPortable(inlined) ? target : inlined
      }
    }

    inlinedTargets.set(key, result)

    return result
  }

  /**
   * @param {string} component
   * @param {string[]} members
   */
  const emitComponent = (component, members) => {
    const memberSet = new Set(members)
    /** @type {Map<string, string>} Names the file can't rename: its own declarations, imports and globals. */
    const scope = new Map()
    /** @type {Map<string, EmitRecord>} */
    const emitted = new Map()
    /** @type {EmitRecord[]} */
    const queue = []
    /** @type {Map<string, Map<string, string>>} */
    const imports = new Map()
    /** @type {Map<string, InlinedDeclaration>} Declarations copied from inlined packages, by identity. */
    const inlined = new Map()
    /** @type {{ identity: string, record: EmitRecord, reference: Reference }[]} */
    const inlinedReferences = []
    /** @type {{ member: string, target: Target }[]} */
    const memberTargets = []

    /**
     * @param {string} name
     * @param {string} identity
     */
    const claim = (name, identity) => {
      const existing = scope.get(name)

      if (existing === undefined) {
        scope.set(name, identity)
      } else if (existing !== identity) {
        problems.push(`${component}: "${name}" refers to both ${existing} and ${identity}.`)
      }
    }

    /**
     * @param {string} module
     * @param {string} local
     * @param {string} imported
     */
    const addImport = (module, local, imported) => {
      const bindings = imports.get(module) ?? new Map()

      bindings.set(local, imported)
      imports.set(module, bindings)
    }

    /**
     * @param {Extract<Target, { kind: 'local' | 'inlined' }>} target
     * @param {boolean} isPublic
     */
    const addDeclaration = (target, isPublic) => {
      const owner = target.kind === 'inlined' ? ownerOf(target.package) : undefined
      const declarationGraph = owner?.graph ?? graph
      const analysis = declarationGraph.analyze(target.file)

      for (const { index, statement } of declarationGraph.statementsOf(target)) {
        const key = `${owner === undefined ? '' : `${owner.packageName}:`}${target.file}#${index}`
        const existing = emitted.get(key)

        if (analysis === undefined || existing !== undefined) {
          if (existing !== undefined) {
            existing.isPublic ||= isPublic
          }

          continue
        }

        const elisions =
          owner === undefined
            ? oversizedReturnTypes(target.file, analysis, statement)
            : constantUnions(statement, constantTypes(owner, target.file))
        const record = { analysis, elisions, file: target.file, index, isPublic, owner, statement }

        emitted.set(key, record)
        queue.push(record)
      }
    }

    /** @param {Extract<Target, { kind: 'inlined' }>} target */
    const inlinedDeclarationFor = target => {
      const identity = identityOf(target)
      const known = inlined.get(identity)

      if (known !== undefined) {
        return known
      }

      /** @type {InlinedDeclaration} */
      const declaration = { aliases: [], members: [], name: target.name }

      inlined.set(identity, declaration)
      addDeclaration(target, false)

      return declaration
    }

    /**
     * What a reference names. For an import type, `undefined` means it stays as written; otherwise it
     * means a global.
     *
     * @param {EmitRecord} record
     * @param {Reference} reference
     * @returns {Target | undefined}
     */
    const resolveReference = ({ file, owner }, reference) => {
      const { module, name } = reference

      if (module !== undefined && !isRelative(module)) {
        return ownerOf(module) === undefined ? undefined : inlineTarget({ imported: name, kind: 'external', module })
      }

      if (owner !== undefined) {
        const target = packageReference(owner, file, reference)

        return target === undefined ? undefined : inlineTarget(target)
      }

      // This package's own relative import types are rewritten in place instead.
      const target = module === undefined ? graph.resolveLocal(file, name) : undefined

      return target === undefined ? undefined : inlineTarget(target)
    }

    /**
     * Imports or copies what a reference of the package's own statement, or of a copied one, names.
     *
     * @param {EmitRecord} record
     * @param {string} name
     * @param {Target | undefined} target
     */
    const addReference = (record, name, target) => {
      if (target === undefined) {
        claim(name, 'a global')

        return
      }

      const identity = identityOf(target)

      claim(name, identity)

      if (target.kind === 'external') {
        addImport(target.module, name, target.imported)

        return
      }

      if (target.kind === 'inlined') {
        return
      }

      const publicName = publicNames.get(identity)

      if (publicName !== undefined && !memberSet.has(publicName)) {
        addImport(indexSpecifier, name, publicName)

        return
      }

      if (name !== target.name) {
        problems.push(`${component}: ${record.file} refers to ${target.name} as ${name}.`)
      }

      addDeclaration(target, false)
    }

    for (const member of members) {
      const rootTarget = targets.get(member)

      if (rootTarget === undefined) {
        continue
      }

      const target = inlineTarget(rootTarget)

      memberTargets.push({ member, target })

      if (target.kind === 'external') {
        claim(member, identityOf(target))
      } else if (target.kind === 'inlined') {
        inlinedDeclarationFor(target).members.push(member)
      } else {
        claim(target.name, identityOf(target))
        addDeclaration(target, target.name === member)
      }
    }

    for (const record of queue) {
      /** @type {Map<string, Target | undefined>} */
      const resolved = new Map()

      for (const reference of collectReferences(record.statement, record.elisions)) {
        const { module, name } = reference
        const key = module === undefined ? name : `import(${JSON.stringify(module)}).${name}`
        const isNew = !resolved.has(key)
        const target = isNew ? resolveReference(record, reference) : resolved.get(key)

        resolved.set(key, target)

        if (target?.kind === 'inlined') {
          const declaration = inlinedDeclarationFor(target)

          if (record.owner === undefined && module === undefined && !declaration.aliases.includes(name)) {
            declaration.aliases.push(name)
          }

          inlinedReferences.push({ identity: identityOf(target), record, reference })
        } else if (module === undefined) {
          if (isNew) {
            addReference(record, name, target)
          }
        } else if (isNew && record.owner !== undefined && isRelative(module)) {
          problems.push(
            `${component}: can't copy import(${JSON.stringify(module)}).${name} from ${record.owner.packageName}/dist/${record.file}.`
          )
        }
      }
    }

    // A copied declaration keeps its name unless the file already uses that name for something else.
    const taken = new Set(scope.keys())
    /** @type {Map<string, string>} */
    const names = new Map()

    for (const [identity, { aliases, members: exported, name }] of inlined) {
      const chosen = freeName([...exported, name, ...aliases], name, taken)

      taken.add(chosen)
      names.set(identity, chosen)
    }

    /** @type {Map<EmitRecord, TextEdit[]>} */
    const renames = new Map()

    /**
     * @param {EmitRecord} record
     * @param {ts.Node} from
     * @param {ts.Node} to
     * @param {string} text
     */
    const rename = (record, from, to, text) => {
      const edit = { end: to.end, start: from.getStart(record.analysis.source), text }
      const edits = renames.get(record)

      if (edits === undefined) {
        renames.set(record, [edit])
      } else {
        edits.push(edit)
      }
    }

    for (const { identity, record, reference } of inlinedReferences) {
      const name = names.get(identity) ?? reference.name

      if (reference.importType !== undefined) {
        rename(record, reference.importType, reference.node, `${reference.importType.isTypeOf ? 'typeof ' : ''}${name}`)
      } else if (name !== reference.name) {
        rename(record, reference.node, reference.node, name)
      }
    }

    /**
     * @param {InlinedPackage} owner
     * @param {string} file
     * @param {string} name
     */
    const inlinedIdentity = (owner, file, name) =>
      identityOf({ file, kind: 'inlined', name, package: owner.packageName })

    for (const record of queue) {
      const { file, owner } = record

      if (owner === undefined) {
        continue
      }

      for (const node of declaredNameNodes(record.statement)) {
        const name = names.get(inlinedIdentity(owner, file, node.text))

        if (name !== undefined && name !== node.text) {
          rename(record, node, node, name)
        }
      }
    }

    /** @param {EmitRecord} record */
    const isPublicRecord = ({ file, isPublic, owner, statement }) =>
      owner === undefined
        ? isPublic
        : declaredNames(statement).some(name => {
            const identity = inlinedIdentity(owner, file, name)

            return inlined.get(identity)?.members.includes(names.get(identity) ?? '') ?? false
          })

    /** @param {EmitRecord} record */
    const fileKey = ({ file, owner }) => `${owner?.packageName ?? ''}:${file}`
    /** @type {Map<string, number>} */
    const fileOrder = new Map()

    for (const record of queue) {
      if (!fileOrder.has(fileKey(record))) {
        fileOrder.set(fileKey(record), fileOrder.size)
      }
    }

    const sorted = queue.toSorted(
      (first, second) =>
        (fileOrder.get(fileKey(first)) ?? 0) - (fileOrder.get(fileKey(second)) ?? 0) || first.index - second.index
    )

    /** @param {InlinedPackage | undefined} owner */
    const copies = owner =>
      sorted
        .filter(record => record.owner === owner)
        .map(record => copyStatement(record, isPublicRecord(record), renames.get(record) ?? []))

    const body = [
      ...copies(undefined),
      ...inlinedPackages.flatMap(owner => {
        const copied = copies(owner)

        return copied.length === 0 ? [] : [`// From ${owner.packageName}`, ...copied]
      })
    ]

    const trailing = memberTargets.flatMap(({ member, target }) => {
      if (target.kind === 'external') {
        return [
          `export { ${target.imported === member ? member : `${target.imported} as ${member}`} } from '${target.module}';`
        ]
      }

      const name = target.kind === 'inlined' ? (names.get(identityOf(target)) ?? target.name) : target.name

      return name === member ? [] : [`export { ${name} as ${member} };`]
    })

    const modules = [...imports.keys()].sort((first, second) => {
      if (first === indexSpecifier || second === indexSpecifier) {
        return Number(first === indexSpecifier) - Number(second === indexSpecifier)
      }

      return compareText(first, second)
    })

    return [...modules.flatMap(module => importLines(module, imports.get(module) ?? new Map())), ...body, ...trailing]
  }

  /** @param {string} component */
  const chooseEntry = component => {
    const members = grouping.groups.get(component) ?? []
    const fileName = toKebabCase(component)
    /** @type {{ count: number, names: Set<string>, specifier: string, subpath: string } | undefined} */
    let best

    for (const entry of entries) {
      const count = members.filter(member => entry.names.has(member)).length

      if (count === 0 || (members.includes(component) && !entry.names.has(component))) {
        continue
      }

      const better =
        best === undefined ||
        count > best.count ||
        (count === best.count && entry.subpath === fileName && best.subpath !== fileName)

      if (better) {
        best = { ...entry, count }
      }
    }

    return best
  }

  const fileComponents = [...grouping.groups.keys()].sort(compareText)
  const fileTrie = createTrie(fileComponents)
  /** @type {Map<string, string[]>} */
  const related = new Map(fileComponents.map(component => [component, []]))

  for (const component of fileComponents) {
    const parent = longestWordPrefix(fileTrie, component, 0, { end: component.length - 1 })

    if (parent !== undefined) {
      related.get(parent)?.push(component)
      related.get(component)?.push(parent)
    }
  }

  /** @type {Map<string, string>} */
  const files = new Map()
  /** @type {Map<string, ComponentTypeEntry>} */
  const index = new Map()

  for (const component of fileComponents) {
    const members = (grouping.groups.get(component) ?? []).toSorted(compareText)
    const file = `${toKebabCase(component)}.d.ts`

    if (files.has(file)) {
      problems.push(`${component} and another component both map to ${file}.`)
    }

    const entry = chooseEntry(component)
    const specifier = entry?.specifier ?? packageName
    const fromEntry = entry === undefined ? members : members.filter(member => entry.names.has(member))
    const fromRoot = entry === undefined ? [] : members.filter(member => !entry.names.has(member))
    const stylesheets = [component, ...members.filter(member => member !== component && isValue(member))]
      .filter(hasStylesheet)
      .map(name => `${packageName}/styles/components/${toKebabCase(name)}.css`)
    const css = [...new Set(stylesheets)]
    const relatedFiles = (related.get(component) ?? []).toSorted(compareText).map(name => `${toKebabCase(name)}.d.ts`)
    const header = [
      '/**',
      ` * ${component} from ${packageName}. Generated from the package declarations for reading;`,
      ' * import from the package entry below, never from this file.',
      ' *',
      ` * ${importStatement(specifier, fromEntry, isValue)}`,
      ...(fromRoot.length > 0 ? [` * ${importStatement(packageName, fromRoot, isValue)}`] : []),
      ...[...foundation, ...css].map(stylesheet => ` * import '${stylesheet}'`),
      ...(relatedFiles.length > 0 ? [' *', ` * Related: ${relatedFiles.join(', ')}`] : []),
      ' */'
    ]

    files.set(file, `${[...header, ...emitComponent(component, members)].join('\n')}\n`)
    index.set(component, {
      file,
      entry: specifier,
      exports: members,
      ...(fromRoot.length > 0 ? { rootExports: fromRoot } : {}),
      css
    })
  }

  /** @type {Map<string, string>} */
  const unassigned = new Map()

  for (const name of grouping.unassigned) {
    const target = targets.get(name)

    if (target !== undefined) {
      unassigned.set(name, target.kind === 'local' ? `dist/${target.file}` : target.module)
    }
  }

  const indexJson = [
    '{',
    `  "package": ${JSON.stringify(packageName)},`,
    `  "about": ${JSON.stringify('One declaration file per public component, beside this index. Read its file for props instead of the bundles or dist/components.d.ts.')},`,
    `  "foundationCss": ${JSON.stringify(foundation[0] ?? null)},`,
    '  "components": {',
    [...index].map(([component, entry]) => `    ${JSON.stringify(component)}: ${JSON.stringify(entry)}`).join(',\n'),
    '  },',
    `  "otherExports": ${JSON.stringify(Object.fromEntries(unassigned))}`,
    '}',
    ''
  ].join('\n')

  return { components: index, files, indexJson, problems: [...new Set(problems)], unassigned }
}
