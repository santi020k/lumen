import { act, createElement, Fragment, type ReactElement } from 'react'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, beforeEach, expect, type Mock, test, vi } from 'vitest'

import {
  LumenSwipeCard,
  type LumenSwipeCardProps,
  LumenSwipeCardStack,
  type LumenSwipeCardStackProps
} from './swipe-card-components.js'

interface Gesture {
  dx: number
  dy: number
  vx: number
}

interface ResponderConfig {
  onMoveShouldSetPanResponder: (event: null, gesture: Gesture) => boolean
  onPanResponderMove: (event: null, gesture: Gesture) => void
  onPanResponderRelease: (event: null, gesture: Gesture) => void
  onPanResponderTerminate: () => void
}

interface NativeState {
  announcements: string[]
  completions: (() => void)[]
  os: 'android' | 'ios' | 'web'
  responderCreates: number
  reduceMotion: boolean
  reduceMotionListener: ((value: boolean) => void) | undefined
  responder: ResponderConfig | undefined
  rtl: boolean
  springs: number[]
  stops: number
  timings: number[]
  values: number[]
}

const native = vi.hoisted(
  (): NativeState => ({
    announcements: [] as string[],
    completions: [] as (() => void)[],
    os: 'ios',
    responderCreates: 0,
    reduceMotion: false,
    reduceMotionListener: undefined as ((value: boolean) => void) | undefined,
    responder: undefined,
    rtl: false,
    springs: [] as number[],
    stops: 0,
    timings: [] as number[],
    values: [] as number[]
  })
)

vi.mock('react-native', () => {
  class Value {
    current: number

    constructor(value: number) {
      this.current = value
    }

    setValue(value: number): void {
      this.current = value

      native.values.push(value)
    }

    interpolate(config: unknown): unknown {
      return config
    }
  }

  const animation = (list: number[], toValue: number) => ({
    start: (callback?: (result: { finished: boolean }) => void) => {
      list.push(toValue)

      native.completions.push(() => {
        callback?.({ finished: true })
      })
    },
    stop: () => {
      native.stops += 1
    }
  })

  return {
    AccessibilityInfo: {
      addEventListener: (_name: string, listener: (value: boolean) => void) => {
        native.reduceMotionListener = listener

        return { remove: () => undefined }
      },
      announceForAccessibility: (message: string) => {
        native.announcements.push(message)
      },
      get announceForAccessibilityWithOptions(): ((message: string) => void) | undefined {
        // React Native Web does not implement the native announcement-with-options method.
        return native.os === 'web'
          ? undefined
          : (message: string) => {
              native.announcements.push(message)
            }
      },
      isReduceMotionEnabled: () => Promise.resolve(native.reduceMotion)
    },
    Animated: {
      spring: (_value: Value, config: { toValue: number }) => animation(native.springs, config.toValue),
      timing: (_value: Value, config: { toValue: number }) => animation(native.timings, config.toValue),
      Value,
      View: (props: Record<string, unknown>): ReactElement => createElement('AnimatedView', props)
    },
    I18nManager: {
      get isRTL() {
        return native.rtl
      }
    },
    PanResponder: {
      create: (config: unknown) => {
        native.responder = config as ResponderConfig

        native.responderCreates += 1

        return { panHandlers: {} }
      }
    },
    Platform: {
      get OS() {
        return native.os
      }
    },
    Text: (props: Record<string, unknown>): ReactElement => createElement('Text', props),
    View: (props: Record<string, unknown>): ReactElement => createElement('View', props)
  }
})

vi.mock('./primitives.js', () => ({
  LumenButton: (props: Record<string, unknown>): ReactElement => createElement('Button', props),
  LumenText: (props: Record<string, unknown>): ReactElement => createElement('Text', props)
}))

