import {
  act,
  createElement,
  type ReactElement,
  type ReactNode,
  type Ref,
  StrictMode,
  useEffect,
  useImperativeHandle
} from 'react'
import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import { type LumenToastHookController, type LumenToastHookOptions, useToast } from './hooks.js'
import { LumenToastViewport, type LumenToastViewportProps } from './utility-feedback-components.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

interface NativeHandle {
  focus: () => void
}

interface NativeProps {
  [key: string]: unknown
  children?: ReactNode | ((state: { pressed: boolean }) => ReactNode)
  ref?: Ref<NativeHandle>
}

const native = vi.hoisted(() => {
  const pendingAnimations: ((result: { finished: boolean }) => void)[] = []

  return {
    announce: vi.fn<(message: string, options: { queue: boolean }) => void>(),
    // While set, composite animations wait for `finishAnimations` instead of finishing at once.
    holdAnimations: { value: false },
    pendingAnimations,
    recommendedTimeout: vi.fn<(duration: number) => Promise<number>>(duration => Promise.resolve(duration)),
    platform: { OS: 'ios' },
    readerListeners: new Set<(enabled: boolean) => void>(),
    reduced: { value: true },
    rtl: { value: false },
    screenReader: { value: false },
    spring: vi.fn<(config: unknown) => void>(),
    timing: vi.fn<(config: unknown) => void>()
  }
})

