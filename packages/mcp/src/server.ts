import { McpServer, ResourceTemplate } from '@modelcontextprotocol/server'
import * as z from 'zod'

import { checkCompatibility } from './compatibility.js'
import {
  compatibilityOutputSchema,
  componentOutputSchema,
  componentsOutputSchema,
  nativeComponentOutputSchema,
  nativeComponentsOutputSchema,
  recipeOutputSchema
} from './contracts.js'
import {
  hasComponentFramework,
  type LumenComponentFramework,
  type LumenFramework,
  type LumenNativePlatform,
  type LumenSetupTarget,
  loadLumenData,
  lumenComponentFrameworks,
  lumenIconPacks,
  lumenNativePlatforms,
  lumenSetupTargets,
  lumenThemeNativePlatforms
} from './data.js'
import { iconSearchOutputSchema, lumenIconFrameworks, maxIconQueryLength, searchIcons } from './icons.js'
import { getMigration, lumenMigrationTargets } from './migration.js'
import { normalize } from './normalize.js'
import {
  getProject,
  LumenProjectError,
  lumenProjectOutputSchema,
  lumenProjectScanLimits,
  maxProjectPathLength,
  projectContextLines,
  readLumenProjectUsage,
  scanLumenProject
} from './project.js'
import { registerLumenPrompts } from './prompts.js'
import { type LumenServerScope, scopeFrameworks, scopeInstructions, scopePlatforms } from './scope.js'
import {
  getSetup,
  lumenPackageManagers,
  lumenSetupOutputSchema,
  maxSetupComponents,
  maxSetupNameLength
} from './setup.js'
import { lumenTaskIds, maxTaskNameLength } from './tasks.js'
import {
  componentListDetails,
  diagnose,
  diffCatalog,
  getCatalogManifest,
  getComponent,
  getComponents,
  getMeta,
  getNativeComponent,
  getNativeComponents,
  getRecipe,
  getRules,
  getTokens,
  type LumenToolResult,
  listComponents,
  listNativeComponents,
  maxBatchComponents,
  maxRequestedComponents,
  resolveNativeComponent,
  type SearchResult,
  search
} from './tools.js'
import { maxValidationCodeLength, validateCode, validationRuleIds } from './validate.js'

const readOnlyAnnotations = {
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
  readOnlyHint: true
} as const

const hasCanonicalRecordKey = (key: string): boolean => key === key.trim()

/** Longest query lumen_search, lumen_list_components and lumen_list_native_components accept. */
const maxSearchQueryLength = 500

/** Longest component, native component or recipe name a tool accepts; catalog names are far shorter. */
const maxCatalogNameLength = 80

// A category holds names at names detail and entries at descriptions detail.
const listComponentsOutputSchema = z.strictObject({
  categories: z.array(
    z.strictObject({
      category: z.string().trim(),
      components: z
        .array(
          z.strictObject({
            description: z.string().trim(),
            /** Present only when the component is missing from some web framework or Dioxus. */
            frameworks: z.array(z.enum(lumenComponentFrameworks)).optional(),
            name: z.string().trim()
          })
        )
        .optional(),
      names: z.array(z.string().trim()).optional()
    })
  ),
  count: z.int().min(0),
  detail: z.enum(componentListDetails)
})

const nativePlatformSchema = z.enum(lumenNativePlatforms)

// Like lumen_list_components: a category holds names at names detail and entries at descriptions detail.
const listNativeComponentsOutputSchema = z.strictObject({
  categories: z.array(
    z.strictObject({
      category: z.string().trim(),
      components: z
        .array(
          z.strictObject({
            accessibility: z.string().trim(),
            id: z.string().trim(),
            name: z.string().trim(),
            /** Present only without a platform filter, and only when the component is missing from some platform. */
            platforms: z.array(nativePlatformSchema).optional(),
            summary: z.string().trim(),
            supportedPlatforms: z.array(z.string().trim()).optional(),
            tier: z.string().trim()
          })
        )
        .optional(),
      names: z.array(z.string().trim()).optional()
    })
  ),
  count: z.int().min(0),
  detail: z.enum(componentListDetails)
})

const searchResultSchema = z.strictObject({
  category: z.string().trim().optional(),
  description: z.string().trim(),
  frameworks: z.array(z.enum(lumenComponentFrameworks)).optional(),
  kind: z.enum(['component', 'native-component', 'recipe', 'rule', 'token']),
  matchedTerms: z.array(z.string().trim()),
  name: z.string().trim(),
  platforms: z.array(nativePlatformSchema).optional(),
  score: z.number()
})

const searchOutputSchema = z.strictObject({
  query: z.string().trim(),
  results: z.array(searchResultSchema),
  total: z.int().min(0)
})

// Lumen 6 core presets and optional stylesheet themes: lumen_get_tokens returns one in full when given its id.
const themeColorsSchema = z.strictObject({
  brand: z.string().trim(),
  canvas: z.string().trim(),
  ink: z.string().trim()
})

const themeSchema = z.strictObject({
  colors: z.strictObject({ dark: themeColorsSchema, light: themeColorsSchema }),
  description: z.string().trim(),
  fonts: z.strictObject({
    family: z.string().trim().nullable(),
    selfHosted: z.boolean(),
    stack: z.string().trim().nullable()
  }),
  id: z.string().trim(),
  imports: z.array(z.strictObject({ packageName: z.string().trim(), statement: z.string().trim() })),
  kind: z.enum(['core-preset', 'stylesheet-theme']),
  label: z.string().trim(),
  native: z.array(
    z.strictObject({
      api: z.string().trim(),
      importStatement: z.string().trim(),
      notes: z.array(z.string().trim()),
      platform: z.enum(lumenThemeNativePlatforms),
      usage: z.string().trim()
    })
  ),
  presetAttribute: z.string().trim().nullable(),
  stylesheet: z.string().trim().nullable(),
  themeAttribute: z.strictObject({ dark: z.string().trim(), light: z.string().trim() }).nullable()
})

const themeSummarySchema = themeSchema.pick({
  description: true,
  id: true,
  kind: true,
  label: true,
  presetAttribute: true,
  stylesheet: true,
  themeAttribute: true
})

const recordKeySchema = z.string().refine(hasCanonicalRecordKey, 'Record keys must not contain surrounding whitespace')

