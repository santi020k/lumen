import { act, createElement, type ReactElement } from 'react'

import { Text } from 'react-native'
import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import type { LumenEntranceProps } from './entrance-components.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

interface TimingConfig {
  delay?: number
  duration?: number
  toValue: number
  useNativeDriver: boolean
}

const motion = vi.hoisted(() => ({
  os: 'ios',
  server: false,
  listeners: [] as ((value: boolean) => void)[],
  reduced: Promise.resolve<boolean>(false),
  start: vi.fn(),
  stop: vi.fn(),
  timing: vi.fn(),
  values: [] as { setValue: ReturnType<typeof vi.fn>; value: number }[]
}))

vi.mock(import('react'), async importOriginal => {
  const react = await importOriginal()
  return {
    ...react,
    useSyncExternalStore: <T,>(subscribe: (listener: () => void) => () => void, client: () => T, server?: () => T) =>
      react.useSyncExternalStore(subscribe, motion.server && server ? server : client, server)
  }
})

vi.mock('react-native', () => {
  class Value {
    setValue = vi.fn((next: number) => {
      this.value = next
    })

    value: number

    constructor(initial: number) {
      this.value = initial

      motion.values.push(this)
    }

    interpolate(config: { outputRange: readonly number[] }) {
      return { interpolated: config.outputRange }
    }
  }

  return {
    AccessibilityInfo: {
      addEventListener: (_name: string, listener: (value: boolean) => void) => {
        motion.listeners.push(listener)

        return { remove: vi.fn() }
      },
      isReduceMotionEnabled: () => motion.reduced
    },
    Animated: {
      timing: (value: unknown, config: TimingConfig) => {
        motion.timing(value, config)

        return { start: motion.start, stop: motion.stop }
      },
      Value,
      View: (props: Record<string, unknown>): ReactElement => createElement('AnimatedView', props)
    },
    Easing: { bezier: () => (value: number) => value },
    Platform: {
      get OS() {
        return motion.os
      }
    },
    Text: (props: Record<string, unknown>): ReactElement => createElement('Text', props)
  }
})

vi.mock('./theme-context.js', () => ({
  useLumenTheme: () => ({ durations: { entrance: 700, slow: 300 }, spacing: { md: 12 } })
}))

const roots: Root[] = []

beforeEach(() => {
  vi.resetModules()
})

afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })

  motion.os = 'ios'
  motion.server = false
  roots.length = 0
  motion.listeners.length = 0
  motion.values.length = 0
  motion.reduced = Promise.resolve(false)
  motion.start.mockClear()
  motion.stop.mockClear()
  motion.timing.mockClear()
})

const render = async (props: LumenEntranceProps = {}): Promise<Root> => {
  const { LumenEntrance } = await import('./entrance-components.js')
  const root = createRoot()

  roots.push(root)

  await act(async () => {
    root.render(
      <LumenEntrance {...props}>
        <Text>Content</Text>
      </LumenEntrance>
    )

    await Promise.resolve()
  })

  return root
}

const view = (root: Root): TestInstance => {
  const [match] = root.container.queryAll(instance => instance.type === 'AnimatedView')

  if (!match) throw new Error('Missing animated view')

  return match
}

const timingConfigs = (): TimingConfig[] => motion.timing.mock.calls.map(call => call[1] as TimingConfig)

test('fades and rises content into place with theme motion tokens', async () => {
  const root = await render({ accessibilityLabel: 'Welcome' })

  expect(timingConfigs()).toEqual([
    expect.objectContaining({ delay: 0, duration: 300, toValue: 1, useNativeDriver: true })
  ])
  expect(motion.start).toHaveBeenCalledTimes(1)
  expect(motion.values[0]?.value).toBe(0)
  expect((view(root).props as Record<string, unknown>).accessibilityLabel).toBe('Welcome')
  expect(JSON.stringify((view(root).props as Record<string, unknown>).style)).toContain('[12,0]')
})

test('pops from a tilt, overshoots and settles upright', async () => {
  const root = await render({ variant: 'pop' })

  expect(view(root).props).toMatchObject({
    style: [
      undefined,
      {
        transform: [
          { translateY: { interpolated: [0, 0] } },
          { rotate: { interpolated: ['-20deg', '3deg', '0deg'] } },
          { scale: { interpolated: [0.55, 1, expect.closeTo(1.09), expect.closeTo(0.9955), 1] } }
        ]
      }
    ]
  })
  expect(timingConfigs()).toEqual([expect.objectContaining({ duration: 700 })])
})

