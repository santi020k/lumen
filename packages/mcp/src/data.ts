import * as fs from 'node:fs'
import { fileURLToPath } from 'node:url'

export interface LumenCatalogManifest {
  components: Record<string, string>
  nativeComponents?: Record<string, string> | undefined
  recipes: Record<string, string>
}

export interface LumenComponentSnapshot {
  apiReference: {
    frameworks?: LumenFramework[]
    attribute: string
    defaultValue: string
    description: string
    values: string
  }[]
  astroSource: string
  category: string
  collections: string[]
  contract: null | Record<string, unknown>
  dependencies: string[]
  description: string
  /** The lumen-dioxus contract, separate from the web `frameworkDetails`. */
  dioxus?: LumenDioxusSnapshot
  files: unknown[]
  frameworkDetails: Record<LumenFramework, LumenFrameworkSnapshot>
  frameworks: {
    astro: boolean
    elements: boolean
    react: boolean
  }
  guidance: null | {
    distinction?: string
    when: string
  }
  kebab: string
  keyboardInteractions: {
    action: string
    key: string
  }[]
  keywords: string[]
  name: string
  props: {
    name: string
    optional: boolean
    type: string
  }[]
  propsExtends: null | string
  recipes: {
    name: string
    type: string
  }[]
  runtimeEvents: {
    detail: string
    name: string
    target: string
    when: string
  }[]
}

export interface LumenMigrationContract {
  changes: {
    currentContract: string
    docs: string[]
    id: string
    kind?: 'adoption' | 'breaking'
    migration: string
    packages: string[]
    replacement: string
  }[]
  publication?: string
  removedExports: string[]
  status: string
  targetVersion: string
}

export interface LumenData {
  catalogManifest: LumenCatalogManifest
  components: LumenComponentSnapshot[]
  /** Crate-level facts for lumen-dioxus; component contracts live on each component. */
  dioxus?: LumenDioxusCrate
  docs: {
    aiUsage: string
    readme: string
  }
  icons: LumenIconSnapshot
  meta: {
    catalogHash: string
    componentCount: number
    nativeComponentCount: number
    packages: string[]
    packageVersions: Record<string, string>
    registryName: string
    registryVersion: number
    schemaVersion: number
    serverVersion: string
  }
  migrationV6: LumenMigrationContract
  migrationV7: LumenMigrationContract
  nativeComponents: LumenNativeComponentSnapshot[]
  nativeSources: Record<LumenNativePlatform, Record<string, string>>
  recipes: LumenRecipeSnapshot[]
  releaseManifest: LumenReleaseManifest
  removalsV6: LumenRemovalsSnapshot
  rules: string
  setup: LumenSetupSnapshot
  tokens: {
    presets: {
      attribute: string
      names: string[]
      schemeAttribute: string
      materialPolicy: string
    }
    chart: Record<string, string>
    colors: Record<string, string>
    glass: Record<string, string>
    semantic: string[]
    spacing: Record<string, number>
    spacingRoles: Record<string, string>
    themeAttribute: string
    themes: LumenThemeSnapshot[]
    typeScale: Record<string, LumenTypeRoleSnapshot>
  }
}

/** One type role: size and line height in px at the default 16px root, as --ui-text-<role> sets them. */
export interface LumenTypeRoleSnapshot {
  fontSize: number
  fontWeight: number
  heading: boolean
  lineHeight: number
  maxFontSize?: number
  use: string
}

interface ReleasedCrate {
  crate: string
  version: string
}

interface LumenReleaseManifest {
  migration: {
    codemod: null | string
    css: Record<string, string>
    removedExports: string[]
    runtime: Record<string, string>
  }
  release: {
    compose: { artifacts: string[]; version: string }
    dioxus: ReleasedCrate
    gpui: ReleasedCrate
    gpuiCe: ReleasedCrate
    gpuiFonts: ReleasedCrate
    gpuiTheme: ReleasedCrate
    npm: {
      packages: Record<
        string,
        {
          peerDependencies: Record<string, string>
          version: string
        }
      >
    }
    swift: { package: string; revision: null | string; tag: string }
    version: string
  }
  schemaVersion: number
}

