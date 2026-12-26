import { act, createElement, type ReactElement, type ReactNode, type Ref, useImperativeHandle } from 'react'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { LumenDotVeil, type LumenDotVeilProps } from './dot-veil.js'
import { createLumenTheme } from './theme.js'
import { LumenThemeContext } from './theme-context.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

type Props = Record<string, unknown> & { children?: ReactNode; ref?: Ref<unknown> }

const native = vi.hoisted(() => ({
  focus: vi.fn(),
  loops: new Set<unknown>(),
  os: 'ios',
  reduced: false,
  timings: [] as { duration: number; finish: () => void; toValue: number }[]
}))

vi.mock('react-native', () => {
  const host =
    (name: string) =>
    ({ children, ref, ...props }: Props): ReactElement => {
      useImperativeHandle(ref, () => ({
        focus: native.focus,
        measureInWindow: (callback: (...frame: number[]) => void) => {
          callback(0, 0, 390, 200)
        }
      }))

      return createElement(name, props, children)
    }

  class Value {
    value: number

    constructor(value: number) {
      this.value = value
    }

    interpolate(): this {
      return this
    }

    setValue(value: number): void {
      this.value = value
    }

    stopAnimation(callback?: (value: number) => void): void {
      callback?.(this.value)
    }
  }

  const timing = (value: Value, config: { duration: number; toValue: number }) => {
    let isStopped = false

    return {
      start: (callback?: (result: { finished: boolean }) => void) => {
        native.timings.push({
          duration: config.duration,
          finish: () => {
            if (isStopped) return

            isStopped = true

            value.value = config.toValue

            callback?.({ finished: true })
          },
          toValue: config.toValue
        })
      },
      stop: () => {
        isStopped = true
      }
    }
  }

  return {
    Animated: {
      loop: () => {
        const run = {}

        return {
          start: () => {
            native.loops.add(run)
          },
          stop: () => {
            native.loops.delete(run)
          }
        }
      },
      multiply: (value: unknown) => value,
      timing,
      Value,
      View: host('AnimatedView')
    },
    AppState: {
      addEventListener: () => ({ remove: () => undefined }),
      currentState: 'active'
    },
    Dimensions: { get: () => ({ height: 844, width: 390 }) },
    PixelRatio: { get: () => 3 },
    Platform: {
      get OS() {
        return native.os
      }
    },
    Pressable: host('Pressable'),
    Text: host('Text'),
    View: host('View')
  }
})

vi.mock('react-native-svg', () => {
  const shape =
    (name: string) =>
    ({ children, ...props }: Props): ReactElement =>
      createElement(name, props, children)

  return { Path: shape('Path'), Svg: shape('Svg') }
})

// Like the real LumenButton, the mock renders its label inside a Text host, which React Native requires.
vi.mock('./foundation-primitives.js', () => ({
  LumenButton: ({ children, ref, ...props }: Props): ReactElement => {
    useImperativeHandle(ref, () => ({ focus: native.focus }))

    return createElement('LumenButton', props, createElement('Text', null, children))
  }
}))

vi.mock('./reduced-motion.js', () => ({ useLumenReducedMotion: () => native.reduced }))

const theme = createLumenTheme('light')
const roots: Root[] = []

const Secret = (): ReactElement => createElement('Text', null, 'The keeper wrote every letter herself.')

const veil = (props: Partial<LumenDotVeilProps> = {}): ReactElement => (
  <LumenThemeContext value={theme}>
    <LumenDotVeil label="the ending" {...props}>
      <Secret />
    </LumenDotVeil>
  </LumenThemeContext>
)

const render = (props: Partial<LumenDotVeilProps> = {}): { root: Root; update: (next: ReactElement) => void } => {
  const root = createRoot({ textComponentTypes: ['Text'] })

  const update = (next: ReactElement): void => {
    act(() => {
      root.render(next)
    })
  }

  roots.push(root)

  update(veil(props))

  return { root, update }
}

const property = (node: TestInstance | undefined, key: string): unknown => {
  const props: Record<string, unknown> = node?.props ?? {}

  return props[key]
}

const nodes = (root: Root, type: string): TestInstance[] => root.container.queryAll(node => node.type === type)

const flatten = (style: unknown): Record<string, unknown> => {
  const flat: Record<string, unknown> = {}

  if (Array.isArray(style)) for (const part of style) Object.assign(flat, flatten(part))
  else if (style && typeof style === 'object') Object.assign(flat, style)

  return flat
}

const styleOf = (node: TestInstance | undefined): Record<string, unknown> => flatten(property(node, 'style'))

