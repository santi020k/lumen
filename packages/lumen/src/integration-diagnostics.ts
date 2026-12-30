import { createHash } from 'node:crypto'
import { readdir, readFile, stat } from 'node:fs/promises'
import { dirname, extname, join, relative, resolve, sep } from 'node:path'

import {
  type LumenComponentName,
  type LumenStylingContract,
  lumenComponentBehavior,
  lumenComponentNames,
  lumenGlobalBehaviors,
  lumenStylingContracts
} from '@santi020k/lumen-core'
import { componentCssName } from '@santi020k/lumen-core/component-delivery'
import type { ImportDeclaration, ImportSpecifier, JsxAttribute, Node, SourceFile, Statement } from 'typescript'

import { findDeprecatedComponentUses } from './component-deprecations.js'
import { readComponentImports } from './component-imports.js'
import { readCssImports } from './css-imports.js'
import { type DeliveryVersion, getDeliveryVersion } from './delivery-version.js'
import { findParticlesUses, type ParticlesUse } from './particles-deprecation.js'
import { findMarkupTagEnd, getMarkupStart } from './source-parsing.js'
import { hasComponentCss } from './style-coverage.js'
import { readStyleImportStatements } from './style-imports.js'
import { terminalLine } from './terminal-output.js'
import { ts } from './typescript-runtime.js'
import { findLumen6Removals, type Lumen6Removal, readModuleBindings } from './v6-removals.js'
import { findLumen6ThemeRemovals, lumen6ThemeRemediation } from './v6-theme-removals.js'
import { findLumen7Removals, type Lumen7ReactNativeMove, type Lumen7Removal } from './v7-removals.js'

export type LumenDiagnosticSeverity = 'advisory' | 'error'

export interface LumenDiagnosticFinding {
  file: string
  message: string
  remediation: string
  rule: string
  severity: LumenDiagnosticSeverity
}

export interface LumenDiagnosticReport {
  catalogFingerprint: string
  findings: LumenDiagnosticFinding[]
  frameworks: ('astro' | 'elements' | 'react')[]
  generatedAt: string
  healthy: boolean
  repository: string
  runtimeComponents: string[]
}

const sourceExtensions = new Set([
  '.astro',
  '.html',
  '.htm',
  '.css',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.ts',
  '.tsx',
  '.mts',
  '.cts'
])

const ignoredDirectories = new Set([
  '.astro',
  '.git',
  '.next',
  '.open-next',
  '.output',
  '.turbo',
  '.vercel',
  '.vite',
  '.wrangler',
  'build',
  'coverage',
  'dist',
  'node_modules',
  'out'
])

const stylingContracts: Partial<Readonly<Record<LumenComponentName, LumenStylingContract>>> = lumenStylingContracts

const publicRootSlots: ReadonlySet<string> = new Set(
  Object.values(stylingContracts).flatMap(contract => [contract.rootSlot, ...contract.parts])
)

const componentClassName = (name: LumenComponentName): string =>
  name.replace(/([a-z\d])([A-Z])/gu, '$1-$2').toLowerCase()

const componentByClassName: ReadonlyMap<string, LumenComponentName> = new Map(
  lumenComponentNames.map((name): readonly [string, LumenComponentName] => [componentClassName(name), name])
)

interface DiscoveredProject {
  packageRoots: string[]
  sourceFiles: string[]
}

const discoverProject = async (root: string): Promise<DiscoveredProject> => {
  const packageRoots: string[] = []
  const sourceFiles: string[] = []

  const visit = async (directory: string): Promise<void> => {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      if (ignoredDirectories.has(entry.name)) continue

      const path = join(directory, entry.name)

      if (entry.isDirectory()) {
        await visit(path)
      } else if (entry.name === 'package.json') {
        packageRoots.push(directory)
      } else if (sourceExtensions.has(extname(entry.name))) {
        sourceFiles.push(path)
      }
    }
  }

  await visit(root)

  if (!packageRoots.includes(root)) packageRoots.push(root)

  return { packageRoots, sourceFiles }
}

const finding = (
  file: string,
  rule: string,
  message: string,
  remediation: string,
  severity: LumenDiagnosticSeverity = 'error'
): LumenDiagnosticFinding => ({ file, message, remediation, rule, severity })

type LumenFramework = 'astro' | 'elements' | 'react'

interface SourceEntry {
  imports: ReturnType<typeof readComponentImports>
  file: string
  source: string
}

interface ApplicationBoundary {
  dependencies: readonly string[]
  deliveryVersions: Readonly<Record<LumenFramework, DeliveryVersion>>
  kind: 'application' | 'library' | 'workspace'
  packageName?: string
  root: string
  sources: SourceEntry[]
}

interface PackageManifest {
  dependencies?: Readonly<Record<string, string>>
  devDependencies?: Readonly<Record<string, string>>
  lumen?: {
    integrationBoundary?: 'application' | 'library' | 'workspace'
  }
  name?: string
  peerDependencies?: Readonly<Record<string, string>>
  private?: boolean
  scripts?: Readonly<Record<string, string>>
}

const packageNamePattern = String.raw`@santi020k\/lumen(?:-(?:astro|elements|react|core))?(?:\/[^'"]*)?`

const packageReferencePattern = new RegExp(
  String.raw`(?:^|\n)\s*(?:export|import)\s+(?:type\s+)?(?:[^'"\n]*?\s+from\s+)?['"](${packageNamePattern})['"]`,
  'g'
)

const dynamicPackageReferencePattern = new RegExp(String.raw`import\(\s*['"](${packageNamePattern})['"]\s*\)`, 'g')

const cssPackageReferencePattern = new RegExp(
  String.raw`(?:^|\n)\s*@import\s+(?:url\(\s*)?['"](${packageNamePattern})['"]`,
  'g'
)

const layoutFilePattern = /(?:^|\/)(?:layouts?\/[^/]+|[^/]*layout[^/]*)\.astro$/iu

const commentEnding = (source: string, index: number): string | undefined => {
  if (source.startsWith('/*', index)) return '*/'

  if (source.startsWith('<!--', index)) return '-->'

  if (source.startsWith('//', index)) return '\n'

  return undefined
}

const withoutComments = (source: string): string => {
  let result = ''
  let quote = ''

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index] ?? ''

    if (quote) {
      result += char

      if (char === '\\') {
        index += 1

        result += source[index] ?? ''
      } else if (char === quote) quote = ''

      continue
    }

    if (["'", '"', '`'].includes(char)) {
      quote = char

      result += char

      continue
    }

    const close = commentEnding(source, index)

    if (close) {
      const end = source.indexOf(close, index + 2)
      const finish = end < 0 ? source.length : end + close.length

      result += source.slice(index, finish).replaceAll(/[^\n]/gu, ' ')

      index = finish - 1
    } else result += char
  }

  return result
}

const getPackageReferences = (input: string): string[] => {
  const source = withoutComments(input)

  return [
    ...source.matchAll(packageReferencePattern),
    ...source.matchAll(dynamicPackageReferencePattern),
    ...source.matchAll(cssPackageReferencePattern)
  ].flatMap(match => (match[1] ? [match[1]] : []))
}

const packageFramework = (packageName: string): LumenFramework | undefined => {
  const framework = /^@santi020k\/lumen-(astro|elements|react)(?:\/|$)/u.exec(packageName)?.[1]

  return framework === 'astro' || framework === 'elements' || framework === 'react' ? framework : undefined
}

const getFrameworks = (sources: SourceEntry[]): LumenFramework[] => [
  ...new Set(
    sources
      .flatMap(item => getPackageReferences(item.source))
      .filter(packageName => !packageName.endsWith('.css'))
      .flatMap(packageName => {
        const framework = packageFramework(packageName)

        return framework ? [framework] : []
      })
  )
]

const getBoundaryRoot = (file: string, packageRoots: string[], fallback: string): string =>
  packageRoots
    .filter(packageRoot => file === packageRoot || file.startsWith(`${packageRoot}${sep}`))
    .sort((left, right) => right.length - left.length)[0] ?? fallback

const readPackageManifest = async (root: string): Promise<PackageManifest | undefined> => {
  try {
    return JSON.parse(await readFile(join(root, 'package.json'), 'utf8')) as PackageManifest
  } catch {
    return undefined
  }
}