interface LumenNativeApiRow {
  defaultValue: string
  description: string
  name: string
  values: string
}

export interface LumenNativeComponentSnapshot {
  accessibility: string
  category: string
  contract: string
  guidance: string
  id: string
  implementations: Partial<Record<LumenNativePlatform, LumenNativeImplementationSnapshot>>
  name: string
  summary: string
  supportedPlatforms?: string[]
  tier: string
}

/** A named native usage example; the first one is also the implementation's `example`. */
interface LumenNativeExampleSnapshot {
  code: string
  description?: string
  id: string
  label: string
}

export interface LumenNativeImplementationSnapshot {
  api: LumenNativeApiRow[]
  example: string
  examples: LumenNativeExampleSnapshot[]
  exportName: string
  importStatement: string
  install: string
  language: 'arkts' | 'kotlin' | 'swift' | 'tsx'
  maturity: 'Experimental' | 'Pilot' | 'Supported'
  packageName: string
  setup: string
  sourceFile: string
  symbol: string
}

/** Native platform keys in reporting order. `harmonyos` is the ArkUI pilot on ohpm. */
export const lumenNativePlatforms = ['react-native', 'swiftui', 'compose', 'harmonyos'] as const

export type LumenNativePlatform = (typeof lumenNativePlatforms)[number]

export type LumenFramework = 'astro' | 'elements' | 'react'

/** Component targets: the web frameworks plus the lumen-dioxus Rust crate. Recipes and validation stay web-only. */
export type LumenComponentFramework = LumenFramework | 'dioxus'

export const lumenComponentFrameworks = [
  'astro',
  'react',
  'elements',
  'dioxus'
] as const satisfies readonly LumenComponentFramework[]

/** Whether a component ships for a web framework or, for `dioxus`, in the lumen-dioxus crate. */
export const hasComponentFramework = (
  component: LumenComponentSnapshot,
  framework: LumenComponentFramework
): boolean => (framework === 'dioxus' ? component.dioxus?.available === true : component.frameworks[framework])

/** One row of a component's props table in packages/dioxus/docs/components. */
export interface LumenDioxusProp {
  default: string
  description: string
  name: string
  type: string
}

/** A component's lumen-dioxus contract, read from its section in packages/dioxus/docs/components. */
export interface LumenDioxusSnapshot {
  available: boolean
  crate: 'lumen-dioxus'
  /** The section's first paragraph. */
  description: string
  /** The section on GitHub, as the crate README links it. */
  docsUrl: string
  /** The section's first Rust example, wrapped as a complete component. */
  example: string
  /** The reference file name, such as `foundation`; its shared notes are in `LumenDioxusCrate.groups`. */
  group: string
  importStatement: string
  install: string
  language: 'rust'
  /** Other paragraphs, list items, tables, and examples of the section, in order. */
  notes: string[]
  props: LumenDioxusProp[]
  rendererNotes: string[]
  setup: string
  /** The crate file that declares the `#[component]` function. */
  sourceFile?: string
  sourceUrl?: string
}

/** A reference file in packages/dioxus/docs/components and the notes that apply to every component in it. */
export interface LumenDioxusGroup {
  docsUrl: string
  name: string
  notes: string[]
  title: string
}

interface LumenDioxusCrate {
  crate: 'lumen-dioxus'
  docsUrl: string
  features: {
    default: boolean
    description: string
    name: string
  }[]
  groups: LumenDioxusGroup[]
  version: string
}

export interface LumenPropSnapshot {
  name: string
  optional: boolean
  type: string
}

/** A React compound part, such as DropdownMenuItem for DropdownMenu, with its own props. */
export interface LumenComponentPartSnapshot {
  name: string
  props: LumenPropSnapshot[]
  propsExtends: null | string
}

