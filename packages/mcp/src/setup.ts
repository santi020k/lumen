// cspell:words bunx
import * as z from 'zod'

import {
  type LumenComponentSnapshot,
  type LumenData,
  type LumenFramework,
  type LumenNativeComponentSnapshot,
  type LumenRecipeSnapshot,
  type LumenSetupCode,
  type LumenSetupEcosystem,
  type LumenSetupTarget,
  type LumenSetupTargetSnapshot,
  type LumenThemeSnapshot,
  loadLumenData,
  lumenNativeSetupPlatforms,
  lumenSetupTargets
} from './data.js'
import { resolveImportStatements } from './imports.js'
import { nativeIconSetup } from './native-icons.js'
import { normalize } from './normalize.js'
import { resolveTheme } from './themes.js'
import { type LumenToolResult, resolveComponent, resolveNativeComponent, resolveRecipe } from './tools.js'
import { reactTranslationGuide } from './translations.js'
import { pageBaseCss, themeStartup, themeSwitchNotes } from './web-setup.js'

export const lumenPackageManagers = ['pnpm', 'npm', 'yarn', 'bun'] as const

export type LumenPackageManager = (typeof lumenPackageManagers)[number]

/** Largest component list one setup request resolves. */
export const maxSetupComponents = 20

/** Longest component, theme or recipe name accepted from a client. */
export const maxSetupNameLength = 80

type WebTarget = Extract<LumenSetupTarget, LumenFramework>

type NativeTarget = keyof typeof lumenNativeSetupPlatforms

const nativeImplementation = (component: LumenNativeComponentSnapshot, target: NativeTarget) => {
  const implementation = component.implementations[lumenNativeSetupPlatforms[target]]

  if (target === 'widgetkit' && implementation?.packageName !== 'LumenWidgetUI') return
  if (target === 'wearos' && implementation?.packageName !== 'com.santi020k:lumen-compose-wear') return

  return implementation
}

export interface LumenSetupArgs {
  components?: readonly string[] | undefined
  packageManager?: LumenPackageManager | undefined
  recipe?: string | undefined
  target: LumenSetupTarget
  theme?: string | undefined
}

interface LumenSetupPackage {
  ecosystem: LumenSetupEcosystem
  name: string
  optional: boolean
  /** Adapters and the CLI carry an exact version; peers carry their accepted range. */
  role: 'adapter' | 'cli' | 'peer'
  version: string
}

interface LumenSetupComponent {
  imports: string[]
  name: string
  packageName: string
  setup: string[]
  styleImports: string[]
}

export interface LumenSetupDetails {
  /** Web targets: how dark mode, the theme switch, named presets and density are applied. */
  appearance: string[]
  availableThemes: string[]
  cli: null | {
    commands: { command: string; purpose: string }[]
    install: string
    notes: string[]
  }
  components: LumenSetupComponent[]
  docs: string
  install: { commands: string[]; notes: string[]; snippets: LumenSetupCode[] }
  label: string
  packageManager: LumenPackageManager
  packages: LumenSetupPackage[]
  recipe: null | { command: string; instructions: string[]; name: string }
  requirements: string[]
  runtime: { code: LumenSetupCode | null; steps: string[] }
  /** `pageBase` paints the document: React and Elements style only component roots. */
  styles: { imports: string[]; notes: string[]; pageBase: LumenSetupCode | null }
  target: LumenSetupTarget
  theme: null | {
    code: LumenSetupCode | null
    id: string
    kind: LumenThemeSnapshot['kind']
    label: string
    steps: string[]
  }
  verification: string[]
}

export type LumenSetupResult =
  | { found: false; message: string; suggestions: string[] }
  | { found: true; setup: LumenSetupDetails }

const textSchema = z.string().trim()
const textsSchema = z.array(textSchema)
const codeSchema = z.strictObject({ code: z.string(), language: textSchema })

export const lumenSetupOutputSchema = z.union([
  z.strictObject({
    found: z.literal(true),
    setup: z.strictObject({
      appearance: textsSchema,
      availableThemes: textsSchema,
      cli: z
        .strictObject({
          commands: z.array(z.strictObject({ command: textSchema, purpose: textSchema })),
          install: textSchema,
          notes: textsSchema
        })
        .nullable(),
      components: z.array(
        z.strictObject({
          imports: textsSchema,
          name: textSchema,
          packageName: textSchema,
          setup: textsSchema,
          styleImports: textsSchema
        })
      ),
      docs: textSchema,
      install: z.strictObject({ commands: textsSchema, notes: textsSchema, snippets: z.array(codeSchema) }),
      label: textSchema,
      packageManager: z.enum(lumenPackageManagers),
      packages: z.array(
        z.strictObject({
          ecosystem: z.enum(['cargo', 'gradle', 'npm', 'ohpm', 'swiftpm']),
          name: textSchema,
          optional: z.boolean(),
          role: z.enum(['adapter', 'cli', 'peer']),
          version: textSchema
        })
      ),
      recipe: z.strictObject({ command: textSchema, instructions: textsSchema, name: textSchema }).nullable(),
      requirements: textsSchema,
      runtime: z.strictObject({ code: codeSchema.nullable(), steps: textsSchema }),
      styles: z.strictObject({ imports: textsSchema, notes: textsSchema, pageBase: codeSchema.nullable() }),
      target: z.enum(lumenSetupTargets),
      theme: z
        .strictObject({
          code: codeSchema.nullable(),
          id: textSchema,
          kind: z.enum(['core-preset', 'stylesheet-theme']),
          label: textSchema,
          steps: textsSchema
        })
        .nullable(),
      verification: textsSchema
    })
  }),
  z.strictObject({ found: z.literal(false), message: textSchema, suggestions: textsSchema })
])

