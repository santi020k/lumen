import { access } from 'node:fs/promises'
import { dirname, join, posix, resolve } from 'node:path'

import { lumenComponentNames } from '@santi020k/lumen-core'
import { componentCssName } from '@santi020k/lumen-core/component-delivery'
import {
  canHaveModifiers,
  createSourceFile,
  type ExportDeclaration,
  getModifiers,
  type ImportDeclaration,
  isClassDeclaration,
  isEnumDeclaration,
  isExportAssignment,
  isExportDeclaration,
  isFunctionDeclaration,
  isIdentifier,
  isImportDeclaration,
  isInterfaceDeclaration,
  isNamedExports,
  isNamedImports,
  isStringLiteral,
  isTypeAliasDeclaration,
  isVariableStatement,
  ScriptKind,
  ScriptTarget,
  type Statement,
  SyntaxKind
} from 'typescript'

import { readComponentImports } from './component-imports.js'
import {
  installLumenRegistryItems,
  type LumenAddOptions,
  type LumenAddTarget,
  type LumenInstalledItem,
  type LumenRecipeFile
} from './installer.js'
import { getLumenRegistryItem } from './registry.js'
import type { LumenRegistryEntry } from './registry-types.js'
import { getComponentStylesheet } from './style-coverage.js'

/** One registry item installed by `lumen add`, with what happened to each of its files. */
export interface LumenAddItemReport {
  added: string[]
  conflicts: { diff: string; path: string }[]
  /** Every starter file of the item, relative to the project root. */
  files: string[]
  merged: string[]
  name: string
  skipped: string[]
  type: LumenRegistryEntry['type']
}

/** An installed module to import from application code. */
export interface LumenAddModuleImport {
  /** Suggested local name when the module has a default export, such as an Astro component. */
  defaultExport?: string
  /** Named value exports. */
  exports: string[]
  /** Registry item that installed the module. */
  item: string
  /** Installed file, relative to the project root. */
  path: string
  /** Import specifier relative to the report's `importBase` directory. */
  specifier: string
  /** Named type exports. */
  typeExports: string[]
}

/** A setup instruction from the registry, with every item that declares it. */
export interface LumenAddInstruction {
  items: string[]
  text: string
}

type LumenPackageManager = 'bun' | 'npm' | 'pnpm' | 'yarn'

/** The result of `lumen add` for one or more items; `lumen add --json` prints this shape. */
export interface LumenAddReport {
  /**
   * Stylesheets to import once, in order: the adapter foundation, component styles, adapter
   * companion styles, then installed recipe stylesheets. Relative specifiers resolve from
   * `importBase`. Stylesheets an installed module already imports are left out.
   */
  cssImports: string[]
  /**
   * Packages the installed files import, each an npm name or `name@version` spec. Framework
   * packages such as react are assumed present.
   */
  dependencies: string[]
  dryRun: boolean
  /** Project directory that relative `cssImports` and module specifiers resolve from. */
  importBase: string
  installCommand: string
  instructions: LumenAddInstruction[]
  items: LumenAddItemReport[]
  moduleImports: LumenAddModuleImport[]
  target: LumenAddTarget
}

interface ParsedModule {
  defaultExport: boolean
  exports: string[]
  imports: { names: string[]; specifier: string }[]
  typeExports: string[]
}

// Longer suffixes first, so .mts and .mjs are not read as .ts and .js.
const scriptExtensions = ['.tsx', '.mts', '.ts', '.jsx', '.mjs', '.js'] as const
const hostPackages: Readonly<Record<LumenAddTarget, readonly string[]>> = {
  astro: ['astro'],
  elements: [],
  react: ['react', 'react-dom']
}

// React-only exports outside the shared CSS manifest. Each needs the component styles of what it
// renders and, for the table companions, an adapter stylesheet.
export const reactCompanionStyles: Readonly<Record<string, { components: readonly string[]; stylesheet?: string }>> = {
  DataTableSavedViews: {
    components: ['Button', 'Field', 'Input', 'Label', 'NativeSelect'],
    stylesheet: 'styles/data-table-view.css'
  },
  DataTableView: {
    components: ['Button', 'Checkbox', 'Field', 'Input', 'Label', 'NativeSelect', 'Stack'],
    stylesheet: 'styles/data-table-view.css'
  },
  RecordEditor: {
    components: ['Alert', 'Button', 'ChangeSummary', 'Field', 'FieldError', 'Form', 'Input', 'Label', 'Stack']
  },
  ToastProvider: { components: ['ToastViewport'] }
}

