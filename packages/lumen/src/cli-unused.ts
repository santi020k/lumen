import { lstat, readFile, stat } from 'node:fs/promises'
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path'

import { lumenComponentNames } from '@santi020k/lumen-core'
import { componentCssName } from '@santi020k/lumen-core/component-delivery'

import { readComponentImports } from './component-imports.js'
import type { LumenDiagnosticFinding } from './integration-diagnostics.js'
import { discoverSourceFiles } from './source-parsing.js'
import { terminalLine } from './terminal-output.js'

type Framework = 'astro' | 'elements' | 'react'

export interface LumenUsedComponent {
  name: string
  framework: Framework
  files: string[]
}

export interface LumenUnusedWrapper {
  file: string
  component: string
}

export interface LumenUnusedPackage {
  file: string
  packageName: string
}

export interface LumenRedundantComponent {
  file: string
  component: string
  /** The Lumen component that covers the same role. */
  suggestion: string
}

export interface LumenBundleAsset {
  path: string
  /** Size on disk when the build output was found next to the report. */
  bytes?: number
  /** How many components share this asset. Estimated bytes split the asset evenly between them. */
  sharedBy: number
}

export interface LumenBundleComponent {
  name: string
  assets: LumenBundleAsset[]
  /** The asset bytes divided between the components that share each asset; undefined without build output. */
  estimatedBytes?: number
  /** Application modules that import the component, from the report's import chains. */
  importers: string[]
}

export interface LumenBundleAttribution {
  report: string
  components: LumenBundleComponent[]
  /** Lumen modules that belong to no single component, such as the foundation CSS or the runtime. */
  shared: string[]
}

export interface LumenUnusedAudit {
  repository: string
  used: LumenUsedComponent[]
  unusedWrappers: LumenUnusedWrapper[]
  unusedPackages: LumenUnusedPackage[]
  redundantComponents: LumenRedundantComponent[]
  bundle?: LumenBundleAttribution
  findings: LumenDiagnosticFinding[]
}

export interface LumenUnusedAuditOptions {
  /** A Lumen build report from lumenBuildReport(). Defaults to .cache/lumen/build-report.json when present. */
  buildReport?: string
  /** The build output directory that holds the report's assets. Defaults to the first of dist, build, .output/public. */
  buildDir?: string
}

const scriptExtensions = new Set(['.astro', '.cjs', '.htm', '.html', '.js', '.jsx', '.mjs', '.mts', '.ts', '.tsx'])
const scannedExtensions = new Set([...scriptExtensions, '.css', '.mdx', '.svelte', '.vue'])
const lumenPackages = [
  '@santi020k/lumen',
  '@santi020k/lumen-astro',
  '@santi020k/lumen-core',
  '@santi020k/lumen-elements',
  '@santi020k/lumen-react'
] as const

const kebab = (name: string): string => name.replaceAll(/([a-z\d])([A-Z])/gu, '$1-$2').toLowerCase()

const componentByKebab: ReadonlyMap<string, string> = new Map(
  lumenComponentNames.flatMap(name => [
    [kebab(name), name],
    [componentCssName(name), name]
  ])
)

/** Common local names for roles that a Lumen component already covers. */
const roleAliases: Readonly<Record<string, string>> = {
  'date-input': 'DatePicker',
  dropdown: 'DropdownMenu',
  loader: 'Spinner',
  loading: 'Spinner',
  modal: 'Dialog',
  'modal-dialog': 'Dialog',
  notification: 'Toast',
  popup: 'Popover',
  'search-select': 'Combobox',
  snackbar: 'Toast',
  'toggle-switch': 'Switch'
}

const finding = (file: string, rule: string, message: string, remediation: string): LumenDiagnosticFinding => ({
  file,
  message,
  remediation,
  rule,
  severity: 'advisory'
})

