import { act, createElement, type ReactElement, type Ref, useImperativeHandle } from 'react'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { LumenCommand, type LumenCommandProps } from './command-components.js'
import type { LumenIconGraphic } from './icon-primitives.js'
import { LumenChevronDownIconGraphic } from './static-icons/chevron-down.generated.js'
import { LumenChevronUpIconGraphic } from './static-icons/chevron-up.generated.js'
import { LumenXIconGraphic } from './static-icons/x.generated.js'
import { createLumenTheme } from './theme.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const native = vi.hoisted(() => ({
  announce: vi.fn(),
  announceWithOptions: vi.fn(),
  platform: { OS: 'ios' },
  reducedMotion: { value: false },
  scrollTo: vi.fn(),
  windowHeight: { value: 800 }
}))
vi.mock('react-native', () => {
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)
  const ScrollView = (props: Record<string, unknown> & { ref?: Ref<unknown> }): ReactElement => {
    const { ref, ...rest } = props
    useImperativeHandle(ref, () => ({ scrollTo: native.scrollTo }), [])
    return createElement('ScrollView', rest)
  }
  return {
    AccessibilityInfo: {
      addEventListener: () => ({ remove: () => undefined }),
      announceForAccessibility: native.announce,
      announceForAccessibilityWithOptions: native.announceWithOptions,
      isReduceMotionEnabled: () => Promise.resolve(native.reducedMotion.value)
    },
    ActivityIndicator: host('ActivityIndicator'),
    I18nManager: { isRTL: false },
    Platform: native.platform,
    Pressable: host('Pressable'),
    ScrollView,
    Text: host('NativeText'),
    TextInput: host('TextInput'),
    useWindowDimensions: () => ({ fontScale: 1, height: native.windowHeight.value, scale: 2, width: 390 }),
    View: host('View')
  }
})
vi.mock('./reduced-motion.js', () => ({
  useLumenMotionPreference: (): boolean => native.reducedMotion.value,
  useLumenReducedMotion: (): boolean => native.reducedMotion.value
}))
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
beforeEach(() => {
  native.announce.mockClear()
  native.announceWithOptions.mockClear()
  native.scrollTo.mockClear()
  native.platform.OS = 'ios'
  native.reducedMotion.value = false
  native.windowHeight.value = 800
})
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
const update = (root: Root, next: LumenCommandProps): void => {
  act(() => {
    root.render(<LumenCommand {...next} />)
  })
}
const layout = (y: number, height: number): readonly unknown[] => [
  { nativeEvent: { layout: { height, width: 320, x: 0, y } } }
]
const scrollView = (root: Root): TestInstance => {
  const match = root.container.queryAll(node => node.type === 'ScrollView')[0]
  if (!match) throw new Error('Missing result list')
  return match
}
const groupView = (root: Root, label: string): TestInstance => {
  const match = root.container.queryAll(
    node =>
      node.type === 'View' &&
      typeof read(node, 'onLayout') === 'function' &&
      node.queryAll(
        child =>
          child.type === 'Text' && read(child, 'accessibilityRole') === 'header' && read(child, 'children') === label
      ).length > 0
  )[0]
  if (!match) throw new Error(`Missing group ${label}`)
  return match
}
const groupedProps = (): LumenCommandProps => ({
  ...props(),
  groups: [
    {
      id: 'main',
      label: 'Navigation',
      items: [
        { id: 'docs', label: 'Documentation' },
        { id: 'theme', label: 'Toggle theme' }
      ]
    },
    {
      id: 'files',
      label: 'Files',
      items: [
        { id: 'open', label: 'Open file', detail: 'Recent' },
        { id: 'save', label: 'Save file' }
      ]
    }
  ]
})
test('the result list sizes from the window and scrolls variable grouped rows, headers included, into view', () => {
  native.windowHeight.value = 1366
  const input = groupedProps()
  const root = render(input)
  expect(read(scrollView(root), 'style')).toEqual({ maxHeight: 410 })
  // A 100pt viewport over two groups whose rows have different heights.
  invoke(scrollView(root), 'onLayout', layout(0, 100))
  invoke(groupView(root, 'Navigation'), 'onLayout', layout(0, 118))
  invoke(groupView(root, 'Files'), 'onLayout', layout(120, 110))
  invoke(find(root, 'Documentation'), 'onLayout', layout(20, 36))
  invoke(find(root, 'Toggle theme'), 'onLayout', layout(58, 60))
  invoke(find(root, 'Open file, Recent'), 'onLayout', layout(24, 40))
  invoke(find(root, 'Save file'), 'onLayout', layout(66, 36))
  // The visible initial highlight stays put.
  expect(native.scrollTo).not.toHaveBeenCalled()
  // A group's first row also reveals its heading: 120 - 6 inset, clamped so the row bottom fits.
  update(root, { ...input, activeId: 'open' })
  expect(native.scrollTo).toHaveBeenLastCalledWith({ animated: true, y: 90 })
  update(root, { ...input, activeId: 'save' })
  expect(native.scrollTo).toHaveBeenLastCalledWith({ animated: true, y: 128 })
  // Moving back up reveals the Navigation heading above the first row.
  update(root, { ...input, activeId: 'docs' })
  expect(native.scrollTo).toHaveBeenLastCalledWith({ animated: true, y: 0 })
  expect(native.scrollTo).toHaveBeenCalledTimes(3)
  native.reducedMotion.value = true
  update(root, { ...input, activeId: 'save' })
  expect(native.scrollTo).toHaveBeenLastCalledWith({ animated: false, y: 128 })
  // Scrolling up to a group's first row stops at its heading (120 - 6 inset), not at the row.
  update(root, { ...input, activeId: 'open' })
  expect(native.scrollTo).toHaveBeenLastCalledWith({ animated: false, y: 114 })
  expect(native.scrollTo).toHaveBeenCalledTimes(5)
})
test('a highlight laid out later scrolls when its row reports its layout', () => {
  const input = groupedProps()
  const root = render({ ...input, activeId: 'save' })
  invoke(scrollView(root), 'onLayout', layout(0, 100))
  invoke(groupView(root, 'Files'), 'onLayout', layout(120, 110))
  expect(native.scrollTo).not.toHaveBeenCalled()
  invoke(find(root, 'Save file'), 'onLayout', layout(66, 36))
  expect(native.scrollTo).toHaveBeenCalledExactlyOnceWith({ animated: true, y: 128 })
  // The highlighted row remains visible after rotating into a shorter viewport.
  invoke(scrollView(root), 'onLayout', layout(0, 64))
  expect(native.scrollTo).toHaveBeenLastCalledWith({ animated: true, y: 164 })
})
const announcements = (): unknown[][] => [...native.announce.mock.calls, ...native.announceWithOptions.mock.calls]
for (const os of ['ios', 'android'] as const) {
  test(`${os} announces one coordinated message per change and stays quiet on mount, close and status`, () => {
    native.platform.OS = os
    const input = props()
    const root = render(input)
    expect(announcements()).toHaveLength(0)
    // Count and highlight change together: a single combined message.
    update(root, { ...input, query: 'theme', activeId: 'theme' })
    expect(announcements()).toHaveLength(1)
    const firstMessage = '1, Toggle theme'
    expect(native.announceWithOptions.mock.calls).toEqual(os === 'ios' ? [[firstMessage, { queue: true }]] : [])
    expect(native.announce.mock.calls).toEqual(os === 'android' ? [[firstMessage]] : [])
    // Moving the highlight alone names only the row.
    update(root, { ...input, activeId: 'theme' })
    update(root, { ...input, activeId: 'docs' })
    expect(announcements().map(call => call[0])).toEqual([firstMessage, '3, Toggle theme', 'Documentation'])
    // Captions carry no live regions of their own, so Android never reads them a second time.
    expect(root.container.queryAll(node => read(node, 'accessibilityLiveRegion') !== undefined)).toHaveLength(0)
    const before = announcements().length
    update(root, { ...input, activeId: 'docs', loading: true })
    update(root, { ...input, activeId: 'docs', open: false })
    update(root, { ...input, activeId: 'docs' })
    expect(announcements()).toHaveLength(before)
  })
}
