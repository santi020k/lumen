import { act, createElement, type ReactElement, useState } from 'react'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

import { LumenChevronDownIconGraphic } from './static-icons/chevron-down.generated.js'
import { LumenChevronRightIconGraphic } from './static-icons/chevron-right.generated.js'
import { LumenTreeGrid, type LumenTreeGridProps } from './tree-grid-components.js'
import { lumenTreeGridMetrics, resolveLumenTreeGridLabelInset } from './tree-grid-recipes.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
vi.mock('react-native', () => ({
  I18nManager: { isRTL: false },
  Platform: { OS: 'ios' },
  Pressable: (props: Record<string, unknown>): ReactElement => createElement('Button', props),
  ScrollView: (props: Record<string, unknown>): ReactElement => createElement('ScrollView', props),
  Text: (props: Record<string, unknown>): ReactElement => createElement('Text', props),
  View: (props: Record<string, unknown>): ReactElement => createElement('View', props),
  FlatList: (props: {
    data: readonly unknown[]
    renderItem: (value: { index: number; item: unknown }) => ReactElement
  }): ReactElement =>
    createElement(
      'List',
      props,
      props.data.map((item, index) => props.renderItem({ index, item }))
    )
}))
vi.mock('react-native-svg', () => ({
  Path: (props: Record<string, unknown>): ReactElement => createElement('Path', props),
  Svg: (props: Record<string, unknown>): ReactElement => createElement('Svg', props)
}))
vi.mock('./glyph-icon.js', () => ({
  LumenGlyphIcon: (props: Record<string, unknown>): ReactElement => createElement('Glyph', props)
}))
vi.mock('./primitives.js', () => ({
  LumenBadge: (props: Record<string, unknown>): ReactElement => createElement('Badge', props),
  LumenText: (props: Record<string, unknown>): ReactElement => createElement('Text', props)
}))
vi.mock('./theme-context.js', async () => {
  const { createLumenTheme } = await import('./theme.js')
  const theme = createLumenTheme('light')

  return { useLumenTheme: () => theme }
})
const roots: Root[] = []
const records = [
  { node: { id: 'root', label: 'Packages' }, cells: { status: { text: 'Group' } } },
  { node: { id: 'child', label: 'Astro', parentId: 'root' }, cells: { status: { text: 'Ready' } } },
  { node: { id: 'locked', label: 'Locked', disabled: true }, cells: {} },
  { node: { id: 'locked-child', label: 'Locked child', parentId: 'locked' }, cells: {} }
]
afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })
  roots.length = 0
})
const read = (instance: TestInstance, key: string): unknown => (instance.props as Record<string, unknown>)[key]
const render = (props: Partial<LumenTreeGridProps> = {}): { root: Root; change: ReturnType<typeof vi.fn> } => {
  const root = createRoot()
  const change = vi.fn()

  roots.push(root)
  act(() => {
    root.render(
      <LumenTreeGrid
        label="Project status"
        columns={[{ key: 'status', label: 'Status' }]}
        records={records}
        expandedIds={new Set(['root', 'unknown'])}
        onExpandedChange={change}
        {...props}
      />
    )
  })

  return { root, change }
}

const TreeGridDraftCell = (): ReactElement => {
  const [draft, setDraft] = useState('')

  return createElement('TextInput', { accessibilityLabel: 'Root draft', onChangeText: setDraft, value: draft })
}

const StatefulTreeGrid = (): ReactElement => {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())

  return (
    <LumenTreeGrid
      label="Project status"
      columns={[{ key: 'status', label: 'Status' }]}
      records={records}
      expandedIds={expandedIds}
      onExpandedChange={setExpandedIds}
      renderCell={(record, _column, cell) =>
        record.node.id === 'root' ? <TreeGridDraftCell /> : createElement('Text', null, cell?.text ?? '—')
      }
    />
  )
}

