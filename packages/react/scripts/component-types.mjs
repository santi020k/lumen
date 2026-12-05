/**
 * Splits the emitted package declarations into one small `.d.ts` file per public component, so an
 * agent that checks a component's props reads about a kilobyte instead of `dist/components.d.ts` or
 * the minified bundles. Each file copies the component's declarations, its parts and their props
 * (JSDoc included), and the local helper types they use, then imports every other referenced type
 * from `react`, another package, or `../index.js`.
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
 * @typedef {{ kind: 'local', file: string, name: string } | { kind: 'external', module: string, imported: string }} Target
 */

/** @param {Target} target */
const identityOf = target =>
  target.kind === 'local' ? `${target.file}#${target.name}` : `${target.module}#${target.imported}`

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
 * @returns {string[]}
 */
const declaredNames = statement => {
  if (
    ts.isInterfaceDeclaration(statement) ||
    ts.isTypeAliasDeclaration(statement) ||
    ts.isEnumDeclaration(statement) ||
    ts.isClassDeclaration(statement) ||
    ts.isFunctionDeclaration(statement)
  ) {
    return statement.name === undefined ? [] : [statement.name.text]
  }

  if (
    ts.isModuleDeclaration(statement) &&
    ts.isIdentifier(statement.name) &&
    (statement.flags & ts.NodeFlags.GlobalAugmentation) === 0
  ) {
    return [statement.name.text]
  }

  if (ts.isVariableStatement(statement)) {
    return statement.declarationList.declarations.flatMap(declaration =>
      ts.isIdentifier(declaration.name) ? [declaration.name.text] : []
    )
  }

  return []
}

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
 */
const createDeclarationGraph = (declarations, problems) => {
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
      problems.push(`Missing declaration file ${file}.`)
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
     * @param {Extract<Target, { kind: 'local' }>} target
     * @returns {DeclarationEntry[]}
     */
    statementsOf: target => analyze(target.file)?.declarations.get(target.name) ?? []
  }
}

/**
 * @param {ts.EntityName | ts.Expression} node
 * @returns {string | undefined}
 */
