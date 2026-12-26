import { act, createElement, type ReactElement, type ReactNode, type Ref, useImperativeHandle } from 'react'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, beforeEach, describe, expect, test as it, test, vi } from 'vitest'

import { LumenControlContentContext } from './control-content-context.js'
import { LumenDotField } from './dot-field-components.js'
import { useLumenDotLoop } from './dot-motion.js'
import { LumenDotShape } from './dot-shape-components.js'
import { LumenDotStatus } from './dot-status-components.js'
import { LumenDotSurface } from './dot-surface-components.js'
import { createLumenTheme } from './theme.js'
import { LumenThemeContext } from './theme-context.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

type Props = Record<string, unknown> & {
  children?: ReactNode
  ref?: Ref<{ measureInWindow: (callback: (...frame: number[]) => void) => void }>
}

const native = vi.hoisted(() => ({
  announce: vi.fn(),
  appState: { currentState: 'active', listeners: new Set<(state: string) => void>() },
  deferredReads: null as ((value: number) => void)[] | null,
  frame: [0, 0, 390, 320],
  isInFill: vi.fn<(point: { x: number; y: number }) => boolean | undefined>(),
  isProbeMissing: false,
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
        measureInWindow: callback => {
          callback(...native.frame)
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
      if (callback && native.deferredReads) native.deferredReads.push(callback)
      else callback?.(this.value)
    }
  }

  const first = (value: unknown): unknown => value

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
    AccessibilityInfo: {
      announceForAccessibility: native.announce,
      announceForAccessibilityWithOptions: native.announce
    },
    Animated: {
      add: first,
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
      multiply: first,
      parallel: (animations: ReturnType<typeof timing>[]) => ({
        start: (callback?: (result: { finished: boolean }) => void) => {
          let left = animations.length

          for (const animation of animations)
            animation.start(() => {
              left -= 1

              if (left === 0) callback?.({ finished: true })
            })
        },
        stop: () => {
          for (const animation of animations) animation.stop()
        }
      }),
      subtract: first,
      timing,
      Value,
      View: host('AnimatedView')
    },
    AppState: {
      addEventListener: (_name: string, listener: (state: string) => void) => {
        native.appState.listeners.add(listener)

        return {
          remove: () => {
            native.appState.listeners.delete(listener)
          }
        }
      },
      get currentState() {
        return native.appState.currentState
      }
    },
    Dimensions: { get: () => ({ height: 844, width: 390 }) },
    Easing: { bezier: () => first },
    PixelRatio: { get: () => 3 },
    Platform: {
      get OS() {
        return native.os
      }
    },
    Text: host('Text'),
    useWindowDimensions: () => ({ fontScale: 1, height: 844, width: 390 }),
    View: host('View')
  }
})

vi.mock('react-native-svg', () => {
  const shape =
    (name: string) =>
    ({
      children,
      ref,
      ...props
    }: Record<string, unknown> & { children?: ReactNode; ref?: Ref<object> }): ReactElement => {
      useImperativeHandle(ref, () => (native.isProbeMissing ? {} : { isPointInFill: native.isInFill }))

      return createElement(name, props, children)
    }

  return { Path: shape('Path'), Svg: shape('Svg'), Text: shape('SvgText'), TSpan: shape('TSpan') }
})

vi.mock('./reduced-motion.js', () => ({ useLumenReducedMotion: () => native.reduced }))

const theme = createLumenTheme('light')
const roots: Root[] = []

const wrap = (element: ReactElement): ReactElement => <LumenThemeContext value={theme}>{element}</LumenThemeContext>

