import { act, createElement, type ReactElement, type ReactNode, type Ref, StrictMode, useImperativeHandle } from 'react'
import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { LumenFileTextIconGraphic } from './static-icons/file-text.generated.js'
import {
  LumenSelectionBar,
  type LumenSelectionBarProps,
  LumenSpeedDial,
  type LumenSpeedDialProps
} from './workflow-action-components.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

type Measure = (callback: (x: number, y: number, width: number, height: number) => void) => void

interface NativeHandle {
  focus: () => void
  measureInWindow: Measure
}

interface NativeProps {
  [key: string]: unknown
  children?: ReactNode | ((state: { pressed: boolean }) => ReactNode)
  ref?: Ref<NativeHandle>
}

const native = vi.hoisted(() => ({
  announce: vi.fn<(message: string, options: { queue: boolean }) => void>(),
  announceAndroid: vi.fn<(message: string) => void>(),
  focus: vi.fn<(label: unknown) => void>(),
  parallel: vi.fn<(animations: readonly unknown[]) => void>(),
  platform: { OS: 'ios' },
  reduced: { value: true },
  rtl: { value: false },
  sendEvent: vi.fn<(target: unknown, event: string) => void>(),
  timing: vi.fn<(config: unknown) => void>()
}))

vi.mock('react-native', () => {
  const host =
    (name: string) =>
    ({ children, ref, ...props }: NativeProps): ReactElement => {
      useImperativeHandle(ref, () => ({
        focus: () => {
          native.focus(props.accessibilityLabel)
        },
        // The modal frame fills a 390 by 844 window; every other view measures as the trigger.
        measureInWindow: callback => {
          if (props.accessibilityViewIsModal === true) callback(0, 0, 390, 844)
          else callback(300, 700, 56, 56)
        }
      }))

      return createElement(name, props, typeof children === 'function' ? children({ pressed: false }) : children)
    }

  class Value {
    value: number

    constructor(initial: number) {
      this.value = initial
    }

    setValue(next: number): void {
      this.value = next
    }

    interpolate(config: { outputRange: readonly (number | string)[] }): readonly (number | string)[] {
      return config.outputRange
    }
  }

  const animation = { start: () => undefined, stop: () => undefined }

  return {
    AccessibilityInfo: {
      announceForAccessibility: native.announceAndroid,
      announceForAccessibilityWithOptions: native.announce,
      sendAccessibilityEvent: native.sendEvent
    },
    ActivityIndicator: host('ActivityIndicator'),
    Animated: {
      parallel: (animations: readonly unknown[]) => {
        native.parallel(animations)

        return animation
      },
      timing: (_value: unknown, config: unknown) => {
        native.timing(config)

        return animation
      },
      Value,
      View: host('AnimatedView')
    },
    Easing: { bezier: () => (value: number) => value },
    I18nManager: {
      get isRTL() {
        return native.rtl.value
      }
    },
    Modal: host('Modal'),
    Platform: native.platform,
    Pressable: host('Pressable'),
    Text: host('Text'),
    View: host('View')
  }
})

vi.mock('react-native-svg', () => {
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)

  return Object.fromEntries(
    ['Svg', 'Path', 'Rect', 'Circle', 'Line', 'Polyline', 'Polygon', 'Ellipse', 'G'].map(name => [name, host(name)])
  )
})

vi.mock('./reduced-motion.js', () => ({ useLumenReducedMotion: () => native.reduced.value }))

const roots: Root[] = []

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (callback: (time: number) => void): number => {
    callback(0)

    return 1
  })

  vi.stubGlobal('cancelAnimationFrame', () => undefined)
})

afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })

  roots.length = 0
  native.platform.OS = 'ios'
  native.reduced.value = true
  native.rtl.value = false
  vi.useRealTimers()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

const prop = (node: TestInstance, name: string): unknown => {
  const props: Record<string, unknown> = node.props

  return props[name]
}

const flatten = (style: unknown): Record<string, unknown> => {
  if (typeof style === 'function') return flatten(Reflect.apply(style, undefined, [{ pressed: false }]))

  if (Array.isArray(style)) {
    const items: readonly unknown[] = style
    const merged: Record<string, unknown> = {}

    for (const item of items) Object.assign(merged, flatten(item))

    return merged
  }

  if (typeof style === 'object' && style !== null) return Object.fromEntries(Object.entries(style))

  return {}
}

const styleOf = (node: TestInstance): Record<string, unknown> => flatten(prop(node, 'style'))

const textOf = (node: TestInstance): string =>
  node.children.map(child => (typeof child === 'string' ? child : textOf(child))).join('')

const all = (root: Root, type: string): TestInstance[] => root.container.queryAll(node => node.type === type)

const where = (root: Root, name: string, value: unknown): TestInstance[] =>
  root.container.queryAll(node => prop(node, name) === value)

