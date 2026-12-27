// cspell:words Doppelt
import { act, createElement, type ReactElement, type ReactNode, type Ref, StrictMode, useImperativeHandle } from 'react'
import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { LumenConfetti } from './confetti.js'
import { LumenToggleButton, LumenToggleGroup } from './everyday-controls.js'
import { LumenButton, LumenDivider } from './foundation-primitives.js'
import { LumenAlertDialog } from './overlay-components.js'
import { LumenIconButton } from './primitives.js'
import { mixLumenColors } from './recipes.js'
import { LumenItalicIconGraphic } from './static-icons/italic.generated.js'
import { createLumenTheme } from './theme.js'
import { LumenLanguageToggle, LumenThemeToggle, LumenToolbar } from './utility-action-components.js'
import { LumenAnimatedNumber, LumenChangeSummary } from './utility-display-components.js'
import {
  LumenListBox,
  type LumenListBoxProps,
  LumenSecretValue,
  type LumenSecretValueProps
} from './utility-form-components.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

interface NativeHandle {
  focus: () => void
}

interface NativeProps {
  [key: string]: unknown
  children?: ReactNode | ((state: { pressed: boolean }) => ReactNode)
  ref?: Ref<NativeHandle>
}

interface MotionState {
  value: boolean | undefined
}

const native = vi.hoisted(() => {
  const motion: MotionState = { value: undefined }
  // Every string a Text renders, including frames that the next commit replaces.
  const texts: string[] = []

  return {
    announce: vi.fn<(message: string, options: { queue: boolean }) => void>(),
    announceAndroid: vi.fn<(message: string) => void>(),
    appState: new Set<(state: string) => void>(),
    appStateCurrent: { value: 'active' },
    focus: vi.fn<(label: unknown) => void>(),
    motion,
    platform: { OS: 'ios' },
    reduced: { value: true },
    rtl: { value: false },
    sendEvent: vi.fn<(target: unknown, event: string) => void>(),
    texts,
    timing: vi.fn<(config: unknown) => void>()
  }
})

vi.mock('react-native', () => {
  const host =
    (name: string) =>
    ({ children, ref, ...props }: NativeProps): ReactElement => {
      useImperativeHandle(ref, () => ({
        focus: () => {
          native.focus(props.accessibilityLabel)
        }
      }))

      if (name === 'Text' && typeof children === 'string') native.texts.push(children)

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
      addEventListener: () => ({ remove: () => undefined }),
      announceForAccessibility: native.announceAndroid,
      announceForAccessibilityWithOptions: native.announce,
      isReduceMotionEnabled: () => Promise.resolve(false),
      sendAccessibilityEvent: native.sendEvent
    },
    ActivityIndicator: host('ActivityIndicator'),
    Animated: {
      parallel: (animations: readonly { start: () => void }[]) => ({
        start: (callback?: (result: { finished: boolean }) => void) => {
          for (const animation of animations) animation.start()

          callback?.({ finished: true })
        },
        stop: () => undefined
      }),
      timing: (value: Value, config: { toValue: number }) => {
        native.timing(config)

        return run(value, config.toValue)
      },
      Value,
      View: host('AnimatedView')
    },
    AppState: {
      addEventListener: (_event: string, listener: (state: string) => void) => {
        native.appState.add(listener)

        return {
          remove: () => {
            native.appState.delete(listener)
          }
        }
      },
      get currentState() {
        return native.appStateCurrent.value
      }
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
    Modal: host('Modal'),
    Pressable: host('Pressable'),
    ScrollView: host('ScrollView'),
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

vi.mock('./reduced-motion.js', () => ({
  useLumenMotionPreference: () => native.motion.value,
  useLumenReducedMotion: () => native.reduced.value
}))

const theme = createLumenTheme('light')
const roots: Root[] = []
const frames = new Map<number, (time: number) => void>()
let nextFrame = 0

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (callback: (time: number) => void): number => {
    nextFrame += 1

    frames.set(nextFrame, callback)

    return nextFrame
  })

  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    frames.delete(id)
  })
})

afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })

  roots.length = 0
  frames.clear()
  native.appState.clear()
  native.appStateCurrent.value = 'active'
  native.motion.value = undefined
  native.platform.OS = 'ios'
  native.reduced.value = true
  native.rtl.value = false
  native.texts.length = 0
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

const frame = (time: number): void => {
  const pending = [...frames.values()]

  frames.clear()

  act(() => {
    for (const callback of pending) callback(time)
  })
}

const unmount = (root: Root): void => {
  roots.splice(roots.indexOf(root), 1)

  act(() => {
    root.unmount()
  })
}

const advance = (milliseconds: number): void => {
  act(() => {
    vi.advanceTimersByTime(milliseconds)
  })
}

const flush = async (): Promise<void> => {
  await act(async () => {
    for (let tick = 0; tick < 10; tick += 1) await Promise.resolve()
  })
}

interface Deferred<Value> {
  promise: Promise<Value>
  reject: (error: unknown) => void
  resolve: (value: Value) => void
}

const deferred = <Value,>(): Deferred<Value> => {
  const handlers: Pick<Deferred<Value>, 'reject' | 'resolve'> = { reject: () => undefined, resolve: () => undefined }

  const promise = new Promise<Value>((resolve, reject) => {
    handlers.resolve = resolve
    handlers.reject = reject
  })

  return {
    promise,
    reject: error => {
      handlers.reject(error)
    },
    resolve: value => {
      handlers.resolve(value)
    }
  }
}

const keyEvent = (key: string, extra: Record<string, unknown> = {}) => {
  const event = {
    defaultPrevented: false,
    nativeEvent: { altKey: false, code: '', ctrlKey: false, key, metaKey: false, shiftKey: false, ...extra },
    preventDefault: () => {
      event.defaultPrevented = true
    }
  }

  return event
}

describe('LumenConfetti', () => {
  it('waits for the preference, runs once and removes the overlay', () => {
    const root = render(<LumenConfetti />)

    expect(native.timing).not.toHaveBeenCalled()
    native.motion.value = false
    rerender(root, <LumenConfetti />)
    expect(native.timing).toHaveBeenCalledWith(expect.objectContaining({ toValue: 1, useNativeDriver: true }))
    expect(all(root, 'AnimatedView')).toHaveLength(0)
    native.timing.mockClear()
    rerender(root, <LumenConfetti radius={90} />)
    expect(native.timing).not.toHaveBeenCalled()
  })

  it('skips the burst entirely if motion is reduced at mount', () => {
    native.motion.value = true
    const root = render(<LumenConfetti />)

    native.motion.value = false
    rerender(root, <LumenConfetti />)
    expect(native.timing).not.toHaveBeenCalled()
    expect(all(root, 'AnimatedView')).toHaveLength(0)
  })
})

