import * as fs from 'node:fs'
import * as path from 'node:path'

import {
  type LumenComponentFramework,
  type LumenNativePlatform,
  type LumenSetupTarget,
  lumenComponentFrameworks,
  lumenSetupTargets
} from './data.js'

/**
 * The kinds of project one local server answers for, such as a React app. A scoped server registers
 * only the tools those targets use and defaults their framework or platform arguments to the target,
 * so every model request carries fewer tool definitions.
 */
export interface LumenServerScope {
  /** Also register lumen_get_migration: an installed Lumen package is older than this server's major. */
  migration: boolean
  /**
   * Where the targets came from: a --target option or LUMEN_MCP_TARGET, the project's manifests, or
   * the `?target=` parameter of an HTTP server's URL.
   */
  source: 'detected' | 'option' | 'url'
  targets: LumenSetupTarget[]
}

/** The value that keeps every tool, for clients that work across many kinds of project. */
export const lumenScopeAll = 'all'

/** The URL query parameter that scopes an HTTP server, as in `/mcp?target=react`. */
const scopeParameter = 'target'

const nativePlatformByTarget: Partial<Record<LumenSetupTarget, LumenNativePlatform>> = {
  compose: 'compose',
  harmonyos: 'harmonyos',
  'react-native': 'react-native',
  swiftui: 'swiftui',
  wearos: 'compose',
  widgetkit: 'swiftui'
}

const isSetupTarget = (value: string): value is LumenSetupTarget => lumenSetupTargets.some(target => target === value)

const isComponentFramework = (value: LumenSetupTarget): value is LumenComponentFramework =>
  lumenComponentFrameworks.some(framework => framework === value)

const unique = <T>(values: readonly T[]): T[] => [...new Set(values)]

/** The web component frameworks, including the lumen-dioxus crate, that a scope covers. */
export const scopeFrameworks = (scope: LumenServerScope): LumenComponentFramework[] =>
  unique(scope.targets.filter(isComponentFramework))

/** The native component platforms a scope covers; WidgetKit and Wear OS use SwiftUI and Compose. */
export const scopePlatforms = (scope: LumenServerScope): LumenNativePlatform[] =>
  unique(scope.targets.flatMap(target => nativePlatformByTarget[target] ?? []))

// An error echoes at most this much of an unknown target list, so it never mirrors an unbounded value.
const maxEchoedTargetLength = 80

const unknownTargetMessage = (unknown: readonly string[]): string => {
  const names = unknown.join(', ')
  const echoed = names.length > maxEchoedTargetLength ? `${names.slice(0, maxEchoedTargetLength)}…` : names

  return `Unknown Lumen MCP target "${echoed}". Use ${lumenScopeAll} or one of: ${lumenSetupTargets.join(', ')}.`
}

/** A target list read without throwing: the scope, or the names that aren't targets. */
const readScopeTargets = (
  value: string,
  migration: boolean,
  source: LumenServerScope['source']
): { scope: LumenServerScope | undefined; unknown: string[] } => {
  const names = value
    .split(',')
    .map(name => name.trim().toLowerCase())
    .filter(Boolean)

  if (names.length === 0 || names.includes(lumenScopeAll)) return { scope: undefined, unknown: [] }

  const unknown = names.filter(name => !isSetupTarget(name))

  if (unknown.length > 0) return { scope: undefined, unknown }

  return { scope: { migration, source, targets: unique(names.filter(isSetupTarget)) }, unknown }
}

/**
 * Reads a comma-separated target list such as `react` or `react,swiftui`. `all` keeps every tool
 * and returns undefined; unknown names are an error, so a typo never hides tools silently.
 */
export const parseScopeTargets = (value: string, migration = true): LumenServerScope | undefined => {
  const { scope, unknown } = readScopeTargets(value, migration, 'option')

  if (unknown.length > 0) throw new Error(unknownTargetMessage(unknown))

  return scope
}

/** The scope an HTTP request asks for, or the client error for a URL that names an unknown target. */
type LumenRequestScope = { error: string; validTargets: string[] } | { scope: LumenServerScope | undefined }

/**
 * Reads the scope an HTTP request asks for from `?target=react` or `?target=react,swiftui`; a repeated
 * parameter adds its targets. `all`, an empty value or no parameter keeps every tool. The hosted
 * worker and lumen-mcp-http both read their URLs with this, so they accept the same targets.
 */
