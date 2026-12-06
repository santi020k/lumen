import { act, createElement, isValidElement, type ReactElement } from 'react'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

import { LumenKanbanColumn, type LumenKanbanColumnProps } from './kanban-column-components.js'
import { resolveLumenKanbanCardChrome, resolveLumenKanbanColumnChrome } from './kanban-recipes.js'
import { createLumenTheme } from './theme.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
vi.mock('react-native', () => ({
  View: (props: Record<string, unknown>): ReactElement => createElement('View', props),
  Pressable: (props: Record<string, unknown>): ReactElement => createElement('Pressable', props),
  PanResponder: { create: () => ({ panHandlers: {} }) }
}))
vi.mock('react-native-svg', () => {
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)

  return Object.fromEntries(['Svg', 'Path', 'Circle', 'Line', 'Polyline', 'Rect'].map(name => [name, host(name)]))
})
vi.mock('./primitives.js', () => ({
  LumenBadge: (props: Record<string, unknown>): ReactElement => createElement('Badge', props),
  LumenButton: (props: Record<string, unknown>): ReactElement => createElement('Button', props),
  LumenText: (props: Record<string, unknown>): ReactElement => createElement('Text', props)
}))
vi.mock('./shared-components.js', () => ({
  LumenCard: (props: Record<string, unknown>): ReactElement => createElement('Card', props)
}))
vi.mock('./theme-context.js', async () => {
  const { createLumenTheme } = await import('./theme.js')
  const theme = createLumenTheme('light')

  return { useLumenTheme: () => theme }
})
const roots: Root[] = []

afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })
  roots.length = 0
})
const render = (
  props: Partial<LumenKanbanColumnProps> = {}
): {
  root: Root
  change: ReturnType<typeof vi.fn<LumenKanbanColumnProps['onColumnChange']>>
  add: ReturnType<typeof vi.fn>
  open: ReturnType<typeof vi.fn>
} => {
  const root = createRoot()
  const change = vi.fn<LumenKanbanColumnProps['onColumnChange']>()
  const add = vi.fn()
  const open = vi.fn()

  roots.push(root)
  act(() => {
    root.render(
      <LumenKanbanColumn
        column={{
          id: 'todo',
          label: 'Todo',
          cards: [
            { id: 'a', label: 'A' },
            { id: 'b', label: 'B' }
          ],
          capacity: 3
        }}
        onColumnChange={change}
        onAdd={add}
        onCardPress={open}
        {...props}
      />
    )
  })

  return { root, change, add, open }
}
const read = (instance: TestInstance, key: string): unknown => (instance.props as Record<string, unknown>)[key]
// Text actions render as Lumen buttons; reorder and drag controls are ghost icon buttons named by their label.
const isControl = (instance: TestInstance): boolean => instance.type === 'Button' || instance.type === 'Pressable'
const controlLabel = (instance: TestInstance): unknown =>
  instance.type === 'Button' ? read(instance, 'children') : read(instance, 'accessibilityLabel')
const button = (root: Root, label: string): TestInstance => {
  const match = root.container.queryAll(instance => isControl(instance) && controlLabel(instance) === label)[0]

  if (!match) throw new Error(`Missing button: ${label}`)

  return match
}
const press = (instance: TestInstance): void => {
  const action = read(instance, 'onPress')

  if (typeof action !== 'function') throw new Error('Missing action')
  act(() => {
    Reflect.apply(action, undefined, [])
  })
}

test('standalone column proposes reorder with stable identity and leaves host content unchanged', () => {
  const { root, change, add, open } = render({
    formatMove: (card, position) => `${card}/${position}`,
    formatCount: (count, capacity) => `${count}:${capacity ?? 0}`,
    addLabel: 'Create'
  })

  press(button(root, 'A/2'))
  expect(change).toHaveBeenCalledWith({
    id: 'todo',
    label: 'Todo',
    cards: [
      { id: 'b', label: 'B' },
      { id: 'a', label: 'A' }
    ],
    capacity: 3
  })
  expect(
    root.container.queryAll(instance => instance.type === 'Text' && read(instance, 'children') === '2:3')
  ).toHaveLength(1)
  press(button(root, 'Create'))
  press(button(root, 'Open A'))
  expect(add).toHaveBeenCalledOnce()
  expect(open).toHaveBeenCalledWith('a')
  expect(root.container.queryAll(instance => instance.type === 'Card')).toHaveLength(2)
})