vi.mock('react-native', () => {
  const host =
    (name: string) =>
    ({ children, ref, ...props }: NativeProps): ReactElement => {
      useImperativeHandle(ref, () => ({ focus: () => undefined }))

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

  const run = (value: Value, toValue: number) => ({
    start: (callback?: (result: { finished: boolean }) => void) => {
      value.setValue(toValue)

      callback?.({ finished: true })
    },
    stop: () => undefined
  })

  return {
    AccessibilityInfo: {
      addEventListener: (event: string, listener: (enabled: boolean) => void) => {
        if (event === 'screenReaderChanged') native.readerListeners.add(listener)

        return {
          remove: () => {
            native.readerListeners.delete(listener)
          }
        }
      },
      announceForAccessibility: () => undefined,
      announceForAccessibilityWithOptions: native.announce,
      getRecommendedTimeoutMillis: (duration: number) => native.recommendedTimeout(duration),
      isScreenReaderEnabled: () => Promise.resolve(native.screenReader.value),
      sendAccessibilityEvent: () => undefined
    },
    ActivityIndicator: host('ActivityIndicator'),
    Animated: {
      parallel: (animations: readonly { start: () => void }[]) => ({
        start: (callback?: (result: { finished: boolean }) => void) => {
          for (const animation of animations) animation.start()

          if (native.holdAnimations.value) {
            if (callback) native.pendingAnimations.push(callback)
          } else {
            callback?.({ finished: true })
          }
        },
        stop: () => undefined
      }),
      spring: (value: Value, config: { toValue: number }) => {
        native.spring(config)

        return run(value, config.toValue)
      },
      timing: (value: Value, config: { toValue: number }) => {
        native.timing(config)

        return run(value, config.toValue)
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
    Platform: {
      get OS() {
        return native.platform.OS
      },
      select: (spec: Record<string, unknown>) => spec[native.platform.OS] ?? spec.default
    },
    Pressable: host('Pressable'),
    Text: host('Text'),
    TextInput: host('TextInput'),
    useWindowDimensions: () => ({ fontScale: 1, height: 844, scale: 3, width: 390 }),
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

afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })

  roots.length = 0
  native.holdAnimations.value = false
  native.pendingAnimations.length = 0
  native.platform.OS = 'ios'
  native.readerListeners.clear()
  native.reduced.value = true
  native.rtl.value = false
  native.screenReader.value = false
  vi.useRealTimers()
  vi.clearAllMocks()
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

const one = (nodes: readonly TestInstance[], what: string): TestInstance => {
  const [match] = nodes

  if (!match) throw new Error(`Missing ${what}`)

  return match
}

const invoke = (node: TestInstance, name: string, ...args: readonly unknown[]): void => {
  const callback = prop(node, name)

  if (typeof callback !== 'function') throw new Error(`Missing ${name}`)

  act(() => {
    Reflect.apply(callback, undefined, args)
  })
}

const advance = (milliseconds: number): void => {
  act(() => {
    vi.advanceTimersByTime(milliseconds)
  })
}

interface ControllerHolder {
  current: LumenToastHookController | null
}

interface HarnessProps extends Omit<LumenToastViewportProps, 'toast'> {
  onController: (controller: LumenToastHookController) => void
  options?: LumenToastHookOptions
}

const Harness = ({ onController, options, ...props }: HarnessProps): ReactElement => {
  const toast = useToast(options)

  useEffect(() => {
    onController(toast)
  })

  return <LumenToastViewport toast={toast} {...props} />
}

const mount = (props: Omit<HarnessProps, 'onController'> = {}) => {
  const holder: ControllerHolder = { current: null }

  const onController = (controller: LumenToastHookController): void => {
    holder.current = controller
  }

  const root = createRoot({ textComponentTypes: ['Text'] })

  roots.push(root)

  act(() => {
    root.render(
      <StrictMode>
        <Harness onController={onController} {...props} />
      </StrictMode>
    )
  })

  const controller = (): LumenToastHookController => {
    if (!holder.current) throw new Error('Missing toast controller')

    return holder.current
  }

  return {
    controller,
    rerender: (next: Omit<HarnessProps, 'onController'>) => {
      act(() => {
        root.render(
          <StrictMode>
            <Harness onController={onController} {...next} />
          </StrictMode>
        )
      })
    },
    root,
    run: (action: (toast: LumenToastHookController) => unknown) => {
      act(() => {
        action(controller())
      })
    }
  }
}

const toasts = (root: Root): TestInstance[] =>
  root.container.queryAll(node => node.type === 'View' && prop(node, 'accessibilityLiveRegion') !== undefined)

const titles = (root: Root): string[] => toasts(root).map(textOf)

const wrapper = (root: Root, title: string): TestInstance =>
  one(
    root.container.queryAll(node => node.type === 'AnimatedView' && textOf(node).includes(title)),
    `${title} toast`
  )

const pressable = (root: Root, label: string): TestInstance =>
  one(
    root.container.queryAll(
      node => node.type === 'Pressable' && (prop(node, 'accessibilityLabel') === label || textOf(node) === label)
    ),
    label
  )

describe('LumenToastViewport', () => {
  it('stacks toasts inside the safe area with the newest nearest the placement edge', () => {
    const view = mount({ insets: { bottom: 34, top: 47 } })

    view.run(toast => toast.create({ title: 'First' }))
    view.run(toast => toast.create({ description: 'Synced to the cloud', title: 'Second' }))

    const region = one(
      view.root.container.queryAll(node => prop(node, 'role') === 'region'),
      'region'
    )

    expect(prop(region, 'aria-label')).toBe('Notifications')
    expect(styleOf(region)).toMatchObject({ bottom: 50, gap: 8, left: 16, position: 'absolute', width: 358 })
    expect(titles(view.root)).toEqual(['First', 'SecondSynced to the cloud'])

    view.rerender({ insets: { top: 47 }, label: 'Alerts', placement: 'top-right' })

    const top = one(
      view.root.container.queryAll(node => prop(node, 'role') === 'region'),
      'region'
    )

    expect(prop(top, 'aria-label')).toBe('Alerts')
    expect(styleOf(top)).toMatchObject({ left: 16, top: 63, width: 358 })
    expect(titles(view.root)).toEqual(['SecondSynced to the cloud', 'First'])
  })

  it('places the stack from the measured width and passes touches through around it', () => {
    const view = mount({ placement: 'bottom-right' })
    const layer = one(
      view.root.container.queryAll(
        node => prop(node, 'pointerEvents') === 'box-none' && prop(node, 'role') !== 'region'
      ),
      'layer'
    )

    invoke(layer, 'onLayout', { nativeEvent: { layout: { height: 800, width: 1000, x: 0, y: 0 } } })

    const region = one(
      view.root.container.queryAll(node => prop(node, 'role') === 'region'),
      'region'
    )

    expect(styleOf(region)).toMatchObject({ bottom: 16, left: 600, width: 384 })
  })

  it('announces politely by default, assertively for destructive toasts, and not at all when off', () => {
    const view = mount()

    view.run(toast => toast.create({ title: 'Saved' }))
    view.run(toast => toast.create({ title: 'Upload failed', variant: 'destructive' }))
    view.run(toast => toast.create({ announce: 'off', title: 'Quiet' }))

    expect(toasts(view.root).map(node => prop(node, 'accessibilityLiveRegion'))).toEqual([
      'polite',
      'assertive',
      'none'
    ])
    expect(native.announce.mock.calls).toEqual([
      ['Saved', { queue: true }],
      ['Upload failed', { queue: false }]
    ])
  })

  it('closes the oldest toasts beyond the visible count with an exit animation', () => {
    native.reduced.value = false

    const view = mount({ maxCount: 2 })

    view.run(toast => toast.create({ title: 'One' }))

    expect(native.timing).toHaveBeenCalledWith(expect.objectContaining({ duration: 160, toValue: 1 }))
    expect(native.spring).toHaveBeenCalledWith(expect.objectContaining({ stiffness: 700, toValue: 0 }))

    view.run(toast => toast.create({ title: 'Two' }))
    view.run(toast => toast.create({ title: 'Three' }))

    expect(view.controller().toasts.map(toast => toast.title)).toEqual(['Two', 'Three'])
    expect(native.timing).toHaveBeenCalledWith(expect.objectContaining({ duration: 240, toValue: 0.98 }))
    expect(native.timing).toHaveBeenCalledWith(expect.objectContaining({ duration: 240, toValue: 8 }))
    expect(titles(view.root)).toEqual(['Two', 'Three'])
  })

  it('pauses while touched, hovered or focused and resumes with the time left', () => {
    vi.useFakeTimers()

    const view = mount()

    view.run(toast => toast.create({ duration: 1000, title: 'Draft saved' }))
    advance(400)
    invoke(wrapper(view.root, 'Draft saved'), 'onTouchStart')
    advance(5000)

    expect(titles(view.root)).toEqual(['Draft saved'])

    invoke(wrapper(view.root, 'Draft saved'), 'onMouseEnter')
    invoke(wrapper(view.root, 'Draft saved'), 'onFocus')
    invoke(wrapper(view.root, 'Draft saved'), 'onTouchEnd')
    invoke(wrapper(view.root, 'Draft saved'), 'onMouseLeave')
    advance(5000)

    expect(titles(view.root)).toEqual(['Draft saved'])

    invoke(wrapper(view.root, 'Draft saved'), 'onBlur')
    advance(599)

    expect(titles(view.root)).toEqual(['Draft saved'])

    advance(1)

    expect(titles(view.root)).toEqual([])
  })

  it('runs the action, then dismisses the toast', () => {
    const undo = vi.fn<() => void>()
    const view = mount()

    view.run(toast => toast.create({ action: { label: 'Undo', onPress: undo }, title: 'Archived' }))
    invoke(pressable(view.root, 'Undo'), 'onPress')

    expect(undo).toHaveBeenCalledTimes(1)
    expect(titles(view.root)).toEqual([])
  })

  it('dismisses from the dismiss button, the Escape key and the accessibility escape', () => {
    const view = mount({ dismissLabel: 'Close' })

    view.run(toast => toast.create({ title: 'One' }))
    invoke(pressable(view.root, 'Close'), 'onPress')

    expect(titles(view.root)).toEqual([])

    view.run(toast => toast.create({ title: 'Two' }))
    invoke(wrapper(view.root, 'Two'), 'onAccessibilityEscape')

    expect(titles(view.root)).toEqual([])

    view.run(toast => toast.create({ title: 'Three' }))

    const event = { defaultPrevented: false, nativeEvent: { key: 'Tab' }, preventDefault: vi.fn<() => void>() }

    invoke(wrapper(view.root, 'Three'), 'onKeyDown', event)

    expect(titles(view.root)).toEqual(['Three'])

    invoke(wrapper(view.root, 'Three'), 'onKeyDown', { ...event, nativeEvent: { key: 'Escape' } })

    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(titles(view.root)).toEqual([])
  })

  it('moves a toast shown again with its id to the newest place, keeps an update in place and names a blank title', () => {
    const view = mount()

    view.run(toast => toast.create({ id: 'sync', title: 'Syncing' }))
    view.run(toast => toast.create({ title: 'Other' }))
    view.run(toast => toast.create({ id: 'sync', title: 'Synced', variant: 'success' }))

    expect(titles(view.root)).toEqual(['Other', 'Synced'])

    const other = view.controller().toasts[0]?.id ?? ''

    view.run(toast => {
      toast.update(other, { title: 'Other, updated' })
    })

    expect(titles(view.root)).toEqual(['Other, updated', 'Synced'])

    view.run(toast => toast.create({ title: '   ' }))

    expect(titles(view.root)).toContain('Notification')
  })

  it('announces a toast shown again with the same text, and re-derives the announcement after an update', () => {
    const view = mount()

    view.run(toast => toast.create({ id: 'sync', title: 'Sync paused' }))
    view.run(toast => toast.create({ id: 'sync', title: 'Sync paused' }))
    view.run(toast => {
      toast.update('sync', { duration: 0 })
    })

    // The repeat is announced again; an update that keeps the text is not.
    expect(native.announce.mock.calls).toEqual([
      ['Sync paused', { queue: true }],
      ['Sync paused', { queue: true }]
    ])

    view.run(toast => {
      toast.update('sync', { variant: 'destructive' })
    })

    expect(toasts(view.root).map(node => prop(node, 'accessibilityLiveRegion'))).toEqual(['assertive'])

    view.run(toast => toast.create({ announce: 'off', id: 'quiet', title: 'Quiet' }))
    view.run(toast => toast.create({ announce: 'off', id: 'quiet', title: 'Quiet' }))

    expect(native.announce).toHaveBeenCalledTimes(3)
    expect(native.announce).toHaveBeenLastCalledWith('Sync paused', { queue: false })
  })

  it('never generates an id that a queued toast already uses', () => {
    const view = mount()
    let first = ''
    let second = ''

    view.run(toast => {
      first = toast.create({ title: 'First' })
    })

    const prefix = first.slice(0, first.lastIndexOf('-'))

    view.run(toast => toast.create({ id: `${prefix}-2`, title: 'Host' }))
    view.run(toast => {
      second = toast.create({ title: 'Second' })
    })

    expect(second).toBe(`${prefix}-3`)
    expect(titles(view.root)).toEqual(['First', 'Host', 'Second'])
  })

  it('pauses a toast shown again while it closes under the pointer, until the pointer leaves', () => {
    vi.useFakeTimers()
    native.reduced.value = false
    native.holdAnimations.value = true

    const view = mount()

    view.run(toast => toast.create({ duration: 1000, id: 'sync', title: 'Sync paused' }))
    invoke(wrapper(view.root, 'Sync paused'), 'onMouseEnter')
    view.run(toast => {
      toast.dismiss('sync')
    })

    // The toast is closing, still under the pointer, when it's shown again.
    expect(prop(wrapper(view.root, 'Sync paused'), 'pointerEvents')).toBe('none')

    view.run(toast => toast.create({ duration: 1000, id: 'sync', title: 'Sync paused' }))
    advance(5000)

    expect(view.controller().toasts).toHaveLength(1)
    expect(prop(wrapper(view.root, 'Sync paused'), 'pointerEvents')).toBe('auto')

    invoke(wrapper(view.root, 'Sync paused'), 'onMouseLeave')
    advance(1000)

    expect(view.controller().toasts).toHaveLength(0)
  })

  it('keeps a toast with an action while a native screen reader runs', async () => {
    vi.useFakeTimers()
    native.screenReader.value = true

    const view = mount()

    // The platform answers on a later tick.
    await act(async () => {
      await Promise.resolve()
    })

    view.run(toast =>
      toast.create({ action: { label: 'Retry', onPress: () => undefined }, duration: 1000, title: 'Offline' })
    )
    view.run(toast => toast.create({ duration: 1000, title: 'Plain' }))
    advance(10_000)

    expect(titles(view.root)).toEqual(['OfflineRetry'])

    act(() => {
      for (const listener of native.readerListeners) listener(false)
    })
    advance(1000)

    expect(titles(view.root)).toEqual([])
  })

  it('caps a very long duration at the timer limit instead of dismissing at once', () => {
    vi.useFakeTimers()

    const view = mount()

    view.run(toast => toast.create({ duration: 1e12, title: 'Pinned' }))
    advance(1000)

    expect(titles(view.root)).toEqual(['Pinned'])
  })

  it('removes a closing toast at once under reduced motion', () => {
    const view = mount()

    view.run(toast => toast.create({ id: 'a', title: 'Gone' }))
    view.run(toast => {
      toast.dismiss('a')
    })

    expect(titles(view.root)).toEqual([])
    expect(native.timing).not.toHaveBeenCalled()
  })
})

describe('useToast pause and resume', () => {
  it('pauses once, ignores unknown ids and keeps a pause across duration updates', () => {
    vi.useFakeTimers()

    const view = mount()
    let id = ''

    view.run(toast => {
      id = toast.create({ duration: 1000, title: 'Paused' })
    })
    advance(250)
    view.run(toast => {
      toast.pause(id)
      toast.pause(id)
      toast.pause('missing')
      toast.resume('missing')
    })
    advance(10_000)

    expect(view.controller().toasts).toHaveLength(1)

    view.run(toast => {
      toast.update(id, { duration: 500 })
    })
    advance(10_000)

    expect(view.controller().toasts).toHaveLength(1)

    view.run(toast => {
      toast.resume(id)
    })
    advance(499)

    expect(view.controller().toasts).toHaveLength(1)

    advance(1)

    expect(view.controller().toasts).toHaveLength(0)
  })

  it('ignores a pause for an id that is not queued, so a later toast with it still closes', () => {
    vi.useFakeTimers()

    const view = mount()

    view.run(toast => {
      toast.pause('later')
    })
    view.run(toast => toast.create({ duration: 1000, id: 'later', title: 'Later' }))
    advance(1000)

    expect(view.controller().toasts).toHaveLength(0)
  })

  it('pauses and resumes while the Android recommended timeout is still being resolved', async () => {
    vi.useFakeTimers()
    native.platform.OS = 'android'

    const handlers: ((duration: number) => void)[] = []

    native.recommendedTimeout.mockImplementation(
      () =>
        new Promise<number>(resolve => {
          handlers.push(resolve)
        })
    )

    const view = mount()
    let id = ''

    view.run(toast => {
      id = toast.create({ duration: 1000, title: 'Saved' })
    })
    view.run(toast => {
      toast.pause(id)
    })

    // The platform asks for a longer timeout while the toast is paused; the timer waits for the resume.
    await act(async () => {
      for (const resolve of handlers) resolve(3000)

      await Promise.resolve()
    })
    advance(10_000)

    expect(view.controller().toasts).toHaveLength(1)

    view.run(toast => {
      toast.resume(id)
    })
    advance(2999)

    expect(view.controller().toasts).toHaveLength(1)

    advance(1)

    expect(view.controller().toasts).toHaveLength(0)
  })

  it('clears paused toasts and starts a later toast with a fresh timer', () => {
    vi.useFakeTimers()

    const view = mount()

    view.run(toast => {
      toast.pause(toast.create({ duration: 1000, id: 'a', title: 'A' }))
    })
    view.run(toast => {
      toast.clear()
    })

    expect(view.controller().toasts).toHaveLength(0)

    view.run(toast => toast.create({ duration: 1000, id: 'a', title: 'A again' }))
    advance(1000)

    expect(view.controller().toasts).toHaveLength(0)
  })
})
