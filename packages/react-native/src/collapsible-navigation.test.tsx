import { act, createElement, type ReactElement } from 'react'
import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

import {
  LumenCollapsibleNavigationBar,
  type LumenCollapsibleNavigationBarProps,
  type LumenNavigationItem
} from './platform-components.js'
import { resolveLumenNavigationLayout } from './platform-recipes.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const motion = vi.hoisted(() => ({
  interpolate: vi.fn(),
  reduced: false,
  setValue: vi.fn(),
  start: vi.fn(),
  stop: vi.fn(),
  timing: vi.fn(),
  window: { fontScale: 1, height: 800, scale: 1, width: 400 }
}))

vi.mock('react-native', () => ({
  Animated: {
    timing: (_value: unknown, config: { toValue: number }) => {
      motion.timing(config.toValue)

      return { start: motion.start, stop: motion.stop }
    },
    Value: class {
      setValue = motion.setValue

      interpolate(config: { outputRange: readonly number[] }) {
        motion.interpolate(config.outputRange)

        return config.outputRange.at(-1)
      }
    },
    View: (props: Record<string, unknown>): ReactElement => createElement('AnimatedView', props)
  },
  Easing: { bezier: () => (value: number) => value },
  Platform: { OS: 'ios' },
  Pressable: 'Pressable',
  RefreshControl: 'RefreshControl',
  Text: 'Text',
  useWindowDimensions: () => motion.window,
  View: 'View'
}))

vi.mock('./primitives.js', () => ({ LumenIcon: () => null }))

vi.mock('./reduced-motion.js', () => ({ useLumenReducedMotion: () => motion.reduced }))

vi.mock('./theme-context.js', async () => {
  const { lumenLightTheme } = await import('./theme.js')

  return { useLumenTheme: () => lumenLightTheme }
})

const items: readonly LumenNavigationItem[] = [
  { label: 'Home', value: 'home' },
  { label: 'A destination label long enough to wrap onto several lines at the largest text size', value: 'long' }
]

let root: Root | undefined

afterEach(() => {
  act(() => {
    root?.unmount()
  })

  root = undefined
  motion.reduced = false
  motion.window = { fontScale: 1, height: 800, scale: 1, width: 400 }
  vi.clearAllMocks()
})

const render = (visible: boolean, extra: Partial<LumenCollapsibleNavigationBarProps> = {}): Root => {
  root ??= createRoot()

  const current = root

  act(() => {
    current.render(
      <LumenCollapsibleNavigationBar items={[]} onValueChange={vi.fn()} value="" visible={visible} {...extra} />
    )
  })

  return current
}

const read = (instance: TestInstance, key: string): unknown => (instance.props as Record<string, unknown>)[key]

const container = (current: Root): TestInstance => {
  const match = current.container.queryAll(node => node.type === 'AnimatedView')[0]

  if (!match) throw new Error('Missing collapsible container')

  return match
}

const containerStyle = (current: Root): Record<string, unknown> => {
  const style = read(container(current), 'style')

  if (!Array.isArray(style)) throw new Error('Missing container style')

  return style.at(-1) as Record<string, unknown>
}

const layOut = (current: Root, layout: { height: number; width: number }): void => {
  const content = container(current).children[0]

  if (!content || typeof content === 'string') throw new Error('Missing measured content')

  const onLayout = read(content, 'onLayout')

  if (typeof onLayout !== 'function') throw new Error('Missing layout handler')

  act(() => {
    Reflect.apply(onLayout, undefined, [{ nativeEvent: { layout: { ...layout, x: 0, y: 0 } } }])
  })
}

test('hides the bar at once when the system reduces motion', () => {
  motion.reduced = true

  render(true)
  render(false)

  expect(motion.timing).not.toHaveBeenCalled()
  expect(motion.setValue).toHaveBeenLastCalledWith(0)
})

test('animates the bar when motion is allowed', () => {
  render(true)
  render(false)

  expect(motion.timing).toHaveBeenLastCalledWith(0)
  expect(motion.start).toHaveBeenCalled()
})

