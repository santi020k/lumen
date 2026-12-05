import * as z from 'zod'

import { lumenComponentFrameworks, lumenNativePlatforms } from './data.js'

const textSchema = z.string().trim()
const stringsSchema = z.array(textSchema)
const frameworkNameSchema = z.enum(['astro', 'react', 'elements'])
const componentFrameworkNameSchema = z.enum(lumenComponentFrameworks)
const platformNameSchema = z.enum(lumenNativePlatforms)

const apiRowSchema = z.strictObject({
  defaultValue: textSchema,
  description: textSchema,
  name: textSchema,
  values: textSchema
})

const behaviorRowSchema = z.strictObject({
  defaultValue: textSchema,
  description: textSchema,
  name: textSchema,
  type: textSchema
})

const propSchema = z.strictObject({ name: textSchema, optional: z.boolean(), type: textSchema })

const frameworkSchema = z.strictObject({
  attributes: stringsSchema.optional(),
  available: z.boolean(),
  behavior: z
    .strictObject({
      controller: z.array(behaviorRowSchema).optional(),
      description: textSchema.optional(),
      hook: textSchema.optional(),
      mode: z.enum(['adapter', 'built-in', 'hook', 'registration', 'runtime']),
      options: z.array(behaviorRowSchema).optional(),
      runtimeBypass: textSchema.optional(),
      setup: textSchema
    })
    .optional(),
  example: textSchema.optional(),
  importStatement: textSchema.optional(),
  language: z.enum(['astro', 'html', 'tsx']).optional(),
  packageName: textSchema,
  /** React compound parts, such as DropdownMenuItem for DropdownMenu, with their own props. */
  parts: z
    .array(z.strictObject({ name: textSchema, props: z.array(propSchema), propsExtends: textSchema.nullable() }))
    .optional(),
  props: z.array(propSchema).optional(),
  propsExtends: textSchema.nullish(),
  registration: textSchema.optional(),
  source: textSchema.optional(),
  styleImport: textSchema.optional(),
  /** Where the shared foundation stylesheet loads, or how styles load when there is no per-component import. */
  styleNote: textSchema.optional(),
  tagName: textSchema.optional(),
  /** React only: the component's generated declaration file, such as dist/types/dialog.d.ts. */
  typesFile: textSchema.optional()
})

// Registry files are either paths or installable file descriptors.
const fileSchema = z.union([
  textSchema,
  z.strictObject({
    content: textSchema.optional(),
    path: textSchema,
    type: textSchema.optional()
  })
])

const webComponentSchema = z.strictObject({
  apiReference: z
    .array(
      z.strictObject({
        attribute: textSchema,
        defaultValue: textSchema,
        description: textSchema,
        values: textSchema,
        frameworks: z.array(frameworkNameSchema).optional()
      })
    )
    .optional(),
  category: textSchema,
  collections: stringsSchema,
  dependencies: stringsSchema,
  description: textSchema,
  files: z.array(fileSchema).optional(),
  framework: frameworkSchema,
  frameworks: z.array(componentFrameworkNameSchema),
  guidance: z.strictObject({ distinction: textSchema.optional(), when: textSchema }).nullable(),
  kebab: textSchema,
  keyboardInteractions: z.array(z.strictObject({ action: textSchema, key: textSchema })).optional(),
  name: textSchema,
  recipes: stringsSchema,
  /** Catalog components in the same category whose names extend this one, such as compound parts. */
  relatedComponents: stringsSchema.optional(),
  runtimeEvents: z
    .array(
      z.strictObject({
        detail: textSchema,
        name: textSchema,
        target: textSchema,
        when: textSchema
      })
    )
    .optional()
})

// Named native usage examples; the first one is also the implementation's `example`.
const nativeExampleSchema = z.strictObject({
  code: textSchema,
  description: textSchema.optional(),
  id: textSchema,
  label: textSchema
})

const nativeComponentSchema = z.strictObject({
  accessibility: textSchema,
  category: textSchema,
  contract: textSchema,
  guidance: textSchema,
  id: textSchema,
  implementation: z.strictObject({
    api: z.array(apiRowSchema).optional(),
    example: textSchema.optional(),
    examples: z.array(nativeExampleSchema).optional(),
    exportName: textSchema,
    importStatement: textSchema.optional(),
    install: textSchema.optional(),
    language: z.enum(['arkts', 'kotlin', 'swift', 'tsx']).optional(),
    maturity: z.enum(['Experimental', 'Pilot', 'Supported']).optional(),
    packageName: textSchema,
    setup: textSchema.optional(),
    source: textSchema.optional(),
    sourceFile: textSchema.optional(),
    symbol: textSchema
  }),
  name: textSchema,
  platform: platformNameSchema,
  source: textSchema.optional(),
  platforms: z.array(platformNameSchema),
  supportedPlatforms: stringsSchema.optional(),
  summary: textSchema,
  tier: textSchema
})

