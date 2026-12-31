import { act, createElement, type ReactElement } from 'react'
import type { PressableProps } from 'react-native'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

import { resolveLumenShadowStyle } from './recipes.js'
import { createLumenTheme } from './theme.js'
import { LumenTreeSelect, type LumenTreeSelectProps } from './tree-select-components.js'

interface TimingConfig {
  duration: number
  toValue: number
  useNativeDriver: boolean
}

const motion = vi.hoisted(() => {
  const timings: TimingConfig[] = []
  const values: { value: number }[] = []

  return { reduced: true, timings, values }
})

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
vi.mock('react-native', () => {
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)

  class Value {
    value: number

    constructor(initial: number) {
      this.value = initial

      motion.values.push(this)
    }

    setValue(next: number): void {
      this.value = next
    }

    interpolate(config: { outputRange: readonly string[] }): { outputRange: readonly string[] } {
      return { outputRange: config.outputRange }
    }
  }

  return {
    AccessibilityInfo: {
      addEventListener: () => ({ remove: () => undefined }),
      isReduceMotionEnabled: () => Promise.resolve(motion.reduced)
    },
    Animated: {
      timing: (value: Value, config: TimingConfig) => {
        motion.timings.push(config)

        return {
          start: () => {
            value.setValue(config.toValue)
          },
          stop: () => undefined
        }
      },
      Value,
      View: host('AnimatedView')
    },
    Easing: { bezier: () => (progress: number) => progress },
    FlatList: (props: {
      data: readonly unknown[]
      renderItem: (parameters: { item: unknown }) => ReactElement
      ListEmptyComponent: ReactElement
    }): ReactElement =>
      createElement(
        'ScrollView',
        props,
        props.data.length === 0 ? props.ListEmptyComponent : props.data.map(item => props.renderItem({ item }))
      ),
    Platform: { OS: 'ios' },
    Pressable: ({ children, style, ...props }: PressableProps): ReactElement => {
      const state = { pressed: false }

      return createElement(
        'Pressable',
        { ...props, style: typeof style === 'function' ? style(state) : style },
        typeof children === 'function' ? children(state) : children
      )
    },
    Text: host('Text'),
    View: host('View')
  }
})
vi.mock('react-native-svg', () => {
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)

  return Object.fromEntries(['Svg', 'Path'].map(name => [name, host(name)]))
})
vi.mock('./primitives.js', () => ({
  LumenText: (props: Record<string, unknown>): ReactElement => createElement('Text', props)
}))
vi.mock('./theme-context.js', async () => {
  const { createLumenTheme: create } = await import('./theme.js')
  const theme = create('light')

  return { useLumenTheme: () => theme }
})
const theme = createLumenTheme('light')
const roots: Root[] = []
const nodes = [
  { id: 'root', label: 'Root' },
  { id: 'leaf', label: 'Leaf', parentId: 'root' },
  { id: 'disabled', label: 'Disabled', disabled: true },
  { id: 'child', label: 'Child', parentId: 'disabled' }
]
// The Lucide chevron-down path.
const chevronDownPath = 'm6 9 6 6 6-6'

afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })
  roots.length = 0
  motion.reduced = true
  motion.timings.length = 0
  motion.values.length = 0
})
const render = (props: Partial<LumenTreeSelectProps> = {}): { root: Root; change: ReturnType<typeof vi.fn> } => {
  const root = createRoot()
  const change = vi.fn()

  roots.push(root)
  act(() => {
    root.render(<LumenTreeSelect label="Team" nodes={nodes} value="unknown" onValueChange={change} {...props} />)
  })

  return { root, change }
}
/** Renders and lets the asynchronous reduced-motion preference settle before assertions. */
const renderSettled = async (props: Partial<LumenTreeSelectProps> = {}): Promise<Root> => {
  const root = createRoot()

  roots.push(root)
  await act(async () => {
    root.render(<LumenTreeSelect label="Team" nodes={nodes} value="unknown" onValueChange={vi.fn()} {...props} />)

    await Promise.resolve()
  })

  return root
}
const read = (instance: TestInstance, key: string): unknown => {
  const props: Record<string, unknown> = instance.props

  return props[key]
}
const all = (root: Root | TestInstance, type: string): TestInstance[] =>
  ('container' in root ? root.container : root).queryAll(instance => instance.type === type)
