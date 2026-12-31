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
/**
 * A compound part. Related catalog components listed as parts, such as DialogTitle for Dialog, add
 * their description and, in lumen_get_component, their stylesheet import.
 */
const partSchema = z.strictObject({
  description: textSchema.optional(),
  name: textSchema,
  props: z.array(propSchema),
  propsExtends: textSchema.nullable(),
  styleImport: textSchema.optional()
})
/** Compact declarations of the Lumen types a React contract names, such as DialogOptions, by referenced name. */
const typesSchema = z.record(textSchema, textSchema)
const behaviorModeSchema = z.enum(['adapter', 'built-in', 'hook', 'registration', 'runtime'])
const apiReferenceRowSchema = z.strictObject({
  attribute: textSchema,
  defaultValue: textSchema,
  description: textSchema,
  values: textSchema,
  frameworks: z.array(frameworkNameSchema).optional()
})
const guidanceSchema = z.strictObject({ distinction: textSchema.optional(), when: textSchema }).nullable()
const keyboardInteractionSchema = z.strictObject({ action: textSchema, key: textSchema })
const runtimeEventSchema = z.strictObject({
  detail: textSchema,
  name: textSchema,
  target: textSchema,
  when: textSchema
})

const frameworkSchema = z.strictObject({
  attributes: stringsSchema.optional(),
  available: z.boolean(),
  behavior: z
    .strictObject({
      controller: z.array(behaviorRowSchema).optional(),
      description: textSchema.optional(),
      hook: textSchema.optional(),
      mode: behaviorModeSchema,
      options: z.array(behaviorRowSchema).optional(),
      runtimeBypass: textSchema.optional(),
      setup: textSchema
    })
    .optional(),
  example: textSchema.optional(),
  importStatement: textSchema.optional(),
  language: z.enum(['astro', 'html', 'tsx']).optional(),
  packageName: textSchema,
  /**
   * React compound parts, such as DropdownMenuItem for DropdownMenu, with their own props; usage also
   * lists related catalog components that are parts, such as DialogTitle for Dialog.
   */
  parts: z.array(partSchema).optional(),
  props: z.array(propSchema).optional(),
  propsExtends: textSchema.nullish(),
  registration: textSchema.optional(),
  source: textSchema.optional(),
  styleImport: textSchema.optional(),
  /** Where the shared foundation stylesheet loads, or how styles load when there is no per-component import. */
  styleNote: textSchema.optional(),
  tagName: textSchema.optional(),
  /** React only: the Lumen types its props, parts and hook rows name, so the contract needs no .d.ts read. */
  types: typesSchema.optional(),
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
  apiReference: z.array(apiReferenceRowSchema).optional(),
  category: textSchema,
  collections: stringsSchema,
  dependencies: stringsSchema,
  description: textSchema,
  files: z.array(fileSchema).optional(),
  framework: frameworkSchema,
  frameworks: z.array(componentFrameworkNameSchema),
  guidance: guidanceSchema,
  kebab: textSchema,
  keyboardInteractions: z.array(keyboardInteractionSchema).optional(),
  name: textSchema,
  recipes: stringsSchema,
  /**
   * Catalog components in the same category whose names extend this one, such as compound parts, and
   * the parts of another family its example composes, such as DialogTitle for AlertDialog.
   */
  relatedComponents: stringsSchema.optional(),
  runtimeEvents: z.array(runtimeEventSchema).optional()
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
const dioxusPropSchema = z.strictObject({
  default: textSchema,
  description: textSchema,
  name: textSchema,
  type: textSchema
})
const dioxusGroupSchema = z.strictObject({
  docsUrl: textSchema,
  name: textSchema,
  notes: stringsSchema,
  title: textSchema
})

const dioxusFrameworkSchema = z.strictObject({
  available: z.boolean(),
  crate: z.literal('lumen-dioxus'),
  description: textSchema.optional(),
  docsUrl: textSchema,
  example: textSchema.optional(),
  group: dioxusGroupSchema.optional(),
  importStatement: textSchema.optional(),
  install: textSchema.optional(),
  language: z.literal('rust').optional(),
  notes: stringsSchema.optional(),
  props: z.array(dioxusPropSchema).optional(),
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
  guidance: guidanceSchema,
  kebab: textSchema,
  keyboardInteractions: z.array(keyboardInteractionSchema).optional(),
  name: textSchema,
  recipes: stringsSchema
})

const missingSchema = z.strictObject({ found: z.literal(false), message: textSchema })
/** An unknown web or Dioxus name: the closest component names, when search finds any. */
const missingComponentSchema = z.strictObject({
  found: z.literal(false),
  message: textSchema,
  suggestions: stringsSchema.optional()
})
/** The name the agent asked for when it was another library's name or spelling, such as Modal. */
const requestedSchema = textSchema.optional()
const webComponentFoundSchema = z.strictObject({
  component: webComponentSchema,
  found: z.literal(true),
  requested: requestedSchema
})
const dioxusComponentFoundSchema = z.strictObject({
  component: dioxusComponentSchema,
  found: z.literal(true),
  requested: requestedSchema
})

/** `lumen_get_component` for astro, react, and elements. */
export const webComponentOutputSchema = z.union([webComponentFoundSchema, missingComponentSchema])
/** `lumen_get_component` for dioxus. */
export const dioxusComponentOutputSchema = z.union([dioxusComponentFoundSchema, missingComponentSchema])

export const componentOutputSchema = z.union([
  webComponentFoundSchema,
  dioxusComponentFoundSchema,
  missingComponentSchema
])

const batchBehaviorRowSchema = z.strictObject({
  defaultValue: textSchema.optional(),
  description: textSchema,
  name: textSchema,
  type: textSchema
})
const batchHookShape = {
  controller: z.array(batchBehaviorRowSchema).optional(),
  description: textSchema.optional(),
  options: z.array(batchBehaviorRowSchema).optional(),
  setup: textSchema
}

/** A web component in a batch: only what the selected framework needs; shared parts sit in the result. */
const batchWebComponentSchema = z.strictObject({
  apiReference: z.array(apiReferenceRowSchema).optional(),
  attributes: stringsSchema.optional(),
  behavior: z
    .strictObject({ ...batchHookShape, mode: behaviorModeSchema, runtimeBypass: textSchema.optional() })
    .optional(),
  description: textSchema,
  example: textSchema.optional(),
  guidance: guidanceSchema,
  /** Key into the result's `hooks`. */
  hook: textSchema.optional(),
  keyboardInteractions: z.array(keyboardInteractionSchema).optional(),
  name: textSchema,
  parts: z.array(partSchema).optional(),
  /** Props with the default, description and allowed values of their API reference row. */
  props: z
    .array(
      z.strictObject({
        defaultValue: textSchema.optional(),
        description: textSchema.optional(),
        name: textSchema,
        optional: z.boolean(),
        type: textSchema,
        values: textSchema.optional()
      })
    )
    .optional(),
  propsExtends: textSchema.optional(),
  registration: textSchema.optional(),
  relatedComponents: stringsSchema.optional(),
  runtimeEvents: z.array(runtimeEventSchema).optional(),
  /** Attributes whose rows are in the result's `sharedApiReference`. */
  sharedAttributes: stringsSchema.optional(),
  tagName: textSchema.optional(),
  typesFile: textSchema.optional()
})

/** A lumen-dioxus component in a batch; the crate setup and group notes sit in the result. */
const batchDioxusComponentSchema = z.strictObject({
  description: textSchema,
  docsUrl: textSchema,
  example: textSchema.optional(),
  group: textSchema.optional(),
  guidance: guidanceSchema,
  keyboardInteractions: z.array(keyboardInteractionSchema).optional(),
  name: textSchema,
  notes: stringsSchema.optional(),
  props: z.array(dioxusPropSchema).optional(),
  rendererNotes: stringsSchema.optional(),
  setup: textSchema.optional()
})

/**
 * `lumen_get_components`: several contracts scoped to one framework, one merged import block, each
 * hook, shared attribute row and Dioxus group note once, and the names left for a second call.
 */
export const componentsOutputSchema = z.strictObject({
  components: z.array(z.union([batchWebComponentSchema, batchDioxusComponentSchema])),
  deferred: stringsSchema,
  framework: componentFrameworkNameSchema,
  groups: z.array(dioxusGroupSchema).optional(),
  hooks: z.record(textSchema, z.strictObject(batchHookShape)).optional(),
  icons: z.array(z.strictObject({ code: textSchema, name: textSchema, optional: z.boolean().optional() })).optional(),
  imports: stringsSchema,
  missing: z.array(z.strictObject({ message: textSchema, name: textSchema, suggestions: stringsSchema.optional() })),
  optionalIconImports: stringsSchema.optional(),
  /** React: compact props of related catalog components the call did not request, such as DialogTitle. */
  parts: z.array(partSchema).optional(),
  recipes: z.array(
    z.strictObject({ description: textSchema, install: textSchema, matches: stringsSchema, name: textSchema })
  ),
  /** Names resolved from another library's name or spelling, such as Modal to Dialog. */
  resolved: z.array(z.strictObject({ name: textSchema, requested: textSchema })).optional(),
  setup: textSchema.optional(),
  sharedApiReference: z.array(apiReferenceRowSchema).optional(),
  styleNote: textSchema.optional(),
  styles: stringsSchema,
  /** The requested task recipe: composition steps, compositions to avoid, icons and starter recipes. */
  task: z
    .strictObject({
      avoid: stringsSchema,
      frameworkNote: textSchema.optional(),
      icons: z.array(z.strictObject({ code: textSchema, name: textSchema })),
      id: textSchema,
      recipes: z.array(z.strictObject({ install: textSchema, name: textSchema })),
      steps: stringsSchema,
      summary: textSchema,
      title: textSchema,
      unavailable: stringsSchema.optional()
    })
    .optional(),
  /** React: the Lumen types every listed component, rendered part and hook names, each declaration once. */
  types: typesSchema.optional()
})
export const nativeComponentOutputSchema = z.union([
  z.strictObject({ component: nativeComponentSchema, found: z.literal(true) }),
  missingSchema
])

/** A native component in a batch: its contract for the selected platform; packages and imports sit in the result. */
const nativeBatchComponentSchema = z.strictObject({
  accessibility: textSchema,
  api: z.array(apiRowSchema).optional(),
  contract: textSchema,
  example: textSchema.optional(),
  examples: z.array(nativeExampleSchema).optional(),
  /** Only when it differs from symbol. */
  exportName: textSchema.optional(),
  guidance: textSchema,
  name: textSchema,
  /** Present only when the result lists more than one package. */
  packageName: textSchema.optional(),
  /** Names of the result's sharedApi rows this component also takes. */
  sharedApiNames: stringsSchema.optional(),
  summary: textSchema,
  supportedPlatforms: stringsSchema.optional(),
  symbol: textSchema
})

/**
 * `lumen_get_native_components`: several native contracts for one platform, each package's install
 * and setup once, merged imports, API rows several components repeat once, and the names left for a
 * second call.
 */
export const nativeComponentsOutputSchema = z.strictObject({
  components: z.array(nativeBatchComponentSchema),
  deferred: stringsSchema,
  imports: stringsSchema,
  missing: z.array(z.strictObject({ message: textSchema, name: textSchema })),
  packages: z.array(
    z.strictObject({
      install: textSchema,
      maturity: z.enum(['Experimental', 'Pilot', 'Supported']),
      packageName: textSchema,
      setup: textSchema
    })
  ),
  platform: platformNameSchema,
  sharedApi: z.array(apiRowSchema).optional()
})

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
