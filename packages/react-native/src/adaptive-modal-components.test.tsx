import { act, createElement, type ReactElement, type Ref, useEffect, useImperativeHandle } from 'react'

import { Text } from 'react-native'
import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

import { LumenAdaptiveModal, type LumenAdaptiveModalProps } from './overlay-components.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const native = vi.hoisted(() => ({
  accessibilityEvent: vi.fn(),
  focus: vi.fn(),
  window: { fontScale: 1, height: 900, scale: 2, width: 390 }
}))

vi.mock('react-native', () => {
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)

  const Text = ({ ref, ...props }: Record<string, unknown> & { ref?: Ref<{ focus: () => void }> }): ReactElement => {
    useImperativeHandle(ref, () => ({ focus: native.focus }))

    return createElement('Text', props)
  }

  return {
    AccessibilityInfo: {
      addEventListener: () => ({ remove: vi.fn() }),
      isReduceMotionEnabled: () => Promise.resolve(false),
      sendAccessibilityEvent: native.accessibilityEvent
    },
    KeyboardAvoidingView: host('KeyboardAvoidingView'),
    Modal: host('Modal'),
    Platform: { OS: 'ios' },
    Pressable: host('Pressable'),
    ScrollView: host('ScrollView'),
    Share: { share: vi.fn(), sharedAction: 'sharedAction' },
    Text,
    useWindowDimensions: () => native.window,
    View: host('View')
  }
})

vi.mock('./primitives.js', () => ({
  LumenButton: (props: Record<string, unknown>): ReactElement => createElement('Button', props)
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

afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })

  roots.length = 0
  native.window = { fontScale: 1, height: 900, scale: 2, width: 390 }
  native.focus.mockClear()
  native.accessibilityEvent.mockClear()
})

const render = (props: Partial<LumenAdaptiveModalProps> = {}): { onDismiss: ReturnType<typeof vi.fn>; root: Root } => {
  const root = createRoot()
  const onDismiss = vi.fn()

  roots.push(root)

  act(() => {
    root.render(
      <LumenAdaptiveModal title="Rename project" visible onDismiss={onDismiss} {...props}>
        <Text>Body</Text>
      </LumenAdaptiveModal>
    )
  })

  return { onDismiss, root }
}

const read = (instance: TestInstance, key: string): unknown => (instance.props as Record<string, unknown>)[key]
const all = (root: Root, type: string): TestInstance[] => root.container.queryAll(instance => instance.type === type)

const one = (root: Root, type: string): TestInstance => {
  const [match] = all(root, type)

  if (!match) throw new Error(`Missing ${type}`)

  return match
}

const invoke = (instance: TestInstance, key: string): void => {
  const action = read(instance, key)

  if (typeof action !== 'function') throw new Error(`Missing ${key}`)

  act(() => {
    Reflect.apply(action, undefined, [])
  })
}

const button = (root: Root, label: string): TestInstance => {
  const match = all(root, 'Button').find(instance => read(instance, 'children') === label)

  if (!match) throw new Error(`Missing ${label}`)

  return match
}

const flatten = (style: unknown): Record<string, unknown> =>
  style && typeof style === 'object' && !Array.isArray(style) ? { ...style } : {}

test('presents a bottom sheet on compact windows', () => {
  const { root } = render()
  const container = flatten(read(one(root, 'KeyboardAvoidingView'), 'style'))

  expect(container).toMatchObject({ alignItems: 'stretch', justifyContent: 'flex-end' })
  expect(read(one(root, 'Modal'), 'animationType')).toBe('none')
})

test('presents a centered dialog on windows at least 768 points wide', () => {
  native.window = { fontScale: 1, height: 1024, scale: 2, width: 768 }

  const { root } = render()
  const container = flatten(read(one(root, 'KeyboardAvoidingView'), 'style'))

  expect(container).toMatchObject({ alignItems: 'center', justifyContent: 'center' })
})

test('exposes modal semantics, names the modal by its title, and avoids the keyboard', () => {
  const { root } = render()
  const keyboard = one(root, 'KeyboardAvoidingView')
  const title = all(root, 'Text').find(instance => read(instance, 'children') === 'Rename project')

  expect(read(one(root, 'Modal'), 'accessibilityLabel')).toBe('Rename project')
  expect(read(keyboard, 'accessibilityViewIsModal')).toBe(true)
  expect(read(keyboard, 'enabled')).toBe(true)
  expect(title && read(title, 'accessibilityRole')).toBe('header')
})

test('moves focus to the title when shown', () => {
  const { root } = render()

  invoke(one(root, 'Modal'), 'onShow')

  expect(native.focus).toHaveBeenCalledTimes(1)
  expect(native.accessibilityEvent).toHaveBeenCalledWith(expect.objectContaining({ focus: native.focus }), 'focus')
})

test('closes through the platform back or Escape request, the backdrop, and cancel', () => {
  const { onDismiss, root } = render({ cancelLabel: 'Keep editing' })

  invoke(one(root, 'Modal'), 'onRequestClose')
  invoke(one(root, 'Pressable'), 'onPress')
  invoke(button(root, 'Keep editing'), 'onPress')

  expect(onDismiss).toHaveBeenCalledTimes(3)
})