const render = (element: ReactElement): { root: Root; update: (next: ReactElement) => void } => {
  const root = createRoot({ textComponentTypes: ['Text', 'TSpan'] })

  const update = (next: ReactElement): void => {
    act(() => {
      root.render(wrap(next))
    })
  }

  roots.push(root)

  update(element)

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
  else if (typeof style === 'object') Object.assign(flat, style)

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

const layoutEvent = (width: number, height: number): object => ({
  nativeEvent: { layout: { height, width, x: 0, y: 0 } }
})

const touchEvent = (pageX: number, pageY: number): object => ({ nativeEvent: { pageX, pageY, touches: [{}] } })

/** Advances frame by frame, so React renders between them as it does in an app. */
const wait = (milliseconds: number): void => {
  for (let passed = 0; passed < milliseconds; passed += 16)
    act(() => {
      vi.advanceTimersByTime(16)
    })
}

const finishTimings = (): void => {
  act(() => {
    for (const { finish } of native.timings.splice(0)) finish()
  })
}

const text = (node: TestInstance): string =>
  node.children.map(child => (typeof child === 'string' ? child : text(child))).join('')

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ['clearInterval', 'clearTimeout', 'Date', 'performance', 'setInterval', 'setTimeout']
  })

  vi.stubGlobal('requestAnimationFrame', (callback: (time: number) => void) =>
    setTimeout(() => {
      callback(performance.now())
    }, 16)
  )

  vi.stubGlobal('cancelAnimationFrame', (frame: ReturnType<typeof setTimeout>) => {
    clearTimeout(frame)
  })

  native.isInFill.mockImplementation(({ x, y }) => Math.hypot(x - 40, y - 30) < 20)
})

afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })

  const leftovers = { listeners: native.appState.listeners.size, loops: native.loops.size }

  roots.length = 0
  native.timings.length = 0
  native.deferredReads = null
  native.appState.currentState = 'active'
  native.frame = [0, 0, 390, 320]
  native.isProbeMissing = false
  native.os = 'ios'
  native.reduced = false

  vi.unstubAllGlobals()
  vi.useRealTimers()
  vi.clearAllMocks()

  // Every loop and listener goes away with its component.
  if (leftovers.loops > 0 || leftovers.listeners > 0) {
    throw new Error(`Still running after unmount: ${JSON.stringify(leftovers)}`)
  }
})

const Loop = ({ running }: { running: boolean }): null => {
  useLumenDotLoop(running, 4)
  return null
}

test('waits for native progress before resuming and ignores a stale read after pausing', () => {
  const reads: ((value: number) => void)[] = []
  native.deferredReads = reads
  const { update } = render(<Loop running />)
  update(<Loop running={false} />)
  update(<Loop running />)

  expect(reads).toHaveLength(2)
  expect(native.loops.size).toBe(0)
  reads[0]?.(0)
  expect(native.loops.size).toBe(0)
  reads[1]?.(0.75)
  expect(native.timings).toMatchObject([{ duration: 1000, toValue: 1 }])
  finishTimings()
  expect(native.loops.size).toBe(1)
})