const one = (nodes: readonly TestInstance[], what: string): TestInstance => {
  const [match] = nodes

  if (!match) throw new Error(`Missing ${what}`)

  return match
}

const pressable = (root: Root, label: string): TestInstance =>
  one(
    all(root, 'Pressable').filter(node => prop(node, 'accessibilityLabel') === label || textOf(node) === label),
    label
  )

const invoke = (node: TestInstance, name: string, ...args: readonly unknown[]): void => {
  const callback = prop(node, name)

  if (typeof callback !== 'function') throw new Error(`Missing ${name}`)

  act(() => {
    Reflect.apply(callback, undefined, args)
  })
}

const render = (element: ReactElement): Root => {
  const root = createRoot({ textComponentTypes: ['Text'] })

  roots.push(root)

  act(() => {
    root.render(<StrictMode>{element}</StrictMode>)
  })

  return root
}

const rerender = (root: Root, element: ReactElement): void => {
  act(() => {
    root.render(<StrictMode>{element}</StrictMode>)
  })
}

const advance = (milliseconds: number): void => {
  act(() => {
    vi.advanceTimersByTime(milliseconds)
  })
}

describe('LumenSelectionBar', () => {
  const bar = (props: Partial<LumenSelectionBarProps> = {}): ReactElement => <LumenSelectionBar count={2} {...props} />

  it('is hidden at zero and names its action group', () => {
    const root = render(bar({ count: 0 }))

    expect(where(root, 'role', 'group')).toHaveLength(0)

    rerender(root, bar({ actions: createElement('Action'), count: 2 }))

    const group = one(where(root, 'role', 'group'), 'group')

    expect(prop(group, 'accessibilityLabel')).toBe('Selection actions')
    expect(textOf(group)).toContain('2 selected')
    expect(all(root, 'Action')).toHaveLength(1)

    rerender(root, bar({ count: -3, regionLabel: 'Bulk actions' }))

    expect(where(root, 'role', 'group')).toHaveLength(0)
  })

  it('normalizes the count and picks plural forms', () => {
    const root = render(bar({ count: 2.9 }))

    expect(textOf(root.container)).toContain('2 selected')

    rerender(root, bar({ count: 1, label: { one: '{count} file selected', other: '{count} files selected' } }))

    expect(textOf(root.container)).toContain('1 file selected')

    rerender(
      root,
      bar({ count: 1200, label: { one: '{count} file selected', other: '{count} files selected' }, locale: 'en' })
    )

    expect(textOf(root.container)).toContain('1,200 files selected')
  })

  it('clears through a named quiet action', () => {
    const cleared = vi.fn<() => void>()
    const root = render(bar({ clearLabel: 'Deselect all', onClear: cleared }))

    invoke(pressable(root, 'Deselect all'), 'onPress')

    expect(cleared).toHaveBeenCalledTimes(1)

    rerender(root, bar())

    expect(all(root, 'Pressable')).toHaveLength(0)
  })

  it('throttles count announcements, keeps the latest, and announces clearing', () => {
    vi.useFakeTimers()

    const root = render(bar())

    advance(1000)

    expect(native.announce).not.toHaveBeenCalled()

    rerender(root, bar({ count: 3 }))
    advance(749)

    expect(native.announce).not.toHaveBeenCalled()

    advance(1)

    expect(native.announce).toHaveBeenLastCalledWith('3 selected', { queue: true })

    rerender(root, bar({ count: 4 }))
    advance(200)
    rerender(root, bar({ count: 5 }))
    advance(550)

    expect(native.announce).toHaveBeenCalledTimes(2)
    expect(native.announce).toHaveBeenLastCalledWith('5 selected', { queue: true })

    rerender(root, bar({ count: 0 }))

    expect(where(root, 'role', 'group')).toHaveLength(0)

    advance(750)

    expect(native.announce).toHaveBeenLastCalledWith('Selection cleared', { queue: true })
    expect(native.announce.mock.calls.map(([message]) => message)).not.toContain('4 selected')
  })

  it('uses a custom delay and announces through a live region on the web', () => {
    vi.useFakeTimers()
    native.platform.OS = 'web'

    const root = render(bar({ announceDelay: 100, clearedLabel: 'Nothing selected' }))
    const region = (): string => textOf(one(where(root, 'accessibilityLiveRegion', 'polite'), 'live region'))

    expect(region()).toBe('')

    rerender(root, bar({ announceDelay: 100, clearedLabel: 'Nothing selected', count: 0 }))
    advance(100)

    expect(region()).toBe('Nothing selected')
  })
})

