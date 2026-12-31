import { act, createElement, type ReactElement, type ReactNode, StrictMode } from 'react'
import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import { LumenExpandableContent } from './expandable-content.js'
import { createLumenTheme } from './theme.js'
import { LumenThemeContext } from './theme-context.js'

interface TimingConfig {
  duration: number
  toValue: number
  useNativeDriver: boolean
}

type EndCallback = (result: { finished: boolean }) => void

interface RunningTiming {
  config: TimingConfig
  end: EndCallback | undefined
  value: { value: number }
}

const native = vi.hoisted(() => {
  const running: RunningTiming[] = []
  const started: TimingConfig[] = []

  return { reduced: false, running, started }
})

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
vi.mock('./reduced-motion.js', () => ({ useLumenReducedMotion: () => native.reduced }))
vi.mock('react-native', () => {
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)

  class Value {
    value: number

    constructor(initial: number) {
      this.value = initial
    }

    interpolate({ outputRange }: { outputRange: [number, number] }): { readonly value: number } {
      const currentHeight = (): number => this.value * outputRange[1]

      return {
        get value() {
          return currentHeight()
        }
      }
    }
  }

  return {
    Animated: {
      timing: (value: Value, config: TimingConfig) => {
        const entry: RunningTiming = { config, end: undefined, value }

        return {
          start: (end?: EndCallback) => {
            entry.end = end
            native.started.push(config)
            native.running.push(entry)
          },
          stop: () => {
            const index = native.running.indexOf(entry)

            if (index === -1) return

            native.running.splice(index, 1)
            entry.end?.({ finished: false })
          }
        }
      },
      Value,
      View: host('AnimatedView')
    },
    Easing: { bezier: () => (progress: number) => progress },
    Platform: { OS: 'ios' },
    View: host('View')
  }
})

const theme = createLumenTheme('light')
const duration = theme.durations.standard
const roots: Root[] = []

afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })
  roots.length = 0
  native.reduced = false
  native.running.length = 0
  native.started.length = 0
})

const prop = (instance: TestInstance | undefined, key: string): unknown => {
  const props: Record<string, unknown> | undefined = instance?.props

  return props?.[key]
}

const find = (root: Root, type: string): TestInstance | undefined =>
  root.container.queryAll(instance => instance.type === type)[0]

const frame = (root: Root): TestInstance | undefined => find(root, 'AnimatedView')

const body = (root: Root): TestInstance | undefined =>
  root.container.queryAll(instance => instance.type === 'View' && typeof prop(instance, 'onLayout') === 'function')[0]

/** The label of the rendered body, `undefined` when unmounted. */
const label = (root: Root): unknown => prop(find(root, 'Body'), 'label')

const style = (instance: TestInstance | undefined): Record<string, unknown> => {
  const value = prop(instance, 'style')

  return typeof value === 'object' && value !== null ? { ...value } : {}
}

const current = (entry: unknown): unknown =>
  typeof entry === 'object' && entry !== null && 'value' in entry ? entry.value : entry

const frameMotion = (root: Root): { height: unknown; opacity: unknown } => {
  const { height, opacity } = style(frame(root))

  return { height: current(height), opacity: current(opacity) }
}

const layout = (root: Root, height: number): void => {
  const handler = prop(body(root), 'onLayout')

  if (typeof handler !== 'function') throw new Error('Missing measured body')

  act(() => {
    Reflect.apply(handler, undefined, [{ nativeEvent: { layout: { height, width: 320, x: 0, y: 0 } } }])
  })
}

const finish = (): void => {
  act(() => {
    for (const entry of native.running.splice(0)) {
      entry.value.value = entry.config.toValue
      entry.end?.({ finished: true })
    }
  })
}

const renderer = (name: string) => vi.fn((): ReactNode => createElement('Body', { label: name }))

const openBody = renderer('open')

const render = (root: Root, expanded: boolean, children: () => ReactNode = openBody, standard = duration): void => {
  act(() => {
    root.render(
      <StrictMode>
        <LumenThemeContext value={{ ...theme, durations: { ...theme.durations, standard } }}>
          <LumenExpandableContent expanded={expanded} contentContainerStyle={{ paddingBottom: 16 }}>
            {children}
          </LumenExpandableContent>
        </LumenThemeContext>
      </StrictMode>
    )
  })
}

const mount = (expanded: boolean, children?: () => ReactNode): Root => {
  const root = createRoot()

  roots.push(root)
  render(root, expanded, children)

  return root
}