vi.mock('./theme-context.js', () => ({
  useLumenTheme: () => ({
    colors: {
      brand: '#0e6077',
      danger: '#bf2a22',
      inkMuted: '#546163',
      line: '#c9c4bb',
      success: '#1a704b',
      surface: '#fff',
      warning: '#ad640b'
    },
    durations: { slow: 300 },
    radii: { md: 10, xl: 16 },
    spacing: { lg: 16, md: 12, sm: 8, xs: 4 }
  })
}))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const roots: Root[] = []

beforeEach(() => {
  native.announcements = []
  native.completions = []
  native.os = 'ios'
  native.responderCreates = 0
  native.reduceMotion = false
  native.reduceMotionListener = undefined
  native.responder = undefined
  native.rtl = false
  native.springs = []
  native.stops = 0
  native.timings = []
  native.values = []
})

afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })

  roots.length = 0
})

const read = (instance: TestInstance, key: string): unknown => (instance.props as Record<string, unknown>)[key]

type CardSwipe = NonNullable<LumenSwipeCardProps['onSwipe']>
type StackSwipe = LumenSwipeCardStackProps['onSwipe']
type Rendered<Swipe extends CardSwipe | StackSwipe> = Promise<{ root: Root; swipe: Mock<Swipe> }>

const render = async (props: Partial<LumenSwipeCardProps> = {}): Rendered<CardSwipe> => {
  const root = createRoot()
  const swipe = vi.fn<CardSwipe>()

  roots.push(root)

  await act(async () => {
    root.render(
      <LumenSwipeCard
        endAction={{ announcement: 'Saved', label: 'Save' }}
        onSwipe={swipe}
        startAction={{ label: 'Skip', tone: 'danger' }}
        testID="swipe"
        {...props}
      >
        {createElement('Text', null, 'Card')}
      </LumenSwipeCard>
    )

    await Promise.resolve()
  })

  // Report a measured card width so the commit distance is 35% of 300px.
  const card = cardOf(root)
  const onLayout = read(card, 'onLayout')

  if (typeof onLayout !== 'function') throw new Error('Missing layout handler')

  act(() => {
    Reflect.apply(onLayout, undefined, [{ nativeEvent: { layout: { width: 300 } } }])
  })

  return { root, swipe }
}

const cardOf = (root: Root): TestInstance => {
  const card = root.container.queryAll(
    instance => instance.type === 'AnimatedView' && read(instance, 'testID') === 'swipe-card'
  )[0]

  if (!card) throw new Error('Missing card')

  return card
}

const button = (root: Root, direction: 'end' | 'start'): TestInstance => {
  const match = root.container.queryAll(
    instance => instance.type === 'Button' && read(instance, 'testID') === `swipe-${direction}`
  )[0]

  if (!match) throw new Error(`Missing ${direction} button`)

  return match
}

const call = (instance: TestInstance, key: string, ...args: unknown[]): void => {
  const handler = read(instance, key)

  if (typeof handler !== 'function') throw new Error(`Missing ${key}`)

  act(() => {
    Reflect.apply(handler, undefined, args)
  })
}

const responder = (): ResponderConfig => {
  if (native.responder === undefined) throw new Error('Missing responder')

  return native.responder
}

const release = (gesture: Gesture): void => {
  act(() => {
    responder().onPanResponderMove(null, gesture)
    responder().onPanResponderRelease(null, gesture)
  })
}

test('renders visible fallback buttons with tone intents and named accessibility actions', async () => {
  const { root } = await render()
  const card = cardOf(root)

  expect(read(button(root, 'start'), 'children')).toBe('Skip')
  expect(read(button(root, 'start'), 'intent')).toBe('danger')
  expect(read(button(root, 'end'), 'intent')).toBe('primary')
  expect(read(card, 'accessible')).toBe(true)
  expect(read(card, 'accessibilityActions')).toEqual([
    { label: 'Skip', name: 'swipeStart' },
    { label: 'Save', name: 'swipeEnd' }
  ])
})