describe('LumenAnimatedNumber', () => {
  it('replaces the signed change and restarts its lifetime without changing the accessible total', () => {
    vi.useFakeTimers()
    native.motion.value = true
    const number = (value: number): ReactElement => (
      <LumenAnimatedNumber showDelta locale="en-US" value={value} suffix="%" />
    )
    const root = render(number(10))

    expect(textOf(root.container).trim()).toBe('10%')
    rerender(root, number(15))
    expect(textOf(root.container)).toContain('+5%')
    act(() => {
      vi.advanceTimersByTime(800)
    })
    rerender(root, number(12))
    act(() => {
      vi.advanceTimersByTime(500)
    })
    expect(textOf(root.container)).toContain('−3%')
    expect(prop(one(where(root, 'accessible', true), 'number'), 'accessibilityLabel')).toBe('12%')
    expect(native.timing).not.toHaveBeenCalled()
    act(() => {
      vi.advanceTimersByTime(750)
    })
    expect(textOf(root.container).trim()).toBe('12%')
  })

  it('uses the previous target while the count is still running and skips rounded zero', () => {
    native.motion.value = false
    const root = render(<LumenAnimatedNumber showDelta value={100} />)

    rerender(root, <LumenAnimatedNumber showDelta value={120} />)
    expect(textOf(root.container)).toContain('+20')
    rerender(root, <LumenAnimatedNumber showDelta value={120.01} />)
    expect(textOf(root.container)).not.toContain('+0')
  })

  it('holds the starting value until the motion preference is known, then counts to the value', () => {
    const root = render(<LumenAnimatedNumber from={0} value={100} />)
    const output = one(where(root, 'accessible', true), 'number')

    expect(prop(output, 'accessibilityLabel')).toBe('100')
    expect(prop(output, 'accessibilityRole')).toBe('text')
    // The container sets no alignment of its own, so the host's layout places it.
    expect(prop(output, 'style')).toBeUndefined()
    expect(textOf(root.container)).toBe('0')
    expect(frames.size).toBe(0)

    native.motion.value = false
    rerender(root, <LumenAnimatedNumber from={0} value={100} />)
    frame(1000)

    expect(textOf(root.container)).toBe('0')

    frame(1150)

    expect(textOf(root.container)).toBe('88')

    frame(1300)

    expect(textOf(root.container)).toBe('100')
    expect(frames.size).toBe(0)
  })

  it('counts later changes on from the number on screen', () => {
    native.motion.value = false

    const root = render(<LumenAnimatedNumber decimals={1} locale="en-US" prefix="$" value={10} />)

    frame(0)
    frame(400)

    expect(textOf(root.container)).toBe('$10.0')

    rerender(root, <LumenAnimatedNumber decimals={1} locale="en-US" prefix="$" value={20} />)
    frame(1000)
    frame(1150)

    expect(textOf(root.container)).toBe('$18.8')

    frame(2000)

    expect(textOf(root.container)).toBe('$20.0')
  })

  it('shows the final value at once under reduced motion', () => {
    native.motion.value = true

    const root = render(<LumenAnimatedNumber suffix="%" value={42} />)

    expect(textOf(root.container)).toBe('42%')
    expect(frames.size).toBe(0)
  })

  it('starts on the value, never on `from`, when reduced motion is already known', () => {
    native.motion.value = true

    render(<LumenAnimatedNumber from={0} value={42} />)

    expect(native.texts).toContain('42')
    expect(native.texts).not.toContain('0')
  })

  it('cancels the next frame when it unmounts mid-count', () => {
    native.motion.value = false

    const root = render(<LumenAnimatedNumber value={100} />)

    frame(0)
    frame(100)

    expect(textOf(root.container)).not.toBe('100')
    expect(frames.size).toBe(1)

    unmount(root)

    expect(frames.size).toBe(0)
  })

  it('rolls each odometer reel to its digit with a stagger, and on from it for later values', () => {
    native.motion.value = false

    const root = render(<LumenAnimatedNumber locale="en-US" value={1234} variant="odometer" />)

    expect(prop(one(where(root, 'accessible', true), 'number'), 'accessibilityLabel')).toBe('1,234')
    // Strict mode mounts the reels twice; the first pass is the roll each reel plays.
    expect(native.timing.mock.calls.slice(0, 4).map(([config]) => config)).toEqual([
      expect.objectContaining({ delay: 0, duration: 1000, toValue: 11 }),
      expect.objectContaining({ delay: 70, duration: 1000, toValue: 12 }),
      expect.objectContaining({ delay: 140, duration: 1000, toValue: 13 }),
      expect.objectContaining({ delay: 210, duration: 1000, toValue: 14 })
    ])

    const placeholders = root.container.queryAll(
      node => node.type === 'Text' && typeof prop(node, 'onLayout') === 'function'
    )

    expect(placeholders.map(textOf)).toEqual(['1', '2', '3', '4'])

    invoke(one(placeholders, 'reel'), 'onLayout', { nativeEvent: { layout: { height: 24, width: 10, x: 0, y: 0 } } })

    const strip = one(all(root, 'AnimatedView'), 'strip')

    expect(strip.children).toHaveLength(20)
    expect(flatten(prop(strip, 'style')).transform).toEqual([{ translateY: [0, -456] }])

    native.timing.mockClear()
    rerender(root, <LumenAnimatedNumber locale="en-US" value={1250} variant="odometer" />)

    expect(native.timing.mock.calls.map(([config]) => config)).toEqual([
      expect.objectContaining({ delay: 140, toValue: 15 }),
      expect.objectContaining({ delay: 210, toValue: 10 })
    ])
  })

  it('keeps every frame from assistive technology and exposes the final value on the web', () => {
    native.platform.OS = 'web'
    native.motion.value = undefined

    const root = render(<LumenAnimatedNumber textVariant="title" tone="muted" value={7} />)

    expect(where(root, 'accessible', true)).toHaveLength(0)
    expect(where(root, 'aria-hidden', true)).not.toHaveLength(0)
    expect(textOf(root.container)).toBe('07')
  })
})