export interface LumenFrameworkSnapshot {
  attributes?: string[]
  available: boolean
  behavior?: {
    controller?: {
      defaultValue: string
      description: string
      name: string
      type: string
    }[]
    description?: string
    hook?: string
    mode: 'adapter' | 'built-in' | 'hook' | 'registration' | 'runtime'
    options?: {
      defaultValue: string
      description: string
      name: string
      type: string
    }[]
    runtimeBypass?: string
    setup: string
  }
  example: string
  importStatement: string
  language: 'astro' | 'html' | 'tsx'
  packageName: string
  parts?: LumenComponentPartSnapshot[]
  props: LumenPropSnapshot[]
  propsExtends: null | string
  registration?: string
  source: string
  styleImport: string
  tagName?: string
  /**
   * React only: compact declarations of the Lumen types its props, parts and hook rows name, such as
   * `DialogOptions`, keyed by the name they are referenced by.
   */
  types?: Record<string, string>
}

export interface LumenRecipeSnapshot {
  dependencies?: string[]
  setup?: Partial<
    Record<'astro' | 'react' | 'elements', { dependencies?: string[]; runtime?: string; instructions: string[] }>
  >

  categories: string[]
  components?: string[]
  description: string
  examples: Partial<Record<LumenFramework, string>>
  files?: unknown[]
  frameworks?: LumenFramework[]
  install: Record<LumenFramework, string>
  name: string
  type: string
}

// --- Icon catalog and Lumen 6 removals (lumen_search_icons, lumen_validate) ---------------------

/** Icon packs in the canonical catalog: Lucide interface icons and Font Awesome Free brands. */
export const lumenIconPacks = ['lucide', 'brand'] as const

export type LumenIconPack = (typeof lumenIconPacks)[number]

interface LumenIconSnapshot {
  /** Canonical names per pack; brand names omit the `brand:` prefix. */
  names: Record<LumenIconPack, string[]>
  packs: {
    count: number
    id: LumenIconPack
    prefix?: string
    source: string
    version: string
  }[]
  /** Names Lumen 6 no longer resolves, mapped to their canonical replacement. */
  removedAliases: {
    /** Native adapters; prefixed entries such as `brand:x` also apply on the web. */
    native: Record<string, string>
    /** Unprefixed web names (Lucide aliases). */
    web: Record<string, string>
  }
  /** Kebab-case Lucide export names that lumen-core still resolves on the web, mapped to the canonical name. */
  webAliases: Record<string, string>
}

export interface LumenRemovedExportSnapshot {
  /** Lumen 6 contract change that covers the removal. */
  change?: string
  /** Contract migration text when there is no drop-in replacement. */
  guidance?: string
  importName?: string
  module: string
  name: string
  note?: string
  /** Expression or type that replaces each use. */
  replacement?: string
  replacementModule?: string
  typeOnly?: boolean
}

interface LumenRemovalsSnapshot {
  exports: LumenRemovedExportSnapshot[]
  /** Static Lucide icon exports renamed in Lumen 6, per module. */
  iconExports: {
    modules: string[]
    renames: Record<string, string>
  }
}

// --- Themes (lumen_get_tokens) and setup (lumen_get_setup) -------------------------------

type LumenThemeScheme = 'dark' | 'light'

/** Native and Rust adapters with a theme API. */
export const lumenThemeNativePlatforms = [
  'react-native',
  'swiftui',
  'compose',
  'dioxus',
  'gpui',
  'harmonyos',
  'widgetkit',
  'wearos'
] as const

type LumenThemeNativePlatform = (typeof lumenThemeNativePlatforms)[number]

export interface LumenThemeNativeSnapshot {
  api: string
  importStatement: string
  notes: string[]
  platform: LumenThemeNativePlatform
  usage: string
}

