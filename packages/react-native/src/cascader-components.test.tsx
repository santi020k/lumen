import { act, createElement, type ReactElement } from 'react'
import type { PressableProps } from 'react-native'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

import { LumenCascader, type LumenCascaderProps } from './cascader-components.js'
import { createLumenTheme } from './theme.js'

interface TimingConfig {
  duration: number
  toValue: number
  useNativeDriver: boolean
}

const layout = vi.hoisted(() => ({ rtl: false }))
// The trigger chevron turns through `Animated`; reduced motion, the default here, snaps it into place.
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
    FlatList: host('FlatList'),
    I18nManager: {
      get isRTL() {
        return layout.rtl
      }
    },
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
// Lucide paths for the trigger, branch and back glyphs.
const chevronDownPath = 'm6 9 6 6 6-6'
const chevronRightPath = 'm9 18 6-6-6-6'
const chevronLeftPath = 'm15 18-6-6 6-6'

afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })
  roots.length = 0
  layout.rtl = false
  motion.reduced = true
  motion.timings.length = 0
  motion.values.length = 0
})
const render = (element: ReactElement): Root => {
  const root = createRoot()

  roots.push(root)
  act(() => {
    root.render(element)
  })

  return root
}
const read = (instance: TestInstance, key: string): unknown => {
  const props: Record<string, unknown> = instance.props

  return props[key]
}
const all = (root: Root | TestInstance, type: string): TestInstance[] =>
  ('container' in root ? root.container : root).queryAll(instance => instance.type === type)
