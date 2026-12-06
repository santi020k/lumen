import { act, createElement, type ReactElement } from 'react'
import type { PressableProps } from 'react-native'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

import { createLumenTheme } from './theme.js'
import { LumenTree } from './tree-components.js'

interface TimingConfig {
  duration: number
  toValue: number
  useNativeDriver: boolean
}

const motion = vi.hoisted(() => {
  const curves: number[][] = []
  const listeners: ((value: boolean) => void)[] = []
  const timings: TimingConfig[] = []
  const values: { value: number }[] = []

  return { curves, listeners, reduced: true, rtl: false, timings, values }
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
      addEventListener: (_name: string, listener: (value: boolean) => void) => {
        motion.listeners.push(listener)

        return {
          remove: () => {
            const index = motion.listeners.indexOf(listener)

            if (index >= 0) motion.listeners.splice(index, 1)
          }
        }
      },
      isReduceMotionEnabled: () => Promise.resolve(motion.reduced)
    },
    Animated: {
      timing: (value: Value, config: TimingConfig) => {
        motion.timings.push(config)

        return {
          start: () => {
            value.setValue(config.toValue)
          },
          stop: vi.fn()
        }
      },
      Value,
      View: host('AnimatedView')
    },
    Easing: {
      bezier: (...points: number[]) => {
        motion.curves.push(points)

        return (progress: number) => progress
      }
    },
    I18nManager: {
      get isRTL() {
        return motion.rtl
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
vi.mock('./selection-components.js', () => ({
  LumenCheckbox: (props: Record<string, unknown>): ReactElement => createElement('Checkbox', props)
}))
vi.mock('./theme-context.js', async () => {
  const { createLumenTheme: create } = await import('./theme.js')
  const theme = create('light')

  return { useLumenTheme: () => theme }
})

const theme = createLumenTheme('light')
const roots: Root[] = []

afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })
  roots.length = 0
  motion.curves.length = 0
  motion.listeners.length = 0
  motion.timings.length = 0
  motion.values.length = 0
  motion.reduced = true
  motion.rtl = false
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
const all = (root: Root, type: string): TestInstance[] => root.container.queryAll(instance => instance.type === type)
const find = (root: Root, type: string, label?: string): TestInstance => {
  const match = root.container.queryAll(
    instance => instance.type === type && (label === undefined || read(instance, 'accessibilityLabel') === label)
  )[0]

  if (!match) throw new Error(`Missing ${type} ${label ?? ''}`)

  return match
}
const text = (root: Root, content: string): TestInstance => {
  const match = all(root, 'Text').find(instance => read(instance, 'children') === content)

  if (!match) throw new Error(`Missing text ${content}`)

  return match
}
const invoke = (instance: TestInstance, key: string): void => {
  const action = read(instance, key)

  if (typeof action !== 'function') throw new Error('Missing action')

  Reflect.apply(action, undefined, [])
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
const visibleText = (root: Root): unknown[] => all(root, 'Text').map(instance => read(instance, 'children'))
const nodes = [
  { id: 'r', label: 'Root' },
  { id: 'c', label: 'Child', parentId: 'r' }
]

test('read-only selection keeps expansion interactive and localizes names', () => {
  const expansion = vi.fn()
  const selection = vi.fn()
  const root = render(
    <LumenTree
      label="Files"
      nodes={nodes}
      expandedIds={new Set()}
      onExpandedChange={expansion}
      selectedIds={new Set(['missing'])}
      onSelectionChange={selection}
      readOnly
      formatDisclosure={(label, expanded) => `${label}: ${expanded ? 'close' : 'open'}`}
      formatLevel={depth => `Depth ${depth}`}
    />
  )
  const button = find(root, 'Pressable')
  const checkbox = find(root, 'Checkbox')

  expect(read(button, 'accessibilityLabel')).toBe('Root: open')
  expect(read(button, 'accessibilityRole')).toBe('button')
  expect(read(button, 'accessibilityState')).toEqual({ disabled: false, expanded: false })
  // The level is announced as each control's value instead of drawn as text.
  expect(read(button, 'accessibilityValue')).toEqual({ text: 'Depth 0' })
  expect(read(checkbox, 'accessibilityValue')).toEqual({ text: 'Depth 0' })
  expect(visibleText(root)).not.toContain('Depth 0')
  act(() => {
    invoke(button, 'onPress')
  })
  expect(expansion).toHaveBeenCalledWith(new Set(['r']))
  expect(read(checkbox, 'disabled')).toBe(true)
  act(() => {
    invoke(checkbox, 'onCheckedChange')
  })
  expect(selection).not.toHaveBeenCalled()
})

test('disabled branches block callbacks, loading and error hide stale controls', () => {
  const expansion = vi.fn()
  const selection = vi.fn()
  const root = render(
    <LumenTree
      label="Files"
      nodes={nodes}
      expandedIds={new Set(['r'])}
      onExpandedChange={expansion}
      onSelectionChange={selection}
      disabled
    />
  )

  expect(read(find(root, 'Pressable'), 'disabled')).toBe(true)
  expect(read(find(root, 'Pressable'), 'accessibilityState')).toEqual({ disabled: true, expanded: true })
  act(() => {
    invoke(find(root, 'Pressable'), 'onPress')
  })
  act(() => {
    invoke(find(root, 'Checkbox'), 'onCheckedChange')
  })
  expect(expansion).not.toHaveBeenCalled()
  expect(selection).not.toHaveBeenCalled()
  act(() => {
    root.render(
      <LumenTree
        label="Files"
        nodes={nodes}
        expandedIds={new Set(['r'])}
        onExpandedChange={expansion}
        loading
        loadingLabel="Waiting"
      />
    )
  })
  expect(all(root, 'Pressable')).toHaveLength(0)
  expect(visibleText(root)).toContain('Waiting')
  act(() => {
    root.render(
      <LumenTree
        label="Files"
        nodes={nodes}
        expandedIds={new Set(['r'])}
        onExpandedChange={expansion}
        error="Unavailable"
      />
    )
  })
  expect(all(root, 'Checkbox')).toHaveLength(0)
})

test('invalid controlled expansion state uses the existing invalid label without navigation', () => {
  for (const value of [null, undefined, [], {}, new Set([7])]) {
    const input = { expandedIds: new Set<string>() }

    Object.defineProperty(input, 'expandedIds', { value, enumerable: true })
    const root = render(
      <LumenTree label="Files" nodes={nodes} onExpandedChange={vi.fn()} invalidLabel="Invalid expansion" {...input} />
    )

    expect(all(root, 'Pressable')).toHaveLength(0)
    expect(visibleText(root).filter(content => content === 'Invalid expansion')).toHaveLength(1)
  }
})

test('invalid controlled selections hide navigation instead of rendering malformed IDs', () => {
  for (const value of [null, [], {}, new Set([7])]) {
    const input = { selectedIds: new Set<string>() }

    Object.defineProperty(input, 'selectedIds', { value, enumerable: true })
    const root = render(
      <LumenTree
        label="Files"
        nodes={nodes}
        expandedIds={new Set(['r'])}
        onExpandedChange={vi.fn()}
        onSelectionChange={vi.fn()}
        invalidLabel="Invalid selection"
        {...input}
      />
    )

    expect(all(root, 'Checkbox')).toHaveLength(0)
    expect(all(root, 'Pressable')).toHaveLength(0)
    expect(visibleText(root).filter(content => content === 'Invalid selection')).toHaveLength(1)
  }
})

test('native Set contents drive rendering and callbacks despite overridden instance methods', () => {
  for (const has of [
    null,
    () => {
      throw new Error('Untrusted has')
    }
  ]) {
    const expandedIds = new Set(['r'])
    const selectedIds = new Set(['r'])
    const expansion = vi.fn()
    const selection = vi.fn()

    for (const ids of [expandedIds, selectedIds]) {
      Object.defineProperty(ids, 'has', { value: has })
      Object.defineProperty(ids, Symbol.iterator, {
        value: () => {
          throw new Error('Untrusted iterator')
        }
      })
    }

    const root = render(
      <LumenTree
        label="Files"
        nodes={nodes}
        expandedIds={expandedIds}
        selectedIds={selectedIds}
        onExpandedChange={expansion}
        onSelectionChange={selection}
      />
    )
    const button = find(root, 'Pressable')
    const checkbox = find(root, 'Checkbox')

    expect(read(button, 'accessibilityLabel')).toBe('Collapse Root')
    expect(read(checkbox, 'checked')).toBe(true)
    act(() => {
      invoke(button, 'onPress')
    })
    act(() => {
      invoke(checkbox, 'onCheckedChange')
    })
    expect(expansion).toHaveBeenCalledWith(new Set())
    expect(selection).toHaveBeenCalledWith(new Set())
  }
})

test('rows show hierarchy, selection and press as fills while levels stay accessibility-only', () => {
  const root = render(
    <LumenTree
      label="Files"
      nodes={[...nodes, { id: 'l', label: 'Loose' }]}
      expandedIds={new Set(['r'])}
      onExpandedChange={vi.fn()}
      selectedIds={new Set(['c'])}
    />
  )
  const parent = find(root, 'Pressable', 'Collapse Root')
  const child = find(root, 'View', 'Child')

  expect(read(parent, 'accessibilityState')).toEqual({ disabled: false, expanded: true, selected: false })
  expect(read(parent, 'accessibilityValue')).toEqual({ text: 'Level 1' })
  expect(read(parent, 'hitSlop')).toEqual({ bottom: 6, top: 6 })
  expect(read(child, 'accessible')).toBe(true)
  expect(read(child, 'accessibilityState')).toEqual({ disabled: false, selected: true })
  expect(read(child, 'accessibilityValue')).toEqual({ text: 'Level 2' })
  expect(visibleText(root).some(content => String(content).startsWith('Level'))).toBe(false)

  expect(style(parent)).toMatchObject({
    backgroundColor: 'transparent',
    borderRadius: theme.radii.sm,
    gap: 6,
    marginStart: 0,
    minHeight: 32,
    paddingHorizontal: 8,
    paddingVertical: 4
  })
  expect(style(child)).toMatchObject({ backgroundColor: theme.colors.brandSoft, marginStart: 20 })
  expect(style(text(root, 'Root'))).toMatchObject({ color: theme.colors.ink, fontSize: 14, fontWeight: '500' })
  expect(style(text(root, 'Child'))).toMatchObject({ color: theme.colors.ink, fontWeight: '500' })
  expect(style(text(root, 'Loose'))).toMatchObject({ color: theme.colors.inkSoft, fontWeight: '400' })

  // The child's guide sits under the root chevron and is inset at both ends of its one-row group.
  const guides = root.container.queryAll(
    instance => instance.type === 'View' && style(instance).position === 'absolute'
  )

  expect(guides.map(style)).toEqual([
    expect.objectContaining({ backgroundColor: theme.colors.line, bottom: 4, start: 14.5, top: 4, width: 1 })
  ])
  // The expanded chevron points down.
  expect(motion.values.map(value => value.value)).toEqual([90])

  act(() => {
    invoke(parent, 'onPressIn')
  })
  expect(style(find(root, 'Pressable', 'Collapse Root')).backgroundColor).toBe(theme.colors.surfaceMuted)
  act(() => {
    invoke(find(root, 'Pressable', 'Collapse Root'), 'onPressOut')
  })
  expect(style(find(root, 'Pressable', 'Collapse Root')).backgroundColor).toBe('transparent')
})

test('the disclosure chevron turns with the standard motion token unless motion is reduced', async () => {
  motion.reduced = false

  const root = createRoot()

  roots.push(root)

  const tree = (expandedIds: ReadonlySet<string>): ReactElement => (
    <LumenTree label="Files" nodes={nodes} expandedIds={expandedIds} onExpandedChange={vi.fn()} />
  )

  await act(async () => {
    root.render(tree(new Set()))

    await Promise.resolve()
  })
  expect(motion.values.map(value => value.value)).toEqual([0])
  expect(motion.timings).toEqual([])

  act(() => {
    root.render(tree(new Set(['r'])))
  })
  expect(motion.timings).toEqual([expect.objectContaining({ duration: 160, toValue: 90, useNativeDriver: true })])
  expect(motion.curves).toContainEqual([0.32, 0.72, 0, 1])
  expect(motion.values[0]?.value).toBe(90)

  act(() => {
    for (const listener of motion.listeners) listener(true)
  })
  act(() => {
    root.render(tree(new Set()))
  })
  expect(motion.timings).toHaveLength(1)
  expect(motion.values[0]?.value).toBe(0)
})

test('collapsed chevrons point toward the reading direction in right-to-left layouts', () => {
  motion.rtl = true

  render(<LumenTree label="Files" nodes={nodes} expandedIds={new Set()} onExpandedChange={vi.fn()} />)

  expect(motion.values.map(value => value.value)).toEqual([180])
})