test('read-only blocks mutation while allowing host details; disabled blocks all callbacks', () => {
  const readOnly = render({ readOnly: true })

  press(button(readOnly.root, 'Move A to position 2'))
  press(button(readOnly.root, 'Add card'))
  press(button(readOnly.root, 'Open A'))
  expect(readOnly.change).not.toHaveBeenCalled()
  expect(readOnly.add).not.toHaveBeenCalled()
  expect(readOnly.open).toHaveBeenCalledWith('a')
  const disabled = render({ disabled: true })

  for (const label of ['Move A to position 2', 'Add card', 'Open A']) press(button(disabled.root, label))
  expect(disabled.change).not.toHaveBeenCalled()
  expect(disabled.add).not.toHaveBeenCalled()
  expect(disabled.open).not.toHaveBeenCalled()
})

test('capacity blocks add without blocking internal reorder; disabled cards reject moves', () => {
  const { root, add, change, open } = render({
    column: {
      id: 'todo',
      label: 'Todo',
      cards: [
        { id: 'a', label: 'A', disabled: true },
        { id: 'b', label: 'B' }
      ],
      capacity: 2
    }
  })

  expect(read(button(root, 'Add card'), 'disabled')).toBe(true)
  press(button(root, 'Add card'))
  press(button(root, 'Move A to position 2'))
  press(button(root, 'Open A'))
  expect(add).not.toHaveBeenCalled()
  expect(change).not.toHaveBeenCalled()
  expect(open).not.toHaveBeenCalled()
  press(button(root, 'Move B to position 1'))
  expect(change).toHaveBeenCalledOnce()
})

test('status states hide stale controls, empty columns retain host add', () => {
  for (const props of [{ loading: true }, { error: 'Unavailable' }, { column: { id: '', label: '', cards: [] } }]) {
    const { root } = render(props)

    expect(root.container.queryAll(isControl)).toHaveLength(0)
  }
  const { root, add } = render({ column: { id: 'empty', label: 'Empty', cards: [] }, emptyLabel: 'Nothing here' })

  expect(
    root.container.queryAll(instance => instance.type === 'Text' && read(instance, 'children') === 'Nothing here')
  ).toHaveLength(1)
  press(button(root, 'Add card'))
  expect(add).toHaveBeenCalledOnce()
})

test('reorder alternatives expose only reachable neighboring positions, including after host changes', () => {
  const { root, change } = render({
    column: {
      id: 'todo',
      label: 'Todo',
      cards: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
        { id: 'c', label: 'C' }
      ]
    }
  })
  const moves = (): unknown[] =>
    root.container
      .queryAll(
        instance =>
          isControl(instance) &&
          typeof controlLabel(instance) === 'string' &&
          String(controlLabel(instance)).startsWith('Move ')
      )
      .map(controlLabel)

  expect(moves()).toEqual([
    'Move A to position 2',
    'Move B to position 1',
    'Move B to position 3',
    'Move C to position 2'
  ])
  press(button(root, 'Move B to position 3'))
  expect(change).toHaveBeenCalledOnce()
  expect(moves()).toEqual([
    'Move A to position 2',
    'Move B to position 1',
    'Move B to position 3',
    'Move C to position 2'
  ])
  act(() => {
    root.render(
      <LumenKanbanColumn
        column={{ id: 'todo', label: 'Todo', cards: [{ id: 'b', label: 'B' }] }}
        onColumnChange={change}
      />
    )
  })
  expect(moves()).toEqual([])
})

test('renders invalid status for decoded columns before reading their fields', () => {
  for (const column of [null, 42, {}, { id: 'todo', label: 'Todo', cards: null }]) {
    const root = createRoot()

    roots.push(root)
    act(() => {
      const element: unknown = Reflect.apply(createElement, undefined, [
        LumenKanbanColumn,
        { column, invalidLabel: 'Decoded column is invalid', onColumnChange: vi.fn() }
      ])

      if (!isValidElement(element)) throw new Error('Unexpected element')

      root.render(element)
    })
    expect(
      root.container.queryAll(
        instance => instance.type === 'Text' && read(instance, 'children') === 'Decoded column is invalid'
      )
    ).toHaveLength(1)
  }
})

