import { McpServer, ResourceTemplate } from '@modelcontextprotocol/server'
import * as z from 'zod'

import { checkCompatibility } from './compatibility.js'
import {
  compatibilityOutputSchema,
  componentOutputSchema,
  componentsOutputSchema,
  nativeComponentOutputSchema,
  recipeOutputSchema
} from './contracts.js'
import {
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
import { registerLumenPrompts } from './prompts.js'
import { type LumenServerScope, scopeFrameworks, scopeInstructions, scopePlatforms } from './scope.js'
import {
  getSetup,
  lumenPackageManagers,
  lumenSetupOutputSchema,
  maxSetupComponents,
  maxSetupNameLength
} from './setup.js'
import {
  componentListDetails,
  diagnose,
  diffCatalog,
  getCatalogManifest,
  getComponent,
  getComponents,
  getMeta,
  getNativeComponent,
  getRecipe,
  getRules,
  getTokens,
  type LumenToolResult,
  listComponents,
  listNativeComponents,
  maxBatchComponents,
  resolveNativeComponent,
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

const nativeComponentSummarySchema = z.strictObject({
  accessibility: z.string().trim(),
  category: z.string().trim(),
  id: z.string().trim(),
  name: z.string().trim(),
  platforms: z.array(nativePlatformSchema),
  supportedPlatforms: z.array(z.string().trim()).optional(),
  summary: z.string().trim(),
  tier: z.string().trim()
})

const listNativeComponentsOutputSchema = z.strictObject({
  components: z.array(nativeComponentSummarySchema),
  count: z.int().min(0)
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
  themes: z.array(themeSummarySchema)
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

const catalogManifestSchema = z.strictObject({
  components: z.record(
    z.string().refine(hasCanonicalRecordKey, 'Record keys must not contain surrounding whitespace'),
    z
      .string()
      .trim()
      .regex(/^[a-f0-9]{64}$/)
  ),
  nativeComponents: z
    .record(
      z.string().refine(hasCanonicalRecordKey, 'Record keys must not contain surrounding whitespace'),
      z
        .string()
        .trim()
        .regex(/^[a-f0-9]{64}$/)
    )
    .optional(),
  recipes: z.record(
    z.string().refine(hasCanonicalRecordKey, 'Record keys must not contain surrounding whitespace'),
    z
      .string()
      .trim()
      .regex(/^[a-f0-9]{64}$/)
  )
})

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
  /** Register only the tools these kinds of project use and default to their framework; omit for every tool. */
  scope?: LumenServerScope | undefined
}

const isWebFramework = (framework: LumenComponentFramework): framework is LumenFramework => framework !== 'dioxus'

const isIconFramework = (target: LumenSetupTarget): target is (typeof lumenIconFrameworks)[number] =>
  lumenIconFrameworks.some(framework => framework === target)

/** The one value of a list, or undefined when it has none or several. */
const single = <T>(values: readonly T[]): T | undefined => (values.length === 1 ? values[0] : undefined)

export const createLumenServer = (options: LumenServerOptions = {}): McpServer => {
  const data = loadLumenData()
  const { scope } = options
  const frameworks: LumenComponentFramework[] = scope ? scopeFrameworks(scope) : [...lumenComponentFrameworks]
  const webFrameworks = frameworks.filter(isWebFramework)
  const platforms: LumenNativePlatform[] = scope ? scopePlatforms(scope) : [...lumenNativePlatforms]
  // A scoped server answers in its project's terms: one framework or platform becomes the default argument.
  const scopedFramework = scope ? single(frameworks) : undefined
  const scopedPlatform = scope && frameworks.length === 0 ? single(platforms) : undefined
  const scopedTarget = scope ? single(scope.targets) : undefined
  const scopedIconTarget = scopedTarget && isIconFramework(scopedTarget) ? scopedTarget : undefined
  const componentDefault: LumenComponentFramework = scopedFramework ?? 'astro'
  const webDefault: LumenFramework = scopedFramework && isWebFramework(scopedFramework) ? scopedFramework : 'astro'
  const scopedWebFramework = scope ? single(webFrameworks) : undefined
  const defaultNote = (value: string | undefined) => (value ? ` Defaults to ${value} in this project.` : '')

  const server = new McpServer(
    { name: '@santi020k/lumen-mcp', version: data.meta.serverVersion },
    {
      instructions:
        'Compare resolved installed versions with lumen_check_compatibility; on a mismatch use the installed public types or a matching catalog. ' +
        'lumen://meta gives the snapshot versions and lumen://diagnostics checks a new connection. ' +
        'Read lumen://rules only when no Lumen skill is loaded or you need the full docs index. Search or list the catalog, ' +
        'then inspect the selected web, Dioxus, or native component for the target framework or platform at usage detail before requesting source. ' +
        'Use lumen_get_setup for install, style and theme steps, lumen_get_tokens for token names and theme summaries (pass theme only to apply one), ' +
        'and lumen_search_icons with framework for icon names and target snippets. ' +
        'Check generated web code with lumen_validate and fix reported errors. The lumen-build, lumen-review, and lumen-migrate prompts run these workflows.' +
        (scope ? ` ${scopeInstructions(scope)}` : '')
    }
  )

  const hasWeb = frameworks.length > 0
  const hasWebFramework = webFrameworks.length > 0
  const hasNative = platforms.length > 0
  // Catalog caching and integrity tools serve clients that track releases, not a project build.
  const hasCatalogTools = !scope
  const hasMigration = !scope || scope.migration

  if (hasWeb)
    server.registerTool(
      'lumen_list_components',
      {
        annotations: { ...readOnlyAnnotations, title: 'List Lumen web and Dioxus components' },
        description:
          'List Lumen component names grouped by category. A query, a recipe or detail "descriptions" adds ' +
          'one-line descriptions, and then an entry lists frameworks only when the component is missing from ' +
          'some target. Filter by framework, recipe, or a natural-language query; read contracts with ' +
          'lumen_get_components. framework dioxus lists components of the lumen-dioxus Rust crate.',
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
            .enum(lumenComponentFrameworks)
            .optional()
            .meta({
              description: `Only list components available for this framework or the dioxus crate.${defaultNote(scopedFramework)}`
            }),
          query: z
            .string()
            .trim()
            .min(1)
            .optional()
            .meta({ description: 'Natural-language component or use-case query.' }),
          recipe: z
            .string()
            .trim()
            .min(1)
            .optional()
            .meta({ description: 'Only list components that belong to this recipe.' })
        }),
        outputSchema: listComponentsOutputSchema
      },
      args => toMcpResult(listComponents({ ...args, framework: args.framework ?? scopedFramework }))
    )

  if (hasWeb)
    server.registerTool(
      'lumen_get_component',
      {
        annotations: { ...readOnlyAnnotations, title: 'Read a Lumen web or Dioxus component' },
        description:
          'Get framework-specific Lumen component usage: description, imports, styles, typed props or ' +
          'attributes, examples, guidance, accessibility, events, and optional reference source. ' +
          'framework dioxus returns the lumen-dioxus Rust contract: crate setup, props, a Rust example, ' +
          'renderer notes, and, at source detail, the declaring crate file.',
        inputSchema: z.strictObject({
          detail: z.enum(['summary', 'usage', 'source']).default('usage').meta({
            description: 'summary is compact; usage adds contracts and examples; source adds implementation.'
          }),
          framework: z
            .enum(lumenComponentFrameworks)
            .default(componentDefault)
            .meta({ description: 'Framework contract to return; dioxus is the lumen-dioxus Rust crate.' }),
          name: z.string().trim().min(1).meta({ description: 'Component name, for example "Button" or "data-table".' })
        }),
        outputSchema: componentOutputSchema
      },
      args => toMcpResult(getComponent(args))
    )

  if (hasWeb)
    server.registerTool(
      'lumen_get_components',
      {
        annotations: { ...readOnlyAnnotations, title: 'Read several Lumen component contracts' },
        description:
          'Read every component a screen needs in one call: each contract scoped to the framework, with props, ' +
          'parts, keyboard support and an example, plus one merged import block with stylesheets in load ' +
          'order, each shared hook once, and recipes that already compose the set. Names past the size ' +
          'limit come back in deferred; request them later. Prefer it to repeated lumen_get_component calls.',
        inputSchema: z.strictObject({
          detail: z
            .enum(['summary', 'usage'])
            .default('usage')
            .meta({ description: 'summary is compact; usage adds props, parts, examples and behavior.' }),
          framework: z
            .enum(lumenComponentFrameworks)
            .default(componentDefault)
            .meta({ description: 'Framework contract to return; dioxus is the lumen-dioxus Rust crate.' }),
          names: z.array(z.string().trim().min(1).max(80)).min(1).max(maxBatchComponents).meta({
            description: 'Component names, for example ["Dialog", "Select", "Toast"]. Parts come with their component.'
          })
        }),
        outputSchema: componentsOutputSchema
      },
      args => toMcpResult(getComponents(args))
    )

  if (hasNative)
    server.registerTool(
      'lumen_list_native_components',
      {
        annotations: { ...readOnlyAnnotations, title: 'List Lumen native components' },
        description:
          'List native Lumen components with platform availability, accessibility, category, and shared contract tier.',
        inputSchema: z.strictObject({
          platform: nativePlatformSchema.optional().meta({
            description:
              'Only list components available for this native platform. harmonyos is the ArkUI pilot and covers part of the catalog.'
          }),
          query: z
            .string()
            .trim()
            .min(1)
            .optional()
            .meta({ description: 'Natural-language component or native use-case query.' })
        }),
        outputSchema: listNativeComponentsOutputSchema
      },
      args => toMcpResult(listNativeComponents({ ...args, platform: args.platform ?? scopedPlatform }))
    )

  if (hasNative)
    server.registerTool(
      'lumen_get_native_component',
      {
        annotations: { ...readOnlyAnnotations, title: 'Read a Lumen native component' },
        description:
          'Get install steps, imports, setup, API, accessible usage example, and optional reference source for React Native, SwiftUI, Compose, or ArkUI (pilot; the harmonyos platform covers part of the catalog).',
        inputSchema: z.strictObject({
          detail: z.enum(['summary', 'usage', 'source']).default('usage'),
          name: z.string().trim().min(1).meta({ description: 'Native component name, id, export, or symbol.' }),
          platform: scopedPlatform
            ? nativePlatformSchema
                .default(scopedPlatform)
                .meta({ description: 'Native implementation contract to return.' })
            : nativePlatformSchema.meta({ description: 'Native implementation contract to return.' })
        }),
        outputSchema: nativeComponentOutputSchema
      },
      args => toMcpResult(getNativeComponent(args))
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
          framework: z.enum(lumenComponentFrameworks).default(webDefault).meta({
            description: 'Framework used for the install command. Recipes are web-only; dioxus returns an error.'
          }),
          name: z
            .string()
            .trim()
            .min(1)
            .meta({ description: 'Recipe name, for example "scheduler" or "advanced-fields".' })
        }),
        outputSchema: recipeOutputSchema
      },
      args => toMcpResult(getRecipe(args))
    )

  server.registerTool(
    'lumen_get_setup',
    {
      annotations: { ...readOnlyAnnotations, title: 'Get Lumen setup steps' },
      description:
        'Get install commands with exact package versions, optional lumen CLI commands, global style imports, ' +
        'the one-time runtime setup, theme application and a verification checklist for one web, Rust or native target. ' +
        'Optionally resolves components to their imports and CSS, a recipe to its lumen add command, and a theme id. ' +
        'lumen_get_components already merges component imports and styles; pass components here only without it.',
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
          ? z.enum(lumenSetupTargets).default(scopedTarget).meta({ description: 'Framework or platform to set up.' })
          : z.enum(lumenSetupTargets).meta({ description: 'Framework or platform to set up.' }),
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
      outputSchema: lumenSetupOutputSchema
    },
    args => toMcpResult(getSetup(args))
  )

  server.registerTool(
    'lumen_search',
    {
      annotations: { ...readOnlyAnnotations, title: 'Search the Lumen catalog' },
      description:
        'Rank natural-language matches across descriptions, categories, curated collections, ' +
        'framework contracts, props, attributes, recipes, tokens, and agent rules.',
      inputSchema: z.strictObject({
        framework: z
          .enum(lumenComponentFrameworks)
          .optional()
          .meta({
            description: `Only search framework-specific component contracts for this target; dioxus searches lumen-dioxus contracts and skips recipes.${defaultNote(scopedFramework)}`
          }),
        kind: z
          .enum(['component', 'native-component', 'recipe', 'rule', 'token'])
          .optional()
          .meta({ description: 'Return only this kind of match; combine with limit for focused discovery.' }),
        limit: z
          .int()
          .min(1)
          .max(100)
          .optional()
          .meta({ description: 'Maximum results to return (1-100, default 20).' }),
        platform: nativePlatformSchema.optional().meta({
          description: `Only search native component contracts for this platform.${defaultNote(scopedPlatform)}`
        }),
        query: z.string().trim().min(1).meta({ description: 'Keyword or natural-language use-case to search for.' })
      }),
      outputSchema: searchOutputSchema
    },
    args =>
      toMcpResult(
        search({ ...args, framework: args.framework ?? scopedFramework, platform: args.platform ?? scopedPlatform })
      )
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
          .meta({
            description:
              'Resolved versions from installed package metadata or native lock files, not manifest ranges. Include only Lumen packages.'
          })
      }),
      outputSchema: compatibilityOutputSchema
    },
    args => toMcpResult(checkCompatibility(args))
  )

  if (hasMigration)
    server.registerTool(
      'lumen_get_migration',
      {
        annotations: { ...readOnlyAnnotations, title: 'Read Lumen migration guidance' },
        description:
          'Read the v5 or v6 target contract (default: the latest, 6.0.0), affected packages, compatibility reviews and optional adoption. Bundled guidance does not prove consumer compatibility or publication availability.',
        inputSchema: z.strictObject({
          packageName: z.string().trim().min(1).max(160).optional(),
          targetVersion: z.enum(lumenMigrationTargets).optional()
        }),
        outputSchema: z.strictObject({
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
      },
      args => toMcpResult(getMigration(args))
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
        outputSchema: metaOutputSchema
      },
      () => toMcpResult(getMeta())
    )

  if (hasCatalogTools)
    server.registerTool(
      'lumen_get_catalog_manifest',
      {
        annotations: { ...readOnlyAnnotations, title: 'Read the Lumen catalog manifest' },
        description:
          'Return stable per-component and per-recipe fingerprints that a client can retain for later change detection.',
        inputSchema: z.strictObject({}),
        outputSchema: catalogManifestOutputSchema
      },
      () => toMcpResult(getCatalogManifest())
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
        outputSchema: catalogDiffOutputSchema
      },
      args => toMcpResult(diffCatalog(args))
    )

  if (hasCatalogTools)
    server.registerTool(
      'lumen_diagnose',
      {
        annotations: { ...readOnlyAnnotations, title: 'Check Lumen catalog integrity' },
        description:
          'Run deterministic snapshot integrity checks and report web framework, Dioxus, and native platform coverage. Useful when testing a new MCP connection.',
        inputSchema: z.strictObject({}),
        outputSchema: diagnosticsOutputSchema
      },
      () => toMcpResult(diagnose())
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
      outputSchema: tokensOutputSchema
    },
    args => toMcpResult(getTokens(args))
  )

  server.registerTool(
    'lumen_search_icons',
    {
      annotations: { ...readOnlyAnnotations, title: 'Search Lumen icons' },
      description:
        'Find canonical Lumen icon names in the Lucide and brand packs by exact name or keyword. ' +
        'Pass framework to get one snippet per match for that target, such as a tree-shakable static import for React; ' +
        'without it each match lists usage for every web, Dioxus and native target, with WidgetKit marked unsupported. ' +
        'Returns the replacement for names Lumen 6 removed, such as trash-2 or brand:x.',
      inputSchema: z.strictObject({
        framework: z
          .enum(lumenIconFrameworks)
          .optional()
          .meta({
            description: `Target framework or platform. Each match then returns only its code for that target and the notes shrink to it. Omit for every target.${defaultNote(scopedIconTarget)}`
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
        query: z
          .string()
          .trim()
          .min(1)
          .max(maxIconQueryLength)
          .meta({ description: 'Icon name, former name, or keyword, for example "trash", "trash-2" or "arrow left".' })
      }),
      outputSchema: iconSearchOutputSchema
    },
    args => toMcpResult(searchIcons({ ...args, framework: args.framework ?? scopedIconTarget }))
  )

  if (hasWebFramework)
    server.registerTool(
      'lumen_validate',
      {
        annotations: { ...readOnlyAnnotations, title: 'Validate Lumen code' },
        description:
          'Statically check an Astro, React or Web Components snippet against the bundled Lumen contracts: ' +
          'recreated components, unsupported prop values, missing required props, accessible names and alt text, ' +
          'raw colors, wrong-framework imports, missing runtime setup, Lumen 6 removed APIs and unknown icon names. ' +
          'Run it on generated code before handing it off. ' +
          'Does not read files, render markup, or prove installed-version compatibility.',
        inputSchema: z.strictObject({
          code: z
            .string()
            .trim()
            .min(1)
            .max(maxValidationCodeLength)
            .meta({ description: 'The component, page or snippet source to check.' }),
          framework: scopedWebFramework
            ? z
                .enum(['astro', 'react', 'elements'])
                .default(scopedWebFramework)
                .meta({ description: 'Target framework of the snippet.' })
            : z.enum(['astro', 'react', 'elements']).meta({ description: 'Target framework of the snippet.' })
        }),
        outputSchema: validationOutputSchema
      },
      args => toMcpResult(validateCode(args))
    )

  server.registerTool(
    'lumen_get_rules',
    {
      annotations: { ...readOnlyAnnotations, title: 'Read Lumen workflow rules' },
      description:
        'Return the full Lumen agent rules and documentation index (llms.txt). A loaded Lumen skill already carries these rules; ' +
        'call this only without one or when you need the docs index.',
      inputSchema: z.strictObject({}),
      outputSchema: rulesOutputSchema
    },
    () => toMcpResult(getRules())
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
    uri => jsonResource(uri, listNativeComponents().data)
  )

  server.registerResource(
    'lumen-component',
    new ResourceTemplate('lumen://components/{name}', {
      complete: {
        name: value =>
          data.components
            .map(component => component.name)
            .filter(name => name.toLowerCase().includes(value.toLowerCase()))
            .slice(0, 30)
      },
      list: () => ({
        resources: data.components.map(component => ({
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
          data.nativeComponents
            .map(component => component.name)
            .filter(name => name.toLowerCase().includes(value.toLowerCase()))
            .slice(0, 30)
      },
      list: () => ({
        resources: data.nativeComponents.map(component => ({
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
        name: value => data.recipes.map(recipe => recipe.name).filter(name => name.includes(value.toLowerCase()))
      },
      list: () => ({
        resources: data.recipes.map(recipe => ({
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
