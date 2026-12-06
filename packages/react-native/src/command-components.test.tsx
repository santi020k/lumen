import { act, createElement, type ReactElement } from 'react'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

import { LumenCommand, type LumenCommandProps } from './command-components.js'
import type { LumenIconGraphic } from './icon-primitives.js'
import { LumenChevronDownIconGraphic } from './static-icons/chevron-down.generated.js'
import { LumenChevronUpIconGraphic } from './static-icons/chevron-up.generated.js'
import { LumenXIconGraphic } from './static-icons/x.generated.js'
import { createLumenTheme } from './theme.js'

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
  LumenText: (props: Record<string, unknown>): ReactElement => createElement('Text', props),
  LumenButton: (props: Record<string, unknown>): ReactElement => createElement('Button', props),
  LumenTextField: (props: Record<string, unknown>): ReactElement => createElement('Input', props)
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
const render = (props: LumenCommandProps): Root => {
  const root = createRoot()
  roots.push(root)
  act(() => {
    root.render(<LumenCommand {...props} />)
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
  instance.type === 'Button' || (instance.type === 'Pressable' && read(instance, 'accessibilityRole') === 'button')
const controls = (root: Root): TestInstance[] => root.container.queryAll(isControl)
const find = (root: Root, label: string): TestInstance => {
  const match = root.container.queryAll(
    instance => (isControl(instance) || instance.type === 'Input') && read(instance, 'accessibilityLabel') === label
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
const rowStyle = (row: TestInstance, pressed: boolean): unknown => {
  const style = read(row, 'style')
  if (typeof style !== 'function') throw new Error('Missing row style')
  const resolved: unknown = Reflect.apply(style, undefined, [{ pressed }])
  return resolved
}
const expectIconButton = (control: TestInstance, graphic: LumenIconGraphic): void => {
  expect(control.type).toBe('Pressable')
  expect(read(control, 'accessibilityRole')).toBe('button')
  expect(control.queryAll(node => node.type === 'Text')).toHaveLength(0)
  expect(paths(control)).toEqual(graphicPaths(graphic))
}
const props = (): LumenCommandProps => ({
  label: 'Commands',
  open: true,
  onOpenChange: vi.fn(),
  query: '',
  onQueryChange: vi.fn(),
  activeId: 'docs',
  onActiveIdChange: vi.fn(),
  onSelect: vi.fn(),
  groups: [
    {
      id: 'main',
      label: 'Navigation',
      items: [
        { id: 'docs', label: 'Documentation' },
        { id: 'blocked', label: 'Disabled', disabled: true },
        { id: 'theme', label: 'Toggle theme' }
      ]
    }
  ]
})
test('query, navigation and command activation are controlled; host decides close/execution', () => {
  const input = props()
  const root = render(input)
  invoke(find(root, 'Search commands'), 'onChangeText', ['theme'])
  expect(input.onQueryChange).toHaveBeenCalledWith('theme')
  invoke(find(root, 'Next command'), 'onPress')
  expect(input.onActiveIdChange).toHaveBeenCalledWith('theme')
  invoke(find(root, 'Toggle theme'), 'onPress')
  expect(input.onSelect).toHaveBeenCalledWith(input.groups[0]?.items[2])
  invoke(find(root, 'Toggle theme'), 'onFocus')
  expect(input.onActiveIdChange).toHaveBeenLastCalledWith('theme')
  invoke(find(root, 'Run highlighted command'), 'onPress')
  expect(input.onSelect).toHaveBeenLastCalledWith(input.groups[0]?.items[0])
  expect(input.onOpenChange).not.toHaveBeenCalled()
  expect(input.query).toBe('')
})
test('input keyboard navigation and submission use current visible enabled highlight', () => {
  const input = props()
  const root = render(input)
  invoke(find(root, 'Search commands'), 'onKeyPress', [{ nativeEvent: { key: 'ArrowDown' } }])
  expect(input.onActiveIdChange).toHaveBeenCalledWith('theme')
  invoke(find(root, 'Search commands'), 'onSubmitEditing')
  expect(input.onSelect).toHaveBeenCalledWith(input.groups[0]?.items[0])
  invoke(find(root, 'Search commands'), 'onKeyPress', [{ nativeEvent: { key: 'Escape' } }])
  expect(input.onOpenChange).toHaveBeenCalledWith(false)
  const stale = props()
  const staleRoot = render({ ...stale, query: 'theme' })
  invoke(find(staleRoot, 'Search commands'), 'onSubmitEditing')
  expect(stale.onSelect).not.toHaveBeenCalled()
})
test('read-only disabled and command-level disabled prevent direct execution; close stays available', () => {
  for (const state of [{ disabled: true }, { readOnly: true }]) {
    const input = props()
    const root = render({ ...input, ...state })
    expect(read(find(root, 'Documentation'), 'disabled')).toBe(true)
    expect(read(find(root, 'Next command'), 'disabled')).toBe(true)
    expect(read(find(root, 'Close commands'), 'disabled')).toBe(false)
    invoke(find(root, 'Documentation'), 'onPress')
    invoke(find(root, 'Documentation'), 'onFocus')
    invoke(find(root, 'Search commands'), 'onChangeText', ['theme'])
    invoke(find(root, 'Next command'), 'onPress')
    invoke(find(root, 'Previous command'), 'onPress')
    invoke(find(root, 'Run highlighted command'), 'onPress')
    expect(input.onSelect).not.toHaveBeenCalled()
    expect(input.onQueryChange).not.toHaveBeenCalled()
    expect(input.onActiveIdChange).not.toHaveBeenCalled()
    invoke(find(root, 'Close commands'), 'onPress')
    expect(input.onOpenChange).toHaveBeenCalledWith(false)
  }
  const input = props()
  const root = render(input)
  expect(read(find(root, 'Disabled'), 'accessibilityState')).toEqual({ selected: false, disabled: true })
  invoke(find(root, 'Disabled'), 'onPress')
  invoke(find(root, 'Disabled'), 'onFocus')
  expect(input.onSelect).not.toHaveBeenCalled()
  expect(input.onActiveIdChange).not.toHaveBeenCalled()
})
test('status states hide stale input/actions; closed surface exposes no controls', () => {
  for (const state of [
    { loading: true },
    { error: 'Unavailable' },
    { groups: [...props().groups, ...props().groups] }
  ]) {
    const root = render({ ...props(), ...state })
    expect(root.container.queryAll(instance => instance.type === 'Input')).toHaveLength(0)
    expect(controls(root).map(control => read(control, 'accessibilityLabel'))).toEqual(['Close commands'])
  }
  expect(controls(render({ ...props(), open: false }))).toHaveLength(0)
})
test('secondary controls are ghost icon buttons and keep their labels, state and actions', () => {
  const input = props()
  const root = render(input)
  expectIconButton(find(root, 'Close commands'), LumenXIconGraphic)
  expectIconButton(find(root, 'Previous command'), LumenChevronUpIconGraphic)
  expectIconButton(find(root, 'Next command'), LumenChevronDownIconGraphic)
  expect(read(find(root, 'Previous command'), 'accessibilityState')).toEqual({ disabled: false })
  invoke(find(root, 'Previous command'), 'onPress')
  expect(input.onActiveIdChange).toHaveBeenCalledWith('theme')
  invoke(find(root, 'Close commands'), 'onPress')
  expect(input.onOpenChange).toHaveBeenCalledWith(false)
  const run = find(root, 'Run highlighted command')
  expect(run.type).toBe('Button')
  expect(read(run, 'intent')).toBe('quiet')
  expect(read(run, 'disabled')).toBe(false)
  const empty = render({ ...props(), query: 'missing' })
  for (const label of ['Previous command', 'Next command', 'Run highlighted command']) {
    expect(read(find(empty, label), 'disabled')).toBe(true)
  }
  expect(
    empty.container.queryAll(node => node.type === 'Text' && read(node, 'children') === 'No matching commands')
  ).toHaveLength(1)
})
test('result rows are quiet pressable rows with a neutral active highlight and a 44pt hit area', () => {
  const root = render(props())
  const active = find(root, 'Documentation')
  const idle = find(root, 'Toggle theme')
  expect(active.type).toBe('Pressable')
  expect(read(active, 'accessibilityState')).toEqual({ selected: true, disabled: false })
  expect(read(idle, 'accessibilityState')).toEqual({ selected: false, disabled: false })
  expect(rowStyle(active, false)).toMatchObject({
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radii.sm,
    minHeight: 36
  })
  expect(rowStyle(idle, false)).toMatchObject({ backgroundColor: 'transparent' })
  expect(rowStyle(idle, true)).toMatchObject({ backgroundColor: theme.colors.surfaceMuted })
  expect(read(active, 'hitSlop')).toEqual({ bottom: 4, top: 4 })
  const heading = root.container.queryAll(
    node =>
      node.type === 'Text' && read(node, 'accessibilityRole') === 'header' && read(node, 'children') === 'Navigation'
  )[0]
  if (!heading) throw new Error('Missing group heading')
  expect(read(heading, 'tone')).toBe('muted')
  expect(read(heading, 'variant')).toBe('caption')
})