const leftmostIdentifier = node => {
  let current = node

  while (ts.isQualifiedName(current) || ts.isPropertyAccessExpression(current)) {
    current = ts.isQualifiedName(current) ? current.left : current.expression
  }

  return ts.isIdentifier(current) ? current.text : undefined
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
 * Names a declaration refers to, without the type parameters it declares itself or anything inside
 * an elided node.
 *
 * @param {ts.Node} statement
 * @param {readonly Elision[]} elisions
 * @returns {string[]}
 */
const collectReferences = (statement, elisions) => {
  const skipped = new Set(elisions.map(({ node }) => node))
  /** @type {Set<string>} */
  const typeParameters = new Set()
  /** @type {string[]} */
  const references = []

  /** @param {ts.Node} node */
  const visit = node => {
    /** @type {string | undefined} */
    let reference

    if (skipped.has(node)) {
      return
    }

    if (ts.isTypeParameterDeclaration(node)) {
      typeParameters.add(node.name.text)
    } else if (ts.isTypeReferenceNode(node)) {
      reference = leftmostIdentifier(node.typeName)
    } else if (ts.isTypeQueryNode(node)) {
      reference = leftmostIdentifier(node.exprName)
    } else if (ts.isExpressionWithTypeArguments(node) || ts.isComputedPropertyName(node)) {
      reference = leftmostIdentifier(node.expression)
    }

    if (reference !== undefined) {
      references.push(reference)
    }

    ts.forEachChild(node, visit)
  }

  visit(statement)

  return [...new Set(references)].filter(name => !typeParameters.has(name))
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
 * Copies a top-level statement with its JSDoc. Public declarations keep or gain `export`; helper
 * declarations lose it. Relative `import("./x.js")` types are rewritten for the `types` directory.
 *
 * @param {string} file
 * @param {FileAnalysis} analysis
 * @param {ts.Statement} statement
 * @param {boolean} isPublic
 * @param {readonly Elision[]} elisions
 */
const copyStatement = (file, analysis, statement, isPublic, elisions) => {
  const { source } = analysis
  const { text } = source
  const start = statement.getStart(source)
  /** @type {{ start: number, end: number, text: string }[]} */
  const edits = elisions.map(({ node, text: replacement }) => ({
    end: node.end,
    start: node.getStart(source),
    text: replacement
  }))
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
  const documentation = (ts.getLeadingCommentRanges(text, statement.pos) ?? [])
    .filter(range => text.startsWith('/**', range.pos))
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
 * @typedef {object} EmitRecord
 * @property {FileAnalysis} analysis
 * @property {Elision[]} elisions
 * @property {string} file
 * @property {number} index
 * @property {boolean} isPublic
 * @property {ts.Statement} statement
 */

/**
 * @typedef {object} ComponentTypesInput
 * @property {ReadonlyMap<string, string>} declarations Emitted declaration text keyed by its path relative to `dist`.
 * @property {readonly string[]} componentNames Canonical public component names.
 * @property {string} packageName
 * @property {Readonly<Record<string, unknown>>} packageExports The manifest `exports` map.
 * @property {ReadonlySet<string>} componentCss File names, without `.css`, in `styles/components`.
 * @property {string} [rootFile] Root declaration file relative to `dist`; defaults to `index.d.ts`.
 */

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
  packageExports,
  packageName,
  rootFile = 'index.d.ts'
}) => {
  /** @type {string[]} */
  const problems = []
  const graph = createDeclarationGraph(declarations, problems)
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

  /**
   * @param {string} component
   * @param {string[]} members
   */
  const emitComponent = (component, members) => {
    const memberSet = new Set(members)
    /** @type {Map<string, string>} */
    const scope = new Map()
    /** @type {Map<string, EmitRecord>} */
    const emitted = new Map()
    /** @type {EmitRecord[]} */
    const queue = []
    /** @type {Map<string, Map<string, string>>} */
    const imports = new Map()
    /** @type {string[]} */
    const trailing = []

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
     * @param {Extract<Target, { kind: 'local' }>} target
     * @param {boolean} isPublic
     */
    const addDeclaration = (target, isPublic) => {
      const analysis = graph.analyze(target.file)

      for (const { index, statement } of graph.statementsOf(target)) {
        const key = `${target.file}#${index}`
        const existing = emitted.get(key)

        if (analysis === undefined || existing !== undefined) {
          if (existing !== undefined) {
            existing.isPublic ||= isPublic
          }

          continue
        }

        const elisions = oversizedReturnTypes(target.file, analysis, statement)
        const record = { analysis, elisions, file: target.file, index, isPublic, statement }

        emitted.set(key, record)
        queue.push(record)
      }
    }

    for (const member of members) {
      const target = targets.get(member)

      if (target === undefined) {
        continue
      }

      if (target.kind === 'external') {
        claim(member, identityOf(target))
        trailing.push(
          `export { ${target.imported === member ? member : `${target.imported} as ${member}`} } from '${target.module}';`
        )
        continue
      }

      claim(target.name, identityOf(target))
      addDeclaration(target, target.name === member)

      if (target.name !== member) {
        trailing.push(`export { ${target.name} as ${member} };`)
      }
    }

    for (const record of queue) {
      for (const reference of collectReferences(record.statement, record.elisions)) {
        const target = graph.resolveLocal(record.file, reference)

        if (target === undefined) {
          claim(reference, 'a global')
          continue
        }

        const identity = identityOf(target)

        claim(reference, identity)

        if (target.kind === 'external') {
          addImport(target.module, reference, target.imported)
          continue
        }

        const publicName = publicNames.get(identity)

        if (publicName !== undefined && !memberSet.has(publicName)) {
          addImport(indexSpecifier, reference, publicName)
          continue
        }

        if (reference !== target.name) {
          problems.push(`${component}: ${record.file} refers to ${target.name} as ${reference}.`)
        }

        addDeclaration(target, false)
      }
    }

    /** @type {Map<string, number>} */
    const fileOrder = new Map()

    for (const { file } of queue) {
      if (!fileOrder.has(file)) {
        fileOrder.set(file, fileOrder.size)
      }
    }

    const body = queue
      .toSorted(
        (first, second) =>
          (fileOrder.get(first.file) ?? 0) - (fileOrder.get(second.file) ?? 0) || first.index - second.index
      )
      .map(({ analysis, elisions, file, isPublic, statement }) =>
        copyStatement(file, analysis, statement, isPublic, elisions)
      )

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