describe('LumenSpeedDial', () => {
  const actions = [
    { icon: LumenFileTextIconGraphic, label: 'New document', value: 'document' },
    { label: 'Upload' }
  ] as const

  const dial = (props: Partial<LumenSpeedDialProps> = {}): ReactElement => (
    <LumenSpeedDial actions={actions} label="Create" {...props} />
  )

  const trigger = (root: Root): TestInstance => pressable(root, 'Create')

  it('exposes a named trigger with its expanded state and opens a named menu', () => {
    const changed = vi.fn<(open: boolean) => void>()
    const root = render(dial({ onOpenChange: changed }))

    expect(prop(trigger(root), 'accessibilityRole')).toBe('button')
    expect(prop(trigger(root), 'accessibilityState')).toEqual({ expanded: false })
    expect(prop(trigger(root), 'aria-haspopup')).toBe('menu')
    expect(styleOf(trigger(root))).toMatchObject({ height: 56, width: 56 })
    expect(all(root, 'Modal')).toHaveLength(0)

    invoke(trigger(root), 'onPress')

    expect(changed).toHaveBeenCalledWith(true)
    expect(prop(trigger(root), 'accessibilityState')).toEqual({ expanded: true })
    expect(prop(one(all(root, 'Modal'), 'modal'), 'transparent')).toBe(true)

    const menu = one(where(root, 'accessibilityRole', 'menu'), 'menu')

    expect(prop(menu, 'accessibilityLabel')).toBe('Create')
    expect(where(root, 'accessibilityRole', 'menuitem').map(item => prop(item, 'accessibilityLabel'))).toEqual([
      'New document',
      'Upload'
    ])
  })

  it('focuses the first action on open, closes on choice, and returns focus to the trigger', () => {
    const chose = vi.fn<(value: string) => void>()
    const root = render(dial({ onAction: chose }))

    invoke(trigger(root), 'onPress')
    invoke(one(all(root, 'Modal'), 'modal'), 'onShow')

    expect(native.focus).toHaveBeenLastCalledWith('New document')
    expect(native.sendEvent.mock.calls.at(-1)?.[1]).toBe('focus')

    invoke(pressable(root, 'Upload'), 'onPress')

    expect(chose).toHaveBeenCalledWith('Upload')
    expect(all(root, 'Modal')).toHaveLength(0)
    expect(native.focus).toHaveBeenLastCalledWith('Create')

    invoke(trigger(root), 'onPress')
    invoke(pressable(root, 'New document'), 'onPress')

    expect(chose).toHaveBeenLastCalledWith('document')
  })

  it('closes on an outside press, Back or Escape, and the accessibility escape', () => {
    const root = render(dial())
    const reopen = (): void => {
      invoke(trigger(root), 'onPress')
    }

    reopen()

    const outside = one(
      all(root, 'Pressable').filter(node => prop(node, 'accessible') === false),
      'outside target'
    )

    expect(prop(outside, 'aria-hidden')).toBe(true)

    invoke(outside, 'onPress')

    expect(all(root, 'Modal')).toHaveLength(0)

    reopen()
    invoke(one(all(root, 'Modal'), 'modal'), 'onRequestClose')

    expect(all(root, 'Modal')).toHaveLength(0)

    reopen()
    invoke(one(where(root, 'accessibilityViewIsModal', true), 'modal frame'), 'onAccessibilityEscape')

    expect(all(root, 'Modal')).toHaveLength(0)
  })

  it('only requests changes while controlled', () => {
    const changed = vi.fn<(open: boolean) => void>()
    const chose = vi.fn<(value: string) => void>()
    const root = render(dial({ onAction: chose, onOpenChange: changed, open: true }))

    invoke(pressable(root, 'Upload'), 'onPress')

    expect(chose).toHaveBeenCalledWith('Upload')
    expect(changed).toHaveBeenCalledWith(false)
    expect(all(root, 'Modal')).toHaveLength(1)

    rerender(root, dial({ onAction: chose, onOpenChange: changed, open: false }))

    expect(all(root, 'Modal')).toHaveLength(0)
  })

  it('stacks the actions beside the trigger in the chosen direction', () => {
    const placed = (direction: NonNullable<LumenSpeedDialProps['direction']>): Record<string, unknown> => {
      const root = render(dial({ defaultOpen: true, direction }))

      invoke(one(where(root, 'accessibilityViewIsModal', true), 'modal frame'), 'onLayout')

      const menu = one(where(root, 'accessibilityRole', 'menu'), 'menu')

      expect(styleOf(menu).opacity).toBe(0)

      invoke(menu, 'onLayout', { nativeEvent: { layout: { height: 100, width: 160, x: 0, y: 0 } } })

      return styleOf(one(where(root, 'accessibilityRole', 'menu'), 'menu'))
    }

    expect(placed('up')).toMatchObject({
      alignItems: 'flex-end',
      direction: 'ltr',
      flexDirection: 'column-reverse',
      left: 196,
      opacity: 1,
      top: 590
    })
    // Below the trigger there is no room, so the stack is kept 8 inside the frame.
    expect(placed('down')).toMatchObject({ flexDirection: 'column', top: 736 })
    expect(placed('left')).toMatchObject({ alignItems: 'center', flexDirection: 'row-reverse', left: 130, top: 678 })
    expect(placed('right')).toMatchObject({ flexDirection: 'row', left: 222 })
  })

  it('keeps physical placement in a right-to-left app and the pills in its writing direction', () => {
    native.rtl.value = true

    const root = render(dial({ defaultOpen: true, direction: 'right' }))
    const frame = one(where(root, 'accessibilityViewIsModal', true), 'modal frame')

    invoke(frame, 'onLayout')
    invoke(one(where(root, 'accessibilityRole', 'menu'), 'menu'), 'onLayout', {
      nativeEvent: { layout: { height: 40, width: 160, x: 0, y: 0 } }
    })

    // The overlay and the stack lay out left to right, so `left` is the measured physical offset. Right mirrors
    // to the trigger's physical left, 300 - 10 - 160, with the first action nearest the trigger.
    expect(styleOf(frame)).toMatchObject({ direction: 'ltr' })
    expect(styleOf(one(where(root, 'accessibilityRole', 'menu'), 'menu'))).toMatchObject({
      direction: 'ltr',
      flexDirection: 'row-reverse',
      left: 130,
      top: 708
    })
    expect(where(root, 'accessibilityRole', 'menuitem').map(item => styleOf(item).direction)).toEqual(['rtl', 'rtl'])

    native.rtl.value = false

    const ltr = render(dial({ defaultOpen: true }))

    expect(where(ltr, 'accessibilityRole', 'menuitem').map(item => styleOf(item).direction)).toEqual(['ltr', 'ltr'])
  })

  it('keeps the first action for a repeated value instead of throwing', () => {
    const chose = vi.fn<(value: string) => void>()
    const root = render(
      dial({
        actions: [{ label: 'Share' }, { label: 'Send', value: 'Share' }, { label: 'Copy' }],
        defaultOpen: true,
        onAction: chose
      })
    )

    expect(where(root, 'accessibilityRole', 'menuitem').map(item => prop(item, 'accessibilityLabel'))).toEqual([
      'Share',
      'Copy'
    ])

    invoke(pressable(root, 'Copy'), 'onPress')

    expect(chose).toHaveBeenCalledWith('Copy')
  })

  it('moves focus between actions with arrow, Home and End keys', () => {
    const root = render(dial({ defaultOpen: true }))
    const prevented = vi.fn<() => void>()
    const key = (label: string, name: string): void => {
      invoke(pressable(root, label), 'onKeyDown', { nativeEvent: { key: name }, preventDefault: prevented })
    }

    key('New document', 'ArrowDown')

    expect(native.focus).toHaveBeenLastCalledWith('Upload')

    key('Upload', 'ArrowDown')

    expect(native.focus).toHaveBeenLastCalledWith('New document')

    key('New document', 'End')

    expect(native.focus).toHaveBeenLastCalledWith('Upload')
    expect(prevented).toHaveBeenCalledTimes(3)

    key('Upload', 'Enter')

    expect(prevented).toHaveBeenCalledTimes(3)
  })

  it('keeps the floating trigger still while pressed under reduced motion', () => {
    const root = render(dial())
    const style = prop(trigger(root), 'style')
    if (typeof style !== 'function') throw new Error('Missing trigger style')

    expect(flatten(Reflect.apply(style, undefined, [{ pressed: true }]))).toMatchObject({ transform: [{ scale: 1 }] })
  })

  it('staggers the entrance once placed and holds still under reduced motion', () => {
    const reduced = render(dial({ defaultOpen: true }))

    invoke(one(where(reduced, 'accessibilityViewIsModal', true), 'modal frame'), 'onLayout')
    invoke(one(where(reduced, 'accessibilityRole', 'menu'), 'menu'), 'onLayout', {
      nativeEvent: { layout: { height: 100, width: 160, x: 0, y: 0 } }
    })

    expect(native.parallel).not.toHaveBeenCalled()
    expect(native.timing).not.toHaveBeenCalled()

    native.reduced.value = false

    const animated = render(dial({ defaultOpen: true }))

    expect(native.parallel).not.toHaveBeenCalled()

    invoke(one(where(animated, 'accessibilityViewIsModal', true), 'modal frame'), 'onLayout')
    invoke(one(where(animated, 'accessibilityRole', 'menu'), 'menu'), 'onLayout', {
      nativeEvent: { layout: { height: 100, width: 160, x: 0, y: 0 } }
    })

    const delays = native.timing.mock.calls.map(([config]) => flatten(config).delay)

    expect(native.parallel).toHaveBeenCalled()
    expect(delays).toContain(0)
    expect(delays).toContain(35)
  })
})