const isWebTarget = (target: LumenSetupTarget): target is WebTarget =>
  target === 'astro' || target === 'react' || target === 'elements'

const isNativeTarget = (target: LumenSetupTarget): target is NativeTarget => target in lumenNativeSetupPlatforms

// Verified against packages/core/styles/foundation.css, packages/core/src/theme-toggle.ts and the
// density rules in packages/lumen/styles.css. Native targets theme through their own setup steps.
const appearanceNotes = (target: LumenSetupTarget): string[] =>
  isWebTarget(target)
    ? [
        `Light is the default. Set data-theme="dark" on <html> or a container for dark mode. To restore a saved theme or follow prefers-color-scheme before first paint, use the head script. ${themeStartup[target]}`,
        `${themeSwitchNotes[target]} It sets data-theme and the dark class on <html> and saves the choice in localStorage under "lumen-theme".`,
        'Named presets add their stylesheet and data-lumen-preset="<id>" on <html> (pass theme for exact steps); they switch to dark with the same data-theme="dark", or data-lumen-scheme="dark".',
        'Density: data-ui-density="compact", "comfortable" or "spacious" on <html> or any container sets control heights, padding and gaps, not text size. Unset is the default: 40px controls with a fine pointer, 44px on touch screens and narrow viewports. The root "comfortable" is a step larger (44px everywhere), unlike Card\'s density="comfortable", which is the Card default; map an app setting named "comfortable" or "default" to unset unless it should enlarge controls.',
        "Write the app's default appearance on <html> in the root document (index.html or the root layout): data-theme, data-lumen-preset, data-lumen-palette and data-ui-density. A user preference may change them at runtime; the defaults in source let a later page, session or sibling app match them."
      ]
    : []

const unique = (values: readonly string[]): string[] => [...new Set(values)]

// Case, separators and camel-case boundaries are not significant in catalog names.
const compact = (value: string): string => normalize(value).replaceAll('-', '')

const editDistance = (left: string, right: string): number => {
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index)

  for (let row = 1; row <= left.length; row += 1) {
    const current = [row]

    for (let column = 1; column <= right.length; column += 1) {
      const substitution = (previous[column - 1] ?? 0) + (left[row - 1] === right[column - 1] ? 0 : 1)

      current.push(Math.min((previous[column] ?? 0) + 1, (current[column - 1] ?? 0) + 1, substitution))
    }

    previous = current
  }

  return previous[right.length] ?? 0
}

/**
 * Up to `limit` close catalog names: containment first, then a small edit distance. Queries longer
 * than any accepted name return no suggestions, which bounds the quadratic distance work.
 */
export const suggestNames = (query: string, candidates: readonly string[], limit = 3): string[] => {
  if (query.length > maxSetupNameLength) return []

  const target = compact(query)

  if (!target) return []

  const threshold = Math.max(2, Math.floor(target.length / 3))

  return candidates
    .flatMap(candidate => {
      const key = compact(candidate)

      if (key.includes(target) || target.includes(key)) return [{ candidate, distance: 0 }]

      if (Math.abs(key.length - target.length) > threshold) return []

      const distance = editDistance(target, key)

      return distance <= threshold ? [{ candidate, distance }] : []
    })
    .sort((left, right) => left.distance - right.distance || left.candidate.localeCompare(right.candidate))
    .slice(0, limit)
    .map(entry => entry.candidate)
}

const notFound = (message: string, suggestions: string[]): LumenToolResult<LumenSetupResult> => ({
  data: { found: false, message, suggestions },
  isError: true,
  text: suggestions.length > 0 ? `${message}\nSuggestions: ${suggestions.join(', ')}.` : message
})

const resolveWebComponent = (name: string, data: LumenData): LumenComponentSnapshot | undefined =>
  resolveComponent(name, data) ?? data.components.find(component => compact(component.name) === compact(name))

const resolveNativeName = (name: string, data: LumenData): LumenNativeComponentSnapshot | undefined =>
  resolveNativeComponent(name, data) ??
  data.nativeComponents.find(
    component => compact(component.name) === compact(name) || compact(component.id) === compact(name)
  )

const themeAvailable = (theme: LumenThemeSnapshot, target: LumenSetupTarget): boolean =>
  isWebTarget(target) ? true : theme.native.some(entry => entry.platform === target)

const addVerbs: Record<LumenPackageManager, string> = {
  bun: 'bun add',
  npm: 'npm install',
  pnpm: 'pnpm add',
  yarn: 'yarn add'
}

const devFlags: Record<LumenPackageManager, string> = { bun: '--dev', npm: '-D', pnpm: '-D', yarn: '-D' }

const execPrefixes: Record<LumenPackageManager, string> = {
  bun: 'bunx',
  npm: 'npx',
  pnpm: 'pnpm exec',
  yarn: 'yarn'
}

// Ranges such as `>=12 <16` contain shell operators and spaces, so they are quoted.
const packageSpec = (name: string, version: string): string => {
  const spec = `${name}@${version}`

  return /^[\w@./:-]+$/.test(spec) ? spec : `"${spec}"`
}

const addCommand = (packageManager: LumenPackageManager, specs: readonly string[], dev = false): string =>
  [addVerbs[packageManager], ...(dev ? [devFlags[packageManager]] : []), ...specs].join(' ')