const compactTokensSchema = z.strictObject({
  presets: z.strictObject({
    attribute: z.string().trim(),
    names: z.array(z.enum(['default', 'glass'])),
    schemeAttribute: z.string().trim(),
    materialPolicy: z.literal('explicit-surfaces')
  }),
  chart: z.record(recordKeySchema, z.string().trim()),
  colors: z.record(recordKeySchema, z.string().trim()),
  glass: z.record(recordKeySchema, z.string().trim()),
  semantic: z.array(z.string().trim()),
  spacing: z.record(recordKeySchema, z.number().nonnegative()),
  spacingRoles: z.record(recordKeySchema, z.string().trim()),
  themeAttribute: z.string().trim(),
  themes: z.array(themeSummarySchema),
  typeScale: z.record(
    recordKeySchema,
    z.strictObject({
      fontSize: z.number().positive(),
      fontWeight: z.number().int().positive(),
      heading: z.boolean(),
      lineHeight: z.number().positive(),
      maxFontSize: z.number().positive().optional(),
      use: z.string().trim()
    })
  )
})

// Without a theme: tokens with compact theme summaries. With a theme: that theme in full, or an error.
const tokensOutputSchema = z.union([
  z.strictObject({ tokens: compactTokensSchema }),
  z.strictObject({ found: z.literal(true), theme: themeSchema }),
  z.strictObject({ found: z.literal(false), message: z.string().trim(), themes: z.array(z.string().trim()) })
])

const rulesOutputSchema = z.strictObject({
  rules: z.string().trim()
})

const metaOutputSchema = z.strictObject({
  meta: z.strictObject({
    catalogHash: z
      .string()
      .trim()
      .regex(/^[a-f0-9]{64}$/),
    componentCount: z.int().min(0),
    nativeComponentCount: z.int().min(0),
    packages: z.array(z.string().trim()),
    packageVersions: z.record(
      z.string().refine(hasCanonicalRecordKey, 'Record keys must not contain surrounding whitespace'),
      z.string().trim()
    ),
    registryName: z.string().trim(),
    registryVersion: z.int().min(1),
    schemaVersion: z.int().min(1),
    serverVersion: z.string().trim()
  })
})

/**
 * Most entries one manifest section may list; the catalog has a few hundred per section. The manifest
 * lumen_get_catalog_manifest returns uses the same schema, so it always passes as a lumen_diff_catalog baseline.
 */
const maxManifestEntries = 2_000

const catalogManifestSection = () =>
  z
    .record(
      z
        .string()
        .refine(hasCanonicalRecordKey, 'Record keys must not contain surrounding whitespace')
        .max(maxCatalogNameLength),
      z
        .string()
        .trim()
        .regex(/^[a-f0-9]{64}$/)
    )
    .refine(
      section => Object.keys(section).length <= maxManifestEntries,
      `A manifest section lists at most ${maxManifestEntries} entries`
    )

const catalogManifestSchema = z.strictObject({
  components: catalogManifestSection(),
  nativeComponents: catalogManifestSection().optional(),
  recipes: catalogManifestSection()
})

/** Most packages one lumen_check_compatibility call compares; Lumen publishes a few dozen. */
const maxCompatibilityPackages = 100

const catalogChangesSchema = z.strictObject({
  added: z.array(z.string().trim()),
  changed: z.array(z.string().trim()),
  removed: z.array(z.string().trim()),
  unchanged: z.array(z.string().trim())
})

const catalogManifestOutputSchema = z.strictObject({
  catalogHash: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{64}$/),
  manifest: catalogManifestSchema,
  schemaVersion: z.int().min(1)
})

const catalogDiffOutputSchema = z.strictObject({
  components: catalogChangesSchema,
  currentCatalogHash: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{64}$/),
  nativeComponents: catalogChangesSchema,
  recipes: catalogChangesSchema,
  unchanged: z.boolean()
})

const diagnosticsOutputSchema = z.strictObject({
  checks: z.array(
    z.strictObject({
      message: z.string().trim(),
      name: z.string().trim(),
      status: z.enum(['fail', 'pass'])
    })
  ),
  frameworkCoverage: z.strictObject({
    astro: z.int().min(0),
    elements: z.int().min(0),
    react: z.int().min(0),
    dioxus: z.int().min(0)
  }),
  nativeCoverage: z.strictObject({
    compose: z.int().min(0),
    harmonyos: z.int().min(0),
    'react-native': z.int().min(0),
    swiftui: z.int().min(0)
  }),
  status: z.enum(['healthy', 'issues'])
})

const validationOutputSchema = z.strictObject({
  catalogVersion: z.string().trim(),
  componentsChecked: z.array(z.string().trim()),
  framework: z.enum(['astro', 'elements', 'react']),
  issues: z.array(
    z.strictObject({
      column: z.int().min(1),
      component: z.string().trim().optional(),
      line: z.int().min(1),
      message: z.string().trim(),
      ruleId: z.enum(validationRuleIds),
      severity: z.enum(['error', 'info', 'warning']),
      suggestion: z.string().trim()
    })
  ),
  summary: z.strictObject({
    errors: z.int().min(0),
    infos: z.int().min(0),
    warnings: z.int().min(0)
  }),
  project: z
    .strictObject({
      components: z.int().min(0),
      excludedFiles: z.array(z.string()),
      root: z.string(),
      truncated: z.boolean()
    })
    .optional(),
  truncated: z.boolean(),
  valid: z.boolean()
})

const structuredData = (data: unknown): Record<string, unknown> =>
  typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : { value: data }

const toMcpResult = (result: LumenToolResult) => ({
  content: [{ text: result.text, type: 'text' as const }],
  isError: result.isError ?? false,
  structuredContent: structuredData(result.data)
})

// Without structured output the model reads only the text, which is written for it.
const toTextResult = (result: LumenToolResult) => ({
  content: [{ text: result.text, type: 'text' as const }],
  isError: result.isError ?? false
})

/** lumen_validate with projectPath: compare the snippet with the components the local app already uses. */
const validateInProject = async (
  args: { code: string; framework: LumenFramework; projectPath?: string | undefined },
  cwd: string
): Promise<LumenToolResult> => {
  const { code, framework, projectPath } = args

  if (projectPath === undefined) return validateCode({ code, framework })

  try {
    return validateCode({ code, framework, project: await readLumenProjectUsage(projectPath, { code, cwd }) })
  } catch (error) {
    const reason =
      error instanceof LumenProjectError
        ? error.message
        : `Can't scan the project at ${projectPath}: ${error instanceof Error ? error.message : String(error)}`
    const message = `${reason} Pass the app's directory as projectPath, or leave it out to validate the snippet alone.`

    return { data: { found: false, message }, isError: true, text: message }
  }
}