describe('expandable content', () => {
  it('mounts lazily and starts fully open when initially expanded', () => {
    const closedBody = renderer('closed')
    const closed = mount(false, closedBody)

    expect(label(closed)).toBeUndefined()
    expect(closedBody).not.toHaveBeenCalled()

    const open = mount(true)

    expect(label(open)).toBe('open')
    expect(prop(frame(open), 'style')).toBeUndefined()
    expect(style(body(open))).toMatchObject({ paddingBottom: 16 })
    expect(prop(body(open), 'aria-hidden')).toBe(false)
    expect(native.started).toEqual([])
  })

  it('grows to the measured height with a fade without re-rendering the body', () => {
    const root = mount(false)

    render(root, true)

    const calls = openBody.mock.calls.length

    // The body mounts clipped at zero height and waits for its measurement.
    expect(frameMotion(root)).toEqual({ height: 0, opacity: 0 })
    expect(style(frame(root))).toMatchObject({ overflow: 'hidden' })
    // Without free vertical space, Yoga measures only the padding in a zero-height frame.
    expect(prop(body(root), 'style')).toEqual([
      { paddingBottom: 16 },
      { position: 'absolute', top: 0, left: 0, right: 0 }
    ])
    expect(native.started).toEqual([])

    layout(root, 120)

    expect(native.started).toEqual([expect.objectContaining({ duration, toValue: 1, useNativeDriver: false })])

    finish()
    // Resizing while open flows naturally without another animation.
    expect(prop(body(root), 'style')).toEqual({ paddingBottom: 16 })
    layout(root, 200)

    expect(prop(frame(root), 'style')).toBeUndefined()
    expect(native.started).toHaveLength(1)
    expect(openBody).toHaveBeenCalledTimes(calls)

    // A new renderer while open renders fresh content.
    render(root, true, renderer('next'))

    expect(label(root)).toBe('next')
  })

  it('shrinks the last open body from its latest height without calling the closed renderer', () => {
    const closedBody = renderer('closed')
    const root = mount(true)

    layout(root, 90)
    layout(root, 140)
    render(root, false, closedBody)

    expect(label(root)).toBe('open')
    expect(frameMotion(root)).toEqual({ height: 140, opacity: 1 })
    expect(native.started.map(config => config.toValue)).toEqual([0])
    expect(style(frame(root))).toMatchObject({ pointerEvents: 'none' })
    expect(prop(body(root), 'aria-hidden')).toBe(true)
    expect(prop(body(root), 'accessibilityElementsHidden')).toBe(true)
    expect(prop(body(root), 'importantForAccessibility')).toBe('no-hide-descendants')

    finish()

    expect(frame(root)).toBeUndefined()
    expect(closedBody).not.toHaveBeenCalled()
  })

  it('reverses mid-animation from where it is', () => {
    const root = mount(true)

    layout(root, 100)
    render(root, false)

    const [timing] = native.running

    if (!timing) throw new Error('Missing closing animation')

    // Halfway through closing, the user opens it again.
    timing.value.value = 0.5
    render(root, true)

    expect(native.running.map(entry => entry.config.toValue)).toEqual([1])
    expect(frameMotion(root).height).toBe(50)
    expect(style(frame(root))).toMatchObject({ pointerEvents: 'auto' })

    render(root, false)
    render(root, true)
    finish()

    expect(label(root)).toBe('open')
    expect(prop(frame(root), 'style')).toBeUndefined()
    expect(native.running).toEqual([])
  })

  it('follows a growing nested panel without restarting the outer transition', () => {
    const root = mount(false)

    render(root, true)
    layout(root, 120)

    const [timing] = native.running

    if (!timing) throw new Error('Missing opening animation')

    timing.value.value = 0.5
    expect(frameMotion(root)).toEqual({ height: 60, opacity: 0.5 })
    layout(root, 144)
    layout(root, 180)
    expect(frameMotion(root)).toEqual({ height: 90, opacity: 0.5 })
    expect(native.started).toHaveLength(1)
    finish()
    expect(prop(frame(root), 'style')).toBeUndefined()
  })

  it('drops an unmeasured opening and ignores stale completion after reversal', () => {
    const root = mount(false)

    render(root, true)
    render(root, false)
    expect(frame(root)).toBeUndefined()
    expect(native.started).toEqual([])

    render(root, true)
    layout(root, 100)

    const opening = native.running[0]

    render(root, false)
    act(() => {
      opening?.end?.({ finished: true })
    })
    expect(prop(body(root), 'aria-hidden')).toBe(true)
    finish()
    expect(frame(root)).toBeUndefined()
  })

  it('skips measurement and motion when the theme gives transitions zero duration', () => {
    const root = mount(false)

    render(root, true, openBody, 0)
    expect(label(root)).toBe('open')
    expect(prop(frame(root), 'style')).toBeUndefined()

    render(root, false, openBody, 0)
    expect(frame(root)).toBeUndefined()
    expect(native.started).toEqual([])
  })

  it('opens and closes at once under reduced motion', () => {
    const closedBody = renderer('closed')

    native.reduced = true

    const root = mount(false, closedBody)

    render(root, true)

    expect(label(root)).toBe('open')
    expect(prop(frame(root), 'style')).toBeUndefined()

    render(root, false, closedBody)

    expect(label(root)).toBeUndefined()
    expect(closedBody).not.toHaveBeenCalled()
    expect(native.started).toEqual([])
  })

  it('settles a running animation when reduced motion turns on', () => {
    const root = mount(true)

    layout(root, 80)
    render(root, false)

    expect(native.running).toHaveLength(1)

    native.reduced = true
    render(root, false)

    expect(label(root)).toBeUndefined()
    expect(native.running).toEqual([])
  })

  it('forgets the measurement when hidden before any animation, so opening waits for a fresh one', () => {
    native.reduced = true

    const root = mount(true)

    layout(root, 80)
    render(root, false)

    native.reduced = false
    render(root, true)

    expect(native.started).toEqual([])

    layout(root, 60)

    expect(native.started.map(config => config.toValue)).toEqual([1])
  })
})
