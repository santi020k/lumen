import { act, createElement, type ReactElement } from 'react'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

import type { LumenIconGraphic } from './icon-primitives.js'
import { LumenChevronDownIconGraphic } from './static-icons/chevron-down.generated.js'
import { LumenChevronUpIconGraphic } from './static-icons/chevron-up.generated.js'
import { createLumenTheme } from './theme.js'
import { LumenTransfer, type LumenTransferProps } from './transfer-components.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
vi.mock('react-native', () => {
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)
  return {
    ActivityIndicator: host('ActivityIndicator'),
    I18nManager: { isRTL: false },
    Platform: { OS: 'ios' },
    Pressable: host('Pressable'),
    ScrollView: host('ScrollView'),
    Text: host('NativeText'),
    TextInput: host('TextInput'),
    View: host('View')
  }
})
vi.mock('react-native-svg', () => {
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)
  return Object.fromEntries(['Svg', 'Path', 'Rect', 'Circle', 'Line', 'Polyline', 'G'].map(name => [name, host(name)]))
})
vi.mock('./primitives.js', () => ({
  LumenText: (props: Record<string, unknown>): ReactElement => createElement('Text', props)
}))
vi.mock('./selection-components.js', () => ({
  LumenCheckbox: (props: Record<string, unknown>): ReactElement => createElement('Checkbox', props)
}))
const theme = createLumenTheme('light')
const roots: Root[] = []
afterEach(() => {
  act(() => {
    roots.forEach(root => {
      root.unmount()
    })
  })
  roots.length = 0
})
const render = (props: LumenTransferProps): Root => {
  const root = createRoot()
  roots.push(root)
  act(() => {
    root.render(<LumenTransfer {...props} />)
  })
  return root
}
const read = (instance: TestInstance, key: string): unknown => (instance.props as Record<string, unknown>)[key]
const invoke = (instance: TestInstance, key: string, args: readonly unknown[] = []): void => {
  const callback = read(instance, key)
  if (typeof callback !== 'function') throw new Error('Missing handler')
  act(() => {
    Reflect.apply(callback, undefined, args)
  })
}
const isControl = (instance: TestInstance): boolean =>
  instance.type === 'Checkbox' || (instance.type === 'Pressable' && read(instance, 'accessibilityRole') === 'button')
