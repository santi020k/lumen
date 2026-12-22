/** A structural subset of HAST. Keep this entry free of Astro, browser and unified runtime imports. */
interface Node {
  type: string
  tagName?: string
  properties?: Record<string, unknown>
  children?: Node[]
  value?: string
  data?: object
}

export interface RehypeLumenOptions {
  /** Group adjacent shell commands for distinct package managers. */
  packageManagers?: boolean
  copy?: boolean
  codeLabel?: string
  tabsLabel?: string
  tableLabel?: string
  copyLabel?: string
  copiedLabel?: string
  errorLabel?: string
}

const text = (value: string): Node => ({ type: 'text', value })
const element = (tagName: string, properties: Record<string, unknown>, children: Node[]): Node => ({
  type: 'element',
  tagName,
  properties,
  children
})
const tagged = (node: Node | undefined, tag: string) => node?.type === 'element' && node.tagName === tag
const child = (node: Node, tag: string) => node.children?.find(item => tagged(item, tag))
const properties = (node: Node): Record<string, unknown> => {
  node.properties ??= {}
  return node.properties
}
const classes = (node: Node): string[] => {
  const names = node.properties?.className
  if (Array.isArray(names)) return names.filter((item): item is string => typeof item === 'string')
  return typeof names === 'string' ? names.split(/\s+/u) : []
}

const content = (node: Node) => {
  const stack = [node]
  const chunks: string[] = []
  while (stack.length) {
    const current = stack.pop()
    if (current?.type === 'text' && current.value) chunks.push(current.value)
    const children = current?.children
    if (children)
      for (let i = children.length - 1; i >= 0; i--) {
        const item = children[i]
        if (item) stack.push(item)
      }
  }
  return chunks.join('')
}

const copyButton = (options: RehypeLumenOptions) => {
  const idle = options.copyLabel ?? 'Copy'
  const copied = options.copiedLabel ?? 'Copied'
  const error = options.errorLabel ?? 'Copy failed'
  return element(
    'button',
    {
      type: 'button',
      className: ['ui-code__copy'],
      dataUiCodeCopy: '',
      dataState: 'idle',
      dataCopyLabel: idle,
      dataCopyCopiedLabel: copied,
      dataCopyErrorLabel: error,
      ariaLabel: idle
    },
    [
      element('span', { className: ['ui-code__copy-text'] }, [
        element('span', { dataSlot: 'copy-idle' }, [text(idle)]),
        element('span', { dataSlot: 'copy-copied', hidden: true }, [text(copied)]),
        element('span', { dataSlot: 'copy-error', hidden: true }, [text(error)])
      ])
    ]
  )
}

interface Fence {
  figure: Node
  tab?: string
}

function codeBlock(node: Node, options: RehypeLumenOptions): Fence | undefined {
  const pretty =
    tagged(node, 'figure') &&
    (node.properties?.dataRehypePrettyCodeFigure ?? node.properties?.['data-rehype-pretty-code-figure']) != null
  if (!pretty && !tagged(node, 'pre')) return undefined
  const pre = pretty ? child(node, 'pre') : node
  const code = pre && child(pre, 'code')
  if (!pre || !code) return undefined
  const language = [
    code.properties?.dataLanguage,
    pre.properties?.dataLanguage,
    code.properties?.['data-language'],
    pre.properties?.['data-language'],
    classes(code)
      .find(name => name.startsWith('language-'))
      ?.slice(9)
  ].find((name): name is string => typeof name === 'string')
  const label = options.codeLabel ?? 'Code example'
  const figure = pretty ? node : element('figure', {}, [pre])
  const props = properties(figure)
  props.className = [...classes(figure), 'ui-code', 'ui-code--block']
  props.dataSlot = 'code'
  props.dataUiCode = ''
  props.dataCodeTheme = 'auto'
  props.dataCodeLabel = label
  if (language) props.dataLanguage = language
  const region = properties(pre)
  region.ariaLabel ??= label
  region.tabIndex ??= 0
  region.role ??= 'region'
  const existing = child(figure, 'figcaption')
  const header = existing ?? element('figcaption', {}, [])
  const headerProps = properties(header)
  headerProps.className = [...classes(header), 'ui-code__header']
  header.children ??= []
  const children = header.children
  if (!existing && language) children.push(element('span', { className: ['ui-code__language'] }, [text(language)]))
  if (options.copy !== false) children.push(copyButton(options))
  if (!existing && children.length) figure.children?.unshift(header)

  const meta: unknown = code.data && Reflect.get(code.data, 'meta')
  const tab =
    code.properties?.dataTab ??
    pre.properties?.dataTab ??
    (typeof meta === 'string' ? /(?:^|\s)tab="([^"]+)"/u.exec(meta)?.[1] : undefined)
  if (typeof tab === 'string' && tab.trim()) return { figure, tab: tab.trim() }
  if (options.packageManagers) {
    const manager = /^(bun|npm|pnpm|yarn)\s/u.exec(content(code).trimStart())?.[1]
    if (manager) return { figure, tab: manager }
  }
  return { figure }
}