// lumen-dioxus contracts. Summary detail returns available, crate, and docsUrl; usage adds the contract
// without the source fields, which source detail adds.
const dioxusFrameworkSchema = z.strictObject({
  available: z.boolean(),
  crate: z.literal('lumen-dioxus'),
  description: textSchema.optional(),
  docsUrl: textSchema,
  example: textSchema.optional(),
  group: z.strictObject({ docsUrl: textSchema, name: textSchema, notes: stringsSchema, title: textSchema }).optional(),
  importStatement: textSchema.optional(),
  install: textSchema.optional(),
  language: z.literal('rust').optional(),
  notes: stringsSchema.optional(),
  props: z
    .array(z.strictObject({ default: textSchema, description: textSchema, name: textSchema, type: textSchema }))
    .optional(),
  rendererNotes: stringsSchema.optional(),
  setup: textSchema.optional(),
  sourceFile: textSchema.optional(),
  sourceUrl: textSchema.optional()
})

const dioxusComponentSchema = z.strictObject({
  category: textSchema,
  collections: stringsSchema,
  description: textSchema,
  framework: dioxusFrameworkSchema,
  frameworks: z.array(componentFrameworkNameSchema),
  guidance: z.strictObject({ distinction: textSchema.optional(), when: textSchema }).nullable(),
  kebab: textSchema,
  keyboardInteractions: z.array(z.strictObject({ action: textSchema, key: textSchema })).optional(),
  name: textSchema,
  recipes: stringsSchema
})

const missingSchema = z.strictObject({ found: z.literal(false), message: textSchema })
const webComponentFoundSchema = z.strictObject({ component: webComponentSchema, found: z.literal(true) })
const dioxusComponentFoundSchema = z.strictObject({ component: dioxusComponentSchema, found: z.literal(true) })

/** `lumen_get_component` for astro, react, and elements. */
export const webComponentOutputSchema = z.union([webComponentFoundSchema, missingSchema])
/** `lumen_get_component` for dioxus. */
export const dioxusComponentOutputSchema = z.union([dioxusComponentFoundSchema, missingSchema])

export const componentOutputSchema = z.union([webComponentFoundSchema, dioxusComponentFoundSchema, missingSchema])

/** `lumen_get_components`: several contracts, one merged import block, and recipes that compose them. */
export const componentsOutputSchema = z.strictObject({
  components: z.array(z.union([webComponentSchema, dioxusComponentSchema])),
  framework: componentFrameworkNameSchema,
  imports: stringsSchema,
  missing: z.array(z.strictObject({ message: textSchema, name: textSchema })),
  recipes: z.array(
    z.strictObject({ description: textSchema, install: textSchema, matches: stringsSchema, name: textSchema })
  ),
  styleNote: textSchema.optional(),
  styles: stringsSchema
})
export const nativeComponentOutputSchema = z.union([
  z.strictObject({ component: nativeComponentSchema, found: z.literal(true) }),
  missingSchema
])

const recipeSetupSchema = z.strictObject({
  dependencies: stringsSchema.optional(),
  runtime: textSchema.optional(),
  instructions: stringsSchema
})

export const recipeOutputSchema = z.union([
  z.strictObject({
    found: z.literal(true),
    recipe: z.strictObject({
      categories: stringsSchema,
      dependencies: stringsSchema.optional(),
      setup: z
        .strictObject({
          astro: recipeSetupSchema.optional(),
          react: recipeSetupSchema.optional(),
          elements: recipeSetupSchema.optional()
        })
        .optional(),
      components: stringsSchema.optional(),
      description: textSchema,
      examples: z.strictObject({
        astro: textSchema.optional(),
        elements: textSchema.optional(),
        react: textSchema.optional()
      }),
      files: z.array(fileSchema).optional(),
      frameworks: z.array(z.enum(['astro', 'elements', 'react'])).optional(),
      install: z.strictObject({ astro: textSchema, elements: textSchema, react: textSchema }),
      name: textSchema,
      type: textSchema
    })
  }),
  missingSchema
])

export const compatibilityOutputSchema = z.strictObject({
  checks: z.array(
    z.strictObject({
      catalogVersion: textSchema.nullable(),
      installedVersion: textSchema,
      packageName: textSchema,
      status: z.enum(['match', 'mismatch', 'unknown'])
    })
  ),
  compatible: z.boolean(),
  guidance: textSchema
})