test('buttons commit once and announce the outcome politely', async () => {
  const { root, swipe } = await render()

  call(button(root, 'end'), 'onPress')
  call(button(root, 'start'), 'onPress')

  expect(swipe).toHaveBeenCalledTimes(1)
  expect(swipe).toHaveBeenCalledWith('end')
  expect(native.announcements).toEqual(['Saved'])
  expect(native.timings).toEqual([450])
  expect(read(button(root, 'start'), 'disabled')).toBe(true)
  expect(read(cardOf(root), 'accessibilityActions')).toEqual([])
})

test.each(['button', 'swipe'] as const)('web %s commits once and updates its polite live region', async input => {
  native.os = 'web'

  const { root, swipe } = await render()
  const liveRegions = (): TestInstance[] =>
    root.container.queryAll(
      instance => instance.type === 'Text' && read(instance, 'accessibilityLiveRegion') === 'polite'
    )

  expect(liveRegions().map(region => read(region, 'children'))).toEqual([''])

  if (input === 'button') call(button(root, 'end'), 'onPress')
  else release({ dx: 120, dy: 0, vx: 0 })

  // A second activation in either direction cannot deliver another request or replace the outcome.
  call(button(root, 'start'), 'onPress')
  release({ dx: -120, dy: 0, vx: 0 })

  expect(swipe).toHaveBeenCalledTimes(1)
  expect(swipe).toHaveBeenCalledWith('end')
  expect(native.announcements).toEqual([])
  expect(liveRegions().map(region => read(region, 'children'))).toEqual(['Saved'])
  expect(read(button(root, 'start'), 'disabled')).toBe(true)
})

test.each(['android', 'ios'] as const)('%s announces before the callback removes the card', async platform => {
  native.os = platform

  const completed = vi.fn<(direction: 'end' | 'start') => void>()
  const { root } = await render({ onSwipe: completed })

  completed.mockImplementation(() => {
    expect(native.announcements).toEqual(['Saved'])

    root.render(createElement(Fragment))
  })

  call(button(root, 'end'), 'onPress')

  expect(completed).toHaveBeenCalledTimes(1)
  expect(completed).toHaveBeenCalledWith('end')
  expect(native.announcements).toEqual(['Saved'])
  expect(root.container.queryAll(instance => read(instance, 'testID') === 'swipe-card')).toEqual([])
})

test('accessibility actions commit the matching direction', async () => {
  const { root, swipe } = await render()

  call(cardOf(root), 'onAccessibilityAction', { nativeEvent: { actionName: 'activate' } })
  expect(swipe).not.toHaveBeenCalled()

  call(cardOf(root), 'onAccessibilityAction', { nativeEvent: { actionName: 'swipeStart' } })

  expect(swipe).toHaveBeenCalledWith('start')
  expect(native.announcements).toEqual(['Skip'])
  expect(native.timings).toEqual([-450])
})

test('engages only horizontal drags so vertical travel stays with the scroll view', async () => {
  await render()

  expect(responder().onMoveShouldSetPanResponder(null, { dx: 2, dy: 40, vx: 0 })).toBe(false)
  expect(responder().onMoveShouldSetPanResponder(null, { dx: 3, dy: 2, vx: 0 })).toBe(false)
  expect(responder().onMoveShouldSetPanResponder(null, { dx: 30, dy: 4, vx: 0 })).toBe(true)
})

test('springs back below the threshold and commits past it or on a flick', async () => {
  const { swipe } = await render()

  release({ dx: 60, dy: 0, vx: 0.1 })

  expect(swipe).not.toHaveBeenCalled()
  expect(native.springs).toEqual([0])

  release({ dx: 40, dy: 0, vx: 0.9 })

  expect(swipe).toHaveBeenCalledWith('end')

  release({ dx: -200, dy: 0, vx: -1 })

  expect(swipe).toHaveBeenCalledTimes(1)
  expect(responder().onMoveShouldSetPanResponder(null, { dx: 30, dy: 0, vx: 0 })).toBe(false)
})

test('maps physical drags to logical directions in right-to-left layouts', async () => {
  native.rtl = true

  const { swipe } = await render()

  release({ dx: 120, dy: 0, vx: 0 })

  expect(swipe).toHaveBeenCalledWith('start')
  expect(native.timings).toEqual([450])
})