describe('LumenDotStatus', () => {
  it('is decorative without a label and one image with it', () => {
    const plain = render(<LumenDotStatus />)

    expect(nodes(plain.root, 'View')[0]?.props).toMatchObject({
      accessibilityElementsHidden: true,
      accessible: false,
      importantForAccessibility: 'no-hide-descendants'
    })

    const named = render(<LumenDotStatus label="Saving" />)

    expect(nodes(named.root, 'View')[0]?.props).toMatchObject({
      accessibilityElementsHidden: false,
      accessibilityLabel: 'Saving',
      accessibilityRole: 'image',
      accessible: true
    })
  })

  it('announces a changed label politely, not the first one', () => {
    const { update } = render(<LumenDotStatus label="Saving" />)

    expect(native.announce).not.toHaveBeenCalled()

    update(<LumenDotStatus label="Saved" status="success" />)

    expect(native.announce).toHaveBeenCalledExactlyOnceWith('Saved', { queue: true })
  })

  it('takes the content color of its control when it inherits', () => {
    const { root } = render(
      <LumenControlContentContext value="#123456">
        <LumenDotStatus size="sm" tone="inherit" />
      </LumenControlContentContext>
    )

    expect(nodes(root, 'AnimatedView')).toHaveLength(25)
    expect(styleOf(nodes(root, 'AnimatedView')[0])).toMatchObject({ backgroundColor: '#123456' })
  })

  it('loops while pending and rests once the result has settled', () => {
    const { root, update } = render(<LumenDotStatus />)

    expect(native.loops.size).toBe(1)

    update(<LumenDotStatus status="success" />)

    expect(native.loops.size).toBe(1)
    expect(styleOf(nodes(root, 'AnimatedView')[0])).toMatchObject({ backgroundColor: theme.colors.success })

    finishTimings()

    expect(native.loops.size).toBe(0)
  })

  it('shows one still frame under reduced motion', () => {
    native.reduced = true

    const { root, update } = render(<LumenDotStatus />)
    const scales = (): unknown[] =>
      nodes(root, 'View')
        .slice(1)
        .map(node => JSON.stringify(styleOf(node).transform))

    expect(nodes(root, 'AnimatedView')).toHaveLength(0)
    expect(new Set(scales()).size).toBeGreaterThan(3)

    update(<LumenDotStatus status="error" />)

    expect(new Set(scales()).size).toBe(2)
    expect(native.loops.size + native.timings.length).toBe(0)
  })

  it('stops in the background and off screen, and starts again', () => {
    render(<LumenDotStatus />)

    act(() => {
      native.appState.currentState = 'background'

      for (const listener of native.appState.listeners) listener('background')
    })

    expect(native.loops.size).toBe(0)

    act(() => {
      native.appState.currentState = 'active'

      for (const listener of native.appState.listeners) listener('active')
    })

    expect(native.loops.size).toBe(1)

    native.frame = [0, 2000, 48, 48]

    wait(700)

    expect(native.loops.size).toBe(0)

    native.frame = [0, 100, 48, 48]

    wait(700)

    expect(native.loops.size).toBe(1)
  })
})

describe('LumenDotField', () => {
  const layers = (root: Root): TestInstance[] => nodes(root, 'Svg')

  it('crossfades eight hidden drawings behind the content', () => {
    const { root } = render(
      <LumenDotField>
        <LumenDotStatus label="Content" />
      </LumenDotField>
    )

    expect(layers(root)).toHaveLength(0)

    invoke(nodes(root, 'View')[0], 'onLayout', layoutEvent(390, 320))

    expect(layers(root)).toHaveLength(8)
    expect(property(nodes(root, 'View')[1], 'accessibilityElementsHidden')).toBe(true)
    expect(styleOf(nodes(root, 'View')[1])).toMatchObject({ pointerEvents: 'none' })
    // Two pixels a point on a three-pixel screen.
    expect(property(layers(root)[0], 'width')).toBe(260)
  })

  it('shows one drawing, no loop and no ripple under reduced motion', () => {
    native.reduced = true

    const { root } = render(<LumenDotField />)
    const view = nodes(root, 'View')[0]

    invoke(view, 'onLayout', layoutEvent(390, 320))
    invoke(nodes(root, 'View')[0], 'onTouchStart', touchEvent(100, 100))
    invoke(nodes(root, 'View')[0], 'onTouchEnd', touchEvent(100, 100))

    expect(layers(root)).toHaveLength(1)
    expect(native.loops.size + native.timings.length).toBe(0)
  })

  it('sends a ripple from a tap without becoming the responder, and removes it', () => {
    const onTouchEnd = vi.fn()
    const { root } = render(<LumenDotField onTouchEnd={onTouchEnd} />)
    const view = (): TestInstance | undefined => nodes(root, 'View')[0]

    invoke(view(), 'onLayout', layoutEvent(390, 320))
    invoke(view(), 'onTouchStart', touchEvent(100, 100))
    invoke(view(), 'onTouchEnd', touchEvent(102, 100))

    expect(onTouchEnd).toHaveBeenCalledOnce()
    expect(layers(root).length).toBeGreaterThan(12)

    for (const name of Object.keys(view()?.props ?? {})) expect(name).not.toMatch(/Responder|onPress|onClick/u)

    finishTimings()

    expect(layers(root)).toHaveLength(8)
  })

  it('ignores scrolling and stays still when it is not interactive', () => {
    const { root, update } = render(<LumenDotField />)
    const view = (): TestInstance | undefined => nodes(root, 'View')[0]

    invoke(view(), 'onLayout', layoutEvent(390, 320))
    invoke(view(), 'onTouchStart', touchEvent(100, 100))
    invoke(view(), 'onTouchEnd', touchEvent(100, 180))

    expect(layers(root)).toHaveLength(8)

    update(<LumenDotField interactive={false} />)
    invoke(view(), 'onTouchStart', touchEvent(100, 100))
    invoke(view(), 'onTouchEnd', touchEvent(100, 100))

    expect(layers(root)).toHaveLength(8)
  })
})