const targetPackages = (snapshot: LumenSetupTargetSnapshot): LumenSetupPackage[] => [
  ...snapshot.packages.map(entry => ({
    ecosystem: snapshot.ecosystem,
    name: entry.name,
    optional: false,
    role: 'adapter' as const,
    version: entry.version
  })),
  ...snapshot.peers.map(peer => ({
    ecosystem: 'npm' as const,
    name: peer.name,
    optional: peer.optional,
    role: 'peer' as const,
    version: peer.range
  }))
]

const installSetup = (
  snapshot: LumenSetupTargetSnapshot,
  packageManager: LumenPackageManager,
  adapters: LumenSetupPackage[]
) => {
  if (snapshot.ecosystem !== 'npm') {
    const snippets = [...snapshot.installSnippets]

    if (snapshot.ecosystem === 'gradle') {
      const dependencies = adapters
        .filter(adapter => !snapshot.packages.some(entry => entry.name === adapter.name))
        .map(adapter => `    implementation("${adapter.name}:${adapter.version}")`)

      if (dependencies.length > 0) {
        snippets.push({ code: `dependencies {\n${dependencies.join('\n')}\n}`, language: 'kotlin' })
      }
    }

    if (snapshot.ecosystem === 'swiftpm' && adapters.some(adapter => adapter.name === 'LumenPhone')) {
      snippets.push({
        code: '// Add alongside LumenUI in the app target’s dependencies.\n.product(name: "LumenPhone", package: "lumen-swift")',
        language: 'swift'
      })
    }

    return { commands: snapshot.installCommands, notes: snapshot.installNotes, snippets }
  }

  const specs = [
    ...snapshot.packages.map(entry => packageSpec(entry.name, entry.version)),
    ...snapshot.peers.filter(peer => peer.install).map(peer => packageSpec(peer.name, peer.range))
  ]

  return { commands: [addCommand(packageManager, specs)], notes: snapshot.installNotes, snippets: [] }
}

const requirementLines = (snapshot: LumenSetupTargetSnapshot): string[] => [
  ...snapshot.requirements,
  ...snapshot.peers
    .filter(peer => !peer.install)
    .map(peer => `${peer.name} ${peer.range} (${peer.optional ? 'optional peer' : 'peer, provided by the app'})`)
]

interface SetupError {
  error: LumenToolResult<LumenSetupResult>
}

const setupError = (message: string, suggestions: string[]): SetupError => ({ error: notFound(message, suggestions) })

interface ResolvedInputs {
  components: LumenComponentSnapshot[]
  desktop?: { components: LumenSetupComponent[]; snapshot: LumenSetupTargetSnapshot }
  nativeComponents: LumenNativeComponentSnapshot[]
  recipe: LumenRecipeSnapshot | undefined
  theme: LumenThemeSnapshot | undefined
}

const listToolHint = (target: LumenSetupTarget): string => {
  if (isNativeTarget(target)) return 'lumen_list_native_components'

  return target === 'dioxus' ? 'lumen_list_components with framework "dioxus"' : 'lumen_list_components'
}

const resolveComponents = (
  names: readonly string[],
  target: LumenSetupTarget,
  data: LumenData,
  label: string
): SetupError | { components: LumenComponentSnapshot[]; native: LumenNativeComponentSnapshot[] } => {
  const components: LumenComponentSnapshot[] = []
  const native: LumenNativeComponentSnapshot[] = []
  const missing: { name: string; suggestions: string[] }[] = []
  const unavailable: string[] = []

  for (const name of unique(names)) {
    if (isNativeTarget(target)) {
      const component = resolveNativeName(name, data)

      if (!component) {
        missing.push({
          name,
          suggestions: suggestNames(
            name,
            data.nativeComponents.map(entry => entry.name)
          )
        })
      } else if (nativeImplementation(component, target)) {
        if (!native.includes(component)) native.push(component)
      } else {
        unavailable.push(component.name)
      }

      continue
    }

    const component = resolveWebComponent(name, data)

    if (!component) {
      missing.push({
        name,
        suggestions: suggestNames(
          name,
          data.components.map(entry => entry.name)
        )
      })
    } else if (isWebTarget(target) && !component.frameworks[target]) {
      unavailable.push(component.name)
    } else if (target === 'dioxus' && !component.dioxus?.available) {
      unavailable.push(component.name)
    } else if (!components.includes(component)) {
      components.push(component)
    }
  }

  if (missing.length > 0) {
    const details = missing.map(entry =>
      entry.suggestions.length > 0
        ? `"${entry.name}" (did you mean ${entry.suggestions.join(', ')}?)`
        : `"${entry.name}" (no close match)`
    )

    return setupError(
      `Unknown component${missing.length === 1 ? '' : 's'} for ${label}: ${details.join('; ')}. Use ${listToolHint(
        target
      )} to see available names.`,
      unique(missing.flatMap(entry => entry.suggestions))
    )
  }

  if (unavailable.length > 0) {
    return setupError(
      `${unavailable.join(', ')} ${unavailable.length === 1 ? 'is' : 'are'} not available for ${label}.`,
      []
    )
  }

  return { components, native }
}