const find = (root: Root, label: string): TestInstance => {
  const match = root.container.queryAll(
    instance => isControl(instance) && read(instance, 'accessibilityLabel') === label
  )[0]
  if (!match) throw new Error(`Missing ${label}`)
  return match
}
const paths = (instance: TestInstance): string[] =>
  instance
    .queryAll(node => node.type === 'Path')
    .map(node => {
      const path = read(node, 'd')
      return typeof path === 'string' ? path : ''
    })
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
const resolveStyle = (instance: TestInstance, pressed: boolean): unknown => {
  const style = read(instance, 'style')
  if (typeof style !== 'function') throw new Error('Missing style callback')
  const resolved: unknown = Reflect.apply(style, undefined, [{ pressed }])
  return resolved
}
const props = (): LumenTransferProps => ({
  label: 'Transfer',
  items: [
    { id: 'a', label: 'Alpha' },
    { id: 'b', label: 'Beta', disabled: true }
  ],
  value: { selectedIds: ['missing'], checkedIds: ['a', 'b', 'unknown'] },
  onValueChange: vi.fn()
})
test('controlled checkbox and move callbacks preserve host input and hidden IDs', () => {
  const input = props()
  const root = render(input)
  invoke(find(root, 'Alpha'), 'onCheckedChange', [false])
  expect(input.onValueChange).toHaveBeenCalledWith({ selectedIds: ['missing'], checkedIds: ['b', 'unknown'] })
  invoke(find(root, 'Move to selected'), 'onPress')
  expect(input.onValueChange).toHaveBeenCalledWith({ selectedIds: ['missing', 'a'], checkedIds: ['b', 'unknown'] })
  expect(input.value.selectedIds).toEqual(['missing'])
})
test('read-only disabled and per-item disabled guard direct handlers', () => {
  for (const state of [{ disabled: true }, { readOnly: true }]) {
    const input = props()
    const root = render({ ...input, ...state })
    expect(read(find(root, 'Move to selected'), 'disabled')).toBe(true)
    invoke(find(root, 'Alpha'), 'onCheckedChange', [false])
    invoke(find(root, 'Move to selected'), 'onPress')
    expect(input.onValueChange).not.toHaveBeenCalled()
  }
  const input = props()
  const root = render(input)
  invoke(find(root, 'Beta'), 'onCheckedChange', [false])
  expect(input.onValueChange).not.toHaveBeenCalled()
})
test('invalid loading and error hide stale controls; valid empty items retain disabled moves', () => {
  for (const state of [
    { loading: true },
    { error: 'Unavailable' },
    { items: [...props().items, ...props().items] },
    { value: { selectedIds: ['a', 'a'], checkedIds: [] } }
  ]) {
    const root = render({ ...props(), ...state })
    expect(root.container.queryAll(isControl)).toHaveLength(0)
  }
  const root = render({ ...props(), items: [] })
  expect(read(find(root, 'Move to selected'), 'disabled')).toBe(true)
  expect(root.container.queryAll(node => node.type === 'Text' && read(node, 'children') === 'No items')).toHaveLength(2)
})
test('move actions are ghost chevron icon buttons that keep their labels, disabled logic and actions', () => {
  const input = props()
  const root = render(input)
  const toTarget = find(root, 'Move to selected')
  const toSource = find(root, 'Move to available')
  for (const [control, graphic] of [
    [toTarget, LumenChevronDownIconGraphic],
    [toSource, LumenChevronUpIconGraphic]
  ] as const) {
    expect(control.type).toBe('Pressable')
    expect(read(control, 'accessibilityRole')).toBe('button')
    expect(control.queryAll(node => node.type === 'Text')).toHaveLength(0)
    expect(paths(control)).toEqual(graphicPaths(graphic))
  }
  expect(read(toTarget, 'accessibilityState')).toEqual({ disabled: false })
  expect(read(toSource, 'accessibilityState')).toEqual({ disabled: true })
  const moved = props()
  const movedRoot = render({ ...moved, value: { selectedIds: ['a'], checkedIds: ['a'] } })
  expect(read(find(movedRoot, 'Move to selected'), 'disabled')).toBe(true)
  invoke(find(movedRoot, 'Move to available'), 'onPress')
  expect(moved.onValueChange).toHaveBeenCalledWith({ selectedIds: [], checkedIds: [] })
})
test('panels draw one framed list each with checked rows on the brand-soft fill', () => {
  const root = render(props())
  const panel = root.container.queryAll(
    node => node.type === 'View' && read(node, 'accessibilityLabel') === 'Available'
  )[0]
  if (!panel) throw new Error('Missing source panel')
  expect(read(panel, 'style')).toEqual(
    expect.arrayContaining([expect.objectContaining({ borderColor: theme.colors.line, borderRadius: theme.radii.md })])
  )
  const heading = panel.queryAll(node => node.type === 'Text' && read(node, 'accessibilityRole') === 'header')[0]
  if (!heading) throw new Error('Missing panel heading')
  expect(read(heading, 'children')).toBe('Available')
  expect(read(heading, 'tone')).toBe('soft')
  expect(resolveStyle(find(root, 'Alpha'), false)).toMatchObject({ backgroundColor: theme.colors.brandSoft })
  const unchecked = render({ ...props(), value: { selectedIds: [], checkedIds: [] } })
  expect(resolveStyle(find(unchecked, 'Alpha'), false)).toMatchObject({ backgroundColor: 'transparent' })
  expect(resolveStyle(find(unchecked, 'Alpha'), true)).toMatchObject({ backgroundColor: theme.colors.surfaceMuted })
})