describe('LumenChangeSummary', () => {
  const items = [
    { after: 'Pro', before: 'Free', changed: true, id: 'plan', label: 'Plan' },
    { after: 'Ana', before: 'Ana', changed: false, id: 'name', label: 'Name' },
    { after: 'Ana', before: 'Ana', changed: false, id: 'name', label: 'Name' }
  ]

  it('reads each row as one element in field, state, before, after order and keeps repeats', () => {
    const root = render(
      <LumenChangeSummary items={items} label="Review changes" summary="1 of 3 fields changed">
        {createElement('Confirm')}
      </LumenChangeSummary>
    )

    expect(prop(one(where(root, 'accessibilityRole', 'header'), 'heading'), 'children')).toBe('Review changes')
    expect(textOf(root.container)).toContain('1 of 3 fields changed')
    expect(where(root, 'accessible', true).map(row => prop(row, 'accessibilityLabel'))).toEqual([
      'Plan, Changed, Before Free, After Pro',
      'Name, Unchanged, Before Ana, After Ana',
      'Name, Unchanged, Before Ana, After Ana'
    ])
    expect(all(root, 'Confirm')).toHaveLength(1)
    expect(prop(one(where(root, 'role', 'region'), 'section'), 'aria-label')).toBe('Review changes')
  })

  it('strikes the old value of a changed row and mutes unchanged rows', () => {
    const root = render(<LumenChangeSummary items={items.slice(0, 2)} />)
    const before = one(
      root.container.queryAll(node => node.type === 'Text' && textOf(node) === 'Free'),
      'before'
    )
    const after = one(
      root.container.queryAll(node => node.type === 'Text' && textOf(node) === 'Pro'),
      'after'
    )
    const unchanged = root.container.queryAll(node => node.type === 'Text' && textOf(node) === 'Ana')

    expect(styleOf(before)).toMatchObject({ color: theme.colors.inkMuted, textDecorationLine: 'line-through' })
    expect(styleOf(after)).toMatchObject({ color: theme.colors.ink, fontWeight: '500' })
    expect(unchanged.map(node => styleOf(node).color)).toEqual([theme.colors.inkMuted, theme.colors.inkMuted])

    const pill = one(
      root.container.queryAll(node => node.type === 'Text' && textOf(node) === 'Changed'),
      'pill'
    )

    expect(styleOf(pill)).toMatchObject({ backgroundColor: theme.colors.brandSoft, color: theme.colors.brand })
  })

  it('renders an empty list as just the heading and reads rows from hidden text on the web', () => {
    expect(all(render(<LumenChangeSummary items={[]} />), 'Text').map(textOf)).toEqual(['Changes'])

    native.platform.OS = 'web'

    const root = render(<LumenChangeSummary items={items.slice(0, 1)} />)

    expect(where(root, 'accessible', true)).toHaveLength(0)
    expect(textOf(root.container)).toContain('Plan, Changed, Before Free, After Pro')
  })
})

describe('LumenToolbar', () => {
  it('names a toolbar and gives its controls the compact size with a full touch target', () => {
    const root = render(
      <LumenToolbar label="Formatting">
        <LumenButton intent="quiet">Bold</LumenButton>
        <LumenIconButton icon={LumenItalicIconGraphic} label="Italic" />
        <LumenDivider />
        <LumenToggleButton label="Underline" />
        <LumenButton size="lg">Publish</LumenButton>
      </LumenToolbar>
    )

    const toolbar = one(where(root, 'role', 'toolbar'), 'toolbar')

    expect(prop(toolbar, 'accessibilityLabel')).toBe('Formatting')
    expect(prop(toolbar, 'aria-orientation')).toBe('horizontal')
    expect(styleOf(toolbar)).toMatchObject({
      borderRadius: theme.radii.sm + 4 + 1,
      columnGap: 2,
      flexDirection: 'row',
      flexWrap: 'wrap',
      padding: 4
    })

    const slop = { bottom: 6, left: 1, right: 1, top: 6 }
    const bold = pressable(root, 'Bold')

    expect(prop(bold, 'hitSlop')).toEqual(slop)
    expect(styleOf(bold)).toMatchObject({ minHeight: 32, paddingHorizontal: 7 })
    expect(styleOf(pressable(root, 'Italic'))).toMatchObject({ height: 32, width: 32 })
    expect(prop(pressable(root, 'Underline'), 'hitSlop')).toEqual(slop)
    expect(styleOf(pressable(root, 'Underline'))).toMatchObject({ minHeight: 32, minWidth: 32 })
    expect(prop(pressable(root, 'Publish'), 'hitSlop')).toBeUndefined()

    const divider = one(
      root.container.queryAll(node => node.type === 'View' && prop(node, 'importantForAccessibility') === 'no'),
      'divider'
    )

    expect(styleOf(divider)).toMatchObject({ alignSelf: 'center', height: 20, marginHorizontal: 4, width: 1 })
  })

  it('stacks a vertical toolbar and splits it with full-width dividers', () => {
    const root = render(
      <LumenToolbar orientation="vertical">
        <LumenToggleGroup items={[{ label: 'Left', value: 'left' }]} label="Align" />
        <LumenDivider />
        <LumenButton hitSlop={4}>Clear</LumenButton>
      </LumenToolbar>
    )

    const toolbar = one(where(root, 'role', 'toolbar'), 'toolbar')

    expect(prop(toolbar, 'accessibilityLabel')).toBe('Toolbar')
    expect(styleOf(toolbar)).toMatchObject({ alignSelf: 'flex-start', flexDirection: 'column', rowGap: 2 })
    expect(prop(pressable(root, 'Clear'), 'hitSlop')).toBe(4)
    expect(prop(pressable(root, 'Left'), 'hitSlop')).toEqual({ bottom: 1, left: 6, right: 6, top: 1 })

    const group = one(where(root, 'accessibilityLabel', 'Align'), 'group')

    expect(styleOf(group)).toMatchObject({ flexDirection: 'column', gap: 2 })
    expect(styleOf(group).borderWidth).toBeUndefined()

    const divider = one(
      root.container.queryAll(node => node.type === 'View' && prop(node, 'importantForAccessibility') === 'no'),
      'divider'
    )

    expect(styleOf(divider)).toMatchObject({ height: 1, marginVertical: 4 })
  })

  it('keeps the controls of an overlay opened from a toolbar at their normal size', () => {
    const root = render(
      <LumenToolbar label="Formatting">
        <LumenButton>Delete</LumenButton>
        <LumenAlertDialog
          confirmLabel="Delete draft"
          onConfirm={() => undefined}
          onDismiss={() => undefined}
          title="Delete this draft?"
          visible
        />
      </LumenToolbar>
    )

    expect(prop(pressable(root, 'Delete'), 'hitSlop')).toEqual({ bottom: 6, left: 1, right: 1, top: 6 })

    const confirm = pressable(root, 'Delete draft')

    expect(prop(confirm, 'hitSlop')).toBeUndefined()
    expect(styleOf(confirm).minHeight).toBe(44)
  })

  it('leaves controls outside a toolbar unchanged', () => {
    const root = render(
      <>
        <LumenButton>Save</LumenButton>
        <LumenDivider />
      </>
    )

    expect(prop(pressable(root, 'Save'), 'hitSlop')).toBeUndefined()
    expect(styleOf(pressable(root, 'Save')).minHeight).toBe(44)

    const divider = one(where(root, 'accessibilityElementsHidden', true), 'divider')

    expect(styleOf(divider)).toEqual({ backgroundColor: theme.colors.line, height: 1 })
  })
})

describe('LumenToolbar toggles', () => {
  it('pads toolbar toggles like the web and fills them on hover', () => {
    native.platform.OS = 'web'

    const root = render(
      <LumenToolbar label="Formatting">
        <LumenToggleButton label="Bold" />
        <LumenToggleButton defaultPressed label="Italic" />
      </LumenToolbar>
    )

    const content = (label: string): Record<string, unknown> =>
      styleOf(
        one(
          pressable(root, label).queryAll(node => node.type === 'View' && prop(node, 'pointerEvents') === 'none'),
          `${label} content`
        )
      )

    // 8pt with the 1pt border, as `calc(0.5rem - border)` on the web.
    expect(content('Bold')).toMatchObject({ backgroundColor: 'transparent', paddingHorizontal: 7 })

    invoke(pressable(root, 'Bold'), 'onHoverIn', {})

    expect(content('Bold').backgroundColor).toBe(theme.colors.surfaceMuted)

    invoke(pressable(root, 'Bold'), 'onHoverOut', {})

    expect(content('Bold').backgroundColor).toBe('transparent')
    expect(content('Italic').backgroundColor).toBe(theme.colors.brandSoft)

    invoke(pressable(root, 'Italic'), 'onHoverIn', {})

    expect(content('Italic').backgroundColor).toBe(mixLumenColors(theme.colors.brand, theme.colors.brandSoft, 0.1))
  })
})