const resolveGpuiControls = (
  names: readonly string[],
  catalog: LumenData['setup']['gpuiDesktop']
): NonNullable<ResolvedInputs['desktop']> | SetupError => {
  const adapter = catalog?.packages[0]

  if (!catalog || !adapter) return setupError('This GPUI catalog supports theme setup only. Omit components.', [])

  const components: LumenSetupComponent[] = []
  const controls = new Map(catalog.controls.map(control => [compact(control.name), control]))

  for (const name of names) {
    const control = controls.get(compact(name))

    if (!control) {
      const available = catalog.controls.map(entry => entry.name)

      return setupError(
        `Unknown GPUI control "${name}". Available controls include ${available.join(', ')}.`,
        suggestNames(name, available)
      )
    }

    if (components.some(entry => entry.name === control.name)) continue

    components.push({
      imports: [`use lumen_gpui::${control.name};`],
      name: control.name,
      packageName: adapter.name,
      setup: [control.usage],
      styleImports: []
    })
  }

  return { components, snapshot: catalog }
}

const resolveInputs = (args: LumenSetupArgs, data: LumenData, label: string): ResolvedInputs | SetupError => {
  const { target } = args
  let theme: LumenThemeSnapshot | undefined

  if (args.theme !== undefined) {
    theme = resolveTheme(args.theme, data)

    const available = data.tokens.themes.filter(entry => themeAvailable(entry, target)).map(entry => entry.id)

    if (!theme) {
      return setupError(
        `Unknown theme "${args.theme}". Themes for ${label}: ${available.join(', ')}.`,
        suggestNames(
          args.theme,
          data.tokens.themes.map(entry => entry.id)
        )
      )
    }

    if (!themeAvailable(theme, target)) {
      return setupError(
        `Theme ${theme.label} (${theme.id}) is not available for ${label}. Themes for ${label}: ${available.join(', ')}.`,
        available
      )
    }
  }

  let recipe: LumenRecipeSnapshot | undefined

  if (args.recipe !== undefined) {
    recipe = resolveRecipe(args.recipe, data)

    if (!recipe) {
      return setupError(
        `Unknown recipe "${args.recipe}". Use lumen_search with kind "recipe" to discover recipes.`,
        suggestNames(
          args.recipe,
          data.recipes.map(entry => entry.name)
        )
      )
    }

    if (!isWebTarget(target)) {
      return setupError(`Recipes install editable web starters for astro, react and elements; ${label} has none.`, [])
    }

    if (recipe.frameworks && !recipe.frameworks.includes(target)) {
      return setupError(`Recipe "${recipe.name}" supports ${recipe.frameworks.join(', ')}, not ${target}.`, [])
    }
  }

  if (target === 'gpui' && args.components?.length) {
    const desktop = resolveGpuiControls(args.components, data.setup.gpuiDesktop)

    if ('error' in desktop) return desktop

    return { components: [], desktop, nativeComponents: [], recipe, theme }
  }

  const resolved = resolveComponents([...(args.components ?? []), ...(recipe?.components ?? [])], target, data, label)

  if ('error' in resolved) return resolved

  return { components: resolved.components, nativeComponents: resolved.native, recipe, theme }
}

const webComponentSetup = (
  component: LumenComponentSnapshot,
  target: WebTarget,
  packageName: string,
  data: LumenData
): LumenSetupComponent => {
  const detail = component.frameworkDetails[target]
  const stylesheet = data.setup.componentStylesheets[component.name]

  return {
    imports: unique(resolveImportStatements(detail.importStatement, detail.example)),
    name: component.name,
    packageName: detail.packageName,
    setup: detail.behavior ? [detail.behavior.setup] : [],
    styleImports: target !== 'astro' && stylesheet ? [`import '${packageName}/${stylesheet}'`] : []
  }
}

const nativeComponentSetup = (
  component: LumenNativeComponentSnapshot,
  target: NativeTarget,
  basePackage: string
): LumenSetupComponent[] => {
  const implementation = nativeImplementation(component, target)

  if (!implementation) return []

  return [
    {
      imports: [implementation.importStatement],
      name: component.name,
      packageName: implementation.packageName,
      setup: [
        ...(implementation.packageName === basePackage
          ? []
          : [`Install ${implementation.packageName}: ${implementation.install}`, implementation.setup]),
        ...nativeIconSetup(implementation)
      ],
      styleImports: []
    }
  ]
}

const componentSetups = (
  target: LumenSetupTarget,
  inputs: ResolvedInputs,
  snapshot: LumenSetupTargetSnapshot,
  data: LumenData
): LumenSetupComponent[] => {
  const basePackage = snapshot.packages[0]?.name ?? ''

  if (inputs.desktop) return inputs.desktop.components

  if (isWebTarget(target)) {
    return inputs.components.map(component => webComponentSetup(component, target, basePackage, data))
  }

  if (isNativeTarget(target)) {
    return inputs.nativeComponents.flatMap(component => nativeComponentSetup(component, target, basePackage))
  }

  const prelude = snapshot.runtime.code?.code.split('\n').find(line => line.startsWith('use lumen_dioxus::')) ?? ''

  return inputs.components.map(component => ({
    imports: [component.dioxus?.importStatement ?? prelude].filter(statement => statement !== ''),
    name: component.name,
    packageName: basePackage,
    setup: [],
    styleImports: []
  }))
}

const pageBaseNote = 'Add pageBase once to the global stylesheet: Lumen styles component roots, not the document body.'