const invoke = (node: TestInstance | undefined, name: string, ...values: unknown[]): void => {
  const callback = property(node, name)

  if (typeof callback !== 'function') throw new Error(`Missing ${name}`)

  act(() => {
    Reflect.apply(callback, undefined, values)
  })
}

const layoutEvent = (width: number, height: number, x = 0, y = 0): object => ({
  nativeEvent: { layout: { height, width, x, y } }
})

const text = (node: TestInstance | undefined): string =>
  node?.children.map(child => (typeof child === 'string' ? child : text(child))).join('') ?? ''

const frameOf = (root: Root): TestInstance | undefined => nodes(root, 'Pressable')[0]
const toggleOf = (root: Root): TestInstance | undefined => nodes(root, 'LumenButton')[0]
const secretOf = (root: Root): TestInstance | undefined =>
  nodes(root, 'Text').find(node => text(node).startsWith('The keeper'))

/** The wrapper of the covered content: the first view inside the frame that holds it. */
const contentOf = (root: Root): TestInstance | undefined =>
  frameOf(root)?.children.find((child): child is TestInstance => typeof child !== 'string')

/** Lays the veil out: the frame, the toggle under it and, when mounted, the content. */
const layOut = (root: Root, width = 300, height = 60): void => {
  invoke(frameOf(root), 'onLayout', layoutEvent(width, height))
  invoke(toggleOf(root), 'onLayout', layoutEvent(120, 32, 0, height + 8))

  const content = contentOf(root)

  if (typeof property(content, 'onLayout') === 'function') invoke(content, 'onLayout', layoutEvent(width, height))
}

const dotLayers = (root: Root): TestInstance[] => nodes(root, 'Svg')

const finishTimings = (): void => {
  act(() => {
    for (const { finish } of native.timings.splice(0)) finish()
  })
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['clearInterval', 'clearTimeout', 'Date', 'setInterval', 'setTimeout'] })
})

afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })

  const loops = native.loops.size

  roots.length = 0
  native.timings.length = 0
  native.os = 'ios'
  native.reduced = false

  vi.useRealTimers()
  vi.clearAllMocks()

  if (loops > 0) throw new Error(`Still running after unmount: ${loops} loops`)
})