test('collapses to the natural height of wrapped labels at font scale 2 and an accessory', () => {
  motion.window = { fontScale: 2, height: 800, scale: 1, width: 400 }

  const current = render(true, { accessory: 'Uploading 3 files', items, value: 'home' })

  expect(motion.interpolate).toHaveBeenLastCalledWith([0, 112])

  layOut(current, { height: 196, width: 400 })

  expect(motion.interpolate).toHaveBeenLastCalledWith([0, 196])
  expect(containerStyle(current)).toMatchObject({ height: 196, overflow: 'hidden' })
  expect(containerStyle(current)).not.toHaveProperty('width')

  const label = current.container.queryAll(
    node => node.type === 'Text' && read(node, 'children') === items[1]?.label
  )[0]

  if (!label) throw new Error('Missing long label')

  expect(read(label, 'numberOfLines')).toBeUndefined()

  const accessory = current.container.queryAll(
    node => node.type === 'View' && read(node, 'children') === 'Uploading 3 files'
  )[0]

  if (!accessory) throw new Error('Missing accessory')

  expect(JSON.stringify(read(accessory, 'style'))).toContain('"minHeight":48')
  expect(JSON.stringify(read(accessory, 'style'))).not.toContain('"height":48')
})

test('keeps the measured height when reduced motion hides and shows the bar', () => {
  motion.reduced = true

  const current = render(true, { items, value: 'home' })

  layOut(current, { height: 132, width: 400 })
  render(false, { items, value: 'home' })
  render(true, { items, value: 'home' })

  expect(motion.timing).not.toHaveBeenCalled()
  expect(motion.setValue).toHaveBeenLastCalledWith(1)
  expect(motion.interpolate).toHaveBeenLastCalledWith([0, 132])
})

test('adaptive layout becomes a persistent rail on tablets', () => {
  motion.window = { fontScale: 1, height: 1024, scale: 2, width: 768 }

  const current = render(false, { items, layout: 'adaptive', value: 'long' })
  const tablist = current.container.queryAll(node => read(node, 'accessibilityRole') === 'tablist')[0]

  if (!tablist) throw new Error('Missing tablist')

  expect(read(tablist, 'aria-orientation')).toBe('vertical')
  expect(containerStyle(current)).toEqual({ flexDirection: 'column' })
  expect(read(container(current), 'accessibilityElementsHidden')).toBe(false)
  const content = container(current).children[0]

  if (!content || typeof content === 'string') throw new Error('Missing rail content')

  expect(read(content, 'onLayout')).toBeUndefined()
})

test('explicit rails still respect visibility', () => {
  const current = render(false, { items, layout: 'rail', value: 'home' })

  expect(containerStyle(current).display).toBe('none')
  expect(read(container(current), 'accessibilityElementsHidden')).toBe(true)
  render(true, { items, layout: 'rail', value: 'home' })
  expect(containerStyle(current).display).toBeUndefined()
  expect(read(container(current), 'accessibilityElementsHidden')).toBe(false)
})

test('adaptive layout stays a bottom bar on phones', () => {
  const current = render(true, { items, layout: 'adaptive', value: 'home' })
  const tablist = current.container.queryAll(node => read(node, 'accessibilityRole') === 'tablist')[0]

  if (!tablist) throw new Error('Missing tablist')

  expect(read(tablist, 'aria-orientation')).toBe('horizontal')
})

test('resolves adaptive layouts at the rail width and keeps explicit layouts', () => {
  expect(resolveLumenNavigationLayout('adaptive', 767)).toBe('bar')
  expect(resolveLumenNavigationLayout('adaptive', 768)).toBe('rail')
  expect(resolveLumenNavigationLayout('adaptive', 700, 840)).toBe('bar')
  expect(resolveLumenNavigationLayout('adaptive', 800, Number.NaN)).toBe('rail')
  expect(resolveLumenNavigationLayout('adaptive', Number.NaN)).toBe('bar')
  expect(resolveLumenNavigationLayout('bar', 1200)).toBe('bar')
  expect(resolveLumenNavigationLayout('rail', 320)).toBe('rail')
})