const styleSetup = (
  target: LumenSetupTarget,
  snapshot: LumenSetupTargetSnapshot,
  components: LumenSetupComponent[]
): LumenSetupDetails['styles'] => {
  const { foundation, full, mode, notes } = snapshot.styles
  const pageBase = target === 'react' || target === 'elements' ? pageBaseCss : null

  if (mode === 'selective' && foundation) {
    return {
      imports: [`import '${foundation}'`, ...unique(components.flatMap(component => component.styleImports))],
      notes: [
        ...notes,
        ...(components.length === 0
          ? [
              `lumen_get_components lists the stylesheets the requested components need, in order; import them after the foundation, or pass components here to list them.${full ? ` Keep '${full}' for prototypes: it loads the CSS of every component and theme.` : ''}`
            ]
          : []),
        ...(pageBase ? [pageBaseNote] : [])
      ],
      pageBase
    }
  }

  if (mode === 'automatic' && foundation) {
    return {
      imports: [],
      notes: [...notes, `For hand-written Lumen markup outside components, import '${foundation}' once.`],
      pageBase: null
    }
  }

  return { imports: [], notes: notes.length > 0 ? notes : ['No stylesheet import is needed.'], pageBase: null }
}

const runtimeSetup = (
  target: LumenSetupTarget,
  snapshot: LumenSetupTargetSnapshot,
  inputs: ResolvedInputs
): LumenSetupDetails['runtime'] => {
  const { runtime } = snapshot

  if (target === 'astro' && inputs.components.length > 0) {
    const interactive = inputs.components.filter(component => component.frameworkDetails.astro.behavior)

    if (interactive.length === 0) {
      return {
        code: null,
        steps: ['None of the selected components needs UIPrimitives; static components need no runtime.']
      }
    }

    const bypasses = interactive.flatMap(component => {
      const bypass = component.frameworkDetails.astro.behavior?.runtimeBypass

      return bypass ? [`${component.name}: set ${bypass} when application code owns the complete interaction.`] : []
    })

    return {
      code: runtime.code,
      steps: [runtime.summary, `Needed by ${interactive.map(component => component.name).join(', ')}.`, ...bypasses]
    }
  }

  if (target === 'react' && inputs.components.length > 0) {
    const hooks = inputs.components.flatMap(component => {
      const hook = component.frameworkDetails.react.behavior?.hook

      return hook ? [`${hook} (${component.name})`] : []
    })

    return {
      code: runtime.code,
      steps: [
        runtime.summary,
        ...(hooks.length > 0 ? [`Hooks for the selected components: ${unique(hooks).join(', ')}.`] : [])
      ]
    }
  }

  if (target === 'elements' && inputs.components.length > 0) {
    const [first] = inputs.components
    const importStatement = first?.frameworkDetails.elements.importStatement ?? ''
    const names = inputs.components.map(component => `'${component.name}'`).join(', ')

    return {
      code: { code: `${importStatement}\n\ndefineLumenElements([${names}])`, language: 'ts' },
      steps: [
        runtime.summary,
        'Pass the component names to limit registration to the tags this surface uses; omit them to register the complete catalog.'
      ]
    }
  }

  return { code: runtime.code, steps: [runtime.summary] }
}

const htmlAttribute = (theme: LumenThemeSnapshot): string => {
  if (theme.presetAttribute && theme.presetAttribute !== 'default') {
    return `data-lumen-preset="${theme.presetAttribute}"`
  }

  return theme.themeAttribute ? `data-theme="${theme.themeAttribute.light}"` : ''
}

const webThemeLanguages: Record<WebTarget, string> = { astro: 'astro', elements: 'ts', react: 'tsx' }

const webThemeSetup = (
  theme: LumenThemeSnapshot,
  target: WebTarget,
  packageName: string,
  label: string
): LumenSetupDetails['theme'] | string => {
  const steps: string[] = []
  let importStatement = ''

  if (theme.stylesheet) {
    const entry = theme.imports.find(candidate => candidate.packageName === packageName)

    if (!entry)
      return `${packageName} does not export ${theme.stylesheet}, so ${theme.label} is not available for ${label}.`

    importStatement = entry.statement

    steps.push(`Import ${packageName}/${theme.stylesheet} once, in the root layout or application entry.`)
  } else {
    steps.push('The foundation stylesheet already contains this appearance; no extra stylesheet is needed.')
  }

  if (theme.presetAttribute === 'default') {
    steps.push(
      'It applies without an attribute. Set data-lumen-preset="default" on a section to reset it inside another preset.'
    )
  } else if (theme.presetAttribute) {
    steps.push(`Set data-lumen-preset="${theme.presetAttribute}" on <html> or on the section it themes.`)
  }

  if (theme.presetAttribute) {
    steps.push(
      'Choose the scheme with data-theme="light" or "dark" on <html>, or pin a section with data-lumen-scheme="light" or "dark".'
    )
  }

  if (theme.themeAttribute) {
    steps.push(
      `Set data-theme="${theme.themeAttribute.light}" or "${theme.themeAttribute.dark}" on the root <html> element; the value also selects the scheme.`
    )
  }

  if (theme.fonts.selfHosted && theme.fonts.family) {
    steps.push(`Lumen self-hosts ${theme.fonts.family} with @font-face for this theme; no font setup is needed.`)
  }

  const attribute = htmlAttribute(theme)

  if (!importStatement) {
    return { code: null, id: theme.id, kind: theme.kind, label: theme.label, steps }
  }

  const code =
    target === 'astro'
      ? `---\n${importStatement}\n---\n\n<html lang="en"${attribute ? ` ${attribute}` : ''}>`
      : `${importStatement}\n\n// Root element: <html lang="en"${attribute ? ` ${attribute}` : ''}>`

  return {
    code: { code, language: webThemeLanguages[target] },
    id: theme.id,
    kind: theme.kind,
    label: theme.label,
    steps
  }
}