const button = (root: Root, label: string): TestInstance => {
  const found = root.container.queryAll(item => item.type === 'Button' && read(item, 'accessibilityLabel') === label)[0]

  if (!found) throw new Error(`Missing ${label}`)

  return found
}
const press = (item: TestInstance): void => {
  const callback = read(item, 'onPress')

  if (typeof callback !== 'function') throw new Error('Missing callback')
  act(() => {
    Reflect.apply(callback, undefined, [])
  })
}

test('controlled disclosure preserves unknown IDs and renders labeled cells without changing input', () => {
  const { root, change } = render({ formatDisclosure: (name, expanded) => `${name}:${expanded}` })

  press(button(root, 'Packages:true'))
  expect(change).toHaveBeenCalledWith(new Set(['unknown']))
  expect(read(button(root, 'Packages:true'), 'accessibilityState')).toEqual({ expanded: true, disabled: false })
  expect(root.container.queryAll(item => item.type === 'Text' && read(item, 'children') === 'Ready')).toHaveLength(1)
})

test('disabled ancestry blocks disclosure while readOnly permits browsing and informs host cells', () => {
  const cell = vi.fn<NonNullable<LumenTreeGridProps['renderCell']>>(() => createElement('Text', null, 'Custom cell'))
  const { root, change } = render({ readOnly: true, expandedIds: new Set(['locked']), renderCell: cell })

  press(button(root, 'Collapse Locked'))
  expect(change).not.toHaveBeenCalled()
  press(button(root, 'Expand Packages'))
  expect(change).toHaveBeenCalledWith(new Set(['locked', 'root']))
  expect(cell.mock.calls.some(call => call[3].disabled && call[3].readOnly)).toBe(true)
})

test('loading/error/invalid data hide stale disclosure and cell controls; empty state is localized', () => {
  for (const props of [
    { loading: true },
    { error: '' },
    { columns: [] },
    { records: [{ node: { id: 'cycle', label: 'Cycle', parentId: 'cycle' }, cells: {} }] }
  ]) {
    const { root, change } = render(props)

    expect(root.container.queryAll(item => item.type === 'Button')).toHaveLength(0)
    expect(change).not.toHaveBeenCalled()
  }
  const { root } = render({ records: [], emptyLabel: 'No project records' })

  expect(
    root.container.queryAll(item => item.type === 'Text' && read(item, 'children') === 'No project records')
  ).toHaveLength(1)
})

test('missing values use localized fallback and global disabled prevents proposals', () => {
  const { root, change } = render({ disabled: true, missingCellLabel: 'Unavailable' })

  press(button(root, 'Collapse Packages'))
  expect(change).not.toHaveBeenCalled()
  expect(
    root.container.queryAll(item => item.type === 'Text' && read(item, 'children') === 'Unavailable')
  ).toHaveLength(1)
})

test('invalid controlled expansion state uses the existing invalid label without records', () => {
  for (const value of [null, undefined, [], {}, new Set([7])]) {
    const input: Partial<LumenTreeGridProps> = { invalidLabel: 'Invalid expansion' }

    Object.defineProperty(input, 'expandedIds', { value, enumerable: true })
    const { root, change } = render(input)

    expect(root.container.queryAll(item => item.type === 'Button')).toHaveLength(0)
    expect(
      root.container.queryAll(item => item.type === 'Text' && read(item, 'children') === 'Invalid expansion')
    ).toHaveLength(1)
    expect(change).not.toHaveBeenCalled()
  }
})

const styleOf = (item: TestInstance): Record<string, unknown> => {
  const style = read(item, 'style')
  const entries: readonly unknown[] = Array.isArray(style) ? style : [style]

  return entries.reduce<Record<string, unknown>>((merged, entry) => {
    if (typeof entry === 'object' && entry !== null) Object.assign(merged, entry)

    return merged
  }, {})
}

const textNode = (root: Root, text: string): TestInstance => {
  const found = root.container.queryAll(item => item.type === 'Text' && read(item, 'children') === text)[0]

  if (!found) throw new Error(`Missing text ${text}`)

  return found
}