/** A Lumen 6 appearance: a core preset or an optional stylesheet theme. */
export interface LumenThemeSnapshot {
  /** HSL channels, as in `tokens.colors`, for the brand, canvas and ink roles. */
  colors: Record<LumenThemeScheme, { brand: string; canvas: string; ink: string }>
  description: string
  fonts: {
    /**
     * Families the theme self-hosts with `@font-face`: its own stylesheet's faces, or the
     * foundation's when the theme keeps the foundation font stack.
     */
    family: null | string
    selfHosted: boolean
    /** The first `--ui-font` stack the stylesheet declares, if any. */
    stack: null | string
  }
  id: string
  /** Web adapter imports, verified against each package's exports. */
  imports: { packageName: string; statement: string }[]
  kind: 'core-preset' | 'stylesheet-theme'
  label: string
  native: LumenThemeNativeSnapshot[]
  /** The `data-lumen-preset` value, when the theme is applied through that attribute. */
  presetAttribute: null | string
  /** Package-relative stylesheet path, such as `styles/themes/paper.css`. */
  stylesheet: null | string
  /** The root `data-theme` values, when the theme is applied through that attribute. */
  themeAttribute: null | Record<LumenThemeScheme, string>
}

export const lumenSetupTargets = [
  'astro',
  'react',
  'elements',
  'dioxus',
  'gpui',
  'react-native',
  'swiftui',
  'compose',
  'harmonyos',
  'widgetkit',
  'wearos'
] as const

export type LumenSetupTarget = (typeof lumenSetupTargets)[number]

/** Setup targets can select a focused package while component tools keep their adapter keys. */
export const lumenNativeSetupPlatforms = {
  compose: 'compose',
  harmonyos: 'harmonyos',
  'react-native': 'react-native',
  swiftui: 'swiftui',
  widgetkit: 'swiftui',
  wearos: 'compose'
} as const satisfies Partial<Record<LumenSetupTarget, LumenNativePlatform>>

export type LumenSetupEcosystem = 'cargo' | 'gradle' | 'npm' | 'ohpm' | 'swiftpm'

export interface LumenSetupCode {
  code: string
  language: string
}

export interface LumenSetupTargetSnapshot {
  docs: string
  ecosystem: LumenSetupEcosystem
  installCommands: string[]
  installNotes: string[]
  installSnippets: LumenSetupCode[]
  label: string
  packages: { name: string; version: string }[]
  /** npm peer dependencies; `install` marks peers the adapter README installs with the package. */
  peers: { install: boolean; name: string; optional: boolean; range: string }[]
  requirements: string[]
  runtime: { code: LumenSetupCode | null; summary: string }
  styles: {
    componentPrefix: null | string
    foundation: null | string
    full: null | string
    mode: 'automatic' | 'embedded' | 'none' | 'selective'
    notes: string[]
  }
}

interface LumenSetupSnapshot {
  cli: {
    createFrameworks: string[]
    createThemes: string[]
    initFrameworks: string[]
    packageName: string
    typescriptPeer?: string
    version: string
  }
  /** Package-relative component stylesheet, such as `styles/components/button.css`, by component name. */
  componentStylesheets: Record<string, string>
  /** GPUI component requests use the desktop crate. Older snapshots provide theme setup only. */
  gpuiDesktop?: LumenSetupTargetSnapshot & { controls: { name: string; usage: string }[] }
  targets: Record<LumenSetupTarget, LumenSetupTargetSnapshot>
}

let cached: LumenData | undefined

/** Supply the generated snapshot in runtimes that cannot read package files, such as Workers. */
export const setLumenData = (data: LumenData): void => {
  cached = data
}

export const loadLumenData = (): LumenData => {
  if (cached) return cached

  const dataUrl = new URL('../data/lumen-data.json', import.meta.url)
  const readFsFile = Reflect.get(fs, 'readFileSync')
  const raw = readFsFile(fileURLToPath(dataUrl), 'utf8')

  cached = JSON.parse(raw) as LumenData

  return cached
}
