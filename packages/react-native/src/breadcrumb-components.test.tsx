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
// The chevron separators draw paths; the "…" overflow item draws the Lucide ellipsis circles.
vi.mock('react-native-svg', () => ({
  Circle: (props: Record<string, unknown>): ReactElement => createElement('Circle', props),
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

test('long paths keep every stable ancestor ID on one line before the trail is measured', () => {
  const { root, navigate } = render({
    items: Array.from({ length: 200 }, (_, index) => ({ id: `id-${index}`, label: 'Repeated' }))
  })
  const lastAncestor = root.container.queryAll(node => node.type === 'Pressable').at(-1)

  if (!lastAncestor) throw new Error('Missing last ancestor')
  press(lastAncestor)
  expect(navigate).toHaveBeenCalledWith('id-198')
  // Unmeasured trails never scroll or clip mid-word: the current crumb tail-truncates on one line.
  expect(root.container.queryAll(node => node.type === 'ScrollView')).toHaveLength(0)
  const current = root.container.queryAll(node => node.type === 'Text' && read(node, 'aria-current') === 'page')[0]

  if (!current) throw new Error('Missing current location')
  expect(read(current, 'numberOfLines')).toBe(1)
  expect(read(current, 'ellipsizeMode')).toBe('tail')
})

const layoutEvent = (width: number): { nativeEvent: { layout: Record<'height' | 'width' | 'x' | 'y', number> } } => ({
  nativeEvent: { layout: { height: 20, width, x: 0, y: 0 } }
})

const fire = (node: TestInstance, key: string, ...args: readonly unknown[]): void => {
  const handler = read(node, key)

  if (typeof handler !== 'function') throw new Error(`Missing ${key}`)
  act(() => {
    Reflect.apply(handler, undefined, args)
  })
}

const measureTrail = (root: Root, available: number, widths: readonly number[]): void => {
  const group = root.container.queryAll(
    node => node.type === 'View' && read(node, 'accessibilityLabel') === 'Location'
  )[0]

  if (!group) throw new Error('Missing breadcrumb group')
  fire(group, 'onLayout', layoutEvent(available))
  const scroller = root.container.queryAll(node => node.type === 'ScrollView')[0]

  if (!scroller) throw new Error('Missing measuring row')
  // The measuring row is hidden from assistive technology and holds no focusable controls.
  expect(read(scroller, 'aria-hidden')).toBe(true)
  expect(read(scroller, 'importantForAccessibility')).toBe('no-hide-descendants')
  expect(scroller.queryAll(node => node.type === 'Pressable')).toHaveLength(0)
  const measured = scroller.queryAll(node => node.type === 'View' && typeof read(node, 'onLayout') === 'function')

  expect(measured).toHaveLength(widths.length)
  for (const [index, width] of widths.entries()) {
    const node = measured[index]

    if (!node) throw new Error('Missing measured crumb')
    fire(node, 'onLayout', layoutEvent(width))
  }
}

const buttonLabels = (root: Root): readonly unknown[] =>
  root.container.queryAll(node => node.type === 'Pressable').map(node => read(node, 'accessibilityLabel'))

const currentText = (root: Root): TestInstance => {
  const current = root.container.queryAll(node => node.type === 'Text' && read(node, 'aria-current') === 'page')[0]

  if (!current) throw new Error('Missing current location')

  return current
}

test('narrow trails collapse middle ancestors into a named overflow item that reveals the full path', () => {
  const trail = [
    { id: 'home', label: 'Home' },
    { id: 'library', label: 'Library' },
    { id: 'archive', label: 'Archive' },
    { id: 'current', label: 'Current location' }
  ]
  const { root, navigate } = render({ items: trail, overflowLabel: 'Mostrar ubicaciones' })

  // Full trail: 320 + 3 separators × 32 = 416. Home, …, Current location: 60 + 24 + 120 + 2 × 32 = 268.
  measureTrail(root, 300, [60, 70, 70, 120])
  expect(buttonLabels(root)).toEqual(['Home', 'Mostrar ubicaciones'])
  expect(read(currentText(root), 'numberOfLines')).toBeUndefined()
  const overflow = root.container.queryAll(
    node => node.type === 'Pressable' && read(node, 'accessibilityLabel') === 'Mostrar ubicaciones'
  )[0]

  if (!overflow) throw new Error('Missing overflow item')
  expect(read(overflow, 'accessibilityRole')).toBe('button')
  // A compact 24pt box whose hit slop restores the 44pt touch width.
  expect(read(overflow, 'style')).toMatchObject({ minHeight: 44, paddingHorizontal: 4 })
  expect(read(overflow, 'hitSlop')).toEqual({ left: 10, right: 10 })
  // The item draws the three-dot ellipsis glyph rather than a text "…".
  expect(overflow.queryAll(node => node.type === 'Circle')).toHaveLength(3)
  fire(overflow, 'onPress')
  expect(buttonLabels(root)).toEqual(['Home', 'Library', 'Archive'])
  const library = root.container.queryAll(
    node => node.type === 'Pressable' && read(node, 'accessibilityLabel') === 'Library'
  )[0]

  if (!library) throw new Error('Missing revealed ancestor')
  press(library)
  expect(navigate).toHaveBeenCalledWith('library')
  // The revealed trail wraps like web instead of truncating the current location.
  expect(read(currentText(root), 'numberOfLines')).toBeUndefined()
})

test('trails that fit keep every crumb, and only the shortest collapsed trail truncates the current crumb', () => {
  const fitting = render()

  measureTrail(fitting.root, 400, [60, 70, 120])
  expect(buttonLabels(fitting.root)).toEqual(['Home', 'Locked'])
  expect(read(currentText(fitting.root), 'numberOfLines')).toBeUndefined()

  const narrow = render()

  measureTrail(narrow.root, 200, [60, 70, 120])
  expect(buttonLabels(narrow.root)).toEqual(['Home', 'Show hidden locations'])
  expect(read(currentText(narrow.root), 'numberOfLines')).toBe(1)
})

test('a wide root collapses before the current location and remains navigable after expansion', () => {
  const trail = [
    { id: 'root', label: 'A long localized root location' },
    { id: 'current', label: 'Current location' }
  ]
  const { root, navigate } = render({ items: trail })

  measureTrail(root, 320, [400, 100])
  expect(buttonLabels(root)).toEqual(['Show hidden locations'])
  expect(read(currentText(root), 'numberOfLines')).toBeUndefined()
  const overflow = root.container.queryAll(node => node.type === 'Pressable')[0]

  if (!overflow) throw new Error('Missing overflow action')
  press(overflow)
  const ancestor = root.container.queryAll(node => node.type === 'Pressable')[0]

  if (!ancestor) throw new Error('Missing revealed root')
  press(ancestor)
  expect(navigate).toHaveBeenCalledWith('root')
})

test('an extremely narrow trail puts overflow above the current location', () => {
  const { root } = render({
    items: [
      { id: 'root', label: 'Root' },
      { id: 'current', label: 'Current location' }
    ]
  })

  measureTrail(root, 40, [400, 120])
  const current = currentText(root)
  const frame = current.parent

  if (!frame) throw new Error('Missing current crumb frame')
  expect(read(frame, 'style')).toMatchObject({ flexDirection: 'column', width: '100%' })
  expect(read(current, 'accessibilityLabel')).toBe('Current location, Current')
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