test('renders a framed table: header labels, indented hierarchy labels and hairline row dividers', () => {
  const { root } = render({ treeColumnLabel: 'Package' })

  expect(textNode(root, 'Package')).toBeDefined()
  expect(textNode(root, 'Status')).toBeDefined()

  const astro = textNode(root, 'Astro')
  const astroCell = astro.parent

  if (!astroCell) throw new Error('Missing hierarchy cell')

  expect(styleOf(astroCell)).toMatchObject({ flexDirection: 'row', paddingStart: resolveLumenTreeGridLabelInset(1) })
  expect(read(astro, 'accessibilityLabel')).toBe('Astro, Level 2')

  const rows = root.container.queryAll(
    item => item.type === 'View' && styleOf(item).minHeight === lumenTreeGridMetrics.rowMinHeight
  )

  expect(rows).toHaveLength(3)
  expect(rows.map(row => styleOf(row).borderBottomWidth)).toEqual([1, 1, 0])
})

test('default, missing and badge cells announce their visible column without repeating visual labels', () => {
  const { root } = render({ missingCellLabel: 'Unavailable' })

  expect(read(textNode(root, 'Ready'), 'accessibilityLabel')).toBe('Status, Ready')
  expect(read(textNode(root, 'Unavailable'), 'accessibilityLabel')).toBe('Status, Unavailable')
  expect(root.container.queryAll(item => item.type === 'Text' && read(item, 'children') === 'Status')).toHaveLength(1)

  const badges = render({ badgeTone: () => 'success' }).root
  const ready = badges.container.queryAll(item => item.type === 'Badge' && read(item, 'children') === 'Ready')[0]

  if (!ready) throw new Error('Missing status badge')
  expect(read(ready, 'accessible')).toBe(true)
  expect(read(ready, 'accessibilityLabel')).toBe('Status, Ready')
})

test('deep expanded rows widen the shared hierarchy track while collapsed descendants do not', () => {
  const deep = Array.from({ length: 8 }, (_, index) => ({
    node: { id: String(index), label: `Record ${index}`, parentId: index === 0 ? null : String(index - 1) },
    cells: { status: { text: 'Ready' } }
  }))
  const { root } = render({
    records: deep,
    expandedIds: new Set(deep.map(record => record.node.id)),
    treeColumnLabel: 'Record'
  })
  const deepest = textNode(root, 'Record 7')
  const headerCell = textNode(root, 'Record').parent
  const rootCell = textNode(root, 'Record 0').parent
  const deepestCell = deepest.parent

  if (!headerCell || !rootCell || !deepestCell) throw new Error('Missing shared hierarchy cells')
  expect(styleOf(headerCell).width).toBe(240)
  expect(styleOf(rootCell).width).toBe(240)
  expect(styleOf(deepestCell)).toMatchObject({ width: 240, paddingStart: 130 })
  expect(read(deepest, 'accessibilityLabel')).toBe('Record 7, Level 8')
  expect(root.container.queryAll(item => item.type === 'ScrollView')).toHaveLength(1)

  const collapsed = render({ records: deep, expandedIds: new Set(), treeColumnLabel: 'Record' }).root
  const collapsedCell = textNode(collapsed, 'Record 0').parent

  if (!collapsedCell) throw new Error('Missing collapsed hierarchy cell')
  expect(styleOf(collapsedCell).width).toBe(144)
})