const nativeLanguages: Record<Exclude<LumenSetupTarget, WebTarget>, string> = {
  compose: 'kotlin',
  dioxus: 'rust',
  gpui: 'rust',
  harmonyos: 'arkts',
  'react-native': 'tsx',
  swiftui: 'swift',
  widgetkit: 'swift',
  wearos: 'kotlin'
}

const nativeThemeSteps = (target: LumenSetupTarget, entry: LumenThemeSnapshot['native'][number]): string[] => {
  if (target === 'dioxus') {
    return [
      `Pass preset: ${entry.api} to LumenTheme. LumenStyles already embeds every preset stylesheet.`,
      'LumenTheme also takes scheme: LumenScheme::Light or LumenScheme::Dark.'
    ]
  }

  if (target === 'gpui') {
    return [
      `Deserialize ${entry.api}.theme_set_json() into gpui_kit::component::ThemeSet and apply the Light or Dark ThemeConfig via Theme::update.`,
      'Enable the optional `fonts` feature to register Lumen’s bundled variable TrueType faces with cx.text_system().add_fonts(...).'
    ]
  }

  return [`Use ${entry.api}: ${entry.usage}`]
}

const themeSetup = (
  theme: LumenThemeSnapshot | undefined,
  target: LumenSetupTarget,
  snapshot: LumenSetupTargetSnapshot
): LumenSetupDetails['theme'] | string => {
  if (!theme) return null

  if (isWebTarget(target)) return webThemeSetup(theme, target, snapshot.packages[0]?.name ?? '', snapshot.label)

  const entry = theme.native.find(candidate => candidate.platform === target)

  if (!entry) return `Theme ${theme.label} (${theme.id}) is not available for ${snapshot.label}.`

  if (target === 'gpui' && snapshot.packages[0]?.name === 'lumen-gpui') {
    return {
      code: { code: `lumen_gpui::init_with(LumenGpuiOptions::new(${entry.api}), cx);`, language: 'rust' },
      id: theme.id,
      kind: theme.kind,
      label: theme.label,
      steps: ['Use this preset in the existing init_with call. The default features register the bundled fonts.']
    }
  }

  const usage = target === 'dioxus' ? ['rsx! {', '    LumenStyles {}', `    ${entry.usage}`, '}'] : [entry.usage]
  const code = [entry.importStatement, '', ...usage].join('\n')

  const steps = nativeThemeSteps(target, entry)

  return {
    code: { code, language: nativeLanguages[target] },
    id: theme.id,
    kind: theme.kind,
    label: theme.label,
    steps: [...steps, ...entry.notes]
  }
}

const cliSetup = (
  target: LumenSetupTarget,
  packageManager: LumenPackageManager,
  inputs: ResolvedInputs,
  data: LumenData
): LumenSetupDetails['cli'] => {
  const { cli } = data.setup
  const exec = execPrefixes[packageManager]
  const commands: { command: string; purpose: string }[] = []
  const notes: string[] = []

  if (cli.initFrameworks.includes(target)) {
    commands.push({
      command: `${exec} lumen init --framework ${target}`,
      purpose: 'Print the canonical setup for this framework without changing files.'
    })
  }

  if (cli.createFrameworks.includes(target)) {
    const themeId = inputs.theme?.id
    const themeFlag = themeId && cli.createThemes.includes(themeId) ? ` --theme ${themeId}` : ''

    commands.push({
      command: `${exec} lumen create --framework ${target}${themeFlag} --cwd ./my-app --dry-run`,
      purpose:
        'Preview a new starter in ./my-app. Remove --dry-run to write it; creation never overwrites files or installs dependencies.'
    })

    if (inputs.theme && !themeFlag) {
      notes.push(
        `lumen create accepts --theme ${cli.createThemes.join(', ')}; apply ${inputs.theme.label} with the theme steps after creation.`
      )
    }
  }

  if (inputs.recipe && isWebTarget(target)) {
    commands.push({
      command: `${exec} ${inputs.recipe.install[target]}`,
      purpose: `Copy the editable ${inputs.recipe.name} recipe files into the project.`
    })
  }

  if (commands.length === 0) return null

  if (isWebTarget(target) && cli.typescriptPeer) {
    notes.push(
      `lumen add and lumen doctor use the project's typescript compiler API (${cli.typescriptPeer}). If missing, run ${addCommand(packageManager, ['typescript@6'], true)}. For tsc 7, keep the compiler under a separate alias and map typescript to npm:@typescript/typescript6@~6.0.2.`
    )
  }

  if (!isWebTarget(target))
    notes.push('The CLI runs on Node.js; it scaffolds the native starter but does not install it.')

  return { commands, install: addCommand(packageManager, [packageSpec(cli.packageName, cli.version)], true), notes }
}