test('ignores dismissal requests when not dismissible', () => {
  const { onDismiss, root } = render({ dismissible: false })

  invoke(one(root, 'Modal'), 'onRequestClose')

  expect(onDismiss).not.toHaveBeenCalled()
  expect(read(button(root, 'Cancel'), 'disabled')).toBe(true)
})

test('renders destructive confirmation consistent with the alert dialog', () => {
  const onConfirm = vi.fn()
  const { root } = render({ confirmLabel: 'Delete', destructive: true, onConfirm })
  const confirm = button(root, 'Delete')

  expect(read(confirm, 'intent')).toBe('danger')
  expect(read(button(root, 'Cancel'), 'intent')).toBe('quiet')

  invoke(confirm, 'onPress')

  expect(onConfirm).toHaveBeenCalledTimes(1)
})

test('blocks dismissal while the confirm action is loading', () => {
  const { onDismiss, root } = render({
    confirmDisabled: true,
    confirmLabel: 'Save',
    confirmLoading: true,
    onConfirm: vi.fn()
  })

  invoke(one(root, 'Modal'), 'onRequestClose')

  expect(onDismiss).not.toHaveBeenCalled()
  expect(read(button(root, 'Save'), 'loading')).toBe(true)
  expect(read(button(root, 'Save'), 'intent')).toBe('primary')
  expect(read(button(root, 'Save'), 'disabled')).toBe(true)
  expect(read(button(root, 'Cancel'), 'disabled')).toBe(true)
})

test('omits the confirm action without a confirm handler', () => {
  const { root } = render()

  expect(all(root, 'Button')).toHaveLength(1)
})

const bodyMounts = vi.fn()

const CountedBody = (): ReactElement => {
  useEffect(() => {
    bodyMounts()
  }, [])

  return <Text>Body</Text>
}

const renderCounted = (props: Partial<LumenAdaptiveModalProps> = {}): { rerender: () => void; root: Root } => {
  const root = createRoot()
  const element = (): ReactElement => (
    <LumenAdaptiveModal title="Rename project" visible onDismiss={vi.fn()} {...props}>
      <CountedBody />
    </LumenAdaptiveModal>
  )

  roots.push(root)
  bodyMounts.mockClear()

  act(() => {
    root.render(element())
  })

  return {
    rerender: () => {
      act(() => {
        root.render(element())
      })
    },
    root
  }
}

const insideScroll = (root: Root, match: (instance: TestInstance) => boolean): boolean =>
  one(root, 'ScrollView').queryAll(match).length > 0

const isTitle = (instance: TestInstance): boolean =>
  instance.type === 'Text' && read(instance, 'children') === 'Rename project'

const isCancel = (instance: TestInstance): boolean =>
  instance.type === 'Button' && read(instance, 'children') === 'Cancel'

const isBody = (instance: TestInstance): boolean => instance.type === 'Text' && read(instance, 'children') === 'Body'

test('rotation to a short window scrolls the heading and actions without remounting the body', () => {
  const { rerender, root } = renderCounted()

  expect(all(root, 'ScrollView')).toHaveLength(1)
  expect(insideScroll(root, isBody)).toBe(true)
  expect(insideScroll(root, isTitle)).toBe(false)
  expect(insideScroll(root, isCancel)).toBe(false)
  // Pinned heading and actions keep divider borders on the body edges.
  expect(flatten(read(one(root, 'ScrollView'), 'style'))).toHaveProperty('borderTopWidth')
  expect(flatten(read(one(root, 'ScrollView'), 'style'))).toHaveProperty('borderBottomWidth')

  native.window = { fontScale: 1, height: 390, scale: 2, width: 844 }
  rerender()

  expect(all(root, 'ScrollView')).toHaveLength(1)
  expect(insideScroll(root, isTitle)).toBe(true)
  expect(insideScroll(root, isCancel)).toBe(true)
  expect(insideScroll(root, isBody)).toBe(true)
  expect(flatten(read(one(root, 'ScrollView'), 'style'))).not.toHaveProperty('borderTopWidth')

  native.window = { fontScale: 1, height: 900, scale: 2, width: 390 }
  rerender()

  expect(all(root, 'ScrollView')).toHaveLength(1)
  expect(insideScroll(root, isTitle)).toBe(false)
  expect(insideScroll(root, isCancel)).toBe(false)
  expect(bodyMounts).toHaveBeenCalledTimes(1)
})

test('text at 2x or larger scrolls the whole sheet and keeps the body mounted', () => {
  const { rerender, root } = renderCounted()

  native.window = { fontScale: 2, height: 900, scale: 2, width: 390 }
  rerender()

  expect(all(root, 'ScrollView')).toHaveLength(1)
  expect(insideScroll(root, isTitle)).toBe(true)
  expect(insideScroll(root, isCancel)).toBe(true)
  expect(bodyMounts).toHaveBeenCalledTimes(1)
})

test('a non-scrollable sheet never adds a scroll view, even on short windows', () => {
  const { rerender, root } = renderCounted({ scrollable: false })

  expect(all(root, 'ScrollView')).toHaveLength(0)
  expect(all(root, 'Text').some(isBody)).toBe(true)

  native.window = { fontScale: 1, height: 390, scale: 2, width: 844 }
  rerender()

  expect(all(root, 'ScrollView')).toHaveLength(0)
  expect(all(root, 'Text').some(isTitle)).toBe(true)
  expect(bodyMounts).toHaveBeenCalledTimes(1)
})