const componentsByTag = new Map(lumenComponentNames.map(name => [componentCssName(name), name]))

const isScriptPath = (path: string): boolean =>
  !path.endsWith('.d.ts') && scriptExtensions.some(extension => path.endsWith(extension))

const stripScriptExtension = (path: string): string => {
  const extension = scriptExtensions.find(candidate => path.endsWith(candidate))

  return extension ? path.slice(0, -extension.length) : path
}

const baseName = (path: string): string => path.slice(path.lastIndexOf('/') + 1)

const pascalCase = (value: string): string =>
  value
    .split('-')
    .filter(Boolean)
    .map(part => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join('')

const scriptKind = (path: string): ScriptKind => {
  if (path.endsWith('.tsx')) return ScriptKind.TSX

  if (path.endsWith('.jsx')) return ScriptKind.JSX

  if (path.endsWith('.js') || path.endsWith('.mjs')) return ScriptKind.JS

  return ScriptKind.TS
}

// Astro front matter ends at the next line that is exactly "---".
const astroFrontmatter = (source: string): string => {
  const trimmed = source.trimStart()
  const firstLineEnd = trimmed.indexOf('\n')
  const firstLine = (firstLineEnd < 0 ? trimmed : trimmed.slice(0, firstLineEnd)).trimEnd()

  if (firstLine !== '---' || firstLineEnd < 0) return ''

  let cursor = firstLineEnd + 1

  while (cursor < trimmed.length) {
    const lineEnd = trimmed.indexOf('\n', cursor)
    const end = lineEnd < 0 ? trimmed.length : lineEnd

    if (trimmed.slice(cursor, end).trimEnd() === '---') return trimmed.slice(firstLineEnd + 1, cursor)

    cursor = end + 1
  }

  return ''
}

// Value bindings only: a type import needs no stylesheet.
const importNames = (statement: ImportDeclaration): string[] => {
  const clause = statement.importClause

  if (!clause?.namedBindings || clause.phaseModifier === SyntaxKind.TypeKeyword) return []

  const bindings = clause.namedBindings

  if (!isNamedImports(bindings)) return []

  return bindings.elements
    .filter(binding => !binding.isTypeOnly)
    .map(binding => (binding.propertyName ?? binding.name).text)
}

const readExportDeclaration = (statement: ExportDeclaration, parsed: ParsedModule): void => {
  if (statement.moduleSpecifier && isStringLiteral(statement.moduleSpecifier)) {
    parsed.imports.push({ names: [], specifier: statement.moduleSpecifier.text })
  }

  if (!statement.exportClause || !isNamedExports(statement.exportClause)) return

  for (const element of statement.exportClause.elements) {
    const target = statement.isTypeOnly || element.isTypeOnly ? parsed.typeExports : parsed.exports

    target.push(element.name.text)
  }
}

const hasModifier = (statement: Statement, kind: SyntaxKind): boolean =>
  canHaveModifiers(statement) && Boolean(getModifiers(statement)?.some(modifier => modifier.kind === kind))

const readDeclaredExport = (statement: Statement, parsed: ParsedModule): void => {
  if (!hasModifier(statement, SyntaxKind.ExportKeyword)) return

  if (hasModifier(statement, SyntaxKind.DefaultKeyword)) {
    parsed.defaultExport = true

    return
  }

  if (isInterfaceDeclaration(statement) || isTypeAliasDeclaration(statement)) {
    parsed.typeExports.push(statement.name.text)
  } else if (isVariableStatement(statement)) {
    for (const declaration of statement.declarationList.declarations) {
      if (isIdentifier(declaration.name)) parsed.exports.push(declaration.name.text)
    }
  } else if (
    (isFunctionDeclaration(statement) || isClassDeclaration(statement) || isEnumDeclaration(statement)) &&
    statement.name
  ) {
    parsed.exports.push(statement.name.text)
  }
}

const parseScript = (source: string, path: string, kind: ScriptKind): ParsedModule => {
  const parsed: ParsedModule = { defaultExport: false, exports: [], imports: [], typeExports: [] }
  let statements: readonly Statement[]

  try {
    statements = createSourceFile(path, source, ScriptTarget.Latest, false, kind).statements
  } catch (error: unknown) {
    // Deeply nested registry sources can exhaust the parser's stack; report no imports or exports.
    if (!(error instanceof RangeError)) throw error

    return parsed
  }

  for (const statement of statements) {
    if (isImportDeclaration(statement)) {
      if (isStringLiteral(statement.moduleSpecifier)) {
        parsed.imports.push({ names: importNames(statement), specifier: statement.moduleSpecifier.text })
      }
    } else if (isExportDeclaration(statement)) {
      readExportDeclaration(statement, parsed)
    } else if (isExportAssignment(statement)) {
      if (!statement.isExportEquals) parsed.defaultExport = true
    } else {
      readDeclaredExport(statement, parsed)
    }
  }

  return parsed
}

const cssWhitespace = new Set([' ', '\t', '\n', '\r', '\f'])

const skipCssWhitespace = (source: string, start: number): number => {
  let index = start

  while (index < source.length && cssWhitespace.has(source.charAt(index))) index += 1

  return index
}

// Reads quoted @import targets in one forward pass; each step moves past the previous match.
const readCssImports = (source: string): string[] => {
  const specifiers: string[] = []
  let cursor = source.indexOf('@import')

  while (cursor >= 0) {
    let start = skipCssWhitespace(source, cursor + 7)

    if (source.startsWith('url(', start)) start = skipCssWhitespace(source, start + 4)

    const quote = source.charAt(start)
    const end = quote === '"' || quote === "'" ? source.indexOf(quote, start + 1) : -1

    if (end > start) specifiers.push(source.slice(start + 1, end))

    cursor = source.indexOf('@import', Math.max(end, start) + 1)
  }

  return specifiers
}

const parseModule = (file: LumenRecipeFile): ParsedModule | undefined => {
  if (file.path.endsWith('.css')) {
    const imports = readCssImports(file.source).map(specifier => ({ names: [], specifier }))

    return { defaultExport: false, exports: [], imports, typeExports: [] }
  }

  if (file.path.endsWith('.astro')) {
    // An Astro component's only export is the component itself.
    return { ...parseScript(astroFrontmatter(file.source), file.path, ScriptKind.TS), defaultExport: true }
  }

  return isScriptPath(file.path) ? parseScript(file.source, file.path, scriptKind(file.path)) : undefined
}

const resolveRelative = (from: string, specifier: string): string | undefined =>
  specifier.startsWith('./') || specifier.startsWith('../')
    ? posix.normalize(posix.join(posix.dirname(from), specifier))
    : undefined

const packageName = (specifier: string): string | undefined => {
  if (specifier.startsWith('.') || specifier.startsWith('/') || specifier.includes(':')) return undefined

  const first = specifier.indexOf('/')

  if (!specifier.startsWith('@')) return first < 0 ? specifier : specifier.slice(0, first)

  // A scoped package needs a name after its scope.
  if (first < 0) return undefined

  const second = specifier.indexOf('/', first + 1)

  return second < 0 ? specifier : specifier.slice(0, second)
}

// npm caps package names at 214 characters and semver caps versions at 256.
const maxPackageNameLength = 214
const maxVersionRangeLength = 256

const isAsciiAlphanumeric = (character: string): boolean =>
  (character >= 'a' && character <= 'z') ||
  (character >= 'A' && character <= 'Z') ||
  (character >= '0' && character <= '9')

const containsOnly = (value: string, allowed: (character: string) => boolean): boolean => {
  for (const character of value) {
    if (!allowed(character)) return false
  }

  return true
}

// A scope or name: URL-safe ASCII that starts with a letter or digit, so it can't read as a CLI flag.
const isPackageNamePart = (part: string): boolean =>
  isAsciiAlphanumeric(part.charAt(0)) &&
  containsOnly(part, character => isAsciiAlphanumeric(character) || '-._'.includes(character))

// A version, dist-tag, or caret or tilde range. Shell operators, comparators, spaces, wildcards and
// protocols such as file: or git+ssh: are refused.
const isVersionRange = (version: string): boolean =>
  version.length > 0 &&
  version.length <= maxVersionRangeLength &&
  containsOnly(version, character => isAsciiAlphanumeric(character) || '-._+^~'.includes(character))

const isNpmPackageName = (name: string): boolean => {
  if (name.length > maxPackageNameLength) return false

  if (!name.startsWith('@')) return isPackageNamePart(name)

  const slash = name.indexOf('/')

  return slash > 0 && isPackageNamePart(name.slice(1, slash)) && isPackageNamePart(name.slice(slash + 1))
}

/**
 * True for an npm package name with an optional version or range: `name`, `@scope/name`,
 * `name@1.2.3` or `@scope/name@^1.2.3`. Only these reach the printed install command.
 */
export const isNpmDependencySpec = (spec: string): boolean => {
  const versionAt = spec.indexOf('@', 1)

  if (versionAt < 0) return isNpmPackageName(spec)

  return isNpmPackageName(spec.slice(0, versionAt)) && isVersionRange(spec.slice(versionAt + 1))
}

// Import aliases such as #internal and malformed specifiers name no package to install.
const installablePackageName = (specifier: string): string | undefined => {
  const name = packageName(specifier)

  return name !== undefined && isNpmPackageName(name) ? name : undefined
}

// A registry can declare any string, and declared packages are printed as a command to paste.
const declaredDependencies = (item: LumenRegistryEntry, target: LumenAddTarget): readonly string[] => {
  const dependencies = 'setup' in item ? (item.setup?.[target]?.dependencies ?? []) : []
  const invalid = dependencies.find(dependency => !isNpmDependencySpec(dependency))

  if (invalid !== undefined) {
    throw new Error(
      `Registry item ${JSON.stringify(item.name)} declares an invalid ${target} dependency: ` +
        `${JSON.stringify(invalid)}. Use an npm package name with an optional version or range, ` +
        'such as @scope/name@^1.2.3.'
    )
  }

  return dependencies
}

// Elements markup uses custom element tags. Read each "<lumen-name" tag in one linear pass.
const htmlComponentTags = (source: string): string[] => {
  const names: string[] = []
  let cursor = source.indexOf('<lumen-')

  while (cursor >= 0) {
    let end = cursor + 7

    while (end < source.length && /[a-z\d-]/u.test(source.charAt(end))) end += 1

    const name = componentsByTag.get(source.slice(cursor + 7, end))

    if (name) names.push(name)

    cursor = source.indexOf('<lumen-', end)
  }

  return names
}

const unique = <T>(values: Iterable<T>): T[] => [...new Set(values)]

interface InstalledFile {
  file: LumenRecipeFile
  item: LumenRegistryEntry
  parsed: ParsedModule | undefined
}

const collectFiles = (installed: readonly LumenInstalledItem[]): InstalledFile[] => {
  const seen = new Set<string>()
  const files: InstalledFile[] = []

  for (const { files: itemFiles, result } of installed) {
    for (const file of itemFiles) {
      if (seen.has(file.path)) continue

      seen.add(file.path)

      files.push({ file, item: result.item, parsed: parseModule(file) })
    }
  }

  return files
}

// React names map straight to the CSS manifest, which also lists parts such as PopoverTrigger.
const reactImports = (parsed: ParsedModule | undefined): string[] =>
  (parsed?.imports ?? [])
    .filter(entry => packageName(entry.specifier) === '@santi020k/lumen-react')
    .flatMap(entry => entry.names)
    .filter(name => getComponentStylesheet(name) !== undefined || Object.hasOwn(reactCompanionStyles, name))

const usedComponents = (files: readonly InstalledFile[], target: LumenAddTarget): string[] =>
  unique(
    files.flatMap(({ file, parsed }) => {
      if (target === 'react') return reactImports(parsed)

      const imported = () => readComponentImports(file.source, file.path)[target].components

      if (file.path.endsWith('.html')) return [...imported(), ...htmlComponentTags(file.source)]

      return parsed && !file.path.endsWith('.css') ? imported() : []
    })
  )

const importedSpecifiers = (files: readonly InstalledFile[]): Set<string> =>
  new Set(
    files.flatMap(({ file, parsed }) =>
      (parsed?.imports ?? []).map(entry => resolveRelative(file.path, entry.specifier) ?? entry.specifier)
    )
  )

const isLinkedFromMarkup = (stylesheet: string, files: readonly InstalledFile[]): boolean => {
  const directory = posix.dirname(stylesheet)
  const reference = `./${baseName(stylesheet)}`

  return files.some(
    ({ file }) =>
      file.path.endsWith('.html') &&
      posix.dirname(file.path) === directory &&
      (file.source.includes(`"${reference}"`) || file.source.includes(`'${reference}'`))
  )
}

const adapterStylesheets = (components: readonly string[], target: LumenAddTarget): string[] => {
  if (target === 'astro') return []

  const adapter = `@santi020k/lumen-${target}`
  const companions = target === 'react' ? components.filter(name => Object.hasOwn(reactCompanionStyles, name)) : []

  const componentNames = unique([
    ...components,
    ...companions.flatMap(name => reactCompanionStyles[name]?.components ?? [])
  ])

  const componentSheets = componentNames
    .map(getComponentStylesheet)
    .filter(sheet => sheet !== undefined)
    .sort()

  const companionSheets = unique(
    companions.map(name => reactCompanionStyles[name]?.stylesheet).filter(sheet => sheet !== undefined)
  )

  return [
    `${adapter}/styles/foundation.css`,
    ...unique(componentSheets).map(sheet => `${adapter}/${sheet}`),
    ...companionSheets.map(sheet => `${adapter}/${sheet}`)
  ]
}

const specifierFrom = (base: string, path: string): string => `./${base === '.' ? path : path.slice(base.length + 1)}`

const moduleSpecifier = (base: string, path: string): string => {
  const specifier = specifierFrom(base, path)

  if (specifier.endsWith('.mts')) return `${specifier.slice(0, -4)}.mjs`

  if (specifier.endsWith('.tsx') || specifier.endsWith('.jsx')) return `${specifier.slice(0, -4)}.js`

  return specifier.endsWith('.ts') ? `${specifier.slice(0, -3)}.js` : specifier
}

const entryModules = (files: readonly InstalledFile[]): InstalledFile[] => {
  const imported = new Set(
    files.flatMap(({ file, parsed }) =>
      (parsed?.imports ?? []).flatMap(entry => {
        const resolved = resolveRelative(file.path, entry.specifier)

        return resolved ? [stripScriptExtension(resolved)] : []
      })
    )
  )

  return files.filter(({ file, item, parsed }) => {
    if (!parsed || (!parsed.defaultExport && parsed.exports.length === 0)) return false

    const stem = stripScriptExtension(file.path).replace(/\.astro$/u, '')

    return baseName(stem) === componentCssName(item.name) || !imported.has(stripScriptExtension(file.path))
  })
}

const resolveDependencies = (
  installed: readonly LumenInstalledItem[],
  files: readonly InstalledFile[],
  target: LumenAddTarget
): string[] => {
  const host = new Set(hostPackages[target])

  const declared = installed.flatMap(({ result }) => declaredDependencies(result.item, target))

  const imported = files.flatMap(({ parsed }) =>
    (parsed?.imports ?? []).map(entry => installablePackageName(entry.specifier)).filter(name => name !== undefined)
  )

  return unique([`@santi020k/lumen-${target}`, ...declared, ...imported]).filter(name => !host.has(name))
}

const resolveInstructions = (
  installed: readonly LumenInstalledItem[],
  target: LumenAddTarget
): LumenAddInstruction[] => {
  const byText = new Map<string, string[]>()

  for (const { result } of installed) {
    const instructions = 'setup' in result.item ? (result.item.setup?.[target]?.instructions ?? []) : []

    for (const text of instructions) {
      const items = byText.get(text) ?? []

      if (!items.includes(result.item.name)) items.push(result.item.name)

      byText.set(text, items)
    }
  }

  return [...byText].map(([text, items]) => ({ items, text }))
}

const formatInstallCommand = (packageManager: LumenPackageManager, packages: readonly string[]): string =>
  `${packageManager === 'npm' ? 'npm install' : `${packageManager} add`} ${packages.join(' ')}`

const lockFiles: readonly [string, LumenPackageManager][] = [
  ['pnpm-lock.yaml', 'pnpm'],
  ['bun.lock', 'bun'],
  ['yarn.lock', 'yarn'],
  ['package-lock.json', 'npm']
]

const exists = async (path: string): Promise<boolean> => {
  try {
    await access(path)

    return true
  } catch {
    return false
  }
}

/** Finds the package manager from the nearest lockfile at or above `cwd`; npm when there is none. */
const detectPackageManager = async (cwd: string): Promise<LumenPackageManager> => {
  let directory = resolve(cwd)

  for (;;) {
    for (const [lockfile, manager] of lockFiles) {
      if (await exists(join(directory, lockfile))) return manager
    }

    const parent = dirname(directory)

    if (parent === directory) return 'npm'

    directory = parent
  }
}

/** Builds the setup steps for items installed by `installLumenRegistryItems`. */
const createLumenAddReport = (
  installed: readonly LumenInstalledItem[],
  options: { dryRun?: boolean; packageManager?: LumenPackageManager; target: LumenAddTarget }
): LumenAddReport => {
  const { target } = options
  const files = collectFiles(installed)
  const alreadyImported = importedSpecifiers(files)
  const entries = entryModules(files)

  const recipeSheets = files
    .map(({ file }) => file.path)
    .filter(path => path.endsWith('.css') && !alreadyImported.has(path) && !isLinkedFromMarkup(path, files))

  const relativePaths = [...recipeSheets, ...entries.map(({ file }) => file.path)]
  const importBase = relativePaths.every(path => path.startsWith('src/')) ? 'src' : '.'

  const cssImports = [
    ...adapterStylesheets(usedComponents(files, target), target).filter(sheet => !alreadyImported.has(sheet)),
    ...recipeSheets.map(path => specifierFrom(importBase, path))
  ]

  const dependencies = resolveDependencies(installed, files, target)

  return {
    cssImports,
    dependencies,
    dryRun: Boolean(options.dryRun),
    importBase,
    installCommand: formatInstallCommand(options.packageManager ?? 'npm', dependencies),
    instructions: resolveInstructions(installed, target),
    items: installed.map(({ result }) => ({
      added: result.added,
      conflicts: result.conflicts,
      files: result.files,
      merged: result.merged,
      name: result.item.name,
      skipped: result.skipped,
      type: result.item.type
    })),
    moduleImports: entries.map(({ file, item, parsed }) => ({
      ...(parsed?.defaultExport
        ? { defaultExport: pascalCase(baseName(stripScriptExtension(file.path).replace(/\.astro$/u, ''))) }
        : {}),
      exports: parsed?.exports ?? [],
      item: item.name,
      path: file.path,
      specifier: moduleSpecifier(importBase, file.path),
      typeExports: parsed?.typeExports ?? []
    })),
    target
  }
}

/**
 * Installs one or more registry items and returns the setup steps for them: packages, stylesheet
 * imports, module imports and registry instructions, deduplicated across the items.
 */
export const addLumenRegistryItems = async (
  names: readonly string[],
  options: LumenAddOptions = {}
): Promise<LumenAddReport> => {
  const target = options.target ?? 'astro'

  // Reject an invalid declared package before anything is written. Unknown names fail in the installer.
  for (const name of names) {
    const item = getLumenRegistryItem(name, options.registry)

    if (item) declaredDependencies(item, target)
  }

  const installed = await installLumenRegistryItems(names, options)

  return createLumenAddReport(installed, {
    dryRun: Boolean(options.dryRun),
    packageManager: await detectPackageManager(options.cwd ?? process.cwd()),
    target
  })
}

const formatItem = (item: LumenAddItemReport, heading: string): string[] => [
  `${item.conflicts.length ? 'Review conflicts for' : heading} ${item.name}`,
  ...item.added.map(file => `- ${file}`),
  ...item.merged.map(file => `- merged existing ${file}`),
  ...item.skipped.map(file => `- skipped existing ${file}`),
  ...item.conflicts.map(({ path, diff }) => `- preserved edited ${path}\n${diff}`)
]

const formatModuleImport = (entry: LumenAddModuleImport): string => {
  const named = entry.exports.length ? `{ ${entry.exports.join(', ')} }` : ''
  const bindings = [entry.defaultExport, named].filter(Boolean).join(', ')

  return `import ${bindings} from '${entry.specifier}'`
}

const importLocation = (base: string): string => (base === '.' ? 'the project root' : `${base}/`)

const formatStep = (heading: string, lines: readonly string[]): string[] =>
  lines.length ? [heading, ...lines.map(line => `   ${line}`)] : []

/** Formats a report as the text `lumen add` prints. */
export const formatLumenAddReport = (report: LumenAddReport): string => {
  const location = importLocation(report.importBase)

  const steps = [
    formatStep('Install packages:', [report.installCommand]),
    formatStep(
      `Import these stylesheets once, in this order, from your app entry (paths from ${location}):`,
      report.cssImports.map(specifier => `import '${specifier}'`)
    ),
    formatStep(`Import the installed modules (paths from ${location}):`, report.moduleImports.map(formatModuleImport)),
    formatStep(
      'Setup notes:',
      report.instructions.map(({ items, text }) => `- ${items.join(', ')}: ${text}`)
    )
  ].filter(step => step.length > 0)

  return [
    ...report.items.flatMap(item => formatItem(item, report.dryRun ? 'Would add' : 'Added')),
    '',
    'Next',
    ...steps.flatMap(([heading, ...lines], index) => [`${index + 1}. ${heading ?? ''}`, ...lines])
  ].join('\n')
}