/** Module specifiers from static imports, re-exports, dynamic imports and CSS @import, scanned linearly. */
export const readModuleSpecifiers = (source: string): string[] => {
  const specifiers: string[] = []
  const markers = ['from', 'import', '@import', 'require']
  let cursor = 0
  let single = -1
  let double = -1
  let newline = -1

  while (cursor < source.length) {
    // Each search resumes after the previous match, so the scan stays linear for any input length.
    if (single !== Number.POSITIVE_INFINITY && single < cursor) {
      const found = source.indexOf("'", cursor)

      single = found < 0 ? Number.POSITIVE_INFINITY : found
    }

    if (double !== Number.POSITIVE_INFINITY && double < cursor) {
      const found = source.indexOf('"', cursor)

      double = found < 0 ? Number.POSITIVE_INFINITY : found
    }

    const start = Math.min(single, double)

    if (start === Number.POSITIVE_INFINITY) break

    if (newline !== Number.POSITIVE_INFINITY && newline <= start) {
      const found = source.indexOf('\n', start + 1)

      newline = found < 0 ? Number.POSITIVE_INFINITY : found
    }

    const close = source.indexOf(source[start] ?? '', start + 1)

    // A specifier never spans lines. Skip the rest of a line with an unmatched quote.
    if (close < 0 || close > newline) {
      if (newline === Number.POSITIVE_INFINITY) break

      cursor = newline + 1

      continue
    }

    // Accept the string only when one of the markers precedes it, ignoring spaces and an opening parenthesis.
    let before = start - 1

    while (before >= 0 && /[\s(]/u.test(source[before] ?? '')) before -= 1

    // CSS wraps the path in url(…) after @import.
    if (source.slice(Math.max(0, before - 2), before + 1) === 'url') {
      before -= 3

      while (before >= 0 && /\s/u.test(source[before] ?? '')) before -= 1
    }

    const preceding = source.slice(Math.max(0, before - 6), before + 1)

    if (markers.some(marker => preceding.endsWith(marker))) specifiers.push(source.slice(start + 1, close))

    cursor = close + 1
  }

  return specifiers
}

const stripExtension = (path: string): string => {
  const extension = extname(path)

  return extension ? path.slice(0, -extension.length) : path
}

const isWrapperFile = (root: string, file: string): boolean => {
  const parts = relative(root, file).split(sep)

  return parts.length >= 2 && parts.at(-2) === 'lumen' && scriptExtensions.has(extname(file))
}

const importsWrapper = (specifiers: readonly string[], importer: string, wrapper: string): boolean => {
  const target = stripExtension(wrapper)
  const suffix = `lumen/${basename(target)}`

  return specifiers.some(specifier => {
    if (specifier.startsWith('.')) return stripExtension(resolve(dirname(importer), specifier)) === target

    // Path aliases such as @/lumen/button: match the wrapper by its folder and name.
    const withoutExtension = stripExtension(specifier)

    return withoutExtension === suffix || withoutExtension.endsWith(`/${suffix}`)
  })
}

const importsLumen = (specifiers: readonly string[]): boolean =>
  specifiers.some(specifier => specifier.startsWith('@santi020k/lumen'))

const localComponentRole = (file: string): string | undefined => {
  const name = kebab(stripExtension(basename(file)))

  if (name === 'index') return undefined

  return componentByKebab.get(name) ?? roleAliases[name]
}

const looksLikeComponent = (file: string, source: string): boolean => {
  const extension = extname(file)

  if (['.astro', '.svelte', '.vue'].includes(extension)) return true

  if (!['.jsx', '.tsx'].includes(extension)) return false

  return source.includes('export') && source.includes('<')
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Runtime and development dependency names from package.json, or none when it is missing or invalid. */
const readDeclaredDependencies = async (path: string): Promise<string[]> => {
  try {
    const value: unknown = JSON.parse(await readFile(path, 'utf8'))

    if (!isRecord(value)) return []

    return ['dependencies', 'devDependencies'].flatMap(field => {
      const entries = value[field]

      return isRecord(entries) ? Object.keys(entries) : []
    })
  } catch {
    return []
  }
}

const lumenModulePattern = /^@santi020k\/lumen(?:-[\w-]+)?\//u

const componentForModule = (label: string): string | undefined => {
  const file = stripExtension(basename(label.split('?', 1)[0] ?? '')).replace(/\.astro$/u, '')

  return lumenComponentNames.find(name => name === file) ?? componentByKebab.get(kebab(file))
}

const isInside = (root: string, path: string): boolean => path === root || path.startsWith(`${root}${sep}`)

const assetBytes = async (
  root: string,
  directories: readonly string[],
  assetPath: string
): Promise<number | undefined> => {
  const segments = assetPath.split('/').filter(Boolean)

  if (segments.some(segment => segment === '..' || segment === '.')) return undefined

  for (const directory of directories) {
    const base = resolve(root, directory)
    const candidate = resolve(base, ...segments)

    if (!isInside(base, candidate)) continue

    try {
      const details = await lstat(candidate)

      if (details.isFile()) return details.size
    } catch {
      // Try the next build directory.
    }
  }

  return undefined
}

const fileExists = async (path: string): Promise<boolean> => {
  try {
    return (await stat(path)).isFile()
  } catch {
    return false
  }
}

const readBuildAssets = (value: unknown, reportPath: string): { path: string; imports: string[][] }[] => {
  if (!isRecord(value) || value.schemaVersion !== 1 || !Array.isArray(value.assets)) {
    throw new Error(`${reportPath} is not a Lumen build report with schemaVersion 1.`)
  }

  return value.assets.flatMap((asset: unknown) => {
    if (!isRecord(asset) || typeof asset.path !== 'string' || !Array.isArray(asset.imports)) return []

    const imports = asset.imports.filter(
      (chain: unknown): chain is string[] =>
        Array.isArray(chain) && chain.every((label: unknown) => typeof label === 'string')
    )

    return [{ imports, path: asset.path }]
  })
}

/** Attributes each asset in a Lumen build report to the components whose modules it contains. */
export const attributeLumenBundle = async (
  root: string,
  reportPath: string,
  buildDir?: string
): Promise<LumenBundleAttribution> => {
  const resolved = resolve(root, reportPath)
  const assets = readBuildAssets(JSON.parse(await readFile(resolved, 'utf8')), reportPath)
  const directories = buildDir ? [buildDir] : ['dist', 'build', '.output/public', 'dist/client']
  const components = new Map<string, { assets: Map<string, LumenBundleAsset>; importers: Set<string> }>()
  const shared = new Set<string>()

  for (const asset of assets) {
    const owners = new Set<string>()
    const importersByOwner = new Map<string, Set<string>>()

    for (const chain of asset.imports) {
      const module = [...chain].reverse().find(label => lumenModulePattern.test(label))

      if (!module) continue

      const component = componentForModule(module)

      if (!component) {
        shared.add(module)

        continue
      }

      owners.add(component)

      // The nearest application module before the Lumen module is the one that imports it.
      const importer = [...chain].reverse().find(label => label.startsWith('./'))
      const importers = importersByOwner.get(component) ?? new Set<string>()

      if (importer) importers.add(importer)

      importersByOwner.set(component, importers)
    }

    if (!owners.size) continue

    const bytes = await assetBytes(root, directories, asset.path)

    for (const owner of owners) {
      const entry = components.get(owner) ?? {
        assets: new Map<string, LumenBundleAsset>(),
        importers: new Set<string>()
      }

      entry.assets.set(asset.path, {
        path: asset.path,
        ...(bytes === undefined ? {} : { bytes }),
        sharedBy: owners.size
      })

      for (const importer of importersByOwner.get(owner) ?? []) entry.importers.add(importer)

      components.set(owner, entry)
    }
  }

  return {
    components: [...components]
      .map(([name, entry]) => {
        const list = [...entry.assets.values()]
        const measured = list.every(asset => asset.bytes !== undefined)
        const estimatedBytes = measured
          ? Math.round(list.reduce((total, asset) => total + (asset.bytes ?? 0) / asset.sharedBy, 0))
          : undefined

        return {
          assets: list,
          ...(estimatedBytes === undefined ? {} : { estimatedBytes }),
          importers: [...entry.importers].sort(),
          name
        }
      })
      .sort(
        (left, right) => (right.estimatedBytes ?? 0) - (left.estimatedBytes ?? 0) || left.name.localeCompare(right.name)
      ),
    report: relative(root, resolved) || reportPath,
    shared: [...shared].sort()
  }
}

/**
 * Reads local source only and never changes files. Reports installed wrappers that nothing imports,
 * declared Lumen packages that no source references, local components that recreate a Lumen component,
 * and, with a build report, the assets each component contributes.
 */
export const auditLumenUnused = async (
  repository: string,
  options: LumenUnusedAuditOptions = {}
): Promise<LumenUnusedAudit> => {
  const root = resolve(repository)

  if (!(await stat(root)).isDirectory()) throw new Error(`Not a directory: ${root}`)

  const files = await discoverSourceFiles(root, scannedExtensions)

  const sources = await Promise.all(
    files.map(async file => {
      const source = await readFile(file, 'utf8')

      return { file, source, specifiers: readModuleSpecifiers(source) }
    })
  )

  const used = new Map<string, LumenUsedComponent>()

  for (const entry of sources) {
    if (!scriptExtensions.has(extname(entry.file))) continue

    const imports = readComponentImports(entry.source, entry.file)

    for (const framework of ['astro', 'react', 'elements'] as const) {
      for (const name of imports[framework].components) {
        const key = `${framework}:${name}`
        const record = used.get(key) ?? { files: [], framework, name }

        record.files.push(relative(root, entry.file))

        used.set(key, record)
      }
    }
  }

  const unusedWrappers = sources
    .filter(entry => isWrapperFile(root, entry.file) && importsLumen(entry.specifiers))
    .filter(
      wrapper => !sources.some(other => other !== wrapper && importsWrapper(other.specifiers, other.file, wrapper.file))
    )
    .map(wrapper => ({
      component:
        componentByKebab.get(stripExtension(basename(wrapper.file)).replace(/\.astro$/u, '')) ?? basename(wrapper.file),
      file: relative(root, wrapper.file)
    }))

  const declared = await readDeclaredDependencies(join(root, 'package.json'))

  const unusedPackages = lumenPackages
    .filter(packageName => declared.includes(packageName))
    .filter(
      packageName =>
        !sources.some(entry =>
          entry.specifiers.some(specifier => specifier === packageName || specifier.startsWith(`${packageName}/`))
        )
    )
    .map(packageName => ({ file: 'package.json', packageName }))

  const redundantComponents = sources.flatMap(entry => {
    if (
      isWrapperFile(root, entry.file) ||
      importsLumen(entry.specifiers) ||
      !looksLikeComponent(entry.file, entry.source)
    )
      return []

    const suggestion = localComponentRole(entry.file)

    return suggestion
      ? [{ component: stripExtension(basename(entry.file)), file: relative(root, entry.file), suggestion }]
      : []
  })

  const defaultReport = '.cache/lumen/build-report.json'
  const reportPath = options.buildReport ?? ((await fileExists(join(root, defaultReport))) ? defaultReport : undefined)
  const bundle = reportPath ? await attributeLumenBundle(root, reportPath, options.buildDir) : undefined

  const findings = [
    ...unusedWrappers.map(item =>
      finding(
        item.file,
        'unused-wrapper',
        `The ${item.component} wrapper that lumen add installed is not imported anywhere.`,
        'Remove the file if the app no longer needs it, or import it where the component renders.'
      )
    ),
    ...unusedPackages.map(item =>
      finding(
        item.file,
        'unused-package',
        `${item.packageName} is declared, but no local source imports it.`,
        'Remove the dependency if nothing else loads it, such as a config file outside the scanned source.'
      )
    ),
    ...redundantComponents.map(item =>
      finding(
        item.file,
        'redundant-custom-component',
        `${item.component} looks like a local version of Lumen ${item.suggestion}.`,
        `Run lumen inspect ${item.suggestion} and compare. Keep the local component when its behavior or semantics differ.`
      )
    )
  ]

  return {
    ...(bundle ? { bundle } : {}),
    findings,
    redundantComponents,
    repository: root,
    unusedPackages,
    unusedWrappers,
    used: [...used.values()].sort((left, right) => left.name.localeCompare(right.name))
  }
}

const formatBytes = (bytes: number | undefined): string => {
  if (bytes === undefined) return 'size unknown'

  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} kB`
}

export const formatLumenUnusedAudit = (report: LumenUnusedAudit): string => {
  const usedLines = report.used.map(
    item => `${item.name} (${item.framework}): ${item.files.length} file${item.files.length === 1 ? '' : 's'}`
  )

  const bundleLines = report.bundle
    ? [
        '',
        `Bundle attribution from ${report.bundle.report} (shared assets split evenly):`,
        ...report.bundle.components.map(
          item =>
            `  ${item.name}: ${formatBytes(item.estimatedBytes)} across ${item.assets.length} asset${item.assets.length === 1 ? '' : 's'}` +
            (item.importers.length ? ` · imported by ${item.importers.join(', ')}` : '')
        ),
        ...(report.bundle.shared.length ? [`  shared: ${report.bundle.shared.join(', ')}`] : [])
      ]
    : [
        '',
        'No build report found. Add lumenBuildReport() to the Vite config and pass --build-report for bundle attribution.'
      ]

  return [
    `Lumen usage in ${report.repository}`,
    ...(usedLines.length
      ? ['', 'Used components:', ...usedLines.map(line => `  ${line}`)]
      : ['', 'No Lumen component imports found.']),
    ...(report.findings.length
      ? [
          '',
          'Review:',
          ...report.findings.map(item => `  [${item.rule}] ${item.file}: ${item.message} ${item.remediation}`)
        ]
      : ['', 'No unused wrappers, unused packages or redundant components found.']),
    ...bundleLines
  ]
    .map(terminalLine)
    .join('\n')
}