test('the column is a muted panel headed by a count pill, with quiet reorder controls inside each card', () => {
  const theme = createLumenTheme('light')
  const { root } = render({ formatCount: (count, capacity) => `${count}:${capacity ?? 0}` })
  const column = root.container.queryAll(
    instance => instance.type === 'View' && read(instance, 'accessibilityLabel') === 'Todo'
  )[0]

  if (!column) throw new Error('Missing column')
  expect(read(column, 'style')).toEqual(expect.arrayContaining([resolveLumenKanbanColumnChrome(theme).column]))
  expect(
    root.container.queryAll(instance => instance.type === 'Text' && read(instance, 'children') === '2:3')
  ).toHaveLength(1)

  const cards = root.container.queryAll(instance => instance.type === 'Card')

  expect(cards).toHaveLength(2)
  for (const card of cards) {
    expect(card.queryAll(instance => instance.type === 'Pressable').length).toBeGreaterThan(0)
    expect(card.queryAll(instance => instance.type === 'Button' && read(instance, 'intent') === 'quiet')).toHaveLength(
      1
    )
  }
  expect(read(button(root, 'Hold to drag A'), 'accessibilityRole')).toBe('button')
  expect(read(button(root, 'Add card'), 'intent')).toBe('quiet')
})

test('shows optional card metadata and retains it through moves', () => {
  const card = { id: 'a', label: 'Design', meta: 'Diseño · Mañana' }
  const { root, change } = render({ column: { id: 'todo', label: 'Todo', cards: [card, { id: 'b', label: 'Test' }] } })
  expect(
    root.container.queryAll(instance => instance.type === 'Text' && read(instance, 'children') === card.meta)
  ).toHaveLength(1)
  const action = read(button(root, 'Move Design to position 2'), 'onPress')
  if (typeof action === 'function')
    act(() => {
      Reflect.apply(action, undefined, [])
    })
  expect(change).toHaveBeenCalledWith(expect.objectContaining({ cards: [{ id: 'b', label: 'Test' }, card] }))
})

test('column reorder reports final zero-based positions and suppresses blocked moves', () => {
  const move = vi.fn()
  const { root, change } = render({ onMove: move })
  press(button(root, 'Move A to position 2'))
  expect(change).toHaveBeenCalledTimes(1)
  expect(move).toHaveBeenCalledExactlyOnceWith({
    card: { id: 'a', label: 'A' },
    fromColumnId: 'todo',
    toColumnId: 'todo',
    fromIndex: 0,
    toIndex: 1
  })
  const blocked = render({ onMove: move, readOnly: true })
  press(button(blocked.root, 'Move A to position 2'))
  expect(move).toHaveBeenCalledTimes(1)
})

test('cards keep the drag handle in their top-end corner and show an optional tag badge', () => {
  const theme = createLumenTheme('light')
  const chrome = resolveLumenKanbanCardChrome(theme)
  const { root } = render({
    column: {
      id: 'todo',
      label: 'Todo',
      cards: [
        { id: 'a', label: 'A', tag: 'Docs' },
        { id: 'b', label: 'B' }
      ]
    }
  })
  const handle = button(root, 'Hold to drag A')
  const corner = root.container.queryAll(
    instance =>
      instance.type === 'View' &&
      JSON.stringify(read(instance, 'style')) === JSON.stringify(chrome.grip) &&
      instance.queryAll(child => child === handle).length > 0
  )

  // The handle bleeds only into the card padding, so it stays inside the card bounds.
  expect(corner).toHaveLength(1)
  expect(chrome.grip).toMatchObject({ marginEnd: -13, marginVertical: -12 })
  expect(chrome.card).toMatchObject({ paddingHorizontal: 14, paddingVertical: 12 })
  const badges = root.container.queryAll(instance => instance.type === 'Badge')

  expect(badges.map(badge => read(badge, 'children'))).toEqual(['Docs'])
  expect(read(badges[0] ?? handle, 'style')).toEqual(chrome.tag)
})
