import {
  type LumenComponentName,
  type LumenStylingContract,
  lumenComponentBehavior,
  lumenStylingContracts
} from '@santi020k/lumen-core'
import { componentCssName, getComponentEntry } from '@santi020k/lumen-core/component-delivery'

import { getLumenRegistryItem, type LumenRegistry, type LumenRegistryEntry, lumenRegistry } from './registry.js'
import { getComponentStylesheet } from './style-coverage.js'
import { terminalLine } from './terminal-output.js'

type LumenInspectFramework = 'astro' | 'elements' | 'react'

const inspectFrameworks: readonly LumenInspectFramework[] = ['astro', 'react', 'elements']

interface LumenInspectFrameworkReport {
  /** The import statement from the registry contract. */
  import?: string
  /** Stylesheets to import once, in order, when the adapter does not load them automatically. */
  styles: string[]
  /** Whether the adapter imports the component CSS itself. */
  stylesAutomatic: boolean
  /** A short usage example from the registry contract. */
  example?: string
  /** The command that installs a local wrapper for this framework. */
  addCommand: string
}

export interface LumenInspectReport {
  name: string
  type: LumenRegistryEntry['type']
  category?: string
  description?: string
  frameworks: Partial<Record<LumenInspectFramework, LumenInspectFrameworkReport>>
  api: {
    props: { name: string; type: string; required: boolean; default?: string }[]
    events: string[]
    slots: string[]
    composition: string[]
    stylingParts: string[]
    tokens: string[]
  }
  /** The stable styling hooks: root data-slot, part slots and documented custom properties. */
  styling?: {
    rootSlot: string
    parts: string[]
    customProperties: string[]
    stability: string
  }
  runtime?: string
  /** Components a recipe or component set contains. */
  components: string[]
  dependencies: string[]
}

const isComponentName = (name: string): name is LumenComponentName => Object.hasOwn(lumenComponentBehavior, name)

const stylingContracts: Partial<Readonly<Record<LumenComponentName, LumenStylingContract>>> = lumenStylingContracts

const frameworkStyles = (
  name: string,
  framework: LumenInspectFramework
): Pick<LumenInspectFrameworkReport, 'styles' | 'stylesAutomatic'> => {
  const stylesheet = getComponentStylesheet(name)

  // Astro components import their foundation and component CSS themselves.
  if (framework === 'astro') return { styles: [], stylesAutomatic: true }

  const adapter = `@santi020k/lumen-${framework}`

  return {
    styles: [`${adapter}/styles/foundation.css`, ...(stylesheet ? [`${adapter}/${stylesheet}`] : [])],
    stylesAutomatic: false
  }
}

/** Import and example from the published entry points, for components without a registry contract. */
const defaultUsage = (
  name: LumenComponentName,
  framework: LumenInspectFramework
): { example: string; importLine: string } => {
  if (framework === 'astro') {
    // The `./components/*` export already appends `.astro`, so the specifier omits it.
    return {
      example: `<${name}>…</${name}>`,
      importLine: `import ${name} from '@santi020k/lumen-astro/components/${name}'`
    }
  }

  const specifier = getComponentEntry(name, framework) ?? `@santi020k/lumen-${framework}`

  if (framework === 'react')
    return { example: `<${name}>…</${name}>`, importLine: `import { ${name} } from '${specifier}'` }

  const tag = `lumen-${componentCssName(name)}`

  return {
    example: `<${tag}>…</${tag}>`,
    importLine: `import { Lumen${name}Element } from '${specifier}'`
  }
}

const stylingApi = (name: string): LumenInspectReport['styling'] => {
  if (!isComponentName(name)) return undefined

  const contract: LumenStylingContract | undefined = stylingContracts[name]

  if (!contract) return undefined

  return {
    customProperties: [...contract.customProperties],
    parts: [...contract.parts],
    rootSlot: contract.rootSlot,
    stability: contract.stability
  }
}

const astroRuntime = (name: string): string | undefined => {
  if (!isComponentName(name)) return undefined

  const behavior = lumenComponentBehavior[name]

  return behavior.astro === 'ui-primitives'
    ? 'Astro: mount <UIPrimitives /> from @santi020k/lumen-astro/runtime once in the root layout.'
    : undefined
}