const isPublishablePackageBoundary = (
  repositoryPath: readonly string[],
  manifest: PackageManifest | undefined
): boolean => repositoryPath.includes('packages') && manifest?.private !== true

const hasApplicationSource = (boundaryRoot: string, sources: readonly SourceEntry[]): boolean =>
  sources.some(item => /(?:^|\/)(?:app|pages|routes|layouts?)(?:\/|$)/iu.test(relative(boundaryRoot, item.file)))

const hasApplicationScript = (manifest: PackageManifest | undefined): boolean => {
  if (manifest?.private !== true) return false

  return Boolean(manifest.scripts?.dev ?? manifest.scripts?.start)
}

const isWorkspaceBoundary = (repositoryRoot: string, boundaryRoot: string, packageRootCount: number): boolean =>
  boundaryRoot === repositoryRoot && packageRootCount > 1

const getFallbackBoundaryKind = (manifest: PackageManifest | undefined): ApplicationBoundary['kind'] =>
  manifest?.private === false ? 'library' : 'application'

const classifyBoundary = (
  repositoryRoot: string,
  boundaryRoot: string,
  manifest: PackageManifest | undefined,
  sources: readonly SourceEntry[],
  packageRootCount: number
): ApplicationBoundary['kind'] => {
  const declaredKind = manifest?.lumen?.integrationBoundary

  if (declaredKind) return declaredKind

  const repositoryPath = relative(repositoryRoot, boundaryRoot).split(sep)

  if (repositoryPath.includes('apps')) return 'application'

  if (isPublishablePackageBoundary(repositoryPath, manifest)) return 'library'

  if (hasApplicationSource(boundaryRoot, sources)) return 'application'

  if (hasApplicationScript(manifest)) return 'application'

  if (isWorkspaceBoundary(repositoryRoot, boundaryRoot, packageRootCount)) return 'workspace'

  return getFallbackBoundaryKind(manifest)
}

const createBoundaries = async (
  root: string,
  packageRoots: string[],
  sources: SourceEntry[]
): Promise<ApplicationBoundary[]> => {
  const grouped = new Map<string, SourceEntry[]>()

  for (const source of sources) {
    const boundaryRoot = getBoundaryRoot(source.file, packageRoots, root)
    const entries = grouped.get(boundaryRoot) ?? []

    entries.push(source)

    grouped.set(boundaryRoot, entries)
  }

  return Promise.all(
    [...grouped].map(async ([boundaryRoot, boundarySources]) => {
      const manifest = await readPackageManifest(boundaryRoot)

      const dependencies = [
        ...Object.keys(manifest?.dependencies ?? {}),
        ...Object.keys(manifest?.devDependencies ?? {}),
        ...Object.keys(manifest?.peerDependencies ?? {})
      ]

      return {
        dependencies,
        deliveryVersions: {
          astro: await getDeliveryVersion(boundaryRoot, '@santi020k/lumen-astro'),
          elements: await getDeliveryVersion(boundaryRoot, '@santi020k/lumen-elements'),
          react: await getDeliveryVersion(boundaryRoot, '@santi020k/lumen-react')
        },
        kind: classifyBoundary(root, boundaryRoot, manifest, boundarySources, packageRoots.length),
        ...(manifest?.name ? { packageName: manifest.name } : {}),
        root: boundaryRoot,
        sources: boundarySources
      }
    })
  )
}

const getApplicationSources = (
  application: ApplicationBoundary,
  boundaries: readonly ApplicationBoundary[]
): SourceEntry[] => {
  const byName = new Map(
    boundaries.flatMap(boundary => (boundary.packageName ? [[boundary.packageName, boundary] as const] : []))
  )

  const sources = [...application.sources]
  const visited = new Set<string>()

  const includeDependencies = (boundary: ApplicationBoundary): void => {
    for (const dependencyName of boundary.dependencies) {
      if (visited.has(dependencyName)) continue

      visited.add(dependencyName)

      const dependency = byName.get(dependencyName)

      if (dependency?.kind !== 'library') continue

      sources.push(...dependency.sources)

      includeDependencies(dependency)
    }
  }

  includeDependencies(application)

  return sources
}

const coreExportFinding = (
  file: string,
  removal: Extract<Lumen6Removal, { kind: 'core-export' }>
): LumenDiagnosticFinding => {
  const renamed = removal.replacement === removal.importName
  const aliased = removal.local !== removal.removed
  const name = renamed && aliased ? `${removal.importName} as ${removal.local}` : removal.importName
  const binding = removal.typeOnly ? `type ${name}` : name
  let references = ` Replace ${removal.local} with ${removal.replacement}.`

  if (renamed) references = aliased ? '' : ` Update references to ${removal.removed} as well.`

  const note = removal.note === undefined ? '' : ` ${removal.note}`

  return finding(
    file,
    'removed-core-export',
    `The deprecated ${removal.removed} alias was removed in Lumen 6.0 and is no longer exported from ${removal.module}.`,
    `Import ${removal.importName} instead: import { ${binding} } from '${removal.replacementModule}'.${references}${note}`
  )
}

const lumen6RemovalFinding = (file: string, removal: Lumen6Removal): LumenDiagnosticFinding => {
  if (removal.kind === 'icon-export') {
    const binding =
      removal.local === removal.removed ? removal.replacement : `${removal.replacement} as ${removal.local}`

    return finding(
      file,
      'removed-icon-export',
      `The ${removal.removed} icon export was renamed in Lumen 6.0 and is no longer exported from ${removal.module}.`,
      `Import ${removal.replacement} instead: import { ${binding} } from '${removal.module}'.` +
        (removal.local === removal.removed ? ` Update references to ${removal.removed} as well.` : '')
    )
  }

  if (removal.kind === 'core-export') return coreExportFinding(file, removal)

  if (removal.kind === 'icon-name') {
    return finding(
      file,
      'removed-icon-name',
      `<${removal.tag} ${removal.attribute}="${removal.removed}"> uses an icon alias that Lumen 6.0 no longer resolves, so no icon renders.`,
      `Use the canonical icon name instead: ${removal.attribute}="${removal.replacement}".`,
      'advisory'
    )
  }

  if (removal.kind === 'card-glass-variant') {
    return finding(
      file,
      'removed-card-glass-variant',
      `<${removal.tag} variant="glass"> was removed in Lumen 6.0 and no longer applies glass styling.`,
      'Remove variant="glass" and use the glass prop or attribute instead: glass, glass="subtle" or glass="strong". Stat variant="glass" is unchanged.',
      'advisory'
    )
  }

  return finding(
    file,
    'removed-phone-countries',
    `The ${removal.tag} countries prop was removed in Lumen 6.0 and no longer limits the country list.`,
    'Replace countries with countryOptions, a LumenPhoneCountry[] such as codes.map(code => getLumenPhoneCountry(code)) filtered for defined values. Per-option disabled is no longer supported.',
    'advisory'
  )
}

// Types among the React Native moves, so the remediation keeps a type-only import.
const reactNativeMovedTypes: ReadonlySet<string> = new Set([
  'LumenIconName',
  'LumenPhoneCountry',
  'LumenPhoneCountryOptions',
  'LumenPhoneInputProps',
  'LumenPhoneNumber'
])

const reactNativeExportFinding = (
  file: string,
  removal: Lumen7ReactNativeMove,
  name: string
): LumenDiagnosticFinding => {
  const binding = reactNativeMovedTypes.has(removal.moved) ? `type ${name}` : name
  const message = `${removal.moved} is no longer exported from ${removal.module} in Lumen 7.0`

  if (removal.target === '@santi020k/lumen-core/phone') {
    return finding(
      file,
      'moved-react-native-export',
      `${message}; the root entry no longer loads libphonenumber-js.`,
      `Native code can import it from core: import { ${binding} } from '@santi020k/lumen-core/phone'. Code that also runs on the web can await loadLumenPhoneEngine from '@santi020k/lumen-react-native/phone' and call its resolveLumenPhoneNumber.`
    )
  }

  if (removal.target === '@santi020k/lumen-react-native/icons') {
    return finding(
      file,
      'moved-react-native-export',
      `${message}; the icon catalog moved to a subpath because Metro bundles all of it wherever it is imported.`,
      `Preview static icon prop changes with lumen codemod react-native-icons --dry-run. Import a known icon's graphic, such as import { LumenSearchIconGraphic } from '@santi020k/lumen-react-native/icons/search', and pass it as icon. To choose icons by name at runtime, use import { ${binding} } from '@santi020k/lumen-react-native/icons'.`
    )
  }

  return finding(
    file,
    'moved-react-native-export',
    `${message}; the phone field moved to a subpath so apps without one don't bundle phone code.`,
    `Import it from the phone subpath instead: import { ${binding} } from '@santi020k/lumen-react-native/phone'.`
  )
}