function codeTabs(entries: Fence[], label: string): Node {
  const tabs = entries.map(({ tab }, index) =>
    element(
      'button',
      {
        className: ['ui-code-tabs__tab'],
        type: 'button',
        role: 'tab',
        dataValue: String(index),
        ariaSelected: String(index === 0)
      },
      [text(tab ?? String(index + 1))]
    )
  )
  // Keep every example readable until the Tabs controller links and activates the panels.
  const panels = entries.map(({ figure }, index) =>
    element(
      'div',
      {
        className: ['ui-code-tabs__panel'],
        role: 'tabpanel',
        dataValue: String(index)
      },
      [figure]
    )
  )
  return element(
    'div',
    { className: ['ui-tabs', 'ui-code-tabs'], dataSlot: 'code-tabs', dataUiTabs: '', dataInitialValue: '0' },
    [element('div', { className: ['ui-code-tabs__list'], role: 'tablist', ariaLabel: label }, tabs), ...panels]
  )
}

function callout(node: Node) {
  const paragraph = child(node, 'p')
  const first = paragraph?.children?.[0]
  if (first?.type !== 'text' || !first.value) return
  const marker = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?=\s|$)/u.exec(first.value)
  const kind = marker?.[1]
  if (!kind) return
  first.value = first.value.slice(kind.length + 3).trimStart()
  node.tagName = 'aside'
  const props = properties(node)
  props.className = [...classes(node), 'ui-callout']
  props.dataCallout = kind.toLowerCase()
  paragraph?.children?.unshift(element('strong', {}, [text(kind.slice(0, 1) + kind.slice(1).toLowerCase())]), text(' '))
}

const managed = new Set(['ui-code', 'ui-code-tabs', 'ui-table-wrap', 'ui-callout'])

/** Apply Lumen block markup after Markdown and syntax highlighting. Never parse text as HTML. */
export function rehypeLumen(options: RehypeLumenOptions = {}) {
  return (tree: Node): void => {
    const pending = [tree]
    while (pending.length) {
      const parent = pending.pop()
      if (!parent?.children) continue
      const output: Node[] = []
      const group: Fence[] = []
      const labels = new Set<string>()
      const whitespace: Node[] = []
      const flush = () => {
        if (group.length > 1) output.push(codeTabs(group, options.tabsLabel ?? 'Code examples'))
        else if (group[0]) output.push(group[0].figure)
        group.length = 0
        labels.clear()
        for (const space of whitespace) output.push(space)
        whitespace.length = 0
      }
      for (const node of parent.children) {
        if (group.length && node.type === 'text' && !node.value?.trim()) {
          whitespace.push(node)
          continue
        }
        if (node.type !== 'element' || classes(node).some(name => managed.has(name))) {
          flush()
          output.push(node)
          continue
        }
        const fence = codeBlock(node, options)
        if (fence?.tab) {
          if (labels.has(fence.tab)) flush()
          whitespace.length = 0
          labels.add(fence.tab)
          group.push(fence)
          continue
        }
        flush()
        if (fence) {
          output.push(fence.figure)
          continue
        }
        if (tagged(node, 'code')) {
          const props = properties(node)
          props.className = [...classes(node), 'ui-code', 'ui-code--inline']
          props.dataSlot = 'code'
          props.dataCodeTheme ??= 'auto'
          output.push(node)
          continue
        }
        if (tagged(node, 'table')) {
          const caption = child(node, 'caption')
          const label = (caption && content(caption).trim()) || options.tableLabel || 'Table'
          output.push(
            element(
              'div',
              { className: ['ui-table-wrap'], dataSlot: 'table', role: 'region', ariaLabel: label, tabIndex: 0 },
              [node]
            )
          )
        } else {
          if (tagged(node, 'blockquote')) callout(node)
          output.push(node)
        }
        if (node.tagName !== 'pre') pending.push(node)
      }
      flush()
      parent.children = output
    }
  }
}