describe('LumenThemeToggle', () => {
  it('reads the provider scheme, reports dark as pressed and asks for the other scheme', () => {
    const change = vi.fn<(scheme: 'dark' | 'light') => void>()
    const root = render(<LumenThemeToggle onSchemeChange={change} />)
    const toggle = pressable(root, 'Toggle color theme')

    expect(prop(toggle, 'accessibilityRole')).toBe('togglebutton')
    expect(prop(toggle, 'accessibilityState')).toEqual({ checked: false, disabled: false })
    expect(styleOf(toggle)).toMatchObject({ borderRadius: 22, height: 44, width: 44 })

    invoke(toggle, 'onPress')

    expect(change).toHaveBeenLastCalledWith('dark')

    rerender(root, <LumenThemeToggle label="Theme" onSchemeChange={change} scheme="dark" />)

    const dark = pressable(root, 'Theme')

    expect(prop(dark, 'accessibilityState')).toEqual({ checked: true, disabled: false })

    invoke(dark, 'onPress')

    expect(change).toHaveBeenLastCalledWith('light')
  })

  it('swaps the icons with the moon 30ms behind, or at once under reduced motion', () => {
    native.reduced.value = false

    const root = render(<LumenThemeToggle scheme="light" />)

    expect(native.timing).not.toHaveBeenCalled()

    rerender(root, <LumenThemeToggle scheme="dark" />)

    expect(native.timing.mock.calls.map(([config]) => config)).toEqual([
      expect.objectContaining({ delay: 0, duration: 300, toValue: 0 }),
      expect.objectContaining({ delay: 30, duration: 300, toValue: 1 })
    ])

    native.timing.mockClear()
    native.reduced.value = true
    rerender(root, <LumenThemeToggle scheme="light" />)

    expect(native.timing).not.toHaveBeenCalled()

    invoke(pressable(root, 'Toggle color theme'), 'onPressIn', {})

    expect(native.timing).not.toHaveBeenCalled()
  })

  it.each(['disabled', 'reduced'])('restores a held toggle when %s', reason => {
    native.reduced.value = false

    const root = render(<LumenThemeToggle />)
    const scale = (): unknown => styleOf(one(all(root, 'AnimatedView'), 'toggle')).transform

    invoke(pressable(root, 'Toggle color theme'), 'onPressIn', {})
    expect(scale()).toMatchObject([{ scale: { value: 0.93 } }])

    native.reduced.value = reason === 'reduced'
    rerender(root, <LumenThemeToggle disabled={reason === 'disabled'} />)
    expect(scale()).toMatchObject([{ scale: { value: 1 } }])
  })

  it('uses aria-pressed on the web and ignores presses while disabled', () => {
    native.platform.OS = 'web'

    const change = vi.fn<(scheme: 'dark' | 'light') => void>()
    const root = render(<LumenThemeToggle disabled onSchemeChange={change} scheme="dark" />)
    const toggle = pressable(root, 'Toggle color theme')

    expect(prop(toggle, 'aria-pressed')).toBe(true)
    expect(prop(toggle, 'accessibilityRole')).toBe('button')

    invoke(toggle, 'onPress')

    expect(change).not.toHaveBeenCalled()
  })
})

describe('toggle touch targets', () => {
  it('gives the theme toggle 2dp of slop on Android and lets a host slop win', () => {
    native.platform.OS = 'android'

    const root = render(<LumenThemeToggle />)

    expect(prop(pressable(root, 'Toggle color theme'), 'hitSlop')).toBe(2)

    rerender(root, <LumenThemeToggle hitSlop={8} />)

    expect(prop(pressable(root, 'Toggle color theme'), 'hitSlop')).toBe(8)

    native.platform.OS = 'ios'
    rerender(root, <LumenThemeToggle />)

    expect(prop(pressable(root, 'Toggle color theme'), 'hitSlop')).toBe(0)
  })

  it('lets a host hit slop win on the language toggle', () => {
    const label = 'Change language from English to Español'
    const root = render(<LumenLanguageToggle />)

    expect(prop(pressable(root, label), 'hitSlop')).toEqual({ bottom: 2, top: 2 })

    rerender(root, <LumenLanguageToggle hitSlop={10} />)

    expect(prop(pressable(root, label), 'hitSlop')).toBe(10)
  })
})

describe('LumenLanguageToggle', () => {
  it('shows the next locale and names the change', () => {
    const change = vi.fn<(value: string) => void>()
    const root = render(<LumenLanguageToggle onValueChange={change} />)
    const toggle = pressable(root, 'Change language from English to Español')

    expect(textOf(toggle)).toBe('Español')
    expect(prop(toggle, 'hitSlop')).toEqual({ bottom: 2, top: 2 })

    invoke(toggle, 'onPress')

    expect(change).toHaveBeenLastCalledWith('es')
    expect(textOf(pressable(root, 'Change language from Español to English'))).toBe('English')
  })

  it('follows a controlled value, custom locales and a custom template', () => {
    const change = vi.fn<(value: string) => void>()

    const locales = [
      { label: 'Deutsch', value: 'de' },
      { label: 'Doppelt', value: 'de' },
      { label: 'Français', value: 'fr' }
    ]

    const root = render(
      <LumenLanguageToggle labelTemplate="{current} → {next}" locales={locales} onValueChange={change} value="fr" />
    )

    invoke(pressable(root, 'Français → Deutsch'), 'onPress')

    expect(change).toHaveBeenLastCalledWith('de')
    expect(textOf(pressable(root, 'Français → Deutsch'))).toBe('Deutsch')

    rerender(root, <LumenLanguageToggle disabled locales={locales} onValueChange={change} value="de" />)
    change.mockClear()
    invoke(pressable(root, 'Change language from Deutsch to Français'), 'onPress')

    expect(change).not.toHaveBeenCalled()
  })
})