test('reduced motion commits instantly without a fly-out', async () => {
  native.reduceMotion = true

  const { root, swipe } = await render()

  release({ dx: -150, dy: 0, vx: 0 })

  expect(swipe).toHaveBeenCalledWith('start')
  expect(native.timings).toEqual([])
  expect(native.values.at(-1)).toBe(0)
  expect(read(cardOf(root), 'style')).toMatchObject({ opacity: 0 })
})

test('turning on reduced motion stops a spring-back mid-way and settles the card', async () => {
  await render()

  release({ dx: 60, dy: 0, vx: 0.1 })

  expect(native.springs).toEqual([0])
  expect(native.values.at(-1)).toBe(60)

  act(() => {
    native.reduceMotionListener?.(true)
  })

  expect(native.stops).toBe(1)
  expect(native.values.at(-1)).toBe(0)
})

test('turning on reduced motion stops a fly-out mid-way and hides the card', async () => {
  const { root } = await render()

  call(button(root, 'end'), 'onPress')

  expect(native.timings).toEqual([450])

  act(() => {
    native.reduceMotionListener?.(true)
  })

  expect(native.stops).toBe(1)
  expect(native.values.at(-1)).toBe(0)
  expect(read(cardOf(root), 'style')).toMatchObject({ opacity: 0 })

  act(() => {
    native.reduceMotionListener?.(false)
  })

  expect(read(cardOf(root), 'style')).toMatchObject({ opacity: 0 })
})

test('a finished spring-back is left alone when reduced motion turns on', async () => {
  await render()

  release({ dx: 60, dy: 0, vx: 0.1 })

  act(() => {
    for (const complete of native.completions) complete()
  })

  act(() => {
    native.reduceMotionListener?.(true)
  })

  expect(native.stops).toBe(0)
  expect(native.values).toEqual([60])
})

test('unmounting stops an animation in flight', async () => {
  const { root } = await render()

  call(button(root, 'start'), 'onPress')

  act(() => {
    root.unmount()
  })

  roots.length = 0

  expect(native.stops).toBe(1)
})

test('disabled cards ignore gestures, actions, and buttons', async () => {
  const { root, swipe } = await render({ disabled: true })

  call(button(root, 'end'), 'onPress')
  call(cardOf(root), 'onAccessibilityAction', { nativeEvent: { actionName: 'swipeEnd' } })

  expect(responder().onMoveShouldSetPanResponder(null, { dx: 30, dy: 0, vx: 0 })).toBe(false)
  expect(swipe).not.toHaveBeenCalled()
  expect(read(button(root, 'end'), 'disabled')).toBe(true)
})

test('creates the pan responder once and reads the latest width and props from it', async () => {
  const { root, swipe } = await render()
  const first = responder()
  const keep = vi.fn<(direction: 'end' | 'start') => void>()

  await act(async () => {
    root.render(
      <LumenSwipeCard endAction={{ label: 'Keep' }} onSwipe={keep} startAction={{ label: 'Skip' }} testID="swipe">
        {createElement('Text', null, 'Card')}
      </LumenSwipeCard>
    )

    await Promise.resolve()
  })

  expect(native.responderCreates).toBe(1)
  expect(responder()).toBe(first)

  // 35% of the measured 300px width is 105px, so 120px commits through the long-lived responder.
  release({ dx: 120, dy: 0, vx: 0 })

  expect(keep).toHaveBeenCalledWith('end')
  expect(swipe).not.toHaveBeenCalled()
  expect(native.announcements.at(-1)).toBe('Keep')
  expect(responder().onMoveShouldSetPanResponder(null, { dx: 30, dy: 0, vx: 0 })).toBe(false)
})