describe('LumenDotSurface', () => {
  const content = (root: Root): TestInstance | undefined => nodes(root, 'View')[1]
  const stage = (root: Root): TestInstance | undefined => nodes(root, 'View')[2]

  const surface = (status: 'error' | 'pending' | 'ready', label?: string): ReactElement => (
    <LumenDotSurface status={status} {...(label !== undefined && { label })}>
      {createElement('Card')}
    </LumenDotSurface>
  )

  const hidden = {
    accessibilityElementsHidden: true,
    'aria-hidden': true,
    importantForAccessibility: 'no-hide-descendants'
  }

  it('keeps pending content mounted but out of reach, and names the surface instead', () => {
    const { root } = render(surface('pending', 'Adding card'))

    invoke(nodes(root, 'View')[0], 'onLayout', layoutEvent(320, 200))

    expect(nodes(root, 'Card')).toHaveLength(1)
    expect(content(root)?.props).toMatchObject(hidden)
    expect(styleOf(content(root))).toMatchObject({ pointerEvents: 'none' })
    expect(stage(root)?.props).toMatchObject({
      accessibilityLabel: 'Adding card',
      accessibilityState: { busy: true },
      accessible: true
    })
    expect(nodes(root, 'Svg').length).toBeLessThanOrEqual(27)
    expect(native.loops.size).toBe(1)
  })

  it('shows ready content before the last dots settle, then removes the dots', () => {
    const { root, update } = render(surface('pending', 'Adding card'))

    invoke(nodes(root, 'View')[0], 'onLayout', layoutEvent(320, 200))
    update(surface('ready', 'Card added'))

    expect(content(root)?.props).toMatchObject(hidden)

    wait(800)

    expect(content(root)?.props).toMatchObject({
      accessibilityElementsHidden: false,
      importantForAccessibility: 'auto'
    })
    expect(styleOf(content(root))).toMatchObject({ pointerEvents: 'auto' })
    expect(property(stage(root), 'accessible')).toBe(false)
    expect(nodes(root, 'Svg').length).toBeGreaterThan(0)
    expect(native.announce).toHaveBeenCalledExactlyOnceWith('Card added', { queue: true })

    finishTimings()

    expect(nodes(root, 'Svg')).toHaveLength(0)
    expect(native.loops.size).toBe(0)
  })

  it('keeps failed content hidden behind the settled danger dots', () => {
    const { root, update } = render(surface('pending'))

    invoke(nodes(root, 'View')[0], 'onLayout', layoutEvent(320, 200))
    update(surface('error', 'Card declined'))
    finishTimings()

    expect(content(root)?.props).toMatchObject(hidden)
    expect(property(stage(root), 'accessibilityLabel')).toBe('Card declined')
    expect(new Set(nodes(root, 'Path').map(node => property(node, 'fill')))).toEqual(new Set([theme.colors.danger]))
    expect(native.loops.size).toBe(0)
  })

  it('hides content again as soon as it is pending again', () => {
    const { root, update } = render(surface('ready'))

    invoke(nodes(root, 'View')[0], 'onLayout', layoutEvent(320, 200))

    expect(property(content(root), 'accessibilityElementsHidden')).toBe(false)
    expect(nodes(root, 'Svg')).toHaveLength(0)

    update(surface('pending'))

    expect(content(root)?.props).toMatchObject(hidden)
    expect(nodes(root, 'Svg').length).toBeGreaterThan(0)
  })

  it('reaches every status at once under reduced motion', () => {
    native.reduced = true

    const { root, update } = render(surface('pending'))

    invoke(nodes(root, 'View')[0], 'onLayout', layoutEvent(320, 200))

    expect(nodes(root, 'Svg')).toHaveLength(1)
    expect(content(root)?.props).toMatchObject(hidden)

    update(surface('ready'))

    expect(nodes(root, 'Svg')).toHaveLength(0)
    expect(property(content(root), 'accessibilityElementsHidden')).toBe(false)
    expect(native.loops.size + native.timings.length).toBe(0)
  })
})