test('crossing the scroll threshold through disclosure preserves controls, list and host cell state', () => {
  const root = createRoot()

  roots.push(root)
  act(() => {
    root.render(<StatefulTreeGrid />)
  })

  const frame = root.container.queryAll(item => item.type === 'View' && typeof read(item, 'onLayout') === 'function')[0]

  if (!frame) throw new Error('Missing measured table frame')
  const onLayout = read(frame, 'onLayout')
  const border = styleOf(frame).borderWidth

  if (typeof onLayout !== 'function' || typeof border !== 'number') throw new Error('Invalid table frame')
  act(() => {
    Reflect.apply(onLayout, undefined, [{ nativeEvent: { layout: { width: 240 + 2 * border } } }])
  })

  const scroller = root.container.queryAll(item => item.type === 'ScrollView')[0]
  const list = root.container.queryAll(item => item.type === 'List')[0]
  const draft = root.container.queryAll(
    item => item.type === 'TextInput' && read(item, 'accessibilityLabel') === 'Root draft'
  )[0]
  const disclosure = button(root, 'Expand Packages')

  if (!scroller || !list || !draft) throw new Error('Missing table content')
  const changeDraft = read(draft, 'onChangeText')

  if (typeof changeDraft !== 'function') throw new Error('Missing host draft callback')
  act(() => {
    Reflect.apply(changeDraft, undefined, ['Keep this draft'])
  })

  expect(read(scroller, 'scrollEnabled')).toBe(false)
  expect(read(scroller, 'showsHorizontalScrollIndicator')).toBe(false)
  press(disclosure)
  expect(read(scroller, 'scrollEnabled')).toBe(true)
  expect(read(scroller, 'showsHorizontalScrollIndicator')).toBe(true)
  expect(button(root, 'Collapse Packages')).toBe(disclosure)
  expect(root.container.queryAll(item => item.type === 'List')[0]).toBe(list)
  expect(root.container.queryAll(item => item.type === 'TextInput')[0]).toBe(draft)
  expect(read(draft, 'value')).toBe('Keep this draft')
  expect(textNode(root, 'Astro')).toBeDefined()

  press(disclosure)
  expect(read(scroller, 'scrollEnabled')).toBe(false)
  expect(read(scroller, 'showsHorizontalScrollIndicator')).toBe(false)
  expect(button(root, 'Expand Packages')).toBe(disclosure)
  expect(root.container.queryAll(item => item.type === 'ScrollView')[0]).toBe(scroller)
  expect(root.container.queryAll(item => item.type === 'List')[0]).toBe(list)
  expect(root.container.queryAll(item => item.type === 'TextInput')[0]).toBe(draft)
  expect(read(draft, 'value')).toBe('Keep this draft')
  expect(root.container.queryAll(item => item.type === 'Text' && read(item, 'children') === 'Astro')).toHaveLength(0)
})

test('ghost chevrons point down for expanded branches and right for collapsed ones', () => {
  const { root } = render()
  const expanded = button(root, 'Collapse Packages')
  const collapsed = button(root, 'Expand Locked')

  expect(expanded.queryAll(item => item.type === 'Glyph')[0]?.props).toMatchObject({
    icon: LumenChevronDownIconGraphic
  })
  expect(collapsed.queryAll(item => item.type === 'Glyph')[0]?.props).toMatchObject({
    icon: LumenChevronRightIconGraphic
  })
  // The 22pt chevron slot widens to a 44pt touch target.
  expect(read(expanded, 'hitSlop')).toEqual({ bottom: 11, left: 11, right: 11, top: 11 })
})

test('badgeTone shows status cells as badges while renderCell keeps precedence', () => {
  const badgeTone = vi.fn<NonNullable<LumenTreeGridProps['badgeTone']>>((_, cell) =>
    cell.text === 'Ready' ? 'success' : undefined
  )
  const { root } = render({ badgeTone })
  const badges = root.container.queryAll(item => item.type === 'Badge')

  expect(badges).toHaveLength(1)
  expect(badges[0]?.props).toMatchObject({ children: 'Ready', tone: 'success' })
  expect(textNode(root, 'Group')).toBeDefined()

  const custom = render({ badgeTone, renderCell: () => createElement('Text', null, 'Custom') })

  expect(custom.root.container.queryAll(item => item.type === 'Badge')).toHaveLength(0)
})