const renderStack = async (): Rendered<StackSwipe> => {
  const root = createRoot()
  const swipe = vi.fn<StackSwipe>()
  roots.push(root)
  await act(async () => {
    root.render(
      <LumenSwipeCardStack
        endAction={{ label: 'Save' }}
        startAction={{ label: 'Skip' }}
        items={['a', 'b', 'c', 'd'].map(id => ({
          id,
          content: createElement('Text', null, id),
          accessibilityLabel: id
        }))}
        testID="swipe"
        onSwipe={swipe}
      />
    )
    await Promise.resolve()
  })
  call(cardOf(root), 'onLayout', { nativeEvent: { layout: { width: 300 } } })
  return { root, swipe }
}

test('only the top card accepts input and both previews advance with the drag', async () => {
  const { root } = await renderStack()
  const layers = root.container.queryAll(
    node => node.type === 'AnimatedView' && String(read(node, 'testID')).startsWith('swipe-layer-')
  )
  expect(layers.map(layer => read(layer, 'testID'))).toEqual(['swipe-layer-2', 'swipe-layer-1'])
  for (const layer of layers) {
    expect(read(layer, 'pointerEvents')).toBe('none')
    expect(read(layer, 'aria-hidden')).toBe(true)
    expect(read(layer, 'importantForAccessibility')).toBe('no-hide-descendants')
  }
  expect(layers[1]?.props).toMatchObject({
    style: { transform: [{ translateY: { outputRange: [0, 8, 0] } }, { scale: { outputRange: [1, 0.96, 1] } }] }
  })
  expect(read(cardOf(root), 'accessibilityLabel')).toBe('a')
})

test('a stack commits once after the exit even when two buttons fire', async () => {
  const { root, swipe } = await renderStack()
  call(button(root, 'end'), 'onPress')
  call(button(root, 'start'), 'onPress')
  expect(swipe).not.toHaveBeenCalled()
  expect(native.timings).toEqual([450])
  act(() => {
    for (const finish of native.completions) finish()
  })
  expect(swipe).toHaveBeenCalledTimes(1)
  expect(swipe).toHaveBeenCalledWith('a', 'end')
})

test('reduced motion mid-exit delivers a pending stack choice exactly once', async () => {
  const { swipe } = await renderStack()
  release({ dx: -150, dy: 0, vx: 0 })
  act(() => {
    native.reduceMotionListener?.(true)
  })
  expect(swipe).toHaveBeenCalledWith('a', 'start')
  act(() => {
    for (const finish of native.completions) finish()
  })
  expect(swipe).toHaveBeenCalledTimes(1)
})

test.each(['new', 'a'])('refreshing during an exit delivers the original choice once with top %s', async top => {
  const { root, swipe } = await renderStack()
  const refreshed = vi.fn<StackSwipe>()
  call(button(root, 'start'), 'onPress')
  act(() => {
    root.render(
      <LumenSwipeCardStack
        startAction={{ label: 'Skip' }}
        endAction={{ label: 'Save' }}
        onSwipe={refreshed}
        items={(top === 'a' ? ['a', 'b'] : ['new', 'a', 'b']).map(id => ({
          id,
          content: createElement('Text', null, id)
        }))}
      />
    )
  })
  expect(refreshed).toHaveBeenCalledTimes(top === 'a' ? 0 : 1)
  act(() => {
    for (const finish of native.completions) finish()
  })
  expect(swipe).not.toHaveBeenCalled()
  expect(refreshed).toHaveBeenCalledTimes(1)
  expect(refreshed).toHaveBeenCalledWith('a', 'start')
})

test('clearing a stack during the exit cancels the old callback', async () => {
  const { root, swipe } = await renderStack()
  call(button(root, 'start'), 'onPress')
  act(() => {
    root.render(
      <LumenSwipeCardStack startAction={{ label: 'Skip' }} endAction={{ label: 'Save' }} onSwipe={swipe} items={[]} />
    )
  })
  act(() => {
    for (const finish of native.completions) finish()
  })
  expect(swipe).not.toHaveBeenCalled()
  expect(root.container.queryAll(node => node.type === 'Button')).toHaveLength(0)
})