describe('LumenSecretValue', () => {
  const field = (props: Partial<Omit<LumenSecretValueProps, 'loadValue' | 'value'>> = {}): ReactElement => (
    <LumenSecretValue label="API key" value="sk_live_123" {...props} />
  )

  // The revealed value is the mono text that, unlike the mask, doesn't opt out of selection.
  const display = (root: Root): string =>
    root.container
      .queryAll(
        node =>
          node.type === 'Text' && styleOf(node).fontVariant !== undefined && prop(node, 'selectable') === undefined
      )
      .map(textOf)
      .join('')

  const copyTint = (root: Root): unknown => {
    const [icon] = pressable(root, 'Copy API key').queryAll(node => node.type === 'Svg')

    return icon ? prop(icon, 'stroke') : undefined
  }

  const moveApp = (state: string): void => {
    act(() => {
      native.appStateCurrent.value = state

      for (const listener of native.appState) listener(state)
    })
  }

  it('masks the value with a fixed-length mask until it is shown', () => {
    const states = vi.fn<(state: string) => void>()
    const root = render(field({ onStateChange: states }))

    expect(textOf(root.container)).toContain('••••••••')
    expect(display(root)).toBe('')
    // Native screen readers hear the field name with the display, because the visible label is hidden from them.
    expect(where(root, 'accessibilityLabel', 'API key, Value hidden')).toHaveLength(1)
    expect(prop(pressable(root, 'Show API key'), 'aria-expanded')).toBe(false)
    expect(prop(one(where(root, 'role', 'group'), 'group'), 'aria-label')).toBe('API key')

    invoke(pressable(root, 'Show API key'), 'onPress')

    expect(display(root)).toBe('sk_live_123')
    expect(where(root, 'accessibilityLabel', 'API key, sk_live_123')).toHaveLength(1)
    // Copying goes only through the copy action, so the native text can't be selected.
    expect(root.container.queryAll(node => node.type === 'Text' && prop(node, 'selectable') === true)).toHaveLength(0)
    expect(prop(pressable(root, 'Hide API key'), 'aria-expanded')).toBe(true)
    expect(states.mock.calls).toEqual([['revealed']])

    invoke(pressable(root, 'Hide API key'), 'onPress')

    expect(display(root)).toBe('')
    expect(states.mock.calls).toEqual([['revealed'], ['hidden']])
    expect(native.announce).not.toHaveBeenCalled()
  })

  it('uses a custom mask, then a clamped mask length, never the secret length', () => {
    expect(textOf(render(field({ mask: '[hidden]' })).container)).toContain('[hidden]')
    expect(textOf(render(field({ maskLength: 99 })).container)).toContain('•'.repeat(64))
  })

  it('loads on reveal, announces loading, and shows the loaded value', async () => {
    const load = deferred<string>()
    const loader = vi.fn<() => Promise<string>>(() => load.promise)
    const states = vi.fn<(state: string) => void>()
    const root = render(<LumenSecretValue label="Token" loadValue={loader} onStateChange={states} />)

    invoke(pressable(root, 'Show Token'), 'onPress')

    expect(prop(one(where(root, 'role', 'group'), 'group'), 'aria-busy')).toBe(true)
    expect(all(root, 'ActivityIndicator')).toHaveLength(1)
    expect(native.announce).toHaveBeenLastCalledWith('Loading value', { queue: true })

    load.resolve('tok_1')
    await flush()

    expect(display(root)).toBe('tok_1')
    expect(states.mock.calls).toEqual([['loading'], ['revealed']])
    expect(loader).toHaveBeenCalledTimes(1)
  })

  it('drops a load that settles after the field hid or unmounted', async () => {
    const load = deferred<string>()
    const failed = vi.fn<(error: unknown) => void>()
    const root = render(<LumenSecretValue label="Token" loadValue={() => load.promise} onLoadError={failed} />)

    invoke(pressable(root, 'Show Token'), 'onPress')
    invoke(pressable(root, 'Hide Token'), 'onPress')
    load.resolve('late')
    await flush()

    expect(display(root)).toBe('')
    expect(pressable(root, 'Show Token')).toBeDefined()

    const second = deferred<string>()

    rerender(root, <LumenSecretValue label="Token" loadValue={() => second.promise} onLoadError={failed} />)
    invoke(pressable(root, 'Show Token'), 'onPress')
    unmount(root)
    second.reject(new Error('gone'))
    await flush()

    expect(failed).not.toHaveBeenCalled()
  })

  it('reports a failed load, announces it and retries from the toggle', async () => {
    const failure = new Error('denied')
    const loader = vi.fn<() => Promise<string>>(() => Promise.reject(failure))
    const failed = vi.fn<(error: unknown) => void>()
    const root = render(<LumenSecretValue label="Token" loadValue={loader} onLoadError={failed} />)

    invoke(pressable(root, 'Show Token'), 'onPress')
    await flush()

    const alert = one(where(root, 'role', 'alert'), 'error')

    expect(textOf(alert)).toContain('Could not load the value.')
    expect(failed).toHaveBeenCalledWith(failure)
    expect(native.announce).toHaveBeenLastCalledWith('Could not load the value.', { queue: false })

    loader.mockImplementation(() => Promise.resolve('tok_2'))
    invoke(pressable(root, 'Try again'), 'onPress')

    expect(native.focus).toHaveBeenLastCalledWith('Hide Token')

    await flush()

    expect(display(root)).toBe('tok_2')
    expect(where(root, 'role', 'alert')).toHaveLength(0)
  })

  it('reports every rejection of the current load, aborts included', async () => {
    const abort = Object.assign(new Error('The operation was aborted.'), { name: 'AbortError' })
    const failed = vi.fn<(error: unknown) => void>()
    const root = render(<LumenSecretValue label="Token" loadValue={() => Promise.reject(abort)} onLoadError={failed} />)

    invoke(pressable(root, 'Show Token'), 'onPress')
    await flush()

    expect(failed).toHaveBeenCalledExactlyOnceWith(abort)
    expect(where(root, 'role', 'alert')).toHaveLength(1)
  })

  it('fails a load that does not produce a string', async () => {
    const failed = vi.fn<(error: unknown) => void>()

    const root = render(
      <LumenSecretValue
        label="Token"
        loadValue={() =>
          new Promise<string>(resolve => {
            // A host loader that breaks its contract at runtime.
            Reflect.apply(resolve, undefined, [42])
          })
        }
        onLoadError={failed}
      />
    )

    invoke(pressable(root, 'Show Token'), 'onPress')
    await flush()

    expect(failed.mock.calls[0]?.[0]).toBeInstanceOf(TypeError)
    expect(where(root, 'role', 'alert')).toHaveLength(1)
  })

  it('reuses a cached value and loads again without the cache', async () => {
    const loader = vi.fn<() => Promise<string>>(() => Promise.resolve('cached'))
    const root = render(<LumenSecretValue cacheOnHide label="Token" loadValue={loader} />)

    invoke(pressable(root, 'Show Token'), 'onPress')
    await flush()
    invoke(pressable(root, 'Hide Token'), 'onPress')
    invoke(pressable(root, 'Show Token'), 'onPress')

    expect(display(root)).toBe('cached')
    expect(loader).toHaveBeenCalledTimes(1)

    rerender(root, <LumenSecretValue label="Token" loadValue={loader} />)
    invoke(pressable(root, 'Hide Token'), 'onPress')
    invoke(pressable(root, 'Show Token'), 'onPress')
    await flush()

    expect(loader).toHaveBeenCalledTimes(2)
  })

  it('hides after the auto-hide delay, restarts the timer on every reveal and announces it', () => {
    vi.useFakeTimers()

    const root = render(field({ autoHideAfter: 1000 }))

    invoke(pressable(root, 'Show API key'), 'onPress')
    advance(600)
    invoke(pressable(root, 'Hide API key'), 'onPress')
    invoke(pressable(root, 'Show API key'), 'onPress')
    advance(600)

    expect(display(root)).toBe('sk_live_123')

    advance(400)

    expect(display(root)).toBe('')
    expect(native.announce).toHaveBeenLastCalledWith('Value hidden', { queue: true })

    rerender(root, field({ autoHideAfter: 0 }))
    invoke(pressable(root, 'Show API key'), 'onPress')
    advance(60_000)

    expect(display(root)).toBe('sk_live_123')
  })

  it('hides silently when the app leaves the foreground unless told not to', () => {
    const root = render(field())

    invoke(pressable(root, 'Show API key'), 'onPress')
    act(() => {
      for (const listener of native.appState) listener('background')
    })

    expect(display(root)).toBe('')
    expect(native.announce).not.toHaveBeenCalled()

    rerender(root, field({ hidesWhenInactive: false }))
    invoke(pressable(root, 'Show API key'), 'onPress')
    act(() => {
      for (const listener of native.appState) listener('inactive')
    })

    expect(display(root)).toBe('sk_live_123')
  })

  it('keeps a load running in the background and shows its value once the app is active', async () => {
    const load = deferred<string>()
    const root = render(<LumenSecretValue label="Token" loadValue={() => load.promise} />)

    invoke(pressable(root, 'Show Token'), 'onPress')
    moveApp('background')

    expect(all(root, 'ActivityIndicator')).toHaveLength(1)

    load.resolve('tok_later')
    await flush()

    expect(display(root)).toBe('')
    expect(all(root, 'ActivityIndicator')).toHaveLength(1)

    moveApp('active')

    expect(display(root)).toBe('tok_later')
  })

  it('hides an error when the app leaves the foreground', async () => {
    const root = render(<LumenSecretValue label="Token" loadValue={() => Promise.reject(new Error('denied'))} />)

    invoke(pressable(root, 'Show Token'), 'onPress')
    await flush()

    expect(where(root, 'role', 'alert')).toHaveLength(1)

    moveApp('inactive')

    expect(where(root, 'role', 'alert')).toHaveLength(0)
    expect(pressable(root, 'Show Token')).toBeDefined()
  })

  it('resets and drops its value when the label names another source', async () => {
    const loader = vi.fn<() => Promise<string>>(() => Promise.resolve('first'))
    const states = vi.fn<(state: string) => void>()
    const root = render(<LumenSecretValue cacheOnHide label="Staging key" loadValue={loader} onStateChange={states} />)

    invoke(pressable(root, 'Show Staging key'), 'onPress')
    await flush()

    expect(display(root)).toBe('first')

    rerender(root, <LumenSecretValue cacheOnHide label="Live key" loadValue={loader} onStateChange={states} />)

    expect(display(root)).toBe('')
    expect(states.mock.calls.at(-1)).toEqual(['hidden'])

    invoke(pressable(root, 'Show Live key'), 'onPress')
    await flush()

    expect(loader).toHaveBeenCalledTimes(2)

    // A load still running when the label changes is dropped silently.
    const pending = deferred<string>()
    const failed = vi.fn<(error: unknown) => void>()

    rerender(root, <LumenSecretValue label="Live key" loadValue={() => pending.promise} onLoadError={failed} />)
    invoke(pressable(root, 'Hide Live key'), 'onPress')
    invoke(pressable(root, 'Show Live key'), 'onPress')
    rerender(root, <LumenSecretValue label="Test key" loadValue={() => pending.promise} onLoadError={failed} />)
    pending.reject(new Error('late'))
    await flush()

    expect(failed).not.toHaveBeenCalled()
    expect(where(root, 'role', 'alert')).toHaveLength(0)
  })

  it('copies through the host, shows the result for two seconds and announces it', async () => {
    vi.useFakeTimers()

    const copy = vi.fn<(value: string) => unknown>(() => true)
    const root = render(field({ onCopy: copy }))

    expect(where(root, 'accessibilityLabel', 'Copy API key')).toHaveLength(0)

    invoke(pressable(root, 'Show API key'), 'onPress')
    invoke(pressable(root, 'Copy API key'), 'onPress')

    const tint = (): unknown => copyTint(root)

    expect(copy).toHaveBeenCalledWith('sk_live_123')
    expect(tint()).toBe(theme.colors.success)
    expect(native.announce).toHaveBeenLastCalledWith('Copied', { queue: true })

    advance(2000)

    expect(tint()).toBe(theme.colors.inkMuted)

    copy.mockImplementation(() => {
      throw new Error('denied')
    })
    invoke(pressable(root, 'Copy API key'), 'onPress')

    expect(tint()).toBe(theme.colors.danger)
    expect(native.announce).toHaveBeenLastCalledWith('Could not copy', { queue: true })

    copy.mockImplementation(() => Promise.resolve(false))
    advance(2000)
    invoke(pressable(root, 'Copy API key'), 'onPress')
    await flush()

    expect(tint()).toBe(theme.colors.danger)

    rerender(root, field({ copy: false, onCopy: copy }))

    expect(where(root, 'accessibilityLabel', 'Copy API key')).toHaveLength(0)
  })

  it('moves focus to the toggle when the focused copy action leaves', () => {
    vi.useFakeTimers()

    const root = render(field({ autoHideAfter: 500, onCopy: () => true }))

    invoke(pressable(root, 'Show API key'), 'onPress')
    invoke(pressable(root, 'Copy API key'), 'onFocus', {})
    advance(500)

    expect(native.focus).toHaveBeenLastCalledWith('Show API key')
    expect(native.sendEvent).toHaveBeenCalledWith(expect.anything(), 'focus')
  })

  it('restarts the two seconds for every copy, and shows only the latest copy', async () => {
    vi.useFakeTimers()

    const copy = vi.fn<(value: string) => unknown>(() => true)
    const root = render(field({ onCopy: copy }))

    invoke(pressable(root, 'Show API key'), 'onPress')
    invoke(pressable(root, 'Copy API key'), 'onPress')
    advance(1500)
    invoke(pressable(root, 'Copy API key'), 'onPress')
    advance(1000)

    expect(copyTint(root)).toBe(theme.colors.success)

    advance(1000)

    expect(copyTint(root)).toBe(theme.colors.inkMuted)

    // An earlier copy that settles after a later one shows nothing.
    const slow = deferred<boolean>()

    copy.mockImplementationOnce(() => slow.promise)
    invoke(pressable(root, 'Copy API key'), 'onPress')
    invoke(pressable(root, 'Copy API key'), 'onPress')
    native.announce.mockClear()
    slow.resolve(false)
    await flush()

    expect(copyTint(root)).toBe(theme.colors.success)
    expect(native.announce).not.toHaveBeenCalled()
  })

  it('ignores a copy that settles after the value hid or changed', async () => {
    const pending = deferred<boolean>()
    const copy = vi.fn<(value: string) => unknown>(() => pending.promise)
    const root = render(field({ onCopy: copy }))

    invoke(pressable(root, 'Show API key'), 'onPress')
    invoke(pressable(root, 'Copy API key'), 'onPress')
    invoke(pressable(root, 'Hide API key'), 'onPress')
    pending.resolve(true)
    await flush()
    invoke(pressable(root, 'Show API key'), 'onPress')

    expect(copyTint(root)).toBe(theme.colors.inkMuted)
    expect(native.announce).not.toHaveBeenCalled()

    const changed = deferred<boolean>()

    copy.mockImplementation(() => changed.promise)
    invoke(pressable(root, 'Copy API key'), 'onPress')
    rerender(root, <LumenSecretValue label="API key" onCopy={copy} value="sk_live_456" />)
    changed.resolve(true)
    await flush()

    expect(display(root)).toBe('sk_live_456')
    expect(copyTint(root)).toBe(theme.colors.inkMuted)
    expect(native.announce).not.toHaveBeenCalled()
  })

  it('drops copy feedback and a pending copy when it unmounts', async () => {
    vi.useFakeTimers()

    const pending = deferred<boolean>()
    const copy = vi.fn<(value: string) => unknown>(() => true)
    const root = render(field({ onCopy: copy }))

    invoke(pressable(root, 'Show API key'), 'onPress')
    invoke(pressable(root, 'Copy API key'), 'onPress')
    copy.mockImplementation(() => pending.promise)
    invoke(pressable(root, 'Copy API key'), 'onPress')
    native.announce.mockClear()
    unmount(root)

    // The two-second feedback timer goes with the field.
    expect(vi.getTimerCount()).toBe(0)

    pending.resolve(true)
    await flush()

    expect(native.announce).not.toHaveBeenCalled()
  })

  it('caps a very long auto-hide delay at the timer limit instead of hiding at once', () => {
    vi.useFakeTimers()

    const root = render(field({ autoHideAfter: 1e12 }))

    invoke(pressable(root, 'Show API key'), 'onPress')
    advance(1000)

    expect(display(root)).toBe('sk_live_123')
  })

  it('drops a value held in the background when a new label resets the field first', async () => {
    const load = deferred<string>()
    const states = vi.fn<(state: string) => void>()
    const loader = (): Promise<string> => load.promise
    const root = render(<LumenSecretValue label="Token" loadValue={loader} onStateChange={states} />)

    invoke(pressable(root, 'Show Token'), 'onPress')
    moveApp('background')
    load.resolve('tok_held')
    await flush()
    rerender(root, <LumenSecretValue label="Other token" loadValue={loader} onStateChange={states} />)
    moveApp('active')

    expect(display(root)).toBe('')
    expect(pressable(root, 'Show Other token')).toBeDefined()
    expect(states.mock.calls).toEqual([['loading'], ['hidden']])
  })

  it('reports an error thrown by onStateChange or onLoadError instead of dropping it', async () => {
    vi.useFakeTimers()

    const load = deferred<string>()

    const root = render(
      <LumenSecretValue
        label="Token"
        loadValue={() => load.promise}
        onStateChange={state => {
          if (state === 'revealed') throw new Error('state handler failed')
        }}
      />
    )

    invoke(pressable(root, 'Show Token'), 'onPress')
    load.resolve('tok_1')
    await flush()

    expect(display(root)).toBe('tok_1')
    expect(() => {
      advance(0)
    }).toThrow('state handler failed')

    const failing = render(
      <LumenSecretValue
        label="Key"
        loadValue={() => Promise.reject(new Error('denied'))}
        onLoadError={() => {
          throw new Error('error handler failed')
        }}
      />
    )

    invoke(pressable(failing, 'Show Key'), 'onPress')
    await flush()

    expect(where(failing, 'role', 'alert')).toHaveLength(1)
    expect(() => {
      advance(0)
    }).toThrow('error handler failed')
  })

  it('reads the hidden value from visually hidden text on the web', () => {
    native.platform.OS = 'web'

    const root = render(field())

    expect(where(root, 'accessible', true)).toHaveLength(0)
    expect(textOf(root.container)).toContain('Value hidden')
  })
})