const lumen7RemovalFinding = (file: string, removal: Lumen7Removal): LumenDiagnosticFinding => {
  if (removal.kind === 'migration-export') {
    return finding(
      file,
      'retired-migration-export',
      `${removal.removed} is no longer exported from @santi020k/lumen because Lumen 7 retired the v5 migration API.`,
      'Remove this import or re-export. To migrate a Lumen 4 project to v5, preview the changes with npx @santi020k/lumen@6 migrate v5 --dry-run. For a v6 to v7 upgrade, use lumen doctor and lumen audit-consumer . --version 7.0.0.'
    )
  }

  if (removal.kind === 'phone-flag-source') {
    return finding(
      file,
      'moved-phone-flag-source',
      `getLumenPhoneFlagSource moved out of ${removal.module} in Lumen 7.0, so phone helpers no longer bundle every flag.`,
      "In browser code, load one flag on demand: import { loadLumenPhoneFlagSource } from '@santi020k/lumen-core/phone-flags' and await it. On a server or in a native app, keep the synchronous call: " +
        `import { getLumenPhoneFlagSource${removal.local === 'getLumenPhoneFlagSource' ? '' : ` as ${removal.local}`} } from '@santi020k/lumen-core/phone-flag-sources'.`
    )
  }

  const name = removal.local === removal.moved ? removal.moved : `${removal.moved} as ${removal.local}`

  if (removal.kind === 'react-native-export') return reactNativeExportFinding(file, removal, name)

  if (removal.kind === 'elements-family-export') {
    const charts = removal.target.endsWith('/charts')

    return finding(
      file,
      'moved-elements-export',
      `${removal.moved} is no longer exported from ${removal.module} in Lumen 7.0; ${charts ? 'chart elements' : 'phone elements'} moved to a subpath that defineLumenElements loads only when it registers one.`,
      `Import it from the ${charts ? 'charts' : 'phone'} subpath instead: import { ${name} } from '${removal.target}'. Register with ${charts ? 'defineLumenChartElements' : 'defineLumenPhoneElements'} from the same subpath when a script sets the element's properties right away.`
    )
  }

  if (removal.kind === 'icon-catalog-export') {
    return finding(
      file,
      'moved-icon-catalog-export',
      `${removal.moved} is no longer exported from ${removal.module} in Lumen 7.0; the icon catalog moved to a subpath so the root entry doesn't load every icon.`,
      `On a server, in a build script or on a page that lists the catalog, import it from the catalog subpath: import { ${name} } from '@santi020k/lumen-core/icons'. In browser code, load icons by name with loadLumenIcon from '@santi020k/lumen-core/icon-loader'.`
    )
  }

  // The moved names that start with Lumen are the phone types.
  const binding = removal.moved.startsWith('Lumen') ? `type ${name}` : name

  return finding(
    file,
    'moved-phone-export',
    `${removal.moved} is no longer exported from ${removal.module} in Lumen 7.0; phone helpers moved to a subpath so the root entry doesn't load libphonenumber-js.`,
    `Import it from the phone subpath instead: import { ${binding} } from '@santi020k/lumen-core/phone'.`
  )
}

const particlesRemediation: Record<ParticlesUse['kind'], string> = {
  element:
    'Use lumen-dot-field, and add its backdrop attribute when the field sits behind other content. Unlike lumen-particles, it keeps its own content readable by assistive technology.',
  export:
    'Use DotField (LumenDotFieldElement in Elements). It keeps the density values; add backdrop instead of classes that position the field behind a section.',
  stylesheet: 'Import styles/components/dot-field.css instead.'
}

const particlesFinding = (file: string, use: ParticlesUse): LumenDiagnosticFinding =>
  finding(
    file,
    'deprecated-particles',
    `${use.name} still works, but Lumen 7.1 deprecated it. DotField replaces the drifting particles.`,
    particlesRemediation[use.kind],
    'advisory'
  )

const collectCompatibilityFindings = (root: string, sources: SourceEntry[]): LumenDiagnosticFinding[] =>
  sources.flatMap(item => {
    const file = relative(root, item.file)
    const bindings = item.file.endsWith('.css') ? [] : readModuleBindings(item.source, item.file)

    return [
      ...findLumen7Removals(bindings).map(removal => lumen7RemovalFinding(file, removal)),
      ...findLumen6Removals(item.source, item.file, bindings).map(removal => lumen6RemovalFinding(file, removal)),
      ...findLumen6ThemeRemovals(item.source, item.file).map(removal =>
        finding(
          file,
          removal.kind === 'theme-import' ? 'removed-theme-import' : 'removed-theme-preset',
          removal.removed === 'studio'
            ? `${removal.source} uses the color-only Studio preset removed in Lumen 6.`
            : `${removal.source} uses the ${removal.removed} theme removed in Lumen 6.`,
          lumen6ThemeRemediation(removal),
          removal.kind === 'theme-import' ? 'error' : 'advisory'
        )
      ),
      ...findParticlesUses(item.source, bindings).map(use => particlesFinding(file, use)),
      ...findDeprecatedComponentUses(item.source, bindings).map(use =>
        finding(
          file,
          'deprecated-component',
          `${use.found} still works, but Lumen 7.1 deprecated ${use.component}.`,
          use.replacement,
          'advisory'
        )
      )
    ]
  })

const hasImportedPrimitive = (sources: SourceEntry[], names: readonly string[]): boolean =>
  sources.some(item =>
    names.some(name => item.imports.astro.rootNames.includes(name) || item.imports.react.rootNames.includes(name))
  )

interface DuplicatedBehaviorRule {
  detects: (source: string, sourceLower: string) => boolean
  imports: readonly string[]
  message: string
  remediation: string
  rule: string
}