const find = (root: Root, label: string): TestInstance => {
  const match = all(root, 'Pressable').find(instance => read(instance, 'accessibilityLabel') === label)

  if (!match) throw new Error(`Missing ${label}`)

  return match
}
const press = (instance: TestInstance): void => {
  const action = read(instance, 'onPress')

  if (typeof action !== 'function') throw new Error('Missing action')
  act(() => {
    Reflect.apply(action, undefined, [])
  })
}
const flattenStyle = (style: unknown): Record<string, unknown> => {
  const result: Record<string, unknown> = {}

  const visit = (entry: unknown): void => {
    if (Array.isArray(entry)) {
      for (const item of entry as readonly unknown[]) visit(item)

      return
    }

    if (typeof entry === 'object' && entry !== null) Object.assign(result, entry)
  }

  visit(style)

  return result
}
const style = (instance: TestInstance): Record<string, unknown> => flattenStyle(read(instance, 'style'))
const panelOf = (root: Root): TestInstance => {
  const match = all(root, 'View').find(instance => style(instance).borderRadius === theme.radii.md)

  if (!match) throw new Error('Missing panel')

  return match
}
const label = (row: TestInstance): TestInstance => {
  const [match] = all(row, 'Text')

  if (!match) throw new Error('Missing label')

  return match
}

test('disclosure retains unknown values and choosing hierarchical row proposes ID then closes', () => {
  const { root, change } = render({
    unknownSelectionLabel: 'Missing',
    formatOption: (name, path, level) => `${name}:${path.length}:${level}`
  })

  expect(change).not.toHaveBeenCalled()
  press(find(root, 'Team: Missing'))
  expect(all(root, 'Pressable')).toHaveLength(5)
  expect(read(find(root, 'Child:2:2'), 'disabled')).toBe(true)
  press(find(root, 'Leaf:2:2'))
  expect(change).toHaveBeenCalledWith('leaf')
  expect(all(root, 'ScrollView')).toHaveLength(0)
})

test('parent selection works and selected-row activation closes without duplicate change', () => {
  const { root, change } = render({ value: 'root' })

  press(find(root, 'Team: Root'))
  press(find(root, 'Root, level 1'))
  expect(change).not.toHaveBeenCalled()
  expect(all(root, 'ScrollView')).toHaveLength(0)
})

test('read-only permits browsing but prevents selection; disabled prevents opening', () => {
  const readOnly = render({ readOnly: true })

  press(find(readOnly.root, 'Team: Unavailable selection'))
  press(find(readOnly.root, 'Root / Leaf, level 2'))
  expect(readOnly.change).not.toHaveBeenCalled()
  expect(all(readOnly.root, 'ScrollView')).toHaveLength(1)
  const disabled = render({ disabled: true })

  expect(read(find(disabled.root, 'Team: Unavailable selection'), 'accessibilityState')).toEqual({
    disabled: true,
    expanded: false
  })
  press(find(disabled.root, 'Team: Unavailable selection'))
  expect(all(disabled.root, 'ScrollView')).toHaveLength(0)
  expect(disabled.change).not.toHaveBeenCalled()
})

test('status and invalid graph guards hide stale controls; empty options retain disclosure', () => {
  for (const props of [{ loading: true }, { error: '' }, { nodes: [{ id: 'cycle', label: '', parentId: 'cycle' }] }]) {
    const { root, change } = render(props)

    expect(all(root, 'Pressable')).toHaveLength(0)
    expect(change).not.toHaveBeenCalled()
  }
  const { root } = render({ nodes: [], value: null, placeholder: 'Choose', emptyLabel: 'Nothing here' })

  press(find(root, 'Team: Choose'))
  expect(all(root, 'Text').filter(instance => read(instance, 'children') === 'Nothing here')).toHaveLength(1)
})