describe('LumenListBox', () => {
  const options: LumenListBoxProps['options'] = [
    { label: 'Draft', section: 'Open', value: 'draft' },
    { disabled: true, label: 'Blocked', section: 'Open', value: 'blocked' },
    { label: 'Review', section: 'Open', value: 'review' },
    { label: 'Draft again', value: 'draft' },
    { description: 'Visible to everyone', label: 'Published', section: 'Done', value: 'published' }
  ]

  const list = (props: Partial<LumenListBoxProps> = {}): ReactElement => (
    <LumenListBox label="Status" options={options} {...props} />
  )

  it('lists options under section headers as radio items and keeps the first repeated value', () => {
    const warn = vi.spyOn(console, 'warn')
    const root = render(list({ defaultValue: 'review' }))

    expect(textOf(root.container)).toContain('Status')
    expect(where(root, 'accessibilityRole', 'header').map(textOf)).toEqual(['Open', 'Done'])
    expect(where(root, 'accessibilityRole', 'radio').map(node => prop(node, 'accessibilityLabel'))).toEqual([
      'Draft',
      'Blocked',
      'Review',
      'Published'
    ])
    expect(prop(pressable(root, 'Review'), 'accessibilityState')).toEqual({
      checked: true,
      disabled: false,
      selected: true
    })
    expect(prop(pressable(root, 'Published'), 'accessibilityHint')).toBe('Visible to everyone')

    const group = one(where(root, 'accessibilityRole', 'radiogroup'), 'list')

    expect(prop(group, 'aria-label')).toBe('Status')
    expect(warn).not.toHaveBeenCalled()

    warn.mockRestore()
  })

  it('selects one option at a time and never clears it', () => {
    const change = vi.fn<(values: string[]) => void>()
    const root = render(list({ onValueChange: change }))

    invoke(pressable(root, 'Draft'), 'onPress')

    expect(change).toHaveBeenLastCalledWith(['draft'])

    invoke(pressable(root, 'Draft'), 'onPress')
    invoke(pressable(root, 'Blocked'), 'onPress')

    expect(change).toHaveBeenCalledTimes(1)

    invoke(pressable(root, 'Review'), 'onPress')

    expect(change).toHaveBeenLastCalledWith(['review'])
    expect(prop(pressable(root, 'Draft'), 'accessibilityState')).toMatchObject({ checked: false })
  })

  it('toggles checkbox options in multiple selection and follows a controlled value', () => {
    const change = vi.fn<(values: string[]) => void>()
    const root = render(list({ multiple: true, onValueChange: change, value: ['draft'] }))

    expect(where(root, 'accessibilityRole', 'checkbox')).toHaveLength(4)
    expect(where(root, 'accessibilityRole', 'list')).toHaveLength(1)

    invoke(pressable(root, 'Review'), 'onPress')

    expect(change).toHaveBeenLastCalledWith(['draft', 'review'])
    expect(prop(pressable(root, 'Review'), 'accessibilityState')).toEqual({ checked: false, disabled: false })

    invoke(pressable(root, 'Draft'), 'onPress')

    expect(change).toHaveBeenLastCalledWith([])
  })

  it('fades a disabled list once, on its rows', () => {
    const root = render(list({ disabled: true }))
    const rows = where(root, 'accessibilityRole', 'radio')
    const faded = root.container.queryAll(node => {
      const opacity = styleOf(node).opacity

      return typeof opacity === 'number' && opacity < 1
    })

    expect(rows.length).toBeGreaterThan(0)
    // An option that is disabled on its own fades no further inside a disabled list.
    expect(faded).toEqual(rows)
    expect(rows.map(row => styleOf(row).opacity)).toEqual(rows.map(() => 0.55))
  })

  it('ignores presses while disabled and shows the empty and loading states', () => {
    const change = vi.fn<(values: string[]) => void>()
    const root = render(list({ disabled: true, onValueChange: change }))

    invoke(pressable(root, 'Draft'), 'onPress')

    expect(change).not.toHaveBeenCalled()

    rerender(root, list({ emptyMessage: 'Nothing yet', options: [] }))

    expect(textOf(root.container)).toContain('Nothing yet')

    rerender(root, list({ loading: true }))

    expect(textOf(root.container)).toContain('Loading options')
    expect(where(root, 'accessibilityRole', 'radio')).toHaveLength(0)
    expect(prop(one(where(root, 'accessibilityRole', 'radiogroup'), 'list'), 'aria-busy')).toBe(true)
    expect(native.announce).toHaveBeenLastCalledWith('Loading options', { queue: true })
  })

  it('is one listbox tab stop on the web with an active option, arrow keys, selection and type-ahead', () => {
    vi.useFakeTimers()
    native.platform.OS = 'web'

    const change = vi.fn<(values: string[]) => void>()
    const root = render(list({ multiple: true, onValueChange: change, required: true }))
    const listbox = (): TestInstance => one(where(root, 'accessibilityRole', 'listbox'), 'listbox')

    expect(prop(listbox(), 'tabIndex')).toBe(0)
    expect(prop(listbox(), 'aria-multiselectable')).toBe(true)
    expect(prop(listbox(), 'aria-required')).toBe(true)
    expect(prop(listbox(), 'aria-activedescendant')).toBeUndefined()

    const optionNodes = where(root, 'accessibilityRole', 'option')

    expect(optionNodes.map(node => prop(node, 'focusable'))).toEqual([false, false, false, false])
    expect(new Set(optionNodes.map(node => prop(node, 'nativeID'))).size).toBe(4)

    invoke(listbox(), 'onFocus', {})

    const idOf = (label: string): unknown =>
      prop(
        one(
          optionNodes.filter(node => textOf(node).startsWith(label)),
          label
        ),
        'nativeID'
      )

    expect(prop(listbox(), 'aria-activedescendant')).toBe(idOf('Draft'))

    invoke(listbox(), 'onKeyDown', keyEvent('ArrowDown'))

    expect(prop(listbox(), 'aria-activedescendant')).toBe(idOf('Review'))

    invoke(listbox(), 'onKeyDown', keyEvent(' '))

    expect(change).toHaveBeenLastCalledWith(['review'])

    invoke(listbox(), 'onKeyDown', keyEvent('End'))

    expect(prop(listbox(), 'aria-activedescendant')).toBe(idOf('Published'))

    invoke(listbox(), 'onKeyDown', keyEvent('d'))

    expect(prop(listbox(), 'aria-activedescendant')).toBe(idOf('Draft'))

    advance(700)
    invoke(listbox(), 'onKeyDown', keyEvent('p'))

    expect(prop(listbox(), 'aria-activedescendant')).toBe(idOf('Published'))

    invoke(listbox(), 'onKeyDown', keyEvent('Enter'))

    expect(change).toHaveBeenLastCalledWith(['review', 'published'])

    expect(
      prop(
        one(
          where(root, 'accessibilityRole', 'option').filter(node => textOf(node).startsWith('Published')),
          'published'
        ),
        'aria-selected'
      )
    ).toBe(true)

    invoke(listbox(), 'onBlur', {})

    expect(prop(listbox(), 'aria-activedescendant')).toBeUndefined()
  })

  it('builds a type-ahead query for 700ms, then starts over, and jumps with Home and End', () => {
    vi.useFakeTimers()
    native.platform.OS = 'web'

    const root = render(
      list({
        options: [
          { disabled: true, label: 'Archived', value: 'archived' },
          'Alpha',
          'Delta',
          'Deploy',
          'Echo',
          { disabled: true, label: 'Zulu', value: 'zulu' }
        ]
      })
    )

    const listbox = (): TestInstance => one(where(root, 'accessibilityRole', 'listbox'), 'listbox')

    const active = (): string =>
      textOf(one(where(root, 'nativeID', prop(listbox(), 'aria-activedescendant')), 'active option'))

    const press = (key: string): void => {
      invoke(listbox(), 'onKeyDown', keyEvent(key))
    }

    invoke(listbox(), 'onFocus', {})

    expect(active()).toBe('Alpha')

    press('End')

    expect(active()).toBe('Echo')

    press('Home')

    expect(active()).toBe('Alpha')

    press('d')

    expect(active()).toBe('Delta')

    // Each key restarts the 700ms window, so the query grows to "dep".
    advance(600)
    press('e')
    advance(600)
    press('p')

    expect(active()).toBe('Deploy')

    advance(700)
    press('e')

    expect(active()).toBe('Echo')
  })

  it('reads an empty web list as one disabled option and leaves the tab order while loading', () => {
    native.platform.OS = 'web'

    const root = render(list({ options: [] }))
    const empty = one(where(root, 'role', 'option'), 'empty option')

    expect(prop(empty, 'aria-disabled')).toBe(true)
    expect(textOf(empty)).toBe('No options available')

    rerender(root, list({ loading: true }))

    const listbox = one(where(root, 'accessibilityRole', 'listbox'), 'listbox')

    expect(prop(listbox, 'focusable')).toBe(false)
    expect(prop(listbox, 'tabIndex')).toBeUndefined()
    expect(where(root, 'role', 'option')).toHaveLength(0)
  })

  it('tells iOS and Android screen readers that a required list is required', () => {
    const root = render(list({ required: true, requiredLabel: 'Obligatorio' }))

    expect(prop(pressable(root, 'Draft'), 'accessibilityHint')).toBe('Obligatorio')
    expect(prop(pressable(root, 'Published'), 'accessibilityHint')).toBe('Visible to everyone, Obligatorio')
    expect(prop(one(where(root, 'accessibilityRole', 'radiogroup'), 'list'), 'accessibilityHint')).toBe('Obligatorio')

    rerender(root, list())

    expect(prop(pressable(root, 'Draft'), 'accessibilityHint')).toBeUndefined()
    expect(prop(pressable(root, 'Published'), 'accessibilityHint')).toBe('Visible to everyone')
  })
})