const duplicatedBehaviorRules: readonly DuplicatedBehaviorRule[] = [
  {
    detects: (_source, sourceLower) =>
      sourceLower.includes('<details') && (sourceLower.includes('dropdown') || sourceLower.includes('menu')),
    imports: ['Collapsible', 'DropdownMenu'],
    message: 'A details-based dropdown or menu may duplicate Lumen disclosure or menu behavior.',
    remediation:
      'Review DropdownMenu or Collapsible before maintaining a separate controller; keep the custom composition when its semantics differ.',
    rule: 'hand-built-dropdown'
  },
  {
    detects: (source, sourceLower) =>
      source.includes('localStorage') &&
      sourceLower.includes('theme') &&
      (source.includes('classList') || sourceLower.includes('data-theme') || source.includes('dataset')),
    imports: ['ThemeToggle'],
    message: 'Custom theme persistence may duplicate ThemeToggle behavior.',
    remediation: 'Review ThemeToggle before maintaining separate storage and document-theme synchronization.',
    rule: 'hand-built-theme-persistence'
  },
  {
    detects: (source, sourceLower) =>
      ['role="dialog"', "role='dialog'", 'aria-modal'].some(value => sourceLower.includes(value)) &&
      source.includes('Tab') &&
      source.includes('focus') &&
      (source.includes('keydown') || source.includes('onKeyDown')),
    imports: ['Dialog'],
    message: 'Custom dialog keyboard and focus management may duplicate Lumen Dialog behavior.',
    remediation:
      'Review Dialog before maintaining a separate focus trap; keep product-specific dialog content application-owned.',
    rule: 'hand-built-dialog-focus'
  },
  {
    detects: (source, sourceLower) =>
      ['role="menu"', "role='menu'"].some(value => sourceLower.includes(value)) &&
      ['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp'].some(key => source.includes(key)),
    imports: ['DropdownMenu', 'Menubar', 'NavigationMenu'],
    message: 'A raw menu with arrow-key handling may duplicate Lumen menu behavior.',
    remediation: 'Review DropdownMenu, Menubar, or NavigationMenu before maintaining a separate keyboard controller.',
    rule: 'hand-built-menu-keyboard'
  },
  {
    detects: (source, sourceLower) =>
      (source.includes('scrollY') || sourceLower.includes('scrolltop')) &&
      (sourceLower.includes('scrollheight') || sourceLower.includes('scrollprogress')) &&
      (source.includes("addEventListener('scroll'") ||
        source.includes('addEventListener("scroll"') ||
        sourceLower.includes('onscroll')),
    imports: ['ScrollProgress'],
    message: 'Custom document scroll progress may duplicate Lumen ScrollProgress behavior.',
    remediation: 'Review ScrollProgress before maintaining viewport measurement and progress synchronization.',
    rule: 'hand-built-scroll-progress'
  },
  {
    detects: (_source, sourceLower) =>
      (sourceLower.includes('href="#main') || sourceLower.includes("href='#main")) && sourceLower.includes('skip'),
    imports: ['SkipLink'],
    message: 'A custom skip-to-content link may duplicate Lumen SkipLink behavior.',
    remediation: 'Review SkipLink for its stable slot and fixed-position accessibility contract.',
    rule: 'hand-built-skip-link'
  },
  {
    detects: (source, sourceLower) =>
      (source.includes('@radix-ui/react-slot') || sourceLower.includes('<slot')) && sourceLower.includes('aschild'),
    imports: ['Button'],
    message: 'A Radix Slot or asChild branch may duplicate Lumen Button composition.',
    remediation: 'Review Button asChild before retaining a separate polymorphic action wrapper.',
    rule: 'hand-built-polymorphic-button'
  },
  {
    detects: (source, sourceLower) =>
      sourceLower.includes('<input') &&
      /\bsize\s*=\s*\{(?:size|props\.size)\}/u.test(source) &&
      !source.includes('visualSize'),
    imports: ['Input'],
    message: 'A native input size passthrough may confuse HTML character width with Lumen visual sizing.',
    remediation: 'Review Input visualSize and keep the native size attribute only when character width is intentional.',
    rule: 'native-input-size-fallback'
  },
  {
    detects: (source, sourceLower) =>
      sourceLower.includes('card') &&
      sourceLower.includes('card-header') &&
      sourceLower.includes('card-content') &&
      !source.includes('CardHeader'),
    imports: ['Card'],
    message: 'A hand-built card section hierarchy may duplicate Lumen Card compound parts.',
    remediation:
      'Review CardHeader, CardContent, and CardFooter while keeping domain-specific card content application-owned.',
    rule: 'hand-built-card-structure'
  }
]

const collectDuplicatedBehaviorFindings = (root: string, sources: SourceEntry[]): LumenDiagnosticFinding[] =>
  sources.flatMap(item => {
    const file = relative(root, item.file)
    const source = item.source
    const sourceLower = source.toLowerCase()

    return duplicatedBehaviorRules.flatMap(rule =>
      rule.detects(source, sourceLower) && !hasImportedPrimitive(sources, rule.imports)
        ? [finding(file, rule.rule, rule.message, rule.remediation, 'advisory')]
        : []
    )
  })

const getCatalogFingerprint = (sources: SourceEntry[]): string => {
  const names = [
    ...new Set(sources.flatMap(item => [...item.imports.astro.rootNames, ...item.imports.react.rootNames]))
  ]
    .filter((name): name is LumenComponentName => Object.hasOwn(lumenComponentBehavior, name))
    .sort()

  const contracts = names.map(name => [name, lumenComponentBehavior[name]])

  return createHash('sha256').update(JSON.stringify(contracts)).digest('hex')
}

const hasOnlyRuntimeBypassedComponents = (source: string, componentName: string, bypassAttribute: string): boolean => {
  const tagPattern = new RegExp(`<${componentName}(?=\\s|/|>)([^>]*)>`, 'g')
  const tags = [...source.matchAll(tagPattern)]

  const falsePattern = new RegExp(String.raw`\b${bypassAttribute}\s*=\s*(?:\{false\}|["']false["'])`, 'u')

  const truePattern = new RegExp(
    String.raw`\b${bypassAttribute}(?:\s|/|$)|` + String.raw`\b${bypassAttribute}\s*=\s*(?:\{true\}|["']true["'])`,
    'u'
  )

  return (
    tags.length > 0 &&
    tags.every(match => {
      const attributes = match[1] ?? ''

      if (falsePattern.test(attributes)) return false

      return truePattern.test(attributes)
    })
  )
}

const componentNeedsAstroRuntime = (name: string, importingSources: SourceEntry[]): boolean => {
  if (!(name in lumenComponentBehavior)) return false

  const behavior = lumenComponentBehavior[name as LumenComponentName]

  if (behavior.astro !== 'ui-primitives') return false

  if (
    'astroRuntimeBypass' in behavior &&
    importingSources.length > 0 &&
    importingSources.every(item => hasOnlyRuntimeBypassedComponents(item.source, name, behavior.astroRuntimeBypass))
  )
    return false

  return true
}

const getRuntimeImports = (sources: SourceEntry[]): { file: string; name: string }[] => {
  const importingSources = new Map<string, SourceEntry[]>()

  for (const item of sources) {
    for (const name of item.imports.astro.components) {
      const entries = importingSources.get(name)

      if (entries) entries.push(item)
      else importingSources.set(name, [item])
    }
  }

  const required = new Set(
    [...importingSources].filter(([name, entries]) => componentNeedsAstroRuntime(name, entries)).map(([name]) => name)
  )

  return sources.flatMap(item =>
    item.imports.astro.components.filter(name => required.has(name)).map(name => ({ file: item.file, name }))
  )
}

const getGlobalRuntimeBehaviors = (sources: SourceEntry[]): string[] =>
  lumenGlobalBehaviors
    .filter(behavior =>
      sources.some(item => {
        if (behavior.name === 'form-validation') return item.source.includes('data-ui-form')

        return behavior.authoredBy.split(',').some(eventName => item.source.includes(eventName.trim()))
      })
    )
    .map(behavior => behavior.name)

const runtimeSpecifier = '@santi020k/lumen-astro/runtime'

/** Renders the whole document, `<html>` to the closing tag, with UIPrimitives already mounted in it. */
const documentShellSpecifier = '@santi020k/site/astro/components/SiteDocument.astro'

const isImportFrom = (statement: Statement, specifier: string): statement is ImportDeclaration =>
  ts().isImportDeclaration(statement) &&
  ts().isStringLiteral(statement.moduleSpecifier) &&
  statement.moduleSpecifier.text === specifier

const getDefaultImportName = (binding: ImportSpecifier): string[] =>
  !binding.isTypeOnly && (binding.propertyName?.text ?? binding.name.text) === 'default' ? [binding.name.text] : []

const getDefaultImportNames = (statement: ImportDeclaration): string[] => {
  const clause = statement.importClause

  if (!clause || clause.phaseModifier === ts().SyntaxKind.TypeKeyword) return []

  const names = clause.name ? [clause.name.text] : []
  const bindings = clause.namedBindings

  if (!bindings || !ts().isNamedImports(bindings)) return names

  return [...names, ...bindings.elements.flatMap(getDefaultImportName)]
}

/** The local names of a module's default export, or undefined when the file does not import the module. */
const getDefaultBindingNames = ({ file, source }: SourceEntry, specifier: string): Set<string> | undefined => {
  if (!source.includes(specifier)) return undefined

  try {
    const parsed = ts().createSourceFile(file, source, ts().ScriptTarget.Latest, false, ts().ScriptKind.TS)

    const imports = parsed.statements.filter((statement): statement is ImportDeclaration =>
      isImportFrom(statement, specifier)
    )

    return imports.length > 0 ? new Set(imports.flatMap(getDefaultImportNames)) : undefined
  } catch (error: unknown) {
    if (!(error instanceof RangeError)) throw error

    return new Set()
  }
}

// Preserve canonical-name detection for legacy imports and wrapper components.
const getRuntimeBindingNames = (entry: SourceEntry): Set<string> =>
  getDefaultBindingNames(entry, runtimeSpecifier) ?? new Set(['UIPrimitives'])

const getDocumentShellNames = (entry: SourceEntry): Set<string> =>
  getDefaultBindingNames(entry, documentShellSpecifier) ?? new Set()