const jsonResource = (uri: URL, data: unknown, mimeType = 'application/json') => ({
  contents: [
    {
      mimeType,
      text: JSON.stringify(data, null, 2),
      uri: uri.href
    }
  ]
})

const decodeResourceVariable = (value: string | string[] | undefined): string => {
  const raw = Array.isArray(value) ? (value[0] ?? '') : (value ?? '')

  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

const resolveNativeResourcePlatform = (
  name: string,
  component: ReturnType<typeof resolveNativeComponent>
): LumenNativePlatform => {
  if (!component) return 'react-native'

  const target = normalize(name)

  for (const key of Object.keys(component.implementations)) {
    const platform = lumenNativePlatforms.find(candidate => candidate === key)
    const implementation = platform ? component.implementations[platform] : undefined

    if (
      platform &&
      implementation &&
      (normalize(implementation.symbol) === target || normalize(implementation.exportName) === target)
    ) {
      return platform
    }
  }

  for (const key of Object.keys(component.implementations)) {
    const platform = lumenNativePlatforms.find(candidate => candidate === key)

    if (platform) return platform
  }

  return 'react-native'
}

export interface LumenServerOptions {
  /**
   * Local stdio servers only: lets lumen_get_project and lumen_validate's projectPath read an app
   * directory with a package.json, resolving relative paths from this working directory. Hosted servers
   * leave it out, so they never read their own filesystem.
   */
  project?: { cwd: string } | undefined
  /** Register only the tools these kinds of project use and default to their framework; omit for every tool. */
  scope?: LumenServerScope | undefined
  /**
   * Also return each result as `structuredContent` and declare each tool's output schema. Off by
   * default: clients such as Claude Code give the model the structured JSON instead of the text, and
   * the JSON is larger and harder for a model to read. Turn it on for programmatic clients.
   */
  structured?: boolean | undefined
}

const isWebFramework = (framework: LumenComponentFramework): framework is LumenFramework => framework !== 'dioxus'

const isIconFramework = (target: LumenSetupTarget): target is (typeof lumenIconFrameworks)[number] =>
  lumenIconFrameworks.some(framework => framework === target)

/** The one value of a list, or undefined when it has none or several. */
const single = <T>(values: readonly T[]): T | undefined => (values.length === 1 ? values[0] : undefined)

/** "A", "A or B", or "A, B, or C". */
const anyOf = (values: readonly string[]): string =>
  values.length > 2 ? `${values.slice(0, -1).join(', ')}, or ${values.at(-1) ?? ''}` : values.join(' or ')

// ArkUI stays labeled as a pilot wherever a tool names it.
const nativePlatformNames: Record<LumenNativePlatform, string> = {
  compose: 'Compose',
  harmonyos: 'ArkUI (pilot; the harmonyos platform covers part of the catalog)',
  'react-native': 'React Native',
  swiftui: 'SwiftUI'
}

const webFrameworkNames: Record<LumenFramework, string> = {
  astro: 'Astro',
  elements: 'Web Components',
  react: 'React'
}

export const createLumenServer = (options: LumenServerOptions = {}): McpServer => {
  const data = loadLumenData()
  const { scope } = options
  const frameworks: LumenComponentFramework[] = scope ? scopeFrameworks(scope) : [...lumenComponentFrameworks]
  const webFrameworks = frameworks.filter(isWebFramework)
  const platforms: LumenNativePlatform[] = scope ? scopePlatforms(scope) : [...lumenNativePlatforms]
  // Argument enums list only the scope's targets; an unscoped server lists them all.
  const targets: LumenSetupTarget[] = scope ? scope.targets : [...lumenSetupTargets]
  const iconTargets = scope ? targets.filter(isIconFramework) : [...lumenIconFrameworks]
  const recipeFrameworks: LumenComponentFramework[] = scope ? webFrameworks : frameworks
  const hasDioxus = frameworks.includes('dioxus')
  const hasArkUI = platforms.includes('harmonyos')
  const hasWeb = frameworks.length > 0
  const hasWebFramework = webFrameworks.length > 0
  const hasNative = platforms.length > 0
  // A scoped server answers in its project's terms: one framework or platform becomes the default argument.
  const scopedFramework = scope ? single(frameworks) : undefined
  const scopedPlatform = scope && frameworks.length === 0 ? single(platforms) : undefined
  // Native component tools take only a platform, so one scoped platform is their default even beside web targets.
  const nativeDefault = scope ? single(platforms) : undefined
  const scopedTarget = scope ? single(targets) : undefined
  const scopedIconTarget = scope ? single(iconTargets) : undefined
  const componentDefault: LumenComponentFramework = scopedFramework ?? frameworks[0] ?? 'astro'
  const webDefault: LumenFramework = webFrameworks[0] ?? 'astro'
  const scopedWebFramework = scope ? single(webFrameworks) : undefined
  const defaultNote = (value: string | undefined) => (value ? ` Defaults to ${value} in this project.` : '')
  const frameworkContractNote = `Framework contract to return${hasDioxus ? '; dioxus is the lumen-dioxus Rust crate' : ''}.`
  // Project tools read the local disk, so only a stdio server that passes `project` gets them.
  const localProject = webFrameworks.length > 0 ? options.project : undefined
  const structured = options.structured ?? false
  const respond = structured ? toMcpResult : toTextResult

  /**
   * A local server leads setup and contract results with the existing app's appearance and variants,
   * so a session adding a page or a sibling app sees them without asking for lumen_get_project.
   */
  const withProjectContext = async <Data>(result: LumenToolResult<Data>): Promise<LumenToolResult<Data>> => {
    if (!localProject) return result

    try {
      const lines = projectContextLines(await scanLumenProject(undefined, { cwd: localProject.cwd }))

      return lines.length > 0 ? { ...result, text: `${lines.join('\n')}\n\n${result.text}` } : result
    } catch {
      return result
    }
  }
  // An output schema obliges the server to send structured content, so it is declared only with it.
  const outputSchemaFor = <Schema>(schema: Schema): { outputSchema?: Schema } =>
    structured ? { outputSchema: schema } : {}

  const server = new McpServer(
    { name: '@santi020k/lumen-mcp', version: data.meta.serverVersion },
    {
      instructions:
        'Compare resolved installed versions with lumen_check_compatibility; on a mismatch use the installed public types or a matching catalog. ' +
        'lumen://meta gives the snapshot versions and lumen://diagnostics checks a new connection. ' +
        'Read lumen://rules only when no Lumen skill is loaded or you need the full docs index. ' +
        (hasWebFramework
          ? 'For Astro, React or Elements, batch known names in one lumen_get_components call with includeSetup: true and the target framework. ' +
            `For a whole screen such as ${lumenTaskIds[0] ?? 'a dashboard'}, also pass task. ` +
            'Write the screen, then fix lumen_validate findings. It translates names such as DialogContent and TableRow. '
          : '') +
        (hasNative ? 'Use lumen_get_native_components for native contracts. ' : '') +
        (hasWeb ? 'Use lumen_get_component for unresolved details. ' : '') +
        'Use lumen_get_setup for themes or package manager commands and lumen_get_tokens for custom styling.' +
        (iconTargets.length > 0 ? ' Use lumen_search_icons with framework for missing icons.' : '') +
        (localProject
          ? ' Reuse the project defaults shown in the batch. For more context, read the existing app with lumen_get_project. ' +
            'Pass projectPath to lumen_validate to check variants.'
          : '') +
        (scope ? ` ${scopeInstructions(scope)}` : '')
    }
  )

  // Catalog caching and integrity tools serve clients that track releases, not a project build.
  const hasCatalogTools = !scope
  const hasMigration = !scope || scope.migration

  const nativePlatformArgument = nativeDefault
    ? z.enum(platforms).default(nativeDefault).meta({ description: 'Native implementation contract to return.' })
    : z.enum(platforms).meta({ description: 'Native implementation contract to return.' })

  // A scoped search finds only the kinds its targets have; with a default platform it finds native contracts alone.
  const searchKinds: SearchResult['kind'][] = scopedPlatform
    ? []
    : [
        ...(hasWeb ? ['component' as const] : []),
        ...(hasNative ? ['native-component' as const] : []),
        ...(hasWebFramework ? ['recipe' as const] : []),
        'rule',
        'token'
      ]

  // A scope without web frameworks, native platforms or icon targets leaves out the filter it can't use.
  const unusedSearchFilters = {
    ...(hasWeb ? {} : { framework: true as const }),
    ...(searchKinds.length > 0 ? {} : { kind: true as const }),
    ...(hasNative ? {} : { platform: true as const })
  }
  const unusedIconFilters = { ...(iconTargets.length > 0 ? {} : { framework: true as const }) }

  const runSearch = (args: Parameters<typeof search>[0]) =>
    respond(
      search({ ...args, framework: args.framework ?? scopedFramework, platform: args.platform ?? scopedPlatform })
    )

  const runIconSearch = (args: Parameters<typeof searchIcons>[0]) =>
    respond(searchIcons({ ...args, framework: args.framework ?? scopedIconTarget }))

  const iconUsageNote = (): string => {
    if (!scope)
      return (
        'Pass framework to get one snippet per match for that target, such as a tree-shakable static import for React; ' +
        'without it each match lists usage for every web, Dioxus and native target, with WidgetKit marked unsupported. '
      )

    if (scopedIconTarget) return `Each match carries its ${scopedIconTarget} snippet. `

    return iconTargets.length > 0
      ? 'Pass framework for one snippet per match; without it each match lists usage for every target. '
      : ''
  }

  const validatedFrameworks = scope
    ? `${webFrameworks[0] === 'astro' ? 'an' : 'a'} ${anyOf(webFrameworks.map(framework => webFrameworkNames[framework]))}`
    : 'an Astro, React or Web Components'

  if (hasWeb)
    server.registerTool(
      'lumen_list_components',
      {
        annotations: { ...readOnlyAnnotations, title: 'List Lumen web and Dioxus components' },
        description:
          'List Lumen component names grouped by category. A query, a recipe or detail "descriptions" adds ' +
          'one-line descriptions, and then an entry lists frameworks only when the component is missing from ' +
          'some target. Filter by framework, recipe, or a natural-language query; read contracts with ' +
          `lumen_get_components.${hasDioxus ? ' framework dioxus lists components of the lumen-dioxus Rust crate.' : ''}`,
        inputSchema: z.strictObject({
          detail: z
            .enum(componentListDetails)
            .optional()
            .meta({
              description:
                'names lists names only, about 3 KB for one framework, and is the default without a query or ' +
                'recipe. descriptions adds one-line descriptions, about 25 KB for one framework.'
            }),
          framework: z
            .enum(frameworks)
            .optional()
            .meta({
              description: `Only list components available for this framework${hasDioxus ? ' or the dioxus crate' : ''}.${defaultNote(scopedFramework)}`
            }),
          query: z
            .string()
            .trim()
            .min(1)
            .max(maxSearchQueryLength)
            .optional()
            .meta({ description: 'Natural-language component or use-case query.' }),
          recipe: z
            .string()
            .trim()
            .min(1)
            .max(maxCatalogNameLength)
            .optional()
            .meta({ description: 'Only list components that belong to this recipe.' })
        }),
        ...outputSchemaFor(listComponentsOutputSchema)
      },
      args => respond(listComponents({ ...args, framework: args.framework ?? scopedFramework }))
    )

  if (hasWeb)
    server.registerTool(
      'lumen_get_component',
      {
        annotations: { ...readOnlyAnnotations, title: 'Read a Lumen web or Dioxus component' },
        description:
          'Get framework-specific Lumen component usage: description, imports, styles, typed props or ' +
          'attributes, examples, guidance, accessibility, events, and optional reference source.' +
          (hasDioxus
            ? ' framework dioxus returns the lumen-dioxus Rust contract: crate setup, props, a Rust example, ' +
              'renderer notes, and, at source detail, the declaring crate file.'
            : ''),
        inputSchema: z.strictObject({
          detail: z.enum(['summary', 'usage', 'source']).default('usage').meta({
            description: 'summary is compact; usage adds contracts and examples; source adds implementation.'
          }),
          framework: z.enum(frameworks).default(componentDefault).meta({ description: frameworkContractNote }),
          name: z
            .string()
            .trim()
            .min(1)
            .max(maxCatalogNameLength)
            .meta({
              description:
                'Component name, for example "Button" or "data-table". Common names from other libraries, such as ' +
                '"Modal", resolve to the Lumen component; an unknown name returns the closest components.'
            })
        }),
        ...outputSchemaFor(componentOutputSchema)
      },
      args => respond(getComponent(args))
    )

  if (hasWeb)
    server.registerTool(
      'lumen_get_components',
      {
        annotations: { ...readOnlyAnnotations, title: 'Read several Lumen component contracts' },
        description:
          'Read a screen’s props, parts, keyboard support, examples, icons and merged imports with ordered styles. ' +
          'Pass task for a known screen to add its components, composition steps, compositions to avoid, icons ' +
          `and starter recipes in the same call. Names past ${maxBatchComponents} or the size limit return in deferred. ` +
          'Request those when needed.',
        inputSchema: z.strictObject({
          detail: z
            .enum(['summary', 'usage'])
            .default('usage')
            .meta({ description: 'summary is compact; usage adds props, parts, examples and behavior.' }),
          framework: z.enum(frameworks).default(componentDefault).meta({ description: frameworkContractNote }),
          includeSetup: z.boolean().optional().meta({
            description:
              'For Astro, React or Elements, include versions, runtime and appearance in the same compact batch.'
          }),
          names: z
            .array(z.string().trim().min(1).max(maxCatalogNameLength))
            .min(1)
            .max(maxRequestedComponents)
            .optional()
            .meta({
              description:
                'Names like ["Dialog", "Select", "Toast"]. Includes parts, resolves aliases and suggests close matches. ' +
                'Required unless task is set.'
            }),
          task: z
            .string()
            .trim()
            .min(1)
            .max(maxTaskNameLength)
            .optional()
            .meta({
              description: `Task recipe for a whole screen: ${lumenTaskIds.join(', ')}. Its components follow any names.`
            })
        }),
        ...outputSchemaFor(componentsOutputSchema)
      },
      async args => {
        if (args.names === undefined && args.task === undefined) {
          const message = `Pass names, task, or both. Tasks: ${lumenTaskIds.join(', ')}.`

          return respond({ data: { found: false, message }, isError: true, text: message })
        }

        return respond(await withProjectContext(getComponents(args, undefined, { structured })))
      }
    )

  if (hasNative)
    server.registerTool(
      'lumen_list_native_components',
      {
        annotations: { ...readOnlyAnnotations, title: 'List Lumen native components' },
        description:
          'List native Lumen component names by category. A query or detail "descriptions" adds summaries, ' +
          'accessibility notes, tiers and supported operating systems' +
          (nativeDefault ? '' : '; without a platform, an entry lists platforms only when it lacks one') +
          '. Read contracts with lumen_get_native_components.',
        inputSchema: z.strictObject({
          detail: z.enum(componentListDetails).optional().meta({
            description: 'names, the default without a query, is about 2 KB per platform; descriptions about 40 KB.'
          }),
          ...(nativeDefault
            ? {}
            : {
                missingOn: z.enum(platforms).optional().meta({
                  description:
                    'Exclude components implemented on this platform. Combine with platform to compare two adapters.'
                })
              }),
          platform: z
            .enum(platforms)
            .optional()
            .meta({
              description: `Only list components available for this native platform.${hasArkUI ? ' harmonyos is the ArkUI pilot and covers part of the catalog.' : ''}${defaultNote(nativeDefault)}`
            }),
          query: z
            .string()
            .trim()
            .min(1)
            .max(maxSearchQueryLength)
            .optional()
            .meta({ description: 'Natural-language component or native use-case query.' })
        }),
        ...outputSchemaFor(listNativeComponentsOutputSchema)
      },
      args =>
        respond(
          listNativeComponents({
            ...args,
            platform: args.platform ?? nativeDefault,
            missingOn: platforms.find(platform => platform === args.missingOn)
          })
        )
    )

  if (hasNative)
    server.registerTool(
      'lumen_get_native_component',
      {
        annotations: { ...readOnlyAnnotations, title: 'Read a Lumen native component' },
        description: `Get install steps, imports, setup, API, accessible usage example, and optional reference source for ${anyOf(platforms.map(platform => nativePlatformNames[platform]))}.`,
        inputSchema: z.strictObject({
          detail: z.enum(['summary', 'usage', 'source']).default('usage'),
          name: z
            .string()
            .trim()
            .min(1)
            .max(maxCatalogNameLength)
            .meta({ description: 'Native component name, id, export, or symbol.' }),
          platform: nativePlatformArgument
        }),
        ...outputSchemaFor(nativeComponentOutputSchema)
      },
      args => respond(getNativeComponent(args))
    )

  if (hasNative)
    server.registerTool(
      'lumen_get_native_components',
      {
        annotations: { ...readOnlyAnnotations, title: 'Read several Lumen native contracts' },
        description:
          'Read several native contracts for one platform in one call: each with accessibility, API rows and ' +
          'examples, and each package install, setup, import and shared API row listed once. Names past the ' +
          'size limit come back in deferred. Prefer it to repeated lumen_get_native_component calls.',
        inputSchema: z.strictObject({
          detail: z
            .enum(['summary', 'usage'])
            .default('usage')
            .meta({ description: 'summary is compact; usage adds API rows and examples.' }),
          names: z.array(z.string().trim().min(1).max(maxCatalogNameLength)).min(1).max(maxBatchComponents).meta({
            description: 'Native component names or ids, for example ["Button", "settings-row"].'
          }),
          platform: nativePlatformArgument
        }),
        ...outputSchemaFor(nativeComponentsOutputSchema)
      },
      args => respond(getNativeComponents(args))
    )

  if (hasWebFramework)
    server.registerTool(
      'lumen_get_recipe',
      {
        annotations: { ...readOnlyAnnotations, title: 'Read a Lumen recipe' },
        description:
          'Get a Lumen recipe or component set with its purpose, categories, components, files, and ' +
          'framework-specific install command.',
        inputSchema: z.strictObject({
          framework: z
            .enum(recipeFrameworks)
            .default(webDefault)
            .meta({
              description: `Framework used for the install command.${scope ? '' : ' Recipes are web-only; dioxus returns an error.'}`
            }),
          name: z
            .string()
            .trim()
            .min(1)
            .max(maxCatalogNameLength)
            .meta({ description: 'Recipe name, for example "scheduler" or "advanced-fields".' })
        }),
        ...outputSchemaFor(recipeOutputSchema)
      },
      args => respond(getRecipe(args))
    )

  server.registerTool(
    'lumen_get_setup',
    {
      annotations: { ...readOnlyAnnotations, title: 'Get Lumen setup steps' },
      description:
        'Get install commands with exact package versions, optional lumen CLI commands, global style imports, ' +
        'the one-time runtime setup, theme application and a verification checklist for one web, Rust or native target. ' +
        'Optionally resolves components to their imports and CSS, a recipe to its lumen add command, and a theme id.' +
        (hasWebFramework ? ' For known web components use lumen_get_components with includeSetup: true.' : ''),
      inputSchema: z.strictObject({
        components: z
          .array(z.string().trim().min(1).max(maxSetupNameLength))
          .max(maxSetupComponents)
          .optional()
          .meta({
            description: `Up to ${maxSetupComponents} catalog component names, matched case-insensitively, for per-component imports, CSS and setup.`
          }),
        packageManager: z.enum(lumenPackageManagers).default('pnpm').meta({
          description:
            'npm client for install and CLI commands. Swift Package Manager, Gradle, Cargo and ohpm targets ignore it.'
        }),
        recipe: z
          .string()
          .trim()
          .min(1)
          .max(maxSetupNameLength)
          .optional()
          .meta({ description: 'Recipe name for its lumen add command; web targets only.' }),
        target: scopedTarget
          ? z.enum(targets).default(scopedTarget).meta({ description: 'Framework or platform to set up.' })
          : z.enum(targets).meta({ description: 'Framework or platform to set up.' }),
        theme: z
          .string()
          .trim()
          .min(1)
          .max(maxSetupNameLength)
          .optional()
          .meta({
            description: `Theme id from lumen_get_tokens: ${data.tokens.themes.map(theme => theme.id).join(', ')}.`
          })
      }),
      ...outputSchemaFor(lumenSetupOutputSchema)
    },
    async args => respond(await withProjectContext(getSetup(args)))
  )

  server.registerTool(
    'lumen_search',
    {
      annotations: { ...readOnlyAnnotations, title: 'Search the Lumen catalog' },
      description: scopedPlatform
        ? 'Rank natural-language matches across native component contracts.'
        : 'Rank natural-language matches across descriptions, categories, curated collections, ' +
          `framework contracts, props, attributes, ${hasWebFramework ? 'recipes, ' : ''}tokens, and agent rules.`,
      inputSchema: z
        .strictObject({
          framework: z
            .enum(frameworks)
            .optional()
            .meta({
              description: `Only search framework-specific component contracts for this target${hasDioxus ? '; dioxus searches lumen-dioxus contracts and skips recipes' : ''}.${defaultNote(scopedFramework)}`
            }),
          kind: z
            .enum(searchKinds)
            .optional()
            .meta({ description: 'Return only this kind of match; combine with limit for focused discovery.' }),
          limit: z
            .int()
            .min(1)
            .max(100)
            .optional()
            .meta({ description: 'Maximum results to return (1-100, default 20).' }),
          platform: z
            .enum(platforms)
            .optional()
            .meta({
              description: `Only search native component contracts for this platform.${defaultNote(scopedPlatform)}`
            }),
          query: z
            .string()
            .trim()
            .min(1)
            .max(maxSearchQueryLength)
            .meta({ description: 'Keyword or natural-language use-case to search for.' })
        })
        .omit(unusedSearchFilters),
      ...outputSchemaFor(searchOutputSchema)
    },
    runSearch
  )

  server.registerTool(
    'lumen_check_compatibility',
    {
      annotations: { ...readOnlyAnnotations, title: 'Check Lumen package compatibility' },
      description:
        'Compare resolved installed Lumen package versions with this snapshot before generating or migrating code. Does not read repositories or change dependencies.',
      inputSchema: z.strictObject({
        packageVersions: z
          .record(
            z
              .string()
              .refine(hasCanonicalRecordKey, 'Record keys must not contain surrounding whitespace')
              .min(1)
              .max(160),
            z.string().trim().min(1).max(100)
          )
          .refine(
            packageVersions => Object.keys(packageVersions).length <= maxCompatibilityPackages,
            `Pass at most ${maxCompatibilityPackages} Lumen packages`
          )
          .meta({
            description:
              'Resolved versions from installed package metadata or native lock files, not manifest ranges. Include only Lumen packages.'
          })
      }),
      ...outputSchemaFor(compatibilityOutputSchema)
    },
    args => respond(checkCompatibility(args))
  )

  if (hasMigration)
    server.registerTool(
      'lumen_get_migration',
      {
        annotations: { ...readOnlyAnnotations, title: 'Read Lumen migration guidance' },
        description:
          'Read the v6 or v7 target contract (default: the latest, 7.0.0), affected packages, compatibility reviews and optional adoption. Bundled guidance does not prove consumer compatibility or publication availability.',
        inputSchema: z.strictObject({
          packageName: z.string().trim().min(1).max(160).optional(),
          targetVersion: z.enum(lumenMigrationTargets).optional()
        }),
        ...outputSchemaFor(
          z.strictObject({
            changes: z.array(
              z.strictObject({
                classification: z.enum(['compatibility-review', 'adoption-opportunity']),
                currentContract: z.string().trim(),
                docs: z.array(z.string().trim()),
                id: z.string().trim(),
                migration: z.string().trim(),
                packages: z.array(z.string().trim()),
                replacement: z.string().trim()
              })
            ),
            contractSource: z.string().trim(),
            publication: z.string().trim().optional(),
            status: z.string().trim(),
            targetVersion: z.string().trim()
          })
        )
      },
      args => respond(getMigration(args))
    )

  if (hasCatalogTools)
    server.registerTool(
      'lumen_get_meta',
      {
        annotations: { ...readOnlyAnnotations, title: 'Read Lumen catalog metadata' },
        description:
          'Return snapshot provenance: server and package versions, schema version, component count, ' +
          'and a deterministic catalog hash for freshness checks.',
        inputSchema: z.strictObject({}),
        ...outputSchemaFor(metaOutputSchema)
      },
      () => respond(getMeta())
    )

  if (hasCatalogTools)
    server.registerTool(
      'lumen_get_catalog_manifest',
      {
        annotations: { ...readOnlyAnnotations, title: 'Read the Lumen catalog manifest' },
        description:
          'Return stable per-component and per-recipe fingerprints that a client can retain for later change detection.',
        inputSchema: z.strictObject({}),
        ...outputSchemaFor(catalogManifestOutputSchema)
      },
      () => respond(getCatalogManifest())
    )

  if (hasCatalogTools)
    server.registerTool(
      'lumen_diff_catalog',
      {
        annotations: { ...readOnlyAnnotations, title: 'Compare Lumen catalog versions' },
        description:
          'Compare a previously retained Lumen catalog manifest with the current snapshot and report added, changed, removed, and unchanged entries.',
        inputSchema: z.strictObject({
          baseline: catalogManifestSchema.meta({
            description: 'Manifest previously returned by lumen_get_catalog_manifest.'
          }),
          baselineCatalogHash: z
            .string()
            .trim()
            .regex(/^[a-f0-9]{64}$/)
            .optional()
            .meta({ description: 'Optional previous catalog hash for a fast unchanged check.' })
        }),
        ...outputSchemaFor(catalogDiffOutputSchema)
      },
      args => respond(diffCatalog(args))
    )

  if (hasCatalogTools)
    server.registerTool(
      'lumen_diagnose',
      {
        annotations: { ...readOnlyAnnotations, title: 'Check Lumen catalog integrity' },
        description:
          'Run deterministic snapshot integrity checks and report web framework, Dioxus, and native platform coverage. Useful when testing a new MCP connection.',
        inputSchema: z.strictObject({}),
        ...outputSchemaFor(diagnosticsOutputSchema)
      },
      () => respond(diagnose())
    )

  server.registerTool(
    'lumen_get_tokens',
    {
      annotations: { ...readOnlyAnnotations, title: 'Read Lumen design tokens' },
      description:
        'Return Lumen spacing dimensions and content roles, semantic token names, base colors, chart and glass tokens, ' +
        'the theme attribute, and a compact summary of each theme (id, label, kind, description, web attribute and stylesheet). ' +
        "Pass theme for that theme's fonts, key colors, web imports and native APIs; lumen_get_setup gives its target steps.",
      inputSchema: z.strictObject({
        theme: z
          .string()
          .trim()
          .min(1)
          .max(maxSetupNameLength)
          .optional()
          .meta({
            description: `Theme id or label to return in full instead of the tokens: ${data.tokens.themes.map(theme => theme.id).join(', ')}. Omit it unless you are applying a theme.`
          })
      }),
      ...outputSchemaFor(tokensOutputSchema)
    },
    args => respond(getTokens(args))
  )

  server.registerTool(
    'lumen_search_icons',
    {
      annotations: { ...readOnlyAnnotations, title: 'Search Lumen icons' },
      description:
        'Find canonical Lumen icon names in the Lucide and brand packs by exact name or keyword. ' +
        iconUsageNote() +
        'Returns the replacement for names Lumen 6 removed, such as trash-2 or brand:x.',
      inputSchema: z
        .strictObject({
          framework: z
            .enum(iconTargets)
            .optional()
            .meta({
              description: scope
                ? `Target framework or platform of each match's snippet.${defaultNote(scopedIconTarget)}`
                : 'Target framework or platform. Each match then returns only its code for that target and the notes shrink to it. Omit for every target.'
            }),
          limit: z
            .int()
            .min(1)
            .max(100)
            .optional()
            .meta({ description: 'Maximum matches to return (1-100, default 20).' }),
          pack: z
            .enum(lumenIconPacks)
            .optional()
            .meta({ description: 'Only search Lucide interface icons or Font Awesome Free brand icons.' }),
          query: z.string().trim().min(1).max(maxIconQueryLength).meta({
            description: 'Icon name, former name, or keyword, for example "trash", "trash-2" or "arrow left".'
          })
        })
        .omit(unusedIconFilters),
      ...outputSchemaFor(iconSearchOutputSchema)
    },
    runIconSearch
  )

  if (localProject)
    server.registerTool(
      'lumen_get_project',
      {
        annotations: { ...readOnlyAnnotations, title: 'Read the existing Lumen app' },
        description:
          'Summarize the Lumen app on this machine before adding a page or a sibling app: Lumen packages and versions, ' +
          'the theme, preset, palette and density attributes on <html> and the code that sets them at runtime, ' +
          'Lumen stylesheet imports and page base, global custom properties and ui-* overrides, ' +
          'and every component with its variant, tone, size, density, layout and appearance values. ' +
          `Reads at most ${lumenProjectScanLimits.maxFiles} source files under path, ` +
          'skips node_modules, build output and dot folders, and never follows symlinks.',
        inputSchema: z.strictObject({
          path: z.string().trim().min(1).max(maxProjectPathLength).optional().meta({
            description:
              'App directory with a package.json, absolute or relative to the server working directory. Defaults to the working directory.'
          })
        }),
        ...outputSchemaFor(lumenProjectOutputSchema)
      },
      async args => respond(await getProject(args, localProject.cwd))
    )

  const validationRules =
    'recreated components, unsupported prop values, missing required props, accessible names and alt text, ' +
    'aria-labels that drop the visible text, raw colors, wrong-framework imports, missing runtime setup, ' +
    'APIs removed in Lumen 6 or 7 and unknown icon names. Misspelled or invented components and props come back ' +
    'with the closest real name to use instead. It also warns about composition: nested cards, competing ' +
    'primary actions, glass on dense forms, compound parts outside their component, literal font sizes and ' +
    'spacing, skipped heading levels and excess motion. Run it on generated code before handing it off. '
  const validationCode = z
    .string()
    .trim()
    .min(1)
    .max(maxValidationCodeLength)
    .meta({ description: 'The component, page or snippet source to check.' })
  const validationFramework = scopedWebFramework
    ? z.enum(webFrameworks).default(scopedWebFramework).meta({ description: 'Target framework of the snippet.' })
    : z.enum(webFrameworks).meta({ description: 'Target framework of the snippet.' })

  if (localProject)
    server.registerTool(
      'lumen_validate',
      {
        annotations: { ...readOnlyAnnotations, title: 'Validate Lumen code' },
        description:
          `Statically check ${validatedFrameworks} snippet against the bundled Lumen contracts: ${validationRules}` +
          'Pass projectPath when the code joins an existing local app: a variant, tone, size, density, layout or appearance value ' +
          'that app never uses for the component comes back as new-variant, with the values it does use. ' +
          'Reads files only for projectPath; does not render markup or prove installed-version compatibility.',
        inputSchema: z.strictObject({
          code: validationCode,
          framework: validationFramework,
          projectPath: z.string().trim().min(1).max(maxProjectPathLength).optional().meta({
            description:
              'Directory of the existing app this code joins, absolute or relative to the server working directory.'
          })
        }),
        ...outputSchemaFor(validationOutputSchema)
      },
      async args => respond(await validateInProject(args, localProject.cwd))
    )
  else if (hasWebFramework)
    server.registerTool(
      'lumen_validate',
      {
        annotations: { ...readOnlyAnnotations, title: 'Validate Lumen code' },
        description:
          `Statically check ${validatedFrameworks} snippet against the bundled Lumen contracts: ${validationRules}` +
          'Does not read files, render markup, or prove installed-version compatibility.',
        inputSchema: z.strictObject({ code: validationCode, framework: validationFramework }),
        ...outputSchemaFor(validationOutputSchema)
      },
      args => respond(validateCode(args))
    )

  server.registerTool(
    'lumen_get_rules',
    {
      annotations: { ...readOnlyAnnotations, title: 'Read Lumen workflow rules' },
      description:
        'Return the full Lumen agent rules and documentation index (llms.txt). A loaded Lumen skill already carries these rules; ' +
        'call this only without one or when you need the docs index.',
      inputSchema: z.strictObject({}),
      ...outputSchemaFor(rulesOutputSchema)
    },
    () => respond(getRules())
  )

  server.registerResource(
    'lumen-meta',
    'lumen://meta',
    {
      description: 'Lumen MCP snapshot provenance and package versions.',
      mimeType: 'application/json'
    },
    uri => jsonResource(uri, getMeta().data)
  )

  server.registerResource(
    'lumen-catalog-manifest',
    'lumen://catalog-manifest',
    {
      description: 'Stable component and recipe fingerprints for catalog change detection.',
      mimeType: 'application/json'
    },
    uri => jsonResource(uri, getCatalogManifest().data)
  )

  server.registerResource(
    'lumen-release-manifest',
    'lumen://release-manifest',
    {
      description:
        'Cross-platform npm, Swift Package Manager, and Maven release coordinates and migration requirements.',
      mimeType: 'application/json'
    },
    uri => jsonResource(uri, data.releaseManifest)
  )

  server.registerResource(
    'lumen-diagnostics',
    'lumen://diagnostics',
    {
      description: 'Lumen MCP snapshot integrity checks and framework coverage.',
      mimeType: 'application/json'
    },
    uri => jsonResource(uri, diagnose().data)
  )

  server.registerResource(
    'lumen-rules',
    'lumen://rules',
    {
      description:
        'Full Lumen agent rules and documentation index (llms.txt); not needed when a Lumen skill is loaded.',
      mimeType: 'text/markdown'
    },
    uri => ({
      contents: [
        {
          mimeType: 'text/markdown',
          text: getRules().text,
          uri: uri.href
        }
      ]
    })
  )

  server.registerResource(
    'lumen-tokens',
    'lumen://tokens',
    {
      description: 'Structured Lumen design tokens with compact theme summaries.',
      mimeType: 'application/json'
    },
    uri => jsonResource(uri, getTokens().data)
  )

  server.registerResource(
    'lumen-components',
    'lumen://components',
    {
      description: 'Compact structured component catalog.',
      mimeType: 'application/json'
    },
    uri => jsonResource(uri, listComponents({ detail: 'descriptions' }).data)
  )

  server.registerResource(
    'lumen-native-components',
    'lumen://native-components',
    {
      description: 'Compact structured native component catalog.',
      mimeType: 'application/json'
    },
    uri => jsonResource(uri, listNativeComponents({ detail: 'descriptions' }).data)
  )

  // Resource lists and completions name only what the scope uses; reading any valid URI still works.
  const listedComponents = data.components.filter(component =>
    frameworks.some(framework => hasComponentFramework(component, framework))
  )
  const listedNativeComponents = data.nativeComponents.filter(component =>
    platforms.some(platform => component.implementations[platform] !== undefined)
  )
  // Recipes install web starter files, so a scope without a web framework lists none.
  const listedRecipes = data.recipes.filter(recipe =>
    webFrameworks.some(framework => !recipe.frameworks || recipe.frameworks.includes(framework))
  )

  server.registerResource(
    'lumen-component',
    new ResourceTemplate('lumen://components/{name}', {
      complete: {
        name: value =>
          listedComponents
            .map(component => component.name)
            .filter(name => name.toLowerCase().includes(value.toLowerCase()))
            .slice(0, 30)
      },
      list: () => ({
        resources: listedComponents.map(component => ({
          description: component.description,
          mimeType: 'application/json',
          name: component.name,
          uri: `lumen://components/${component.kebab}`
        }))
      })
    }),
    {
      description: 'Framework-neutral component metadata and default Astro usage.',
      mimeType: 'application/json'
    },
    (uri, variables) => {
      const name = decodeResourceVariable(variables.name)
      const result = getComponent({ detail: 'usage', framework: 'astro', name })

      return jsonResource(uri, result.data)
    }
  )

  server.registerResource(
    'lumen-native-component',
    new ResourceTemplate('lumen://native-components/{name}', {
      complete: {
        name: value =>
          listedNativeComponents
            .map(component => component.name)
            .filter(name => name.toLowerCase().includes(value.toLowerCase()))
            .slice(0, 30)
      },
      list: () => ({
        resources: listedNativeComponents.map(component => ({
          description: component.summary,
          mimeType: 'application/json',
          name: component.name,
          uri: `lumen://native-components/${component.id}`
        }))
      })
    }),
    {
      description: 'Native component metadata and platform usage.',
      mimeType: 'application/json'
    },
    (uri, variables) => {
      const name = decodeResourceVariable(variables.name)
      const component = resolveNativeComponent(name, data)
      const platform = resolveNativeResourcePlatform(name, component)
      const result = getNativeComponent({ detail: 'usage', name, platform })

      return jsonResource(uri, result.data)
    }
  )

  server.registerResource(
    'lumen-recipe',
    new ResourceTemplate('lumen://recipes/{name}', {
      complete: {
        name: value => listedRecipes.map(recipe => recipe.name).filter(name => name.includes(value.toLowerCase()))
      },
      list: () => ({
        resources: listedRecipes.map(recipe => ({
          description: recipe.description,
          mimeType: 'application/json',
          name: recipe.name,
          uri: `lumen://recipes/${recipe.name}`
        }))
      })
    }),
    {
      description: 'Lumen recipe metadata and install commands.',
      mimeType: 'application/json'
    },
    (uri, variables) => {
      const result = getRecipe({ name: decodeResourceVariable(variables.name) })

      return jsonResource(uri, result.data)
    }
  )

  registerLumenPrompts(server)

  return server
}