test('scales in place on the same timeline as the fade', async () => {
  const root = await render({ distance: 0, fromScale: 0.88, index: 2 })

  expect(view(root).props).toMatchObject({
    style: [
      undefined,
      { transform: [{ translateY: { interpolated: [0, 0] } }, { scale: { interpolated: [0.88, 1] } }] }
    ]
  })
  expect(timingConfigs()).toEqual([expect.objectContaining({ delay: 80 })])
})

test('renders the final state immediately when reduced motion is enabled', async () => {
  motion.reduced = Promise.resolve(true)

  await render({ fromScale: 0.88 })

  expect(motion.timing).not.toHaveBeenCalled()
  expect(motion.values[0]?.value).toBe(1)
})

test('starts later entrances at their final state once reduced motion is known', async () => {
  motion.reduced = Promise.resolve(true)

  const { LumenEntrance } = await import('./entrance-components.js')

  await render()

  const root = createRoot()

  roots.push(root)

  act(() => {
    root.render(
      <LumenEntrance>
        <Text>Second</Text>
      </LumenEntrance>
    )
  })

  expect(motion.values[1]?.value).toBe(1)
})

test('settles a running entrance when reduced motion turns on', async () => {
  await render()

  act(() => {
    for (const listener of motion.listeners) listener(true)
  })

  expect(motion.stop).toHaveBeenCalled()
  expect(motion.values[0]?.value).toBe(1)
})

test('a live change wins over an earlier pending answer without replaying the entrance', async () => {
  let answer: (value: boolean) => void = () => undefined

  motion.reduced = new Promise(resolve => {
    answer = resolve
  })
  await render()

  await act(async () => {
    for (const listener of motion.listeners) listener(true)
    answer(false)
    await Promise.resolve()
  })

  expect(motion.timing).not.toHaveBeenCalled()
  expect(motion.values[0]?.value).toBe(1)
})

test('checks a cached reduced setting again without hiding already visible content', async () => {
  motion.reduced = Promise.resolve(true)
  await render()
  motion.reduced = Promise.resolve(false)
  await render()

  expect(motion.values[1]?.value).toBe(1)
  expect(motion.timing).not.toHaveBeenCalled()

  await render()
  expect(motion.timing).toHaveBeenCalledTimes(1)
})

test('shows content when the platform preference cannot be read', async () => {
  motion.reduced = Promise.reject(new Error('Unavailable'))

  await render()

  expect(motion.timing).not.toHaveBeenCalled()
  expect(motion.values[0]?.value).toBe(1)
})

test('staggers entrances by index on top of the base delay', async () => {
  await render({ delay: 100, index: 0 })
  await render({ delay: 100, index: 1 })
  await render({ delay: 100, index: 3, stagger: 60 })
  await render({ distance: 24, duration: 200, index: 2 })

  expect(timingConfigs().map(config => config.delay)).toEqual([100, 140, 280, 80])
  expect(timingConfigs()[3]?.duration).toBe(200)
})

test('clamps invalid timing values', async () => {
  await render({ delay: -50, duration: Number.NaN, index: -2, stagger: Number.POSITIVE_INFINITY })

  expect(timingConfigs()[0]).toMatchObject({ delay: 0, duration: 300 })
})

test('static web content stays visible during hydration and later client mounts still animate', async () => {
  motion.os = 'web'
  motion.server = true
  const mounted = await render()
  expect(motion.values[0]?.value).toBe(1)
  expect(motion.timing).not.toHaveBeenCalled()

  motion.server = false
  const { LumenEntrance } = await import('./entrance-components.js')
  await act(async () => {
    mounted.render(
      <LumenEntrance>
        <Text>Content</Text>
      </LumenEntrance>
    )
    await Promise.resolve()
  })
  expect(motion.values).toHaveLength(1)
  expect(motion.values[0]?.value).toBe(1)
  expect(motion.timing).not.toHaveBeenCalled()

  await render()
  expect(motion.values[1]?.value).toBe(0)
  expect(motion.timing).toHaveBeenCalledTimes(1)
  expect(motion.timing).toHaveBeenCalledWith(motion.values[1], expect.objectContaining({ useNativeDriver: false }))
})