const verificationSteps = (
  target: LumenSetupTarget,
  packageManager: LumenPackageManager,
  adapters: LumenSetupPackage[],
  data: LumenData,
  theme: LumenThemeSnapshot | undefined
): string[] => {
  const exec = execPrefixes[packageManager]
  const tracked = adapters.filter(entry => Object.hasOwn(data.meta.packageVersions, entry.name))
  const untracked = adapters.filter(entry => !tracked.includes(entry))
  const steps: string[] = []

  if (tracked.length > 0) {
    steps.push(
      `Call lumen_check_compatibility with the resolved installed versions; this catalog expects ${tracked
        .map(entry => `${entry.name} ${entry.version}`)
        .join(', ')}.`
    )
  }

  if (untracked.length > 0) {
    steps.push(
      `Confirm the lock file resolves ${untracked.map(entry => `${entry.name} ${entry.version}`).join(', ')}, the version this catalog documents.`
    )
  }

  if (isWebTarget(target)) {
    steps.push(
      `With the CLI installed, run ${exec} lumen doctor to check adapter and style agreement, duplicate stylesheets and runtime mounts.`,
      `Check generated code with lumen_validate (framework: ${target}).`
    )
  }

  const targetChecks: Record<LumenSetupTarget, string[]> = {
    astro: [
      'When interactive components render, confirm <UIPrimitives /> renders once in the root layout, not beside each component.'
    ],
    compose: [
      'Confirm Gradle resolves the pinned artifact and that LumenTheme or LumenThemeScope wraps the application content.',
      `With the CLI available, run ${exec} lumen doctor-native in the Android project to compare the resolved version and theme placement.`
    ],
    dioxus: [
      'Confirm LumenStyles renders once near the root and that LumenTheme wraps the app.',
      'Run the app with your renderer, for example dx serve --platform web.'
    ],
    gpui: adapters.some(entry => entry.name === 'lumen-gpui')
      ? [
          'Confirm the gpui-kit window opens and the selected theme applies to its controls.',
          'Verify keyboard focus and disabled states with the host application’s key bindings.'
        ]
      : [
          'For gpui-component, apply the selected ThemeConfig via Theme::update.',
          'For bundled fonts, enable the `fonts` feature and call cx.text_system().add_fonts(lumen_gpui_theme::fonts::all_font_bytes()).'
        ],
    harmonyos: [
      'Confirm ohpm resolves the requested @santi020k/lumen-arkui version or pinned local checkout. Check the installed exports before using preview APIs.',
      'Compile the consuming ArkTS application with its configured DevEco Studio SDK and validate rendering, interaction, and accessibility on a HarmonyOS device.',
      'Render one LumenTheme inside a built-in root container; its palette is application-wide, not scoped per subtree.'
    ],
    widgetkit: [
      'Commit Package.resolved and link only LumenWidgetUI to the widget extension target.',
      'Build the WidgetKit extension for its supported iOS, macOS, or watchOS target; verify full-color, accented, and vibrant rendering, Dynamic Type, and Increase Contrast.',
      'Keep timelines, App Intents, widget families, privacy, and container backgrounds application-owned; use SF Symbols rather than Lumen application icon names.'
    ],
    wearos: [
      'Resolve lumen-compose-wear with Gradle and wrap wearable content in LumenWearTheme inside the application-owned Wear Material theme.',
      'Compile and run the consuming Wear OS application; verify round-screen layout, TalkBack, rotary input, and touch targets on the selected wearable device.'
    ],
    elements: [
      'Confirm defineLumenElements() runs once before any lumen-* tag renders.',
      'Confirm every rendered component, including conditional and runtime-inserted content, has its CSS imported.',
      'Confirm the page base paints the body with canvas, ink and --ui-font in light and dark schemes.'
    ],
    react: [
      'Confirm interactive components use their documented hooks and that no Astro UIPrimitives is mounted.',
      'Confirm every rendered component, including conditional and runtime-inserted content, has its CSS imported.',
      'Confirm the page base paints the body with canvas, ink and --ui-font in light and dark schemes.'
    ],
    'react-native': [
      'Confirm one LumenProvider wraps the application root.',
      'For HarmonyOS, follow docs/harmonyos.md and apps/playground-harmony/README.md before using these generic React Native steps. Preserve the pinned RNOH/CLI and third-party port tuple, Metro aliases, native font registration, and SDK; verify native build and phone runtime separately. This preview is not the ArkUI pilot and does not imply unchanged Expo support.'
    ],
    swiftui: [
      'Commit Package.resolved and confirm it resolves the pinned LumenUI version, with one theme applied near the root.',
      `With the CLI available, run ${exec} lumen doctor-native in the Xcode project to compare the resolved version and theme placement.`
    ]
  }

  steps.push(...targetChecks[target])

  if (theme) {
    steps.push(
      isWebTarget(target)
        ? `Check ${theme.label} in light and dark schemes at phone and desktop widths, with keyboard focus visible.`
        : `Check ${theme.label} in light and dark appearance, with increased contrast and larger text sizes.`
    )
  }

  return steps
}