describe('LumenDotShape', () => {
  const layOut = (root: Root, width = 80): void => {
    invoke(nodes(root, 'Text')[0], 'onLayout', layoutEvent(width, 60))
  }

  const strokes = (root: Root): TestInstance[] =>
    nodes(root, 'Path').filter(node => property(node, 'stroke') !== undefined)

  const drawn = (root: Root): TestInstance | undefined => strokes(root)[0]
  const opacities = (root: Root): unknown[] => strokes(root).map(node => property(node, 'strokeOpacity'))

  it('shows the real text until its outline answers, then only for assistive technology', () => {
    const { root } = render(<LumenDotShape text="42" />)

    layOut(root)

    expect(styleOf(nodes(root, 'Text')[0])).toMatchObject({ color: theme.colors.brand })
    expect(nodes(root, 'TSpan')).toHaveLength(1)

    wait(400)

    expect(text(nodes(root, 'Text')[0] ?? root.container)).toBe('42')
    expect(styleOf(nodes(root, 'Text')[0])).toMatchObject({ color: 'transparent' })
    expect(property(nodes(root, 'Text')[0], 'accessibilityElementsHidden')).toBeUndefined()
    expect(nodes(root, 'TSpan')).toHaveLength(0)
    expect(property(drawn(root), 'stroke')).toBe(theme.colors.brand)
  })

  it('keeps the plain text when the drawing library has no hit test', () => {
    native.isProbeMissing = true

    const { root } = render(<LumenDotShape text="42" />)

    layOut(root)
    wait(100)

    expect(styleOf(nodes(root, 'Text')[0])).toMatchObject({ color: theme.colors.brand })
    expect(nodes(root, 'Svg')).toHaveLength(0)
  })

  it.each([
    ['never finds the outline', () => false],
    ['returns nothing', () => undefined]
  ])('keeps the plain text when the hit test %s', (_name, answer) => {
    native.isInFill.mockImplementation(answer)

    const { root } = render(<LumenDotShape text="42" />)

    layOut(root)
    wait(6000)

    expect(styleOf(nodes(root, 'Text')[0])).toMatchObject({ color: theme.colors.brand })
    expect(nodes(root, 'Svg')).toHaveLength(0)

    const calls = native.isInFill.mock.calls.length

    wait(2000)

    expect(native.isInFill).toHaveBeenCalledTimes(calls)
  })

  it('keeps the plain text when the native module fails', () => {
    native.isInFill.mockImplementation(() => {
      throw new Error('RNSVGRenderableModule is missing')
    })

    const { root } = render(<LumenDotShape text="42" />)

    layOut(root)
    wait(100)

    expect(styleOf(nodes(root, 'Text')[0])).toMatchObject({ color: theme.colors.brand })
  })

  it('flies the same dots to a new value and then rests', () => {
    const { root, update } = render(<LumenDotShape count={60} text="42" />)

    layOut(root)
    wait(3000)

    const first = property(drawn(root), 'd')

    wait(1000)

    expect(property(drawn(root), 'd')).toBe(first)

    native.isInFill.mockImplementation(({ x }) => x > 50)
    update(<LumenDotShape count={60} text="43" />)

    // The old dots stay until the new outline is read.
    expect(property(drawn(root), 'd')).toBe(first)

    wait(600)

    const flying = property(drawn(root), 'd')

    wait(3000)

    const last = property(drawn(root), 'd')

    expect(new Set([first, flying, last]).size).toBe(3)
    expect(String(last).split('M')).toHaveLength(61)
  })

  it('fades in the dots of the first shape only', () => {
    const { root, update } = render(<LumenDotShape count={60} text="42" />)

    layOut(root)
    wait(400)

    expect(opacities(root).some(opacity => Number(opacity) < 1)).toBe(true)

    wait(3000)

    expect(opacities(root)).toEqual([1])

    native.isInFill.mockImplementation(({ x }) => x > 50)
    update(<LumenDotShape count={60} text="43" />)

    for (let step = 0; step < 6; step += 1) {
      wait(100)

      expect(opacities(root)).toEqual([1])
    }
  })

  it('never lowers an opacity when it is laid out again in flight', () => {
    const { root } = render(<LumenDotShape count={60} text="42" />)

    // How many of the 60 dots are drawn, and the sum of their opacities.
    const readInk = (): { shown: number; total: number } => {
      let shown = 0
      let total = 0

      for (const node of strokes(root)) {
        const dots = String(property(node, 'd')).split('M').length - 1

        shown += dots
        total += dots * Number(property(node, 'strokeOpacity'))
      }

      return { shown, total }
    }

    layOut(root)
    wait(500)

    let last = readInk()

    expect(last.shown).toBeGreaterThan(0)
    expect(last.total).toBeLessThan(60)

    layOut(root, 100)

    for (let step = 0; step < 40; step += 1) {
      const ink = readInk()

      expect(ink.shown).toBeGreaterThanOrEqual(last.shown)
      expect(ink.total).toBeGreaterThanOrEqual(last.total)

      last = ink

      wait(48)
    }

    expect(readInk()).toEqual({ shown: 60, total: 60 })
  })

  it('keeps flying when it is laid out again before the dots land, and places them at once afterwards', () => {
    const { root } = render(<LumenDotShape count={60} text="42" />)
    const read = (): string =>
      strokes(root)
        .map(node => String(property(node, 'd')))
        .join(' ')

    layOut(root)
    // A second layout before the first frame, as when a font arrives.
    layOut(root, 90)
    wait(400)

    const beforeLayout = read()

    layOut(root, 100)
    wait(64)

    const afterLayout = read()

    wait(200)

    const later = read()

    wait(3000)

    const landed = read()

    // Every reading differs, so neither layout put the dots at home.
    expect(new Set([beforeLayout, afterLayout, later, landed]).size).toBe(4)

    wait(200)

    expect(read()).toBe(landed)

    layOut(root, 130)
    wait(64)

    const resized = read()

    wait(400)

    expect(read()).toBe(resized)
  })

  it('gives a landed shape with an exact count the dot size of its new size', () => {
    native.isInFill.mockReturnValue(true)

    const readDiameter = (root: Root): unknown => property(drawn(root), 'strokeWidth')
    const { root } = render(<LumenDotShape count={60} text="42" />)

    layOut(root)
    wait(3000)

    const small = readDiameter(root)

    layOut(root, 240)
    wait(64)

    const { root: fresh } = render(<LumenDotShape count={60} text="42" />)

    layOut(fresh, 240)
    wait(3000)

    expect(readDiameter(fresh)).toBeGreaterThan(Number(small))
    expect(readDiameter(root)).toBe(readDiameter(fresh))
  })

  it('lands at once under reduced motion', () => {
    native.reduced = true

    const { root } = render(<LumenDotShape text="42" />)

    layOut(root)
    wait(100)

    const first = property(drawn(root), 'd')

    expect(opacities(root)).toEqual([1])

    wait(1000)

    expect(first).toBeDefined()
    expect(property(drawn(root), 'd')).toBe(first)
  })

  it('is decorative as a path without a label', () => {
    const { root, update } = render(<LumenDotShape path="M0 0h24v24h-24Z" />)

    expect(nodes(root, 'View')[0]?.props).toMatchObject({ accessibilityElementsHidden: true, accessible: false })

    update(<LumenDotShape label="Square" path="M0 0h24v24h-24Z" />)

    expect(nodes(root, 'View')[0]?.props).toMatchObject({
      accessibilityLabel: 'Square',
      accessibilityRole: 'image',
      accessible: true
    })
  })
})