test('the trigger draws field chrome that focuses while its panel is open', () => {
  const { root } = render({ value: null, placeholder: 'Choose', expandedLabel: 'Open', collapsedLabel: 'Shut' })
  const closed = find(root, 'Team: Choose')

  expect(read(closed, 'accessibilityRole')).toBe('button')
  expect(read(closed, 'accessibilityState')).toEqual({ disabled: false, expanded: false })
  expect(read(closed, 'accessibilityValue')).toEqual({ text: 'Shut' })
  expect(style(closed)).toMatchObject({
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.line,
    borderRadius: theme.radii.sm,
    borderWidth: 1,
    minHeight: 44,
    paddingHorizontal: theme.spacing.md
  })
  // An empty value reads as a muted placeholder at the 16pt field size.
  expect(style(label(closed))).toMatchObject({ color: theme.colors.inkMuted, fontSize: 16 })

  press(closed)
  const open = find(root, 'Team: Choose')

  expect(read(open, 'accessibilityState')).toEqual({ disabled: false, expanded: true })
  expect(read(open, 'accessibilityValue')).toEqual({ text: 'Open' })
  expect(style(open).borderColor).toBe(theme.colors.brand)
  // The trailing chevron-down turns up while open; reduced motion, the default here, snaps it.
  expect(all(open, 'AnimatedView')).toHaveLength(1)
  expect(motion.values.map(entry => entry.value)).toEqual([180])
  expect(motion.timings).toEqual([])
})

test('the chevron and measured panel turn and reveal together when motion is allowed', async () => {
  motion.reduced = false

  const root = await renderSettled({ value: null, placeholder: 'Choose' })

  expect(motion.values.map(entry => entry.value)).toEqual([0])

  press(find(root, 'Team: Choose'))

  expect(motion.timings).toEqual([
    expect.objectContaining({ duration: theme.durations.standard, toValue: 180, useNativeDriver: true })
  ])
  const body = all(root, 'View').find(
    node => typeof read(node, 'onLayout') === 'function' && read(node, 'aria-hidden') === false
  )
  const measure = body && read(body, 'onLayout')

  if (typeof measure !== 'function') throw new Error('Missing tree panel layout')

  act(() => {
    Reflect.apply(measure, undefined, [{ nativeEvent: { layout: { height: 120 } } }])
  })
  expect(motion.timings[1]).toMatchObject({ duration: theme.durations.standard, toValue: 1, useNativeDriver: false })

  press(find(root, 'Team: Choose'))

  expect(motion.timings.map(timing => timing.toValue)).toEqual([180, 1, 0, 0])
  expect(motion.values.map(entry => entry.value)).toEqual([0, 0])
  expect(
    all(root, 'View').some(node => typeof read(node, 'onLayout') === 'function' && read(node, 'aria-hidden') === true)
  ).toBe(true)
})

test('options are quiet indented rows with brand-soft selection and faded blocked rows in a framed panel', () => {
  const { root } = render({ value: 'leaf' })

  press(find(root, 'Team: Leaf'))
  const leaf = find(root, 'Root / Leaf, level 2')
  const parent = find(root, 'Root, level 1')
  const blocked = find(root, 'Disabled / Child, level 2')

  expect(read(leaf, 'accessibilityState')).toEqual({ disabled: false, selected: true })
  expect(read(leaf, 'hitSlop')).toEqual({ bottom: 6, top: 6 })
  expect(style(leaf)).toMatchObject({
    backgroundColor: theme.colors.brandSoft,
    borderRadius: theme.radii.sm,
    minHeight: 32,
    paddingStart: 28,
    paddingVertical: 4
  })
  expect(style(label(leaf))).toMatchObject({ color: theme.colors.ink, fontSize: 14, fontWeight: '500' })
  expect(style(parent)).toMatchObject({ backgroundColor: 'transparent', paddingStart: 8 })
  expect(style(label(parent)).fontWeight).toBe('400')
  expect(read(blocked, 'disabled')).toBe(true)
  expect(style(blocked).opacity).toBe(0.5)
  expect(style(label(blocked)).color).toBe(theme.colors.inkMuted)
  // Both branches show a static down chevron beside the trigger's own.
  expect(all(root, 'Path').filter(path => read(path, 'd') === chevronDownPath)).toHaveLength(3)

  const panel = panelOf(root)

  expect(style(panel)).toMatchObject({
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.line,
    borderWidth: 1,
    marginTop: 6,
    padding: 6
  })
  expect(style(panel).boxShadow).toEqual(resolveLumenShadowStyle(theme, 'lg').boxShadow)
})
