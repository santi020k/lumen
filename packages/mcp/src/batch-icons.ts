import type { LumenData, LumenFramework } from './data.js'
import { webExampleIcon } from './icons.js'
import { scanMarkup } from './validation-scan.js'

export interface BatchIcon {
  code: string
  name: string
  /** Suggested for a custom trigger. The component's default trigger needs no icon import. */
  optional?: boolean
}

export interface ExampleIcon extends BatchIcon {
  specifier?: string
}

type CatalogIcon = NonNullable<ReturnType<typeof webExampleIcon>>

const iconMarkup = (icon: CatalogIcon, framework: LumenFramework): ExampleIcon => {
  const { name, react } = icon

  if (framework === 'react' && react) {
    return { code: `<Icon icon={${react.binding}} />`, name, specifier: react.specifier }
  }

  const code = framework === 'elements' ? `<lumen-icon name="${name}"></lumen-icon>` : `<Icon name="${name}" />`

  return { code, name }
}

/** SpeedDial takes string keys inside actions, even in React. Ignore expressions and unknown keys. */
const actionIcons = (source: string, icons: Map<string, ExampleIcon>, data: LumenData) => {
  for (const match of source.matchAll(/[,{]\s*icon\s*:\s*(["'])([a-z0-9:-]+)\1(?=\s*[,}])/gu)) {
    const icon = match[2] && webExampleIcon(match[2], data)

    if (icon && !icons.has(icon.name)) icons.set(icon.name, { code: `icon: "${icon.name}"`, name: icon.name })
  }
}

interface IconEdit {
  binding: string
  end: number
}

// Tags are scanned parent first, but a nested Icon can precede the parent's name attribute.
// Apply the recorded replacements in source order without rescanning the JSX or sorting tags.
const replaceIconNames = (example: string, edits: ReadonlyMap<number, IconEdit>): string => {
  if (!edits.size) return example

  const chunks: string[] = []
  let cursor = 0
  for (let index = example.indexOf('name'); index !== -1; index = example.indexOf('name', index + 4)) {
    const edit = edits.get(index)
    if (!edit) continue

    chunks.push(example.slice(cursor, index), `icon={${edit.binding}}`)
    cursor = edit.end
  }
  return chunks.join('') + example.slice(cursor)
}

/**
 * Scan catalog markup, including JSX nested in props. Only replace a literal name on a React Icon
 * with a known static definition. Copy untouched slices so labels, slots and sizes survive.
 */
export const readExampleIcons = (example: string, framework: LumenFramework, data: LumenData) => {
  const icons = new Map<string, ExampleIcon>()
  const edits = new Map<number, IconEdit>()
  let named = false
  let rendersIcon = false

  const iconTag = framework === 'elements' ? 'lumen-icon' : 'Icon'
  const hasIcons = example.includes(`<${iconTag}`) || example.includes('<SpeedDial')
  const tags = hasIcons ? scanMarkup(example).tags : []

  for (const tag of tags) {
    if (tag.name === 'SpeedDial') {
      const actions = tag.attributes.find(attribute => attribute.name === 'actions')

      if (actions?.expression) actionIcons(actions.raw, icons, data)
    }

    if (tag.name !== iconTag) continue

    rendersIcon = true
    const attribute = tag.attributes.find(item => item.name === 'name')
    const icon = attribute?.value ? webExampleIcon(attribute.value, data) : undefined

    if (icon) icons.set(icon.name, iconMarkup(icon, framework))

    if (framework !== 'react') continue

    if (!attribute || !icon?.react) {
      named = true
      continue
    }

    edits.set(attribute.start, { binding: icon.react.binding, end: attribute.end })
  }

  return { example: replaceIconNames(example, edits), icons, named, rendersIcon }
}

const triggerNames = (names: ReadonlySet<string>): string[] => {
  const triggers: string[] = []

  const navigation = ['AppHeader', 'Drawer', 'NavigationMenu', 'Sidebar', 'SidebarTrigger', 'SiteHeader']

  if (navigation.some(name => names.has(name))) triggers.push('menu')

  if (names.has('DropdownMenu') || names.has('ContextMenu')) triggers.push('ellipsis')

  return triggers
}

const staticImport = (specifiers: readonly string[]) =>
  `import { ${specifiers.join(', ')} } from '@santi020k/lumen-react/icons'`

const specifiers = (icons: readonly ExampleIcon[]): string[] => icons.flatMap(icon => icon.specifier ?? [])

/** Keep optional trigger imports out of the block needed to run the examples. */
export const batchIconSummary = (
  framework: LumenFramework,
  names: ReadonlySet<string>,
  listed: ReadonlyMap<string, ExampleIcon>,
  rendersIcon: boolean,
  named: boolean,
  data: LumenData
) => {
  const examples = [...listed.values()]
  const extra: ExampleIcon[] = []

  for (const name of triggerNames(names)) {
    const icon = webExampleIcon(name, data)

    if (icon && !listed.has(icon.name)) extra.push(iconMarkup(icon, framework))
  }

  const imports: string[] = []
  const optionalImports: string[] = []
  const definitions = specifiers(examples)

  if (framework === 'react') {
    if (definitions.length > 0) imports.push(staticImport(named ? definitions : ['Icon', ...definitions]))

    if (extra.length > 0) {
      optionalImports.push(staticImport(rendersIcon ? specifiers(extra) : ['Icon', ...specifiers(extra)]))
    }
  }

  if (framework === 'astro' && extra.length > 0 && !rendersIcon) {
    optionalImports.push("import { Icon } from '@santi020k/lumen-astro'")
  }

  const icons: BatchIcon[] = [
    ...examples.map(({ name, code }) => ({ code, name })),
    ...extra.map(({ name, code }) => ({ code, name, optional: true }))
  ]

  return { icons, imports, optionalImports }
}
