import { act, createElement, type ReactElement, type Ref, useEffect, useImperativeHandle } from 'react'
import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

import { LumenNavigationBar, type LumenNavigationItem } from './platform-components.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const native = vi.hoisted(() => ({
  focus: vi.fn(),
  mounts: 0,
  window: { fontScale: 1, height: 1024, scale: 2, width: 768 }
}))

vi.mock('react-native', () => {
  const FocusablePressable = ({ ref, ...props }: { ref?: Ref<{ focus: () => void }> }): ReactElement => {
    useImperativeHandle(ref, () => ({ focus: native.focus }))

    useEffect(() => {
      native.mounts += 1
    }, [])

    return createElement('Pressable', props)
  }

  return {
    Animated: { Value: vi.fn(), View: 'AnimatedView', timing: vi.fn() },
    Easing: { bezier: () => (value: number) => value },
    Platform: { OS: 'web' },
    Pressable: FocusablePressable,
    RefreshControl: 'RefreshControl',
    Text: 'Text',
    useWindowDimensions: () => native.window,
    View: 'View'
  }
})

vi.mock('./primitives.js', () => ({ LumenIcon: () => null }))

vi.mock('./reduced-motion.js', () => ({ useLumenReducedMotion: () => true }))

vi.mock('./theme-context.js', async () => {
  const { lumenLightTheme } = await import('./theme.js')

  return { useLumenTheme: () => lumenLightTheme }
})

const items: readonly LumenNavigationItem[] = [
  { label: 'Home', value: 'home' },
  { label: 'Inbox', value: 'inbox' },
  { label: 'Settings', value: 'settings' }
]

let root: Root | undefined

afterEach(() => {
  act(() => {
    root?.unmount()
  })

  root = undefined
  native.mounts = 0
  native.window = { fontScale: 1, height: 1024, scale: 2, width: 768 }
  vi.clearAllMocks()
})

const read = (instance: TestInstance, key: string): unknown => (instance.props as Record<string, unknown>)[key]

const render = (onValueChange: (value: string) => void, layout?: 'adaptive'): Root => {
  root ??= createRoot()

  const current = root

  act(() => {
    current.render(
      <LumenNavigationBar items={items} onValueChange={onValueChange} value="inbox" {...(layout ? { layout } : {})} />
    )
  })

  return current
}

const orientation = (current: Root): unknown => {
  const tablist = current.container.queryAll(node => read(node, 'accessibilityRole') === 'tablist')[0]

  if (!tablist) throw new Error('Missing tablist')

  return read(tablist, 'aria-orientation')
}

const press = (current: Root, label: string, key: string): void => {
  const tab = current.container.queryAll(
    node => node.type === 'Pressable' && read(node, 'accessibilityLabel') === label
  )[0]
  const onKeyDown = tab ? read(tab, 'onKeyDown') : undefined

  if (typeof onKeyDown !== 'function') throw new Error(`Missing ${label} keyboard handler`)

  act(() => {
    Reflect.apply(onKeyDown, undefined, [{ nativeEvent: { code: key, key }, preventDefault: vi.fn() }])
  })
}

test('the default layout stays a bottom bar on tablets', () => {
  expect(orientation(render(vi.fn()))).toBe('horizontal')
})

test('adaptive rails move with vertical arrows and keep destinations mounted when the window narrows', () => {
  const select = vi.fn()
  const current = render(select, 'adaptive')

  expect(orientation(current)).toBe('vertical')

  press(current, 'Inbox', 'ArrowRight')

  expect(select).not.toHaveBeenCalled()

  press(current, 'Inbox', 'ArrowDown')

  expect(select).toHaveBeenLastCalledWith('settings')
  expect(native.focus).toHaveBeenCalledOnce()

  const mounts = native.mounts

  native.window = { fontScale: 1, height: 800, scale: 2, width: 400 }
  render(select, 'adaptive')

  expect(orientation(current)).toBe('horizontal')
  expect(native.mounts).toBe(mounts)

  const selected = current.container.queryAll(node => node.type === 'Pressable' && read(node, 'aria-selected') === true)

  expect(selected.map(node => read(node, 'accessibilityLabel'))).toEqual(['Inbox'])
  expect(read(selected[0] ?? current.container, 'tabIndex')).toBe(0)

  select.mockClear()
  press(current, 'Inbox', 'ArrowDown')

  expect(select).not.toHaveBeenCalled()

  press(current, 'Inbox', 'ArrowLeft')

  expect(select).toHaveBeenLastCalledWith('home')
})