const runtimeTagDelimiter = /[\s/>]/u

const getMarkupNameEnd = (source: string, start: number): number => {
  let end = start + 1

  while (end < source.length && source[end] !== '<' && !runtimeTagDelimiter.test(source[end] ?? '')) end += 1

  return end
}

const skipRuntimeQuotedText = (source: string, start: number): number => {
  let end = start + 1

  while (end < source.length) {
    if (source[end] === '\\') end += 2
    else if (source[end] === source[start]) return end + 1
    else end += 1
  }

  return source.length
}

const runtimeRegexPrefixes = new Set([
  '{',
  '(',
  '[',
  '=',
  ':',
  ',',
  ';',
  '!',
  '?',
  '&',
  '|',
  '+',
  '*',
  '%',
  '~',
  '^',
  '<',
  '>',
  '-'
])
const runtimeRegexKeywords = new Set([
  'return',
  'throw',
  'case',
  'yield',
  'typeof',
  'void',
  'delete',
  'instanceof',
  'in',
  'new',
  'await',
  'else',
  'do'
])

const getForOfRegexStarts = (source: string): Set<number> => {
  const starts = new Set<number>()

  try {
    const parsed = ts().createSourceFile('runtime.tsx', source, ts().ScriptTarget.Latest, true, ts().ScriptKind.TSX)
    const pending: Node[] = [parsed]

    while (pending.length > 0) {
      const node = pending.pop()

      if (!node) continue

      if (ts().isForOfStatement(node)) starts.add(node.expression.getStart(parsed))

      ts().forEachChild(node, child => {
        pending.push(child)
      })
    }
  } catch (error: unknown) {
    if (!(error instanceof RangeError)) throw error
  }

  return starts
}

const runtimeCodePointStart = (source: string, index: number): number => {
  const current = source.charCodeAt(index)
  const previous = source.charCodeAt(index - 1)

  return current >= 0xdc00 && current <= 0xdfff && previous >= 0xd800 && previous <= 0xdbff ? index - 1 : index
}

const previousRuntimeCharacter = (source: string, start: number, pattern: RegExp): number => {
  let previous = start

  while (previous >= 0) {
    const pointStart = runtimeCodePointStart(source, previous)

    if (!pattern.test(source.slice(pointStart, previous + 1))) break

    previous = pointStart - 1
  }

  return previous
}

const isRuntimeRegexStart = (source: string, start: number, forOfStarts: ReadonlySet<number>): boolean => {
  if (forOfStarts.has(start)) return true

  const previous = previousRuntimeCharacter(source, start - 1, /\s/u)

  if (previous < 0 || runtimeRegexPrefixes.has(source[previous] ?? '')) return true

  const wordEnd = previous + 1
  const wordStart = previousRuntimeCharacter(source, previous, /[$\p{ID_Continue}]|\u200c|\u200d/u) + 1
  const keyword = source.slice(wordStart, wordEnd)

  if (!runtimeRegexKeywords.has(keyword)) return false

  return source[previousRuntimeCharacter(source, wordStart - 1, /\s/u)] !== '.'
}

const skipRuntimeRegex = (source: string, start: number): number => {
  let cursor = start + 1
  let inClass = false

  while (cursor < source.length) {
    const character = source[cursor]

    if (character === '\\') cursor += 2
    else {
      if (character === '[') inClass = true
      else if (character === ']') inClass = false
      else if (character === '/' && !inClass) return cursor + 1

      cursor += 1
    }
  }

  return source.length
}