/** Describes one registry entry: imports, styles, API and examples for each web framework. */
export const inspectLumenComponent = (
  name: string,
  registry: LumenRegistry = lumenRegistry
): LumenInspectReport | undefined => {
  const item = getLumenRegistryItem(name, registry)

  if (!item) return undefined

  const contract = item.type === 'component' ? item.contract : undefined
  const frameworks: Partial<Record<LumenInspectFramework, LumenInspectFrameworkReport>> = {}

  for (const framework of inspectFrameworks) {
    const fallback = isComponentName(item.name) ? defaultUsage(item.name, framework) : undefined
    const importLine = contract?.imports[framework] ?? fallback?.importLine
    const example = contract?.usage[framework] ?? fallback?.example

    // A component without a contract still has wrappers and styles for every web adapter.
    if (item.type === 'component' || importLine || example) {
      frameworks[framework] = {
        addCommand: `lumen add ${item.name} --target ${framework}`,
        ...(example ? { example } : {}),
        ...(importLine ? { import: importLine } : {}),
        ...frameworkStyles(item.name, framework)
      }
    }
  }

  const runtime = contract?.runtime ?? astroRuntime(item.name)
  const styling = stylingApi(item.name)

  return {
    api: {
      composition: [...(contract?.composition ?? [])],
      events: [...(contract?.events ?? [])],
      props: (contract?.props ?? []).map(prop => ({
        name: prop.name,
        required: prop.required === true,
        type: prop.type,
        ...(prop.default === undefined ? {} : { default: prop.default })
      })),
      slots: [...(contract?.slots ?? [])],
      stylingParts: [...(contract?.stylingParts ?? [])],
      tokens: [...(contract?.tokens ?? [])]
    },
    ...('category' in item ? { category: item.category } : {}),
    components: 'components' in item && item.components ? [...item.components] : [],
    dependencies: item.dependencies ? [...item.dependencies] : [],
    ...(item.description ? { description: item.description } : {}),
    frameworks,
    name: item.name,
    ...(runtime ? { runtime } : {}),
    ...(styling ? { styling } : {}),
    type: item.type
  }
}

const section = (heading: string, lines: readonly string[]): string[] =>
  lines.length ? ['', heading, ...lines.map(line => `  ${line}`)] : []

export const formatLumenInspectReport = (report: LumenInspectReport): string => {
  const frameworkLines = Object.entries(report.frameworks).flatMap(([framework, details]) => [
    `${framework}:`,
    ...(details.import ? [`  import   ${details.import}`] : []),
    details.stylesAutomatic
      ? '  styles   imported automatically by the component'
      : `  styles   ${details.styles.map(path => `import '${path}'`).join('; ')}`,
    ...(details.example ? [`  example  ${details.example}`] : []),
    `  wrapper  ${details.addCommand}`
  ])

  const props = report.api.props.map(
    prop => `${prop.name}: ${prop.type}${prop.required ? ' (required)' : ''}${prop.default ? ` = ${prop.default}` : ''}`
  )

  return [
    `${report.name} (${report.type})${report.category ? ` · ${report.category}` : ''}`,
    ...(report.description ? [report.description] : []),
    ...section('Frameworks', frameworkLines),
    ...section('Props', props),
    ...section('Events', report.api.events),
    ...section('Slots', report.api.slots),
    ...section('Composition', report.api.composition),
    ...section('Styling parts', report.api.stylingParts),
    ...section('Tokens', report.api.tokens),
    ...section(
      'Styling hooks',
      report.styling
        ? [
            `[data-slot="${report.styling.rootSlot}"] (${report.styling.stability})`,
            ...report.styling.parts.map(part => `[data-slot="${part}"]`),
            ...report.styling.customProperties
          ]
        : []
    ),
    ...section('Runtime', report.runtime ? [report.runtime] : []),
    ...section('Components', report.components),
    ...section('Dependencies', report.dependencies)
  ]
    .map(terminalLine)
    .join('\n')
}