export const scopeFromSearchParams = (searchParams: URLSearchParams): LumenRequestScope => {
  const { scope, unknown } = readScopeTargets(
    searchParams.getAll(scopeParameter).join(','),
    // An HTTP server can't read the client's package.json, so it can't tell whether the project is on
    // an older Lumen major. lumen_get_migration stays registered: the hosted catalog answers projects
    // on any version, and an upgrade is exactly when a client would otherwise be missing the tool.
    true,
    'url'
  )

  if (unknown.length > 0) {
    return { error: unknownTargetMessage(unknown), validTargets: [lumenScopeAll, ...lumenSetupTargets] }
  }

  return { scope }
}

/** The file reads detection needs, so tests can supply a project without touching the disk. */
export interface ScopeFileSystem {
  readDirectory: (directory: string) => string[]
  readText: (file: string) => string | undefined
}

const nodeFileSystem: ScopeFileSystem = {
  readDirectory: directory => {
    try {
      return fs.readdirSync(directory)
    } catch {
      return []
    }
  },
  readText: file => {
    try {
      return fs.readFileSync(file, 'utf8')
    } catch {
      // A missing or unreadable manifest means that kind of project isn't here.
    }
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const dependencyFields = ['dependencies', 'devDependencies', 'peerDependencies'] as const

/** Every dependency name and version range a package.json declares. */
const packageDependencies = (text: string | undefined): Map<string, string> => {
  const dependencies = new Map<string, string>()

  if (text === undefined) return dependencies

  let manifest: unknown

  try {
    manifest = JSON.parse(text)
  } catch {
    return dependencies
  }

  if (!isRecord(manifest)) return dependencies

  for (const field of dependencyFields) {
    const entries = manifest[field]

    if (!isRecord(entries)) continue

    for (const [name, range] of Object.entries(entries)) {
      if (typeof range === 'string') dependencies.set(name, range)
    }
  }

  return dependencies
}

// Lumen adapters name their framework; a project without Lumen yet falls back to its framework packages.
const lumenPackageTargets: [string, LumenSetupTarget][] = [
  ['@santi020k/lumen-astro', 'astro'],
  ['@santi020k/lumen-elements', 'elements'],
  ['@santi020k/lumen-react', 'react'],
  ['@santi020k/lumen-react-native', 'react-native']
]

const frameworkPackageTargets = (dependencies: ReadonlyMap<string, string>): LumenSetupTarget[] => {
  if (dependencies.has('react-native') || dependencies.has('expo')) return ['react-native']

  const targets: LumenSetupTarget[] = []

  if (dependencies.has('astro')) targets.push('astro')

  if (dependencies.has('react')) targets.push('react')

  return targets
}

const isDigit = (char: string): boolean => char >= '0' && char <= '9'

/** The first major version a range names, such as 5 for `^5.2.0` or `>=5`; undefined for `workspace:*`. */
const rangeMajor = (range: string): number | undefined => {
  let start = 0

  while (start < range.length && !isDigit(range.charAt(start))) {
    if (range.charAt(start) === ':') return undefined

    start++
  }

  let end = start

  while (end < range.length && isDigit(range.charAt(end))) end++

  return end > start ? Number(range.slice(start, end)) : undefined
}

const lumenPackagePrefix = '@santi020k/lumen'

/** The major version of a package installed under node_modules, read from its package.json. */
const installedMajor = (directory: string, name: string, files: ScopeFileSystem): number | undefined => {
  const text = files.readText(path.join(directory, 'node_modules', ...name.split('/'), 'package.json'))

  if (text === undefined) return undefined

  let manifest: unknown

  try {
    manifest = JSON.parse(text)
  } catch {
    // An unreadable installed manifest leaves the version unknown.
  }

  return isRecord(manifest) && typeof manifest.version === 'string' ? rangeMajor(manifest.version) : undefined
}

/**
 * A migration is likely when a Lumen package is on an older major. A range with no version in it,
 * such as `workspace:*`, `catalog:` or `file:`, falls back to the installed package; when neither
 * gives a major, the tool stays. A project without Lumen packages, or with all of them on the
 * current major, needs none.
 */
const needsMigration = (
  dependencies: ReadonlyMap<string, string>,
  currentMajor: number,
  installed: (name: string) => number | undefined
): boolean =>
  [...dependencies].some(([name, range]) => {
    if (!name.startsWith(lumenPackagePrefix)) return false

    const major = rangeMajor(range) ?? installed(name)

    return major === undefined || major < currentMajor
  })

const mentions = (text: string | undefined, term: string): boolean => text?.toLowerCase().includes(term) === true

/**
 * Whether the project in a directory may need lumen_get_migration. Without a package.json the
 * installed Lumen version can't be read, so the tool stays.
 */
const projectNeedsMigration = (
  directory: string,
  currentMajor: number,
  files: ScopeFileSystem = nodeFileSystem
): boolean => {
  const packageJson = files.readText(path.join(directory, 'package.json'))

  return (
    packageJson === undefined ||
    needsMigration(packageDependencies(packageJson), currentMajor, name => installedMajor(directory, name, files))
  )
}

/**
 * Detects the kinds of project in a directory from its manifests: package.json dependencies,
 * Cargo.toml (Dioxus), Package.swift or an Xcode project (SwiftUI), Gradle files that use Compose,
 * and oh-package.json5 (ArkUI). Returns undefined when nothing is recognized, which keeps every tool.
 */
export const detectLumenScope = (
  directory: string,
  currentMajor: number,
  files: ScopeFileSystem = nodeFileSystem
): LumenServerScope | undefined => {
  const read = (name: string) => files.readText(path.join(directory, name))
  const entries = files.readDirectory(directory)
  const dependencies = packageDependencies(read('package.json'))
  const lumenTargets = lumenPackageTargets.filter(([name]) => dependencies.has(name)).map(([, target]) => target)
  const targets: LumenSetupTarget[] = lumenTargets.length > 0 ? lumenTargets : frameworkPackageTargets(dependencies)

  if (mentions(read('Cargo.toml'), 'dioxus')) targets.push('dioxus')

  if (read('Package.swift') !== undefined || entries.some(entry => entry.endsWith('.xcodeproj'))) {
    targets.push('swiftui')
  }

  const gradle = ['build.gradle.kts', 'build.gradle', 'settings.gradle.kts', 'settings.gradle'].map(read)

  if (gradle.some(text => mentions(text, 'compose'))) targets.push('compose')

  if (read('oh-package.json5') !== undefined) targets.push('harmonyos')

  if (targets.length === 0) return undefined

  return {
    migration: projectNeedsMigration(directory, currentMajor, files),
    source: 'detected',
    targets: unique(targets)
  }
}

const enabledValues = new Set(['1', 'true', 'yes'])

/**
 * Whether a server also returns structured JSON: `--structured` on the command line, `structured=1`
 * (or `true`) in an HTTP URL, or LUMEN_MCP_STRUCTURED set to 1 or true.
 */
export const structuredOption = (source: {
  argv?: readonly string[] | undefined
  env?: string | undefined
  searchParams?: URLSearchParams | undefined
}): boolean =>
  (source.argv ?? []).includes('--structured') ||
  enabledValues.has((source.env ?? '').trim().toLowerCase()) ||
  enabledValues.has((source.searchParams?.get('structured') ?? '').trim().toLowerCase())

/** Reads `--target <list>` or `--target=<list>` from command-line arguments. */
export const targetOption = (argv: readonly string[]): string | undefined => {
  for (const [index, argument] of argv.entries()) {
    if (argument === '--target') return argv[index + 1]

    if (argument.startsWith('--target=')) return argument.slice('--target='.length)
  }

  return undefined
}

/**
 * The scope for a local server: `--target`, then LUMEN_MCP_TARGET, then the manifests in the working
 * directory. `all`, or a directory with no recognized manifest, keeps every tool. An explicit target
 * still reads the working directory's package.json to decide whether lumen_get_migration stays.
 */
export const resolveLumenScope = (options: {
  argv: readonly string[]
  currentMajor: number
  cwd: string
  envTarget?: string | undefined
  files?: ScopeFileSystem | undefined
}): LumenServerScope | undefined => {
  const explicit = targetOption(options.argv) ?? options.envTarget

  if (explicit !== undefined) {
    return parseScopeTargets(explicit, projectNeedsMigration(options.cwd, options.currentMajor, options.files))
  }

  return detectLumenScope(options.cwd, options.currentMajor, options.files)
}

const scopeOrigins: Record<LumenServerScope['source'], string> = {
  detected: 'detected from the project manifests',
  option: 'set by --target',
  url: `set by ?${scopeParameter}= in the server URL`
}

/** One line for the server instructions that names the scope and how to widen it. */
export const scopeInstructions = (scope: LumenServerScope): string => {
  const frameworks = scopeFrameworks(scope)
  const platforms = scopePlatforms(scope)
  const defaults = [
    frameworks.length === 1 ? `framework defaults to ${frameworks[0] ?? ''}` : '',
    platforms.length === 1 ? `platform defaults to ${platforms[0] ?? ''}` : ''
  ].filter(Boolean)
  const origin = scopeOrigins[scope.source]
  const widen =
    scope.source === 'url'
      ? `Remove ?${scopeParameter}= from the server URL for every tool.`
      : `Start it with --target ${lumenScopeAll} for every tool.`

  return (
    `This server is scoped to ${scope.targets.join(', ')} (${origin})${defaults.length > 0 ? `; ${defaults.join(' and ')}` : ''}. ` +
    widen
  )
}