const skipRuntimeExpressionTrivia = (
  source: string,
  start: number,
  depth: number,
  forOfStarts: ReadonlySet<number>
): number => {
  if (depth === 0) return start

  if (/['"`]/u.test(source[start] ?? '')) return skipRuntimeQuotedText(source, start)

  if (source.startsWith('/*', start)) {
    const end = source.indexOf('*/', start + 2)

    return end < 0 ? source.length : end + 2
  }

  if (source.startsWith('//', start)) {
    const end = source.indexOf('\n', start + 2)

    return end < 0 ? source.length : end + 1
  }

  if (source[start] === '/' && isRuntimeRegexStart(source, start, forOfStarts)) return skipRuntimeRegex(source, start)

  return start
}

const skipRuntimeRawText = (lowerSource: string, name: string, start: number): number => {
  if (name !== 'script' && name !== 'style') return start

  let closing = lowerSource.indexOf(`</${name}`, start)

  while (closing >= 0 && !runtimeTagDelimiter.test(lowerSource[closing + name.length + 2] ?? '')) {
    closing = lowerSource.indexOf(`</${name}`, closing + name.length + 2)
  }

  return closing < 0 ? lowerSource.length : closing
}

const getRuntimeExpressionDepth = (character: string | undefined, depth: number): number => {
  if (character === '{') return depth + 1

  return character === '}' ? Math.max(0, depth - 1) : depth
}

const skipRuntimeMarkupTrivia = (source: string, start: number): number => {
  if (source.startsWith('<!--', start)) {
    const end = source.indexOf('-->', start + 4)

    return end < 0 ? source.length : end + 3
  }

  return /[A-Za-z_$/]/u.test(source[start + 1] ?? '') ? start : start + 1
}

const countMarkupTags = (entry: SourceEntry, names: Set<string>): number => {
  if (names.size === 0) return 0

  let count = 0
  let depth = 0
  let start = getMarkupStart(entry.source, entry.file)
  const forOfStarts = new Set([...getForOfRegexStarts(entry.source.slice(start))].map(position => position + start))
  const lowerSource = entry.source.replace(/[A-Z]/gu, character => character.toLowerCase())

  while (start < entry.source.length) {
    const skipped = skipRuntimeExpressionTrivia(entry.source, start, depth, forOfStarts)

    if (skipped !== start) {
      start = skipped

      continue
    }

    const character = entry.source[start]

    depth = getRuntimeExpressionDepth(character, depth)

    if (character !== '<') {
      start += 1

      continue
    }

    const markupStart = skipRuntimeMarkupTrivia(entry.source, start)

    if (markupStart !== start) {
      start = markupStart

      continue
    }

    const end = getMarkupNameEnd(entry.source, start)
    const name = entry.source.slice(start + 1, end)
    const tagEnd = findMarkupTagEnd(entry.source, end, true)

    if (tagEnd < 0) {
      start += 1

      continue
    }

    if (names.has(name) && runtimeTagDelimiter.test(entry.source[end] ?? '')) count += 1

    start = skipRuntimeRawText(lowerSource, name, tagEnd + 1)
  }

  return count
}

const collectRuntimeFindings = (
  repositoryRoot: string,
  boundary: ApplicationBoundary
): { findings: LumenDiagnosticFinding[]; runtimeComponents: string[] } => {
  const runtimeImports = getRuntimeImports(boundary.sources)

  const runtimeComponents = [
    ...new Set([...runtimeImports.map(item => item.name), ...getGlobalRuntimeBehaviors(boundary.sources)])
  ]

  const runtimeSources = boundary.sources
    .map(item => ({
      ...item,
      mountCount: countMarkupTags(item, getRuntimeBindingNames(item)),
      shellCount: countMarkupTags(item, getDocumentShellNames(item))
    }))
    .filter(item => item.mountCount > 0 || item.shellCount > 0)

  // Two files that each render a document shell are two documents, so only explicit mounts can be duplicates.
  const mountSources = runtimeSources.filter(item => item.mountCount > 0)
  const findings: LumenDiagnosticFinding[] = []

  if (runtimeComponents.length > 0 && runtimeSources.length === 0) {
    const firstRuntimeImport = runtimeImports[0]

    findings.push(
      finding(
        firstRuntimeImport
          ? relative(repositoryRoot, firstRuntimeImport.file)
          : relative(repositoryRoot, boundary.root),
        'astro-runtime-missing',
        `Interactive Astro usage requires UIPrimitives: ${runtimeComponents.join(', ')}.`,
        'Mount <UIPrimitives /> once in the application root, or use a documented controlled prop when application code owns the behavior.'
      )
    )
  }

  for (const mount of mountSources) {
    if (mount.mountCount > 1) {
      findings.push(
        finding(
          relative(repositoryRoot, mount.file),
          'astro-runtime-duplicate',
          'UIPrimitives is mounted more than once in this file.',
          'Keep one mount in the application root layout.'
        )
      )
    } else if (mount.shellCount > 0) {
      findings.push(
        finding(
          relative(repositoryRoot, mount.file),
          'astro-runtime-duplicate',
          'UIPrimitives is mounted in a file that renders SiteDocument, which mounts it already.',
          'Remove <UIPrimitives /> and its import; SiteDocument from @santi020k/site keeps the one mount.'
        )
      )
    }
  }

  const layoutMounts = runtimeSources.filter(item => layoutFilePattern.test(item.file))

  if (layoutMounts.length > 0) {
    for (const mount of mountSources.filter(item => !layoutMounts.includes(item))) {
      findings.push(
        finding(
          relative(repositoryRoot, mount.file),
          'astro-runtime-duplicate',
          'UIPrimitives is mounted in both a layout and a route within this application boundary.',
          'Keep the layout mount and remove the route-level mount.'
        )
      )
    }
  }

  return { findings, runtimeComponents }
}

const styleImportByFramework = {
  astro: '@santi020k/lumen-astro/styles.css',
  elements: '@santi020k/lumen-elements/styles.css',
  react: '@santi020k/lumen-react/styles.css'
} as const

const criticalStyleImport = (framework: LumenFramework): string => `@santi020k/lumen-${framework}/styles/critical.css`

// Keep this coverage in sync with scripts/generate-critical-web-css.mjs.
const criticalStyleComponents = new Set<string>([
  'Alert',
  'Badge',
  'Button',
  'Calendar',
  'Card',
  'Checkbox',
  'Combobox',
  'DataTable',
  'DatePicker',
  'DatePickerField',
  'Dialog',
  'Field',
  'Input',
  'Label',
  'Progress',
  'Select',
  'Skeleton',
  'Spinner',
  'Table',
  'Tabs',
  'Textarea',
  'Toast',
  'Tooltip'
])

const localStylesheetImport = /(?:^|[;\n])[ \t]*import\s+['"](\.{1,2}\/[^'"\r\n]+\.css)['"]/gu

// Only follow files already discovered in this application. A cycle cannot enqueue a file twice.
const connectedStyleSources = (sources: SourceEntry[]): SourceEntry[] => {
  const byPath = new Map(sources.map(item => [item.file, item]))
  const visited = new Set(sources.filter(item => !item.file.endsWith('.css')))
  const queue = [...visited]

  for (const item of queue) {
    const stylesheet = item.file.endsWith('.css')
    const source = stylesheet ? item.source : withoutComments(item.source)
    const paths = readCssImports(source)

    if (!stylesheet) {
      for (const match of source.matchAll(localStylesheetImport)) {
        if (match[1]) paths.push(match[1])
      }
    }

    for (const path of paths) {
      if (!path.endsWith('.css') || path.startsWith('@')) continue

      const stylesheet = byPath.get(resolve(dirname(item.file), path))

      if (!stylesheet || visited.has(stylesheet)) continue

      visited.add(stylesheet)
      queue.push(stylesheet)
    }
  }

  return queue
}

const styleReferences = (entry: SourceEntry): string[] =>
  entry.file.endsWith('.css') ? readCssImports(entry.source) : getPackageReferences(entry.source)

const missingCriticalComponents = (sources: SourceEntry[], framework: LumenFramework): string[] => {
  const names =
    framework === 'elements'
      ? sources.flatMap(item =>
          [...withoutComments(item.source).matchAll(/<lumen-([a-z][a-z0-9-]*)[\s/>]/gu)].map(match =>
            componentByClassName.get(match[1] ?? '')
          )
        )
      : []

  return [...new Set([...names, ...sources.flatMap(item => item.imports[framework].components)])]
    .filter((name): name is string =>
      Boolean(name && Object.hasOwn(lumenComponentBehavior, name) && !criticalStyleComponents.has(name))
    )
    .sort()
}

const collectCriticalStyleFindings = (
  repositoryRoot: string,
  boundary: ApplicationBoundary,
  effectiveSources: SourceEntry[],
  framework: LumenFramework
): LumenDiagnosticFinding[] | undefined => {
  const paths = [criticalStyleImport(framework), '@santi020k/lumen/styles/critical.css']

  if (!effectiveSources.some(item => item.source.includes('/styles/critical.css'))) return undefined

  const sources = connectedStyleSources(effectiveSources)
  const entry = sources.find(item => styleReferences(item).some(path => paths.includes(path)))

  if (!entry) return undefined

  const references = new Set(sources.flatMap(styleReferences))
  const missing = missingCriticalComponents(effectiveSources, framework).filter(
    name => !hasComponentCss(name, references, framework)
  )

  if (!missing.length) return []

  const additional = missing.map(
    name => `@santi020k/lumen-${framework}/styles/components/${componentCssName(name)}.css`
  )

  return [
    finding(
      relative(repositoryRoot, entry.file),
      'framework-critical-style-coverage',
      `The ${framework} critical stylesheet does not cover these detected components: ${missing.join(', ')}.`,
      boundary.deliveryVersions[framework] === 'selective'
        ? `Import ${additional.join(', ')} or use ${styleImportByFramework[framework]}.`
        : `Use ${styleImportByFramework[framework]} in the application stylesheet.`
    )
  ]
}

interface InternalSelectorContract {
  component?: LumenComponentName
  slot?: string
}

const getInternalSelectorContract = (selector: string): InternalSelectorContract => {
  const part = selector.replaceAll('__', '-')
  const owner = lumenComponentNames.find(name => stylingContracts[name]?.parts.includes(part))

  if (owner) return { component: owner, slot: part }

  const [componentClass = ''] = selector.split(/--|__/u, 1)
  const component = componentByClassName.get(componentClass)

  if (!component) return {}

  const contract = stylingContracts[component]

  if (!contract) return { component }

  if (selector.includes('__')) {
    const partName = selector.split('__', 2)[1]?.replaceAll('_', '-') ?? ''
    const slot = `${contract.rootSlot}-${partName}`

    return contract.parts.includes(slot) ? { component, slot } : { component }
  }

  return { component, slot: contract.rootSlot }
}

const consumerClassGuidance = (frameworks: readonly LumenFramework[]): string => {
  const detectedFrameworks = new Set(frameworks)

  const adapters = [
    detectedFrameworks.has('astro') && 'the public class prop in Astro',
    detectedFrameworks.has('react') && 'the public className prop in React',
    detectedFrameworks.has('elements') && 'a class attribute on the Elements host'
  ].filter((value): value is string => Boolean(value))

  if (adapters.length === 0) {
    return "Pass a consumer-owned class through the adapter's public class API."
  }

  return `Pass a consumer-owned class through ${adapters.join(', ')}.`
}

const internalSelectorFinding = (
  file: string,
  selector: string,
  frameworks: readonly LumenFramework[]
): LumenDiagnosticFinding => {
  const contract = getInternalSelectorContract(selector)

  const componentContext = contract.component ? ` It most likely targets the ${contract.component} component.` : ''

  const stableSlotGuidance = contract.slot ? ` For a library-owned hook, use [data-slot="${contract.slot}"].` : ''

  return finding(
    file,
    'internal-selector',
    `Selector .ui-${selector} is not a documented stable hook.${componentContext}`,
    `${consumerClassGuidance(frameworks)} Prefer semantic tokens and documented custom properties.${stableSlotGuidance}`,
    'advisory'
  )
}

const collectCssFindings = (root: string, boundaries: ApplicationBoundary[]): LumenDiagnosticFinding[] =>
  boundaries.flatMap(boundary => {
    const frameworks = getFrameworks(boundary.sources)

    return boundary.sources
      .filter(item => item.file.endsWith('.css'))
      .flatMap(item => {
        const layerIndex = item.source.search(/^\s*@import\s+(?:url\(\s*)?["'][^"']*\/layers\.css["']/mu)
        const tailwindIndex = item.source.search(/^\s*@import\s+(?:url\(\s*)?["']tailwindcss["']/mu)

        const styleIndexes = getPackageReferences(item.source)
          .filter(path => path.includes('/styles/') || path.endsWith('/styles.css'))
          .map(path => item.source.indexOf(path))

        const styleIndex = styleIndexes.reduce(
          (earliest, index) => (earliest < 0 ? index : Math.min(earliest, index)),
          -1
        )
        const findings: LumenDiagnosticFinding[] = []

        if (
          tailwindIndex >= 0 &&
          styleIndex >= 0 &&
          (layerIndex < 0 || !(layerIndex < tailwindIndex && tailwindIndex < styleIndex))
        ) {
          findings.push(
            finding(
              relative(root, item.file),
              'tailwind-layer-order',
              'Tailwind and Lumen imports do not use the verified cascade order.',
              'Import Lumen layers.css, then tailwindcss, then the matching Lumen foundation/component CSS or full styles.css.'
            )
          )
        }

        for (const match of item.source.matchAll(/\.ui-([a-z0-9_-]+)/g)) {
          const selector = match[1] ?? ''

          if (!publicRootSlots.has(selector)) {
            findings.push(internalSelectorFinding(relative(root, item.file), selector, frameworks))
          }
        }

        return findings
      })
  })

const namedAppearance = (name: string, value: string): string | undefined => {
  if (
    name === 'data-lumen-preset' &&
    ['paper', 'luminous', 'voltage', 'signal', 'classic', 'studio', 'mono', 'aura', 'dots', 'glass'].includes(value)
  )
    return value

  if (name === 'data-theme' && value.startsWith('santi020k-')) return 'santi020k'

  if (name === 'theme' && value === 'santi020k') return 'santi020k'

  return undefined
}

const attributeAppearance = (attribute: JsxAttribute, parsed: SourceFile): string | undefined => {
  const name = attribute.name.getText(parsed)

  if (name === 'glass')
    return attribute.initializer?.getText(parsed).replaceAll(/\s/gu, '') === '{false}' ? undefined : 'glass'

  if (!attribute.initializer || !ts().isStringLiteral(attribute.initializer)) return undefined

  return namedAppearance(name, attribute.initializer.text)
}

const withoutHtmlComments = (source: string): string => {
  let result = ''
  let cursor = 0

  while (cursor < source.length) {
    const start = source.indexOf('<!--', cursor)

    if (start < 0) return result + source.slice(cursor)

    const end = source.indexOf('-->', start + 4)
    const finish = end < 0 ? source.length : end + 3

    result += source.slice(cursor, start) + source.slice(start, finish).replaceAll(/[^\n]/gu, ' ')

    cursor = finish
  }

  return result
}

const appearanceSignals = (entry: SourceEntry): string[] => {
  if (!['.astro', '.tsx', '.jsx', '.js', '.html', '.htm'].includes(extname(entry.file))) return []

  let parsed: SourceFile

  try {
    const markup = entry.source.slice(getMarkupStart(entry.source, entry.file))
    const source = ['.astro', '.html', '.htm'].includes(extname(entry.file)) ? withoutHtmlComments(markup) : markup

    parsed = ts().createSourceFile('appearance.tsx', source, ts().ScriptTarget.Latest, false, ts().ScriptKind.TSX)
  } catch (error: unknown) {
    if (!(error instanceof RangeError)) throw error

    return []
  }

  const found = new Set<string>()
  const pending: Node[] = [parsed]

  while (pending.length > 0) {
    const node = pending.pop()

    if (!node) continue

    if (ts().isJsxAttribute(node)) {
      const appearance = attributeAppearance(node, parsed)

      if (appearance) found.add(appearance)
    }

    node.forEachChild(child => {
      pending.push(child)
    })
  }

  return [...found]
}

const collectSelectiveStyleFindings = (
  root: string,
  boundary: ApplicationBoundary,
  framework: LumenFramework,
  critical = false
): LumenDiagnosticFinding[] => {
  const adapter = `@santi020k/lumen-${framework}`
  const components = [...new Set(boundary.sources.flatMap(item => item.imports[framework].components))]
  const references = new Set(boundary.sources.flatMap(styleReferences))

  const foundation = [adapter, '@santi020k/lumen', '@santi020k/lumen-core'].some(packageName =>
    references.has(`${packageName}/styles/foundation.css`)
  )

  const appearances = [...new Set(boundary.sources.flatMap(appearanceSignals))]

  const appearancePaths = appearances
    .map(name => `styles/${name === 'glass' ? 'effects' : 'themes'}/${name}.css`)
    .filter(
      path => ![adapter, '@santi020k/lumen', '@santi020k/lumen-core'].some(pkg => references.has(`${pkg}/${path}`))
    )
    .map(path => `${adapter}/${path}`)

  const automatic = critical || (framework === 'astro' && components.length > 0)

  const required = [
    ...appearancePaths,
    ...(!automatic && !foundation ? [`${adapter}/styles/foundation.css`] : []),
    ...components
      .filter(name => !automatic && !hasComponentCss(name, references, framework))
      .map(name => `${adapter}/styles/components/${componentCssName(name)}.css`)
  ]

  return required.map(path =>
    finding(
      relative(root, boundary.root) || '.',
      'framework-style-missing',
      `The selective style setup is missing ${path}.`,
      framework === 'astro'
        ? 'Framework components import CSS automatically. For manual markup, import the foundation and matching component CSS.'
        : 'Import the foundation and required component CSS, use an installed lumen add wrapper, or choose full styles.css.'
    )
  )
}

const collectFrameworkStyleFindings = (
  repositoryRoot: string,
  boundary: ApplicationBoundary,
  frameworks: LumenFramework[],
  selectiveSources: SourceEntry[] = boundary.sources
): LumenDiagnosticFinding[] =>
  frameworks.flatMap(framework => {
    const styleImport = styleImportByFramework[framework]
    const references = boundary.sources.filter(item => styleReferences(item).includes(styleImport))

    if (references.length === 0) {
      const selective = boundary.deliveryVersions[framework] === 'selective'
      const critical = collectCriticalStyleFindings(repositoryRoot, boundary, selectiveSources, framework)

      if (selective) {
        // Astro imports the styles of its own components. Still check explicit theme and effect imports.
        const findings = collectSelectiveStyleFindings(
          repositoryRoot,
          { ...boundary, sources: selectiveSources },
          framework,
          critical !== undefined
        )

        return framework === 'astro' ? findings : [...findings, ...(critical ?? [])]
      }

      if (critical) return critical

      return [
        finding(
          relative(repositoryRoot, boundary.root) || '.',
          'framework-style-missing',
          `No ${styleImport} import was found in this application boundary.`,
          'Load the matching adapter stylesheet once in the application root.'
        )
      ]
    }

    const repeatedInFile = references.flatMap(item =>
      readStyleImportStatements(item.source, item.file).filter(statement => statement.specifier === styleImport)
        .length > 1
        ? [
            finding(
              relative(repositoryRoot, item.file),
              'framework-style-duplicate',
              `The ${framework} stylesheet is loaded more than once in this file.`,
              'Keep one stylesheet import in the application root.'
            )
          ]
        : []
    )

    const orderedReferences = [...references].sort((left, right) => {
      const layoutDifference = Number(layoutFilePattern.test(right.file)) - Number(layoutFilePattern.test(left.file))

      return layoutDifference || left.file.localeCompare(right.file)
    })

    const repeatedAcrossBoundary = orderedReferences
      .slice(1)
      .map(item =>
        finding(
          relative(repositoryRoot, item.file),
          'framework-style-duplicate',
          `The ${framework} stylesheet is loaded from multiple files in this application boundary.`,
          'Keep one stylesheet import in the application root.'
        )
      )

    return [...repeatedInFile, ...repeatedAcrossBoundary]
  })

const collectAdapterMismatchFindings = (
  repositoryRoot: string,
  boundary: ApplicationBoundary,
  frameworks: LumenFramework[]
): LumenDiagnosticFinding[] => {
  const adapters = (Object.entries(styleImportByFramework) as [LumenFramework, string][]).flatMap(
    ([framework, styleImport]) =>
      boundary.sources.some(item =>
        getPackageReferences(item.source).some(
          path => path.startsWith(styleImport.slice(0, -'styles.css'.length)) && path.endsWith('.css')
        )
      )
        ? [framework]
        : []
  )

  return [...new Set(adapters)]
    .filter(adapter => !frameworks.includes(adapter))
    .map(adapter =>
      finding(
        relative(repositoryRoot, boundary.root) || '.',
        'adapter-style-mismatch',
        `The ${adapter} stylesheet is loaded without matching ${adapter} imports in this application boundary.`,
        'Load the stylesheet from the adapter used by this application boundary.'
      )
    )
}

const collectSharedLibraryStyleFindings = (
  repositoryRoot: string,
  boundary: ApplicationBoundary
): LumenDiagnosticFinding[] =>
  Object.entries(styleImportByFramework).flatMap(([framework, styleImport]) =>
    boundary.sources
      .filter(item => item.source.includes(styleImport))
      .map(item =>
        finding(
          relative(repositoryRoot, item.file),
          'shared-library-adapter-style',
          `A shared library loads the ${framework} adapter stylesheet, which can duplicate application-owned setup.`,
          'Remove the adapter stylesheet from the shared package and load it once in each consuming application root.',
          'advisory'
        )
      )
  )

const uniqueFindings = (findings: LumenDiagnosticFinding[]): LumenDiagnosticFinding[] => [
  ...new Map(findings.map(item => [`${item.file}\u0000${item.rule}\u0000${item.message}`, item])).values()
]

/** Appearance attributes a new page or sibling app must copy, by the dataset key that sets them. */
const appearanceDefaults = [
  ['data-ui-density', 'uiDensity'],
  ['data-lumen-preset', 'lumenPreset'],
  ['data-lumen-palette', 'lumenPalette']
] as const

/** The opening `<html …>` tag of a root document or layout, or undefined when the source has none. */
const htmlOpeningTag = (source: string): string | undefined => {
  const lower = source.toLowerCase()
  let start = lower.indexOf('<html')

  while (start !== -1) {
    const next = lower.charAt(start + 5)

    if (next === '' || next === '>' || next === ' ' || next === '\n' || next === '\t' || next === '\r') {
      const end = lower.indexOf('>', start)

      return source.slice(start, end === -1 ? undefined : end + 1)
    }

    start = lower.indexOf('<html', start + 5)
  }

  return undefined
}

const setsAtRuntime = (source: string, attribute: string, datasetKey: string): boolean =>
  source.includes(`.dataset.${datasetKey}`) ||
  ((source.includes(`'${attribute}'`) || source.includes(`"${attribute}"`) || source.includes(`\`${attribute}\``)) &&
    source.includes('setAttribute'))

/**
 * A density, preset or palette that code sets at run time with no default on `<html>` leaves a new
 * page, a sibling app, or a coding agent reading the source with the wrong appearance.
 */
const collectAppearanceDefaultFindings = (root: string, sources: readonly SourceEntry[]): LumenDiagnosticFinding[] => {
  const documents = sources.flatMap(entry => {
    const tag = entry.file.endsWith('.css') ? undefined : htmlOpeningTag(entry.source)

    return tag === undefined ? [] : [tag]
  })

  if (documents.length === 0) return []

  return appearanceDefaults.flatMap(([attribute, datasetKey]) => {
    if (documents.some(tag => tag.includes(attribute))) return []

    const setter = sources.find(
      entry => !entry.file.endsWith('.css') && setsAtRuntime(entry.source, attribute, datasetKey)
    )

    return setter
      ? [
          finding(
            relative(root, setter.file),
            'appearance-runtime-only',
            `${attribute} is set only at run time; the root document's <html> has no default.`,
            `Write the default ${attribute} on <html> in the root document or layout, so new pages, sibling apps and coding agents match it before any script runs.`,
            'advisory'
          )
        ]
      : []
  })
}

export const inspectLumenIntegration = async (repository: string): Promise<LumenDiagnosticReport> => {
  const root = resolve(repository)

  if (!(await stat(root)).isDirectory()) throw new Error(`Not a directory: ${root}`)

  const discovered = await discoverProject(root)

  const sources = await Promise.all(
    discovered.sourceFiles.map(async file => {
      const source = await readFile(file, 'utf8')

      return { file, imports: readComponentImports(source, file), source }
    })
  )

  const boundaries = await createBoundaries(root, discovered.packageRoots, sources)
  const applicationBoundaries = boundaries.filter(boundary => boundary.kind === 'application')

  const frameworks = [
    ...new Set(applicationBoundaries.flatMap(boundary => getFrameworks(getApplicationSources(boundary, boundaries))))
  ]

  const runtimeComponents = new Set<string>()

  const findings = [
    ...collectCompatibilityFindings(root, sources),
    ...collectCssFindings(root, boundaries),
    ...collectAppearanceDefaultFindings(root, sources)
  ]

  for (const boundary of boundaries.filter(item => item.kind === 'library')) {
    findings.push(...collectSharedLibraryStyleFindings(root, boundary))
  }

  for (const boundary of applicationBoundaries) {
    const effectiveBoundary = {
      ...boundary,
      sources: getApplicationSources(boundary, boundaries)
    }

    const boundaryFrameworks = getFrameworks(effectiveBoundary.sources)
    const runtime = collectRuntimeFindings(root, effectiveBoundary)

    for (const component of runtime.runtimeComponents) runtimeComponents.add(component)

    findings.push(
      ...collectDuplicatedBehaviorFindings(root, effectiveBoundary.sources),
      ...runtime.findings,
      ...collectFrameworkStyleFindings(root, boundary, boundaryFrameworks, effectiveBoundary.sources),
      ...collectAdapterMismatchFindings(root, boundary, boundaryFrameworks)
    )
  }

  const deduplicatedFindings = uniqueFindings(findings)

  return {
    catalogFingerprint: getCatalogFingerprint(sources),
    findings: deduplicatedFindings,
    frameworks,
    generatedAt: new Date().toISOString(),
    healthy: deduplicatedFindings.every(item => item.severity !== 'error'),
    repository: root,
    runtimeComponents: [...runtimeComponents]
  }
}

export const formatLumenDiagnostics = (report: LumenDiagnosticReport): string => {
  const heading = report.healthy ? 'Lumen integration is healthy.' : 'Lumen integration has blocking findings.'

  if (report.findings.length === 0) return heading

  return [
    heading,
    ...report.findings.map(item =>
      terminalLine(`[${item.severity}] ${item.file} ${item.rule}: ${item.message} ${item.remediation}`)
    )
  ].join('\n')
}

/**
 * The appearance defaults to write on `<html>`. A user preference may change them at run time, but the
 * values in source are what a new page, a sibling app or a coding agent reads.
 */
const appearanceDefaultsNote = [
  "Write the app's default appearance on <html> in the root document or layout, even when a",
  'preference changes it at run time, so new pages, sibling apps and coding agents match it:',
  '<html lang="en" data-theme="light" data-ui-density="comfortable">',
  'Add data-lumen-preset and data-lumen-palette when the app uses them. lumen doctor warns about',
  'a density, preset or palette set only at run time.'
]

export const createLumenSetup = (framework: 'astro' | 'elements' | 'react', tailwind = false): string => {
  const adapter = `@santi020k/lumen-${framework}`
  const foundation = `@import "${adapter}/styles/foundation.css";`

  const styles = tailwind
    ? [
        `@import "${adapter}/layers.css";`,
        '@import "tailwindcss";',
        foundation,
        `@import "${adapter}/tailwind.css";`
      ].join('\n')
    : foundation

  if (framework === 'astro') {
    const tailwindGuidance = tailwind ? `/* Global stylesheet, before importing the layout: */\n${styles}\n\n` : ''

    return `${tailwindGuidance}---
// Lumen components import their foundation and component CSS automatically.
// Static components need no runtime. Mount once for interactive components.
import UIPrimitives from '@santi020k/lumen-astro/runtime'
---

<UIPrimitives />
<slot />

<!-- For manually authored Lumen markup outside components, explicitly import foundation and its component CSS. -->
<!--
${appearanceDefaultsNote.join('\n')}
-->`
  }

  return `${styles}

/* Lumen styles components, not the document: paint the page once. */
body {
  margin: 0;
  background: hsl(var(--canvas));
  color: hsl(var(--ink));
  font-family: var(--ui-font);
}

/* Lumen: component wrappers installed by lumen add include their component CSS.
   Elements wrappers register only their selected constructor.
   If importing primitives directly, also import each required styles/components/<name>.css.
   Full styles.css remains an explicit convenience alternative.

   ${appearanceDefaultsNote.join('\n   ')} */`
}