const button = (root: Root, name: string): TestInstance => {
  const match = all(root, 'Pressable').find(instance => read(instance, 'accessibilityLabel') === name)

  if (!match) throw new Error(`Missing button ${name}`)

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
const firstText = (row: TestInstance): TestInstance => {
  const [match] = all(row, 'Text')

  if (!match) throw new Error('Missing text')

  return match
}
const textNode = (root: Root, content: string): TestInstance => {
  const match = all(root, 'Text').find(text => read(text, 'children') === content)

  if (!match) throw new Error(`Missing text ${content}`)

  return match
}
const panelOf = (root: Root): TestInstance => {
  const match = all(root, 'View').find(instance => style(instance).borderRadius === theme.radii.md)

  if (!match) throw new Error('Missing panel')

  return match
}
const paths = (row: Root | TestInstance, d: string): TestInstance[] =>
  all(row, 'Path').filter(path => read(path, 'd') === d)
const nodes = [
  { id: 'r', label: 'Root' },
  { id: 'c', label: 'Child', parentId: 'r' }
]

test('drills into branches without committing; emits canonical leaf path, supports back and closes', () => {
  const selection = vi.fn()
  const root = render(
    <LumenCascader
      label="Place"
      nodes={nodes}
      selectedPath={['unknown']}
      onSelectionChange={selection}
      backLabel="Volver"
      formatDisclosure={name => `Abrir ${name}`}
    />
  )

  // The panel is closed until the trigger opens it.
  expect(all(root, 'Pressable')).toHaveLength(1)
  press(button(root, 'Place: Unavailable selection'))
  press(button(root, 'Abrir Root'))
  expect(selection).not.toHaveBeenCalled()
  press(button(root, 'Volver'))
  press(button(root, 'Abrir Root'))
  press(button(root, 'Child'))
  expect(selection).toHaveBeenCalledWith(['r', 'c'])
  expect(all(root, 'Pressable')).toHaveLength(1)
  // Reopening starts again from the top level.
  press(button(root, 'Place: Unavailable selection'))
  expect(button(root, 'Abrir Root')).toBeDefined()
})
test('read-only allows browsing but blocks leaf writes, including manually invoked handlers', () => {
  const selection = vi.fn()
  const root = render(
    <LumenCascader label="Place" nodes={nodes} selectedPath={[]} onSelectionChange={selection} readOnly />
  )

  press(button(root, 'Place: Select…'))
  press(button(root, 'Open Root'))
  expect(read(button(root, 'Child'), 'disabled')).toBe(true)
  press(button(root, 'Child'))
  expect(selection).not.toHaveBeenCalled()
  expect(button(root, 'Child')).toBeDefined()
})
test('disabled and status surfaces hide or block controls', () => {
  const selection = vi.fn()
  const root = render(
    <LumenCascader label="Place" nodes={nodes} selectedPath={[]} onSelectionChange={selection} disabled />
  )
  const trigger = button(root, 'Place: Select…')

  expect(read(trigger, 'disabled')).toBe(true)
  expect(read(trigger, 'accessibilityState')).toEqual({ disabled: true, expanded: false })
  press(trigger)
  expect(all(root, 'Pressable')).toHaveLength(1)
  for (const state of [{ loading: true }, { error: 'Offline' }]) {
    act(() => {
      root.render(
        <LumenCascader label="Place" nodes={nodes} selectedPath={[]} onSelectionChange={selection} {...state} />
      )
    })
    expect(all(root, 'Pressable')).toHaveLength(0)
  }

  expect(selection).not.toHaveBeenCalled()
})

test('treats malformed decoded controlled paths as unavailable in every content state', () => {
  for (const value of [null, {}, [null], [7], Array(1)]) {
    for (const extra of [{}, { loading: true }, { nodes: [{ id: 'bad', label: 'Bad', parentId: 'missing' }] }]) {
      const props: LumenCascaderProps = {
        label: 'Category',
        nodes,
        selectedPath: [],
        onSelectionChange: vi.fn(),
        ...extra
      }
      Object.defineProperty(props, 'selectedPath', { value, enumerable: true })
      const root = render(<LumenCascader {...props} />)
      expect(all(root, 'Text').filter(node => read(node, 'children') === 'Unavailable selection')).toHaveLength(1)
    }
  }
})

test('a field-styled trigger toggles the framed drill-down panel and announces the selection politely', () => {
  const root = render(<LumenCascader label="Place" nodes={nodes} selectedPath={[]} onSelectionChange={vi.fn()} />)
  const closed = button(root, 'Place: Select…')

  // The visible field label uses the label text style above the trigger.
  expect(read(textNode(root, 'Place'), 'variant')).toBe('label')
  expect(read(closed, 'accessibilityRole')).toBe('button')
  expect(read(closed, 'accessibilityState')).toEqual({ disabled: false, expanded: false })
  expect(style(closed)).toMatchObject({
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.line,
    borderRadius: theme.radii.sm,
    minHeight: 44
  })
  expect(read(firstText(closed), 'accessibilityLiveRegion')).toBe('polite')
  expect(style(firstText(closed)).color).toBe(theme.colors.inkMuted)
  // A chevron-down, like the web cascader and the tree select, rests at 0° while closed.
  expect(paths(closed, chevronDownPath)).toHaveLength(1)
  expect(all(closed, 'AnimatedView')).toHaveLength(1)
  expect(motion.values.map(entry => entry.value)).toEqual([0])

  press(closed)
  const open = button(root, 'Place: Select…')

  expect(read(open, 'accessibilityState')).toEqual({ disabled: false, expanded: true })
  expect(style(open).borderColor).toBe(theme.colors.brand)
  // It turns up while open; reduced motion snaps it instead of animating.
  expect(paths(open, chevronDownPath)).toHaveLength(1)
  expect(motion.values.map(entry => entry.value)).toEqual([180])
  expect(motion.timings).toEqual([])

  expect(style(panelOf(root))).toMatchObject({
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.line,
    borderWidth: 1,
    padding: 6
  })

  const branch = button(root, 'Open Root')

  expect(read(branch, 'hitSlop')).toEqual({ bottom: 6, top: 6 })
  expect(style(branch)).toMatchObject({
    backgroundColor: 'transparent',
    borderRadius: theme.radii.sm,
    minHeight: 32,
    paddingVertical: 6
  })
  // Branches end with a chevron-right instead of a text glyph.
  expect(paths(branch, chevronRightPath)).toHaveLength(1)
  expect(all(root, 'Text').some(text => String(read(text, 'children')).includes('›'))).toBe(false)

  press(branch)
  expect(paths(button(root, 'Back'), chevronLeftPath)).toHaveLength(1)
  // The ancestry trail is muted caption text.
  expect(read(textNode(root, 'Root'), 'tone')).toBe('muted')
  expect(read(textNode(root, 'Root'), 'variant')).toBe('caption')

  press(button(root, 'Place: Select…'))
  expect(all(root, 'Pressable')).toHaveLength(1)
})

test('the selected leaf fills brand-soft and horizontal chevrons mirror in right-to-left layouts', () => {
  layout.rtl = true

  const root = render(
    <LumenCascader label="Place" nodes={nodes} selectedPath={['r', 'c']} onSelectionChange={vi.fn()} />
  )

  expect(style(firstText(button(root, 'Place: Root / Child'))).color).toBe(theme.colors.ink)
  press(button(root, 'Place: Root / Child'))
  expect(JSON.stringify(button(root, 'Open Root').toJSON())).toContain('"scaleX":-1')
  press(button(root, 'Open Root'))

  const leaf = button(root, 'Child')

  expect(read(leaf, 'accessibilityState')).toEqual({ disabled: false, selected: true })
  expect(style(leaf).backgroundColor).toBe(theme.colors.brandSoft)
  expect(style(firstText(leaf))).toMatchObject({ color: theme.colors.ink, fontWeight: '500' })
})