const buildDetails = (
  args: LumenSetupArgs,
  inputs: ResolvedInputs,
  base: LumenSetupTargetSnapshot,
  data: LumenData
): LumenSetupDetails | string => {
  const { target } = args
  // A request for a datetime component makes its picker peer required for this app only.
  const needsPicker =
    target === 'react-native' &&
    inputs.nativeComponents.some(component =>
      nativeImplementation(component, target)?.importStatement.includes('@santi020k/lumen-react-native/datetime')
    )
  const snapshot = needsPicker
    ? {
        ...base,
        peers: base.peers.map(peer =>
          peer.name === '@react-native-community/datetimepicker' ? { ...peer, install: true, optional: false } : peer
        )
      }
    : base
  const packageManager = args.packageManager ?? 'pnpm'
  const theme = themeSetup(inputs.theme, target, snapshot)

  if (typeof theme === 'string') return theme

  // The runtime section already states the shared setup, so components keep only their own steps.
  const components = componentSetups(target, inputs, snapshot, data).map(component => ({
    ...component,
    setup: component.setup.filter(line => line !== snapshot.runtime.summary)
  }))
  const cli = cliSetup(target, packageManager, inputs, data)
  const packages = targetPackages(snapshot)

  for (const component of components) {
    const version = data.meta.packageVersions[component.packageName]

    if (version && !packages.some(entry => entry.name === component.packageName)) {
      packages.push({
        ecosystem: snapshot.ecosystem,
        name: component.packageName,
        optional: false,
        role: 'adapter',
        version
      })
    }
  }

  if (cli) {
    packages.push({
      ecosystem: 'npm',
      name: data.setup.cli.packageName,
      optional: true,
      role: 'cli',
      version: data.setup.cli.version
    })
  }

  const adapters = packages.filter(entry => entry.role === 'adapter')

  return {
    appearance: appearanceNotes(target),
    availableThemes: data.tokens.themes.filter(entry => themeAvailable(entry, target)).map(entry => entry.id),
    cli,
    components,
    docs: snapshot.docs,
    install: installSetup(snapshot, packageManager, adapters),
    label: snapshot.label,
    packageManager,
    packages,
    recipe:
      inputs.recipe && isWebTarget(target)
        ? {
            command: `${execPrefixes[packageManager]} ${inputs.recipe.install[target]}`,
            instructions: [
              ...(inputs.recipe.setup?.[target]?.dependencies ?? inputs.recipe.dependencies ?? []).map(
                dependency => `Dependency: ${dependency}`
              ),
              ...(inputs.recipe.setup?.[target]?.instructions ?? [])
            ],
            name: inputs.recipe.name
          }
        : null,
    requirements: requirementLines(snapshot),
    runtime: runtimeSetup(target, snapshot, inputs),
    styles: styleSetup(target, snapshot, components),
    target,
    theme,
    verification: verificationSteps(target, packageManager, adapters, data, inputs.theme)
  }
}

const fence = (code: LumenSetupCode): string[] => [`\`\`\`${code.language}`, code.code, '```']

const formatSetup = (setup: LumenSetupDetails): string => {
  const sections = [
    `# Lumen setup: ${setup.label}`,
    `Packages: ${setup.packages
      .filter(entry => entry.role === 'adapter')
      .map(entry => `${entry.name} ${entry.version}`)
      .join(', ')}`,
    `Docs: ${setup.docs}`,
    '',
    '## Install',
    ...(setup.install.commands.length > 0 ? fence({ code: setup.install.commands.join('\n'), language: 'sh' }) : []),
    ...setup.install.notes,
    ...setup.install.snippets.flatMap(fence),
    ...(setup.requirements.length > 0 ? ['', 'Requirements:', ...setup.requirements.map(line => `- ${line}`)] : [])
  ]

  if (setup.cli) {
    const cliPackage = setup.packages.find(entry => entry.role === 'cli')

    sections.push(
      '',
      `## Optional CLI${cliPackage ? ` (${cliPackage.name} ${cliPackage.version})` : ''}`,
      ...fence({ code: setup.cli.install, language: 'sh' }),
      ...setup.cli.commands.map(entry => `- \`${entry.command}\`: ${entry.purpose}`),
      ...setup.cli.notes
    )
  }

  sections.push('', '## Global styles')

  if (setup.styles.imports.length > 0) {
    sections.push(
      ...fence({ code: setup.styles.imports.join('\n'), language: setup.target === 'astro' ? 'astro' : 'ts' })
    )
  }

  sections.push(...setup.styles.notes, ...(setup.styles.pageBase ? fence(setup.styles.pageBase) : []))

  if (setup.appearance.length > 0) sections.push('', '## Appearance', ...setup.appearance.map(line => `- ${line}`))

  sections.push(
    '',
    '## Runtime setup',
    ...setup.runtime.steps,
    ...(setup.runtime.code ? fence(setup.runtime.code) : [])
  )

  if (setup.theme) {
    sections.push(
      '',
      `## Theme: ${setup.theme.label} (${setup.theme.id})`,
      ...setup.theme.steps.map(step => `- ${step}`),
      ...(setup.theme.code ? fence(setup.theme.code) : [])
    )
  } else {
    sections.push(
      '',
      '## Theme',
      `The default appearance needs no theme step. Themes for ${setup.label}: ${setup.availableThemes.join(', ')}.`
    )
  }

  if (setup.components.length > 0) {
    sections.push('', '## Components')

    for (const component of setup.components) {
      sections.push(
        `### ${component.name}`,
        ...component.imports.map(line => `- ${line}`),
        ...component.styleImports.map(line => `- ${line}`),
        ...component.setup.map(line => `- ${line}`)
      )
    }
  }

  if (setup.recipe) {
    sections.push(
      '',
      `## Recipe: ${setup.recipe.name}`,
      ...fence({ code: setup.recipe.command, language: 'sh' }),
      ...setup.recipe.instructions.map(line => `- ${line}`)
    )
  }

  // React agents bring shadcn/ui and Radix names; the guide maps them before the first draft.
  if (setup.target === 'react') sections.push('', '## Coming from shadcn/ui or Radix', ...reactTranslationGuide())

  sections.push('', '## Verify', ...setup.verification.map(line => `- ${line}`))

  return sections.join('\n')
}

/** Install, style, runtime, theme and verification steps for one Lumen target. */
export const getSetup = (
  args: LumenSetupArgs,
  data: LumenData = loadLumenData()
): LumenToolResult<LumenSetupResult> => {
  const snapshot = data.setup.targets[args.target]
  const inputs = resolveInputs(args, data, snapshot.label)

  if ('error' in inputs) return inputs.error

  const setup = buildDetails(args, inputs, inputs.desktop?.snapshot ?? snapshot, data)

  if (typeof setup === 'string') return notFound(setup, [])

  return { data: { found: true, setup }, text: formatSetup(setup) }
}
