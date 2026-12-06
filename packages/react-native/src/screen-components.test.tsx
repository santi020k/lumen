import { act, createElement, type ReactElement } from 'react'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

import { LumenScreen, type LumenScreenProps } from './screen-components.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const platform = vi.hoisted(() => ({ OS: 'ios' }))

vi.mock('react-native', () => {
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)

  return {
    KeyboardAvoidingView: host('KeyboardAvoidingView'),
    Platform: platform,
    ScrollView: host('ScrollView'),
    View: host('View')
  }
})

vi.mock('./platform-components.js', () => ({
  LumenRefreshControl: (props: Record<string, unknown>): ReactElement => createElement('RefreshControl', props)
}))

vi.mock('./theme-context.js', () => ({
  useLumenTheme: () => ({ colors: { canvas: '#fafafa' }, spacing: { lg: 16, sm: 8 } })
}))

const roots: Root[] = []

afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })

  roots.length = 0
  platform.OS = 'ios'
})

const render = (props: LumenScreenProps): Root => {
  const root = createRoot()

  roots.push(root)

  act(() => {
    root.render(<LumenScreen {...props} />)
  })

  return root
}

const insets = { bottom: 34, left: 8, right: 12, top: 20 }
const read = (instance: TestInstance, key: string): unknown => (instance.props as Record<string, unknown>)[key]
const all = (root: Root, type: string): TestInstance[] => root.container.queryAll(instance => instance.type === type)

const one = (root: Root, type: string): TestInstance => {
  const [match] = all(root, type)

  if (!match) throw new Error(`Missing ${type}`)

  return match
}

const flatten = (style: unknown): Record<string, unknown> => {
  if (Array.isArray(style)) return Object.assign({}, ...style.map(flatten)) as Record<string, unknown>

  return style && typeof style === 'object' ? { ...style } : {}
}

const styleOf = (instance: TestInstance, key = 'style'): Record<string, unknown> => flatten(read(instance, key))

const containing = (root: Root, text: string): TestInstance => {
  const match = all(root, 'View')
    .filter(instance => read(instance, 'children') === text)
    .at(-1)

  if (!match) throw new Error(`Missing ${text}`)

  return match
}

test('paints the themed canvas, applies side insets, and avoids the keyboard per platform', () => {
  const root = render({ children: 'Body', safeAreaInsets: insets })
  const frame = one(root, 'View')

  expect(styleOf(frame)).toMatchObject({ backgroundColor: '#fafafa', flex: 1, paddingLeft: 8, paddingRight: 12 })
  expect(read(one(root, 'KeyboardAvoidingView'), 'behavior')).toBe('padding')
  expect(read(one(root, 'KeyboardAvoidingView'), 'enabled')).toBe(true)

  platform.OS = 'android'

  const android = render({ avoidKeyboard: false, children: 'Body' })

  expect(read(one(android, 'KeyboardAvoidingView'), 'behavior')).toBe('height')
  expect(read(one(android, 'KeyboardAvoidingView'), 'enabled')).toBe(false)
})

test('keeps scroll content clear of the top and bottom safe areas without slots', () => {
  const root = render({ children: 'Body', safeAreaInsets: insets })

  expect(styleOf(one(root, 'ScrollView'), 'contentContainerStyle')).toMatchObject({ paddingBottom: 34, paddingTop: 20 })
})

test('moves edge insets to pinned header and footer slots', () => {
  const root = render({ children: 'Body', footer: 'Footer', header: 'Header', safeAreaInsets: insets })
  const body = styleOf(one(root, 'ScrollView'), 'contentContainerStyle')
  const headerSlot = all(root, 'View').find(instance => styleOf(instance).paddingTop === 20)
  const footerSlot = all(root, 'View').find(instance => styleOf(instance).paddingBottom === 34)

  expect(body).toMatchObject({ paddingBottom: 0, paddingTop: 0 })
  expect(styleOf(containing(root, 'Header'))).toMatchObject({
    maxWidth: 720,
    paddingHorizontal: 16,
    paddingVertical: 8
  })
  expect(styleOf(containing(root, 'Footer'))).toMatchObject({
    maxWidth: 720,
    paddingHorizontal: 16,
    paddingVertical: 8
  })
  expect(headerSlot && styleOf(headerSlot).flexShrink).toBe(0)
  expect(footerSlot && styleOf(footerSlot).flexShrink).toBe(0)
  expect(one(root, 'ScrollView').queryAll(instance => read(instance, 'children') === 'Footer')).toHaveLength(0)
  expect(one(root, 'ScrollView').queryAll(instance => read(instance, 'children') === 'Header')).toHaveLength(0)
  expect(one(root, 'ScrollView').queryAll(instance => read(instance, 'children') === 'Body')).toHaveLength(1)
})

test('renders a static body when scrolling is disabled', () => {
  const root = render({ children: 'Body', safeAreaInsets: insets, scroll: false })

  expect(all(root, 'ScrollView')).toHaveLength(0)
  expect(
    all(root, 'View').some(instance => {
      const style = styleOf(instance)

      return style.flex === 1 && style.paddingTop === 20 && style.paddingBottom === 34
    })
  ).toBe(true)
})

test('centers content at the readable width and allows full-width layouts', () => {
  const root = render({ children: 'Body' })

  expect(styleOf(containing(root, 'Body'))).toMatchObject({
    alignSelf: 'center',
    maxWidth: 720,
    padding: 16,
    width: '100%'
  })

  const custom = render({ children: 'Custom', maxContentWidth: 560, padded: false })

  expect(styleOf(containing(custom, 'Custom'))).toMatchObject({ alignSelf: 'center', maxWidth: 560 })
  expect(styleOf(containing(custom, 'Custom')).padding).toBeUndefined()

  const full = render({ children: 'Full', maxContentWidth: null })

  expect(styleOf(containing(full, 'Full')).maxWidth).toBeUndefined()
  expect(styleOf(containing(full, 'Full')).alignSelf).toBeUndefined()
})

test('wires pull-to-refresh only when a refresh handler is supplied', () => {
  const onRefresh = vi.fn()
  const root = render({ children: 'Body', onRefresh, refreshAccessibilityLabel: 'Refresh projects', refreshing: true })
  const control = read(one(root, 'ScrollView'), 'refreshControl')

  if (!control || typeof control !== 'object' || !('props' in control)) throw new Error('Missing refresh control')

  expect(control.props).toMatchObject({ accessibilityLabel: 'Refresh projects', onRefresh, refreshing: true })

  const plain = render({ children: 'Body' })

  expect(read(one(plain, 'ScrollView'), 'refreshControl')).toBeUndefined()
})

test('defaults the refresh label and idle state', () => {
  const onRefresh = vi.fn()
  const root = render({ children: 'Body', onRefresh })
  const control = read(one(root, 'ScrollView'), 'refreshControl')

  if (!control || typeof control !== 'object' || !('props' in control)) throw new Error('Missing refresh control')

  expect(control.props).toMatchObject({ accessibilityLabel: 'Refresh', refreshing: false })
})

test('ignores invalid inset and width values', () => {
  const root = render({
    children: 'Body',
    maxContentWidth: Number.NaN,
    safeAreaInsets: { bottom: Number.POSITIVE_INFINITY, left: -4, top: Number.NaN }
  })

  expect(styleOf(one(root, 'View'))).toMatchObject({ paddingLeft: 0, paddingRight: 0 })
  expect(styleOf(one(root, 'ScrollView'), 'contentContainerStyle')).toMatchObject({ paddingBottom: 0, paddingTop: 0 })
  expect(styleOf(containing(root, 'Body')).maxWidth).toBeUndefined()
})
