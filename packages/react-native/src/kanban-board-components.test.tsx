import { act, createElement, type ReactElement } from 'react'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

import type { LumenIconGraphic } from './icon-primitives.js'
import { LumenKanbanBoard, type LumenKanbanBoardProps } from './kanban-board-components.js'
import { resolveLumenKanbanCardChrome, resolveLumenKanbanColumnChrome } from './kanban-recipes.js'
import { LumenArrowDownIconGraphic } from './static-icons/arrow-down.generated.js'
import { LumenArrowLeftIconGraphic } from './static-icons/arrow-left.generated.js'
import { LumenArrowRightIconGraphic } from './static-icons/arrow-right.generated.js'
import { LumenArrowUpIconGraphic } from './static-icons/arrow-up.generated.js'
import { LumenGripVerticalIconGraphic } from './static-icons/grip-vertical.generated.js'
import { createLumenTheme } from './theme.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const direction = vi.hoisted(() => ({ isRTL: false }))
vi.mock('react-native', () => ({
  I18nManager: direction,
  View: (props: Record<string, unknown>): ReactElement => createElement('View', props),
  ScrollView: (props: Record<string, unknown>): ReactElement => createElement('ScrollView', props),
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
  direction.isRTL = false
})
const render = (props: Partial<LumenKanbanBoardProps> = {}): { root: Root; change: ReturnType<typeof vi.fn> } => {
  const root = createRoot()
  const change = vi.fn()

  roots.push(root)
  act(() => {
    root.render(
      <LumenKanbanBoard
        label="Work"
        columns={[
          {
            id: 'todo',
            label: 'Todo',
            cards: [
              { id: 'a', label: 'A' },
              { id: 'b', label: 'B' }
            ]
          },
          { id: 'done', label: 'Done', cards: [], capacity: 1 }
        ]}
        onColumnsChange={change}
        {...props}
      />
    )
  })

  return { root, change }
}
const read = (instance: TestInstance, key: string): unknown => (instance.props as Record<string, unknown>)[key]
const press = (instance: TestInstance): void => {
  const action = read(instance, 'onPress')

  if (typeof action !== 'function') throw new Error('Missing action')
  act(() => {
    Reflect.apply(action, undefined, [])
  })
}

const controls = (root: Root): TestInstance[] => root.container.queryAll(instance => instance.type === 'Pressable')
// An icon's drawing: each path and circle with its geometry, so different glyphs never compare equal.
const paths = (instance: TestInstance): string[] =>
  instance
    .queryAll(node => node.type === 'Path' || node.type === 'Circle')
    .map(node => JSON.stringify({ cx: read(node, 'cx'), cy: read(node, 'cy'), d: read(node, 'd'), type: node.type }))
const graphicPaths = (graphic: LumenIconGraphic): string[] => {
  const root = createRoot()

  act(() => {
    root.render(createElement(graphic))
  })

  const result = paths(root.container)

  act(() => {
    root.unmount()
  })

  return result
}

test('button alternatives localize move labels and propose controlled columns', () => {
  const { root, change } = render({ formatMove: (card, column, position) => `${card}/${column}/${position}` })
  const button = controls(root).find(instance => read(instance, 'accessibilityLabel') === 'A/Done/1')

  if (!button) throw new Error('Missing move alternative')
  press(button)
  expect(change).toHaveBeenCalledWith([
    { id: 'todo', label: 'Todo', cards: [{ id: 'b', label: 'B' }] },
    { id: 'done', label: 'Done', cards: [{ id: 'a', label: 'A' }], capacity: 1 }
  ])
  expect(
    root.container.queryAll(instance => instance.type === 'Text' && read(instance, 'children') === 'A')
  ).toHaveLength(1)
})

test('read-only and disabled guard callbacks even if disabled controls are invoked', () => {
  for (const props of [{ readOnly: true }, { disabled: true }]) {
    const { root, change } = render(props)
    const buttons = controls(root)

    expect(buttons.length).toBeGreaterThan(0)
    for (const button of buttons) {
      expect(read(button, 'disabled')).toBe(true)
      if (typeof read(button, 'onPress') === 'function') press(button)
    }
    expect(change).not.toHaveBeenCalled()
  }
})

test('loading, error, invalid and empty states hide stale movement controls', () => {
  for (const props of [
    { loading: true, loadingLabel: 'Waiting' },
    { error: 'Unavailable' },
    { columns: [{ id: '', label: '', cards: [] }] },
    { columns: [] }
  ]) {
    const { root, change } = render(props)

    expect(controls(root)).toHaveLength(0)
    expect(change).not.toHaveBeenCalled()
  }
})

test('only real same-column neighbors appear while full cross-column alternatives remain disabled', () => {
  const { root } = render({
    formatMove: (card, column, position) => `${card}/${column}/${position}`,
    columns: [
      {
        id: 'todo',
        label: 'Todo',
        cards: [
          { id: 'a', label: 'A' },
          { id: 'b', label: 'B' }
        ]
      },
      { id: 'done', label: 'Done', cards: [], capacity: 0 }
    ]
  })
  const moves = controls(root).filter(instance => String(read(instance, 'accessibilityLabel')).includes('/'))

  expect(moves.map(move => read(move, 'accessibilityLabel'))).toEqual(['A/Todo/2', 'A/Done/1', 'B/Todo/1', 'B/Done/1'])
  expect(
    moves
      .filter(move => String(read(move, 'accessibilityLabel')).includes('/Done/'))
      .every(move => read(move, 'disabled') === true)
  ).toBe(true)
})

test('single-card columns omit same-column move alternatives', () => {
  const { root } = render({ columns: [{ id: 'todo', label: 'Todo', cards: [{ id: 'a', label: 'A' }] }] })

  expect(controls(root).map(control => read(control, 'accessibilityLabel'))).toEqual(['Hold to drag A'])
})

test('cards sit in muted columns as quiet ghost controls that point toward their destination', () => {
  const theme = createLumenTheme('light')
  const { root } = render({ formatMove: (card, column, position) => `${card}/${column}/${position}` })
  const control = (label: string): TestInstance => {
    const match = controls(root).find(instance => read(instance, 'accessibilityLabel') === label)

    if (!match) throw new Error(`Missing ${label}`)

    return match
  }

  expect(paths(control('Hold to drag A'))).toEqual(graphicPaths(LumenGripVerticalIconGraphic))
  expect(graphicPaths(LumenGripVerticalIconGraphic)).not.toHaveLength(0)
  expect(paths(control('A/Todo/2'))).toEqual(graphicPaths(LumenArrowDownIconGraphic))
  expect(paths(control('B/Todo/1'))).toEqual(graphicPaths(LumenArrowUpIconGraphic))
  expect(paths(control('A/Done/1'))).toEqual(graphicPaths(LumenArrowRightIconGraphic))
  expect(root.container.queryAll(instance => instance.type === 'Button')).toHaveLength(0)

  const card = root.container.queryAll(instance => instance.type === 'Card')[0]

  if (!card) throw new Error('Missing card')
  expect(read(card, 'padding')).toBe('none')
  expect(read(card, 'style')).toEqual(resolveLumenKanbanCardChrome(theme).card)
  const columnChrome = JSON.stringify(resolveLumenKanbanColumnChrome(theme).column)
  const columns = root.container.queryAll(instance => {
    const style = read(instance, 'style')

    return instance.type === 'View' && Array.isArray(style) && JSON.stringify(style[0]) === columnChrome
  })

  expect(columns).toHaveLength(2)
})

test('cross-column moves point back toward earlier columns and mirror in right-to-left layouts', () => {
  const { root } = render({
    formatMove: (card, column, position) => `${card}/${column}/${position}`,
    columns: [
      { id: 'todo', label: 'Todo', cards: [] },
      { id: 'done', label: 'Done', cards: [{ id: 'z', label: 'Z' }] }
    ]
  })
  const back = controls(root).find(instance => read(instance, 'accessibilityLabel') === 'Z/Todo/1')

  if (!back) throw new Error('Missing backward move')
  expect(paths(back)).toEqual(graphicPaths(LumenArrowLeftIconGraphic))

  direction.isRTL = true
  const mirrored = render({
    formatMove: (card, column, position) => `${card}/${column}/${position}`,
    columns: [
      { id: 'todo', label: 'Todo', cards: [] },
      { id: 'done', label: 'Done', cards: [{ id: 'z', label: 'Z' }] }
    ]
  })
  const mirroredBack = controls(mirrored.root).find(instance => read(instance, 'accessibilityLabel') === 'Z/Todo/1')

  if (!mirroredBack) throw new Error('Missing mirrored backward move')
  expect(paths(mirroredBack)).toEqual(graphicPaths(LumenArrowRightIconGraphic))
})

test('board callbacks report one detailed request after the controlled next state', () => {
  const move = vi.fn()
  const { root, change } = render({ onMove: move })
  const action = controls(root).find(instance => read(instance, 'accessibilityLabel') === 'Move B to Done, position 1')
  if (!action) throw new Error('Missing cross-column move')
  press(action)
  expect(change).toHaveBeenCalledTimes(1)
  expect(move).toHaveBeenCalledExactlyOnceWith({
    card: { id: 'b', label: 'B' },
    fromColumnId: 'todo',
    toColumnId: 'done',
    fromIndex: 1,
    toIndex: 0
  })
  expect(change.mock.invocationCallOrder[0]).toBeLessThan(move.mock.invocationCallOrder[0] ?? 0)
  const blocked = render({ onMove: move, readOnly: true })
  const disabled = controls(blocked.root).find(
    instance => read(instance, 'accessibilityLabel') === 'Move A to Done, position 1'
  )
  if (!disabled) throw new Error('Missing disabled move')
  press(disabled)
  expect(move).toHaveBeenCalledTimes(1)
})

test('board cards show their tag badge and keep the column count pill', () => {
  const { root } = render({
    columns: [
      { id: 'todo', label: 'Todo', cards: [{ id: 'a', label: 'A', tag: 'Design' }] },
      { id: 'done', label: 'Done', cards: [] }
    ]
  })

  expect(root.container.queryAll(instance => instance.type === 'Badge').map(badge => read(badge, 'children'))).toEqual([
    'Design'
  ])
  const counts = root.container
    .queryAll(instance => instance.type === 'Text')
    .map(text => read(text, 'children'))
    .filter(text => text === '1' || text === '0')

  expect(counts).toEqual(['1', '0'])

  // A lone card in a lone column has no move alternatives, so no empty controls row is drawn under it.
  const lone = render({ columns: [{ id: 'todo', label: 'Todo', cards: [{ id: 'a', label: 'A' }] }] })
  const card = lone.root.container.queryAll(instance => instance.type === 'Card')[0]

  if (!card) throw new Error('Missing card')
  expect(card.queryAll(instance => instance.type === 'Pressable')).toHaveLength(1)
  expect(card.children).toHaveLength(1)
})
