import { act, createElement, type ReactElement } from 'react'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

import { LumenBreadcrumb, type LumenBreadcrumbProps } from './breadcrumb-components.js'
import { createLumenTheme } from './theme.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const direction = vi.hoisted(() => ({ isRTL: false }))
vi.mock('react-native', () => ({
  I18nManager: direction,
  Platform: { OS: 'ios' },
  View: (props: Record<string, unknown>): ReactElement => createElement('View', props),
  Text: (props: Record<string, unknown>): ReactElement => createElement('Text', props),
  Pressable: (props: Record<string, unknown>): ReactElement => createElement('Pressable', props),
  ScrollView: (props: Record<string, unknown>): ReactElement => createElement('ScrollView', props)
}))
vi.mock('react-native-svg', () => ({
  Path: (props: Record<string, unknown>): ReactElement => createElement('Path', props),
  Svg: (props: Record<string, unknown>): ReactElement => createElement('Svg', props)
}))
vi.mock('./theme-context.js', async () => {
  const { createLumenTheme: create } = await import('./theme.js')
  const theme = create('light')

  return { useLumenTheme: () => theme }
})
const roots: Root[] = []
const items = [
  { id: 'home', label: 'Home' },
  { id: 'locked', label: 'Locked', disabled: true },
  { id: 'current', label: 'Current location' }
]
afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })
  roots.length = 0
})
const read = (instance: TestInstance, key: string): unknown => (instance.props as Record<string, unknown>)[key]
const render = (props: Partial<LumenBreadcrumbProps> = {}): { root: Root; navigate: ReturnType<typeof vi.fn> } => {
  const root = createRoot()
  const navigate = vi.fn()

  roots.push(root)
  act(() => {
    root.render(<LumenBreadcrumb label="Location" items={items} onNavigate={navigate} {...props} />)
  })

  return { root, navigate }
}
const press = (node: TestInstance): void => {
  const handler = read(node, 'onPress')

  if (typeof handler !== 'function') throw new Error('Missing press callback')
  act(() => {
    Reflect.apply(handler, undefined, [])
  })
}

test('ancestors emit stable IDs while the localized current location remains noninteractive', () => {
  const { root, navigate } = render({ currentLabel: 'Página actual' })
  const buttons = root.container.queryAll(node => node.type === 'Pressable')

  expect(buttons).toHaveLength(2)
  const home = buttons[0]
  const locked = buttons[1]

  if (!home || !locked) throw new Error('Missing ancestors')
  press(home)
  press(locked)
  expect(navigate.mock.calls).toEqual([['home']])
  expect(read(locked, 'disabled')).toBe(true)
  const current = root.container.queryAll(node => node.type === 'Text' && read(node, 'aria-current') === 'page')[0]

  if (!current) throw new Error('Missing current location')
  expect(read(current, 'accessibilityLabel')).toBe('Current location, Página actual')
  expect(read(current, 'onPress')).toBeUndefined()
})

test('whole-trail disabled state blocks navigation even if a host invokes the handler', () => {
  const { root, navigate } = render({ disabled: true })

  for (const button of root.container.queryAll(node => node.type === 'Pressable')) {
    expect(read(button, 'disabled')).toBe(true)
    press(button)
  }
  expect(navigate).not.toHaveBeenCalled()
})

test('empty and ambiguous paths preserve the group while hiding navigation', () => {
  for (const path of [[], [items[0], items[0]], [{ id: ' \n', label: 'Missing' }]]) {
    const validItems = path.filter((item): item is (typeof items)[number] => item !== undefined)
    const { root } = render({ items: validItems })

    expect(root.container.queryAll(node => node.type === 'Pressable')).toHaveLength(0)
    expect(
      root.container.queryAll(node => node.type === 'View' && read(node, 'accessibilityLabel') === 'Location')
    ).toHaveLength(1)
  }
})

test('long paths keep every stable ancestor ID within a horizontal scroller', () => {
  const { root, navigate } = render({
    items: Array.from({ length: 200 }, (_, index) => ({ id: `id-${index}`, label: 'Repeated' }))
  })
  const lastAncestor = root.container.queryAll(node => node.type === 'Pressable').at(-1)

  if (!lastAncestor) throw new Error('Missing last ancestor')
  press(lastAncestor)
  expect(navigate).toHaveBeenCalledWith('id-198')
  const scroll = root.container.queryAll(node => node.type === 'ScrollView')[0]

  if (!scroll) throw new Error('Missing horizontal scroller')
  expect(read(scroll, 'horizontal')).toBe(true)
})

test('hides malformed decoded navigation while preserving its labeled container', () => {
  for (const value of [
    null,
    {},
    [null],
    [1],
    [{ id: 7, label: 'Bad' }],
    [{ id: 'a', label: {} }],
    [{ id: 'a', label: 'A', disabled: 'yes' }],
    Array(1)
  ]) {
    const props: Partial<LumenBreadcrumbProps> = {}
    Object.defineProperty(props, 'items', { value, enumerable: true })
    const { root } = render(props)
    expect(
      root.container.queryAll(node => node.type === 'View' && read(node, 'accessibilityLabel') === 'Location')
    ).toHaveLength(1)
    expect(root.container.queryAll(node => node.type === 'Pressable' || node.type === 'Text')).toHaveLength(0)
  }
})

test('links read in soft ink, the current page in ink, with muted chevron separators', () => {
  const { colors } = createLumenTheme('light')
  const { root } = render()
  const textStyle = (label: string): unknown => {
    const node = root.container.queryAll(
      candidate => candidate.type === 'Text' && read(candidate, 'children') === label
    )[0]

    if (!node) throw new Error(`Missing ${label}`)

    return read(node, 'style')
  }

  expect(textStyle('Home')).toMatchObject({ color: colors.inkSoft, fontSize: 14, fontWeight: '500' })
  expect(textStyle('Current location')).toMatchObject({ color: colors.ink, fontSize: 14, fontWeight: '600' })
  const separators = root.container.queryAll(node => node.type === 'View' && read(node, 'aria-hidden') === true)

  expect(separators).toHaveLength(items.length - 1)
  for (const separator of separators) {
    expect(read(separator, 'importantForAccessibility')).toBe('no-hide-descendants')
    expect(read(separator, 'style')).toEqual(
      expect.arrayContaining([expect.objectContaining({ marginHorizontal: 11, opacity: 0.7, transform: [] })])
    )
    const [svg] = separator.queryAll(node => node.type === 'Svg')

    if (!svg) throw new Error('Missing separator chevron')
    expect(read(svg, 'stroke')).toBe(colors.inkMuted)
    expect(read(svg, 'width')).toBe(10)
  }
  expect(root.container.queryAll(node => node.type === 'Text' && read(node, 'children') === '/')).toHaveLength(0)
})

test('separators mirror in right-to-left layouts', () => {
  direction.isRTL = true
  try {
    const { root } = render()
    const separator = root.container.queryAll(node => node.type === 'View' && read(node, 'aria-hidden') === true)[0]

    if (!separator) throw new Error('Missing separator')
    expect(read(separator, 'style')).toEqual(
      expect.arrayContaining([expect.objectContaining({ transform: [{ scaleX: -1 }] })])
    )
  } finally {
    direction.isRTL = false
  }
})