describe('LumenDotVeil on iOS and Android', () => {
  it('hides closed content from sight, touch and screen readers before its first layout', () => {
    const { root } = render()
    const content = contentOf(root)

    expect(secretOf(root)).toBeDefined()
    expect(property(content, 'aria-hidden')).toBe(true)
    expect(property(content, 'accessibilityElementsHidden')).toBe(true)
    expect(property(content, 'importantForAccessibility')).toBe('no-hide-descendants')
    expect(styleOf(content).pointerEvents).toBe('none')
    expect(styleOf(nodes(root, 'AnimatedView')[0]).opacity).toBe(0)
  })

  it('unmounts closed content after measuring it and keeps its height', () => {
    const { root } = render()

    layOut(root, 300, 60)

    expect(secretOf(root)).toBeUndefined()

    const placeholder = contentOf(root)

    expect(styleOf(placeholder).height).toBe(60)
    expect(property(placeholder, 'importantForAccessibility')).toBe('no-hide-descendants')
    expect(dotLayers(root).length).toBeGreaterThan(0)
  })

  it('measures closed content again when its width changes', () => {
    const { root } = render()

    layOut(root, 300, 60)

    invoke(frameOf(root), 'onLayout', layoutEvent(200, 60))

    expect(secretOf(root)).toBeDefined()
    expect(property(contentOf(root), 'aria-hidden')).toBe(true)

    invoke(contentOf(root), 'onLayout', layoutEvent(200, 90))

    expect(secretOf(root)).toBeUndefined()
    expect(styleOf(contentOf(root)).height).toBe(90)
  })

  it('names the toggle and reports its state', () => {
    const { root } = render()
    const toggle = toggleOf(root)

    expect(text(toggle)).toBe('Show the ending')
    expect(property(toggle, 'aria-expanded')).toBe(false)
    expect(property(toggle, 'accessibilityState')).toEqual({ expanded: false })
    expect(property(toggle, 'aria-controls')).toBeUndefined()
  })

  it('takes translated toggle text', () => {
    const { root } = render({ labels: { hide: 'Ocultar {label}', show: 'Mostrar {label}' } })

    expect(text(toggleOf(root))).toBe('Mostrar the ending')
  })

  it('keeps the dot frame out of reach of keyboards and screen readers', () => {
    const { root } = render()
    const frame = frameOf(root)

    expect(property(frame, 'accessible')).toBe(false)
    expect(property(frame, 'focusable')).toBe(false)
    expect(property(frame, 'disabled')).toBeUndefined()
  })

  it('opens from the toggle, shows the content at once and clears the dots in 0.7 seconds', () => {
    const onOpenChange = vi.fn()
    const { root } = render({ onOpenChange })

    layOut(root)

    const toggle = toggleOf(root)

    invoke(toggle, 'onPress')

    expect(onOpenChange).toHaveBeenCalledWith(true)
    expect(toggleOf(root)).toBe(toggle)
    expect(text(toggleOf(root))).toBe('Hide the ending')
    expect(property(toggleOf(root), 'aria-expanded')).toBe(true)

    const content = contentOf(root)

    expect(secretOf(root)).toBeDefined()
    expect(property(content, 'aria-hidden')).toBe(false)
    expect(property(content, 'importantForAccessibility')).toBe('auto')
    expect(styleOf(content).pointerEvents).toBe('auto')
    expect(native.timings).toMatchObject([{ duration: 700, toValue: 1 }])

    // The opening starts toward the toggle, below the frame.
    const ring = nodes(root, 'AnimatedView').find(node => styleOf(node).transformOrigin !== undefined)

    expect(styleOf(ring).transformOrigin).toEqual([60, 60, 0])

    finishTimings()

    expect(dotLayers(root)).toHaveLength(0)
    expect(
      styleOf(contentOf(root)?.children.find((child): child is TestInstance => typeof child !== 'string')).opacity
    ).toBe(1)
  })

  it('opens from the point pressed on the dots', () => {
    const { root } = render()

    layOut(root)

    invoke(frameOf(root), 'onPress', { nativeEvent: { locationX: 40, locationY: 12 } })

    const ring = nodes(root, 'AnimatedView').find(node => styleOf(node).transformOrigin !== undefined)

    expect(styleOf(ring).transformOrigin).toEqual([40, 12, 0])
  })

  it('ignores presses on the frame while open', () => {
    const onOpenChange = vi.fn()
    const { root } = render({ defaultOpen: true, onOpenChange })

    invoke(frameOf(root), 'onPress', { nativeEvent: { locationX: 1, locationY: 1 } })

    expect(onOpenChange).not.toHaveBeenCalled()
    expect(dotLayers(root)).toHaveLength(0)
  })

  it('stays closed when a controlled veil refuses the request', () => {
    const onOpenChange = vi.fn()
    const { root } = render({ onOpenChange, open: false })

    layOut(root)

    invoke(toggleOf(root), 'onPress')

    expect(onOpenChange).toHaveBeenCalledWith(true)
    expect(secretOf(root)).toBeUndefined()
    expect(text(toggleOf(root))).toBe('Show the ending')
  })

  it('follows a controlled open state and gathers the dots after closing', () => {
    const { root, update } = render({ open: true })

    expect(secretOf(root)).toBeDefined()

    invoke(contentOf(root), 'onLayout', layoutEvent(300, 60))
    invoke(frameOf(root), 'onLayout', layoutEvent(300, 60))

    update(veil({ open: false }))

    expect(secretOf(root)).toBeUndefined()
    expect(styleOf(contentOf(root)).height).toBe(60)
    expect(native.timings).toMatchObject([{ duration: 400, toValue: 1 }])
    expect(dotLayers(root).length).toBeGreaterThan(0)
  })

  it('clears at once and holds still dots under reduced motion', () => {
    native.reduced = true

    const { root } = render()

    layOut(root)

    expect(dotLayers(root)).toHaveLength(1)
    expect(native.loops.size).toBe(0)

    invoke(toggleOf(root), 'onPress')

    expect(native.timings).toHaveLength(0)
    expect(dotLayers(root)).toHaveLength(0)
    expect(
      styleOf(contentOf(root)?.children.find((child): child is TestInstance => typeof child !== 'string')).opacity
    ).toBe(1)
  })
})

describe('LumenDotVeil on the web', () => {
  it('keeps closed content mounted, hidden and controlled by the toggle', () => {
    native.os = 'web'

    const { root } = render()

    layOut(root)

    const content = contentOf(root)
    const id = property(content, 'id')

    expect(secretOf(root)).toBeDefined()
    expect(property(content, 'aria-hidden')).toBe(true)
    expect(styleOf(content).pointerEvents).toBe('none')
    expect(typeof id).toBe('string')
    expect(property(toggleOf(root), 'aria-controls')).toBe(id)
  })

  it('keeps the same content element across opening and closing', () => {
    native.os = 'web'

    const { root } = render()

    layOut(root)

    const secret = secretOf(root)

    invoke(toggleOf(root), 'onPress')

    expect(secretOf(root)).toBe(secret)

    invoke(toggleOf(root), 'onPress')

    expect(secretOf(root)).toBe(secret)
  })
})
