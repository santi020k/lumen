// cspell:words Queda Quedan Quitar
import { act, createElement, type ReactElement, type ReactNode, type Ref, StrictMode, useImperativeHandle } from 'react'
import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { LumenFieldGroup } from './additional-components.js'
import { mixLumenColors } from './recipes.js'
import { createLumenTheme } from './theme.js'
import {
  LumenCharacterCount,
  LumenErrorSummary,
  LumenFilterBar,
  type LumenFilterBarProps,
  LumenInputGroup
} from './workflow-form-components.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

interface NativeHandle {
  focus: () => void
}

interface NativeProps {
  [key: string]: unknown
  children?: ReactNode | ((state: { pressed: boolean }) => ReactNode)
  ref?: Ref<NativeHandle>
}

const native = vi.hoisted(() => ({
  announce: vi.fn<(message: string, options: { queue: boolean }) => void>(),
  announceAndroid: vi.fn<(message: string) => void>(),
  focus: vi.fn<(role: unknown) => void>(),
  platform: { OS: 'ios' },
  sendEvent: vi.fn<(target: unknown, event: string) => void>()
}))

vi.mock('react-native', () => {
  const host =
    (name: string) =>
    ({ children, ref, ...props }: NativeProps): ReactElement => {
      useImperativeHandle(ref, () => ({
        focus: () => {
          native.focus(props.accessibilityRole)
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

  return {
    AccessibilityInfo: {
      addEventListener: () => ({ remove: () => undefined }),
      announceForAccessibility: native.announceAndroid,
      announceForAccessibilityWithOptions: native.announce,
      isReduceMotionEnabled: () => Promise.resolve(true),
      sendAccessibilityEvent: native.sendEvent
    },
    Animated: {
      timing: () => ({ start: () => undefined, stop: () => undefined }),
      Value,
      View: host('AnimatedView')
    },
    Easing: { bezier: () => (value: number) => value },
    Platform: native.platform,
    Pressable: host('Pressable'),
    Text: host('Text'),
    TextInput: host('TextInput'),
    View: host('View')
  }
})

vi.mock('react-native-svg', () => {
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)

  return Object.fromEntries(['Svg', 'Path', 'Rect', 'Circle', 'Line', 'Polyline', 'G'].map(name => [name, host(name)]))
})

const theme = createLumenTheme('light')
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

const first = (root: Root, type: string): TestInstance => {
  const [match] = all(root, type)

  if (!match) throw new Error(`Missing ${type}`)

  return match
}

const pressable = (root: Root, label: string): TestInstance => {
  const match = all(root, 'Pressable').find(node => prop(node, 'accessibilityLabel') === label)

  if (!match) throw new Error(`Missing ${label}`)

  return match
}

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
    root.render(element)
  })

  return root
}

const rerender = (root: Root, element: ReactElement): void => {
  act(() => {
    root.render(element)
  })
}

const liveRegionText = (root: Root): string | undefined => {
  const region = all(root, 'Text').find(node => prop(node, 'accessibilityLiveRegion') === 'polite')

  return region ? textOf(region) : undefined
}

describe('LumenInputGroup', () => {
  const frameOf = (root: Root): TestInstance => {
    const input = first(root, 'TextInput')

    if (!input.parent) throw new Error('Missing frame')

    return input.parent
  }

  it('names the field by its label and reads addon text after it', () => {
    const changed = vi.fn<(value: string) => void>()
    const root = render(
      <LumenInputGroup
        label="Website"
        leadingText="https://"
        onValueChange={changed}
        trailingText=".com"
        value="lumen"
      />
    )
    const input = first(root, 'TextInput')

    expect(prop(input, 'accessibilityLabel')).toBe('Website')
    expect(prop(input, 'accessibilityHint')).toBe('https://, .com')
    expect(String(prop(input, 'aria-describedby')).split(' ')).toHaveLength(2)

    const addons = all(root, 'Text').filter(node => typeof prop(node, 'nativeID') === 'string')

    expect(addons.map(textOf)).toEqual(['https://', '.com'])
    expect(String(prop(input, 'aria-describedby'))).toBe(addons.map(node => String(prop(node, 'nativeID'))).join(' '))

    for (const addon of addons) expect(prop(addon.parent ?? addon, 'accessibilityElementsHidden')).toBe(true)

    invoke(input, 'onChangeText', 'lumen-ui')

    expect(changed).toHaveBeenCalledWith('lumen-ui')
  })

  it('draws the field focus ring on the frame and turns danger when invalid', () => {
    const root = render(<LumenInputGroup label="Budget" onValueChange={() => undefined} value="12" />)

    expect(styleOf(frameOf(root)).borderColor).toBe(theme.colors.line)

    invoke(first(root, 'TextInput'), 'onFocus', {})

    expect(styleOf(frameOf(root)).borderColor).toBe(theme.colors.brand)
    expect(styleOf(frameOf(root)).boxShadow).toHaveLength(2)

    rerender(root, <LumenInputGroup invalid label="Budget" onValueChange={() => undefined} value="12" />)

    expect(styleOf(frameOf(root)).borderColor).toBe(theme.colors.danger)
    expect(prop(first(root, 'TextInput'), 'aria-invalid')).toBe(true)

    invoke(first(root, 'TextInput'), 'onBlur', {})

    expect(styleOf(frameOf(root)).borderColor).toBe(mixLumenColors(theme.colors.danger, theme.colors.line, 0.7))
  })

  it('fills read-only groups with the muted surface and turns disabled groups off', () => {
    const root = render(<LumenInputGroup label="ID" onValueChange={() => undefined} readOnly value="ws-1" />)

    expect(styleOf(frameOf(root)).backgroundColor).toBe(theme.colors.surfaceMuted)
    expect(prop(first(root, 'TextInput'), 'readOnly')).toBe(true)
    expect(prop(first(root, 'TextInput'), 'editable')).toBe(true)

    rerender(root, <LumenInputGroup disabled label="ID" onValueChange={() => undefined} value="ws-1" />)

    expect(prop(first(root, 'TextInput'), 'editable')).toBe(false)
    expect(prop(first(root, 'TextInput'), 'readOnly')).toBeUndefined()
    expect(prop(first(root, 'TextInput'), 'accessibilityState')).toEqual({ disabled: true })
  })

  it('keeps addon buttons as their own controls and reads the field group error', () => {
    const root = render(
      <LumenFieldGroup errorMessage="Enter a query." label="Search">
        <LumenInputGroup
          label="Search"
          onValueChange={() => undefined}
          trailing={createElement('Pressable', { accessibilityLabel: 'Clear search', accessibilityRole: 'button' })}
          value=""
        />
      </LumenFieldGroup>
    )
    const input = first(root, 'TextInput')

    expect(pressable(root, 'Clear search')).toBeDefined()
    expect(prop(input, 'aria-invalid')).toBe(true)
    expect(String(prop(input, 'aria-describedby'))).toMatch(/-error$/u)
    expect(styleOf(frameOf(root)).borderColor).toBe(mixLumenColors(theme.colors.danger, theme.colors.line, 0.7))
  })
})

describe('LumenCharacterCount', () => {
  const counterText = (root: Root): string => {
    const counter = all(root, 'Text').find(node => prop(node, 'accessibilityLiveRegion') === 'none')

    return counter ? textOf(counter) : ''
  }

  const counterStyle = (root: Root): Record<string, unknown> => {
    const counter = all(root, 'Text').find(node => prop(node, 'accessibilityLiveRegion') === 'none')

    if (!counter) throw new Error('Missing counter')

    return styleOf(counter)
  }

  it('counts grapheme clusters and never truncates', () => {
    const root = render(<LumenCharacterCount max={5} text={'👍🏽👍🏽é'} />)

    expect(counterText(root)).toBe('2 characters left')
  })

  it('colors the near and over states like the web counter', () => {
    const root = render(<LumenCharacterCount max={30} text={'a'.repeat(5)} />)

    expect(counterStyle(root).color).toBe(theme.colors.inkSoft)

    rerender(root, <LumenCharacterCount max={30} text={'a'.repeat(12)} />)

    expect(counterStyle(root).color).toBe(theme.colors.warning)

    rerender(root, <LumenCharacterCount max={30} text={'a'.repeat(31)} />)

    expect(counterText(root)).toBe('1 character over the limit')
    expect(counterStyle(root).color).toBe(theme.colors.danger)
    expect(counterStyle(root).fontWeight).toBe('600')
  })

  it('announces threshold crossings while typing, but not on mount or deletion', () => {
    const root = render(<LumenCharacterCount max={50} text={'a'.repeat(25)} />)

    expect(native.announce).not.toHaveBeenCalled()

    rerender(root, <LumenCharacterCount max={50} text={'a'.repeat(30)} />)

    expect(native.announce).toHaveBeenLastCalledWith('20 characters left', { queue: true })

    rerender(root, <LumenCharacterCount max={50} text={'a'.repeat(28)} />)
    rerender(root, <LumenCharacterCount max={50} text={'a'.repeat(29)} />)

    expect(native.announce).toHaveBeenCalledTimes(1)

    rerender(root, <LumenCharacterCount max={50} text={'a'.repeat(30)} />)

    expect(native.announce).toHaveBeenCalledTimes(2)
    expect(native.announce).toHaveBeenLastCalledWith('20 characters left ', { queue: true })

    rerender(root, <LumenCharacterCount max={50} text={'a'.repeat(51)} />)

    expect(native.announce).toHaveBeenLastCalledWith('1 character over the limit', { queue: true })

    rerender(root, <LumenCharacterCount max={50} text={'a'.repeat(50)} />)

    expect(native.announce).toHaveBeenLastCalledWith('0 characters left', { queue: true })
  })

  it('treats a changed limit as a new silent baseline', () => {
    const root = render(<LumenCharacterCount max={50} text={'a'.repeat(25)} />)

    rerender(root, <LumenCharacterCount max={30} text={'a'.repeat(25)} />)

    expect(counterText(root)).toBe('5 characters left')
    expect(native.announce).not.toHaveBeenCalled()

    rerender(root, <LumenCharacterCount max={30} text={'a'.repeat(31)} />)

    expect(native.announce).toHaveBeenCalledWith('1 character over the limit', { queue: true })
  })

  it('announces on Android and through a hidden live region on the web', () => {
    native.platform.OS = 'android'

    const android = render(<LumenCharacterCount max={12} text="a" />)

    rerender(android, <LumenCharacterCount max={12} text="abcdefghijk" />)

    expect(native.announceAndroid).toHaveBeenCalledWith('1 character left')

    native.platform.OS = 'web'

    const web = render(<LumenCharacterCount max={12} text="a" />)

    expect(liveRegionText(web)).toBe('')

    rerender(web, <LumenCharacterCount max={12} text="abcdefghijk" />)

    expect(liveRegionText(web)).toBe('1 character left')
  })

  it('draws nothing for an invalid limit and uses localized templates', () => {
    const invalid = render(<LumenCharacterCount max={0} text="abc" />)

    expect(invalid.container.children).toHaveLength(0)

    const localized = render(
      <LumenCharacterCount
        locale="es"
        max={10}
        remainingLabel={{ one: 'Queda {count}', other: 'Quedan {count}' }}
        text="abc"
      />
    )

    expect(counterText(localized)).toBe('Quedan 7')
  })
})

describe('LumenErrorSummary', () => {
  const errors = {
    fields: [{ message: 'Enter your email.', name: 'email' }],
    form: ['We could not create your account.']
  }

  it('renders nothing without errors', () => {
    const root = render(<LumenErrorSummary errors={{ fields: [], form: ['   '] }} />)

    expect(root.container.children).toHaveLength(0)
  })

  it('lists form messages first and turns field errors into buttons that select the field', () => {
    const selected = vi.fn<(error: unknown) => void>()
    const root = render(<LumenErrorSummary errors={errors} onSelectError={selected} />)
    const heading = all(root, 'View').find(node => prop(node, 'accessibilityRole') === 'header')

    expect(heading ? textOf(heading) : undefined).toBe('There is a problem')
    expect(
      all(root, 'View')
        .filter(node => prop(node, 'role') === 'listitem')
        .map(textOf)
    ).toEqual(['We could not create your account.', 'Enter your email.'])

    const entry = pressable(root, 'Enter your email.')

    expect(prop(entry, 'accessibilityRole')).toBe('button')
    expect(prop(entry, 'hitSlop')).toEqual({ bottom: 12, top: 12 })

    invoke(entry, 'onPress')

    expect(selected).toHaveBeenCalledWith({ message: 'Enter your email.', name: 'email' })
  })

  it('keeps entries as text without a selection handler', () => {
    const root = render(<LumenErrorSummary errors={errors} heading="Fix these" />)

    expect(all(root, 'Pressable')).toHaveLength(0)
    expect(textOf(root.container)).toContain('Fix these')
  })

  it('moves accessibility focus to the heading when it first renders with errors', () => {
    const root = render(<LumenErrorSummary errors={errors} />)
    const heading = all(root, 'View').find(node => prop(node, 'accessibilityRole') === 'header')

    if (!heading) throw new Error('Missing heading')

    expect(prop(heading, 'tabIndex')).toBe(-1)
    expect(native.focus).toHaveBeenCalledWith('header')
    expect(native.focus).toHaveBeenCalledTimes(1)
    expect(native.sendEvent.mock.calls[0]?.[1]).toBe('focus')
  })

  it('draws no browser focus ring on the web heading', () => {
    native.platform.OS = 'web'

    const root = render(<LumenErrorSummary errors={errors} />)
    const heading = all(root, 'View').find(node => prop(node, 'accessibilityRole') === 'header')

    if (!heading) throw new Error('Missing heading')

    expect(styleOf(heading)).toEqual({ outlineStyle: 'solid', outlineWidth: 0 })
  })

  it('moves focus again each time errors return, but not while they only change', () => {
    const root = render(<LumenErrorSummary errors={null} />)

    expect(native.focus).not.toHaveBeenCalled()

    rerender(root, <LumenErrorSummary errors={errors} />)

    expect(native.focus).toHaveBeenCalledTimes(1)

    rerender(root, <LumenErrorSummary errors={{ ...errors, form: [] }} />)

    expect(native.focus).toHaveBeenCalledTimes(1)

    rerender(root, <LumenErrorSummary errors={null} />)
    rerender(root, <LumenErrorSummary errors={errors} />)

    expect(native.focus).toHaveBeenCalledTimes(2)
  })

  it('keeps focus where it is when focusOnAppear is off', () => {
    const quiet = render(<LumenErrorSummary errors={errors} focusOnAppear={false} />)

    rerender(quiet, <LumenErrorSummary errors={[]} focusOnAppear={false} />)
    rerender(quiet, <LumenErrorSummary errors={errors} focusOnAppear={false} />)

    expect(native.focus).not.toHaveBeenCalled()
  })

  it('focuses once after a Strict Mode effect replay cancels the first frame', () => {
    const frames = new Map<number, (time: number) => void>()
    let nextFrame = 0

    vi.stubGlobal('requestAnimationFrame', (callback: (time: number) => void): number => {
      nextFrame += 1

      frames.set(nextFrame, callback)

      return nextFrame
    })

    vi.stubGlobal('cancelAnimationFrame', (frame: number) => {
      frames.delete(frame)
    })

    render(
      <StrictMode>
        <LumenErrorSummary errors={errors} />
      </StrictMode>
    )

    expect(native.focus).not.toHaveBeenCalled()

    act(() => {
      for (const callback of frames.values()) callback(0)
    })

    expect(native.focus).toHaveBeenCalledTimes(1)
  })
})

describe('LumenFilterBar', () => {
  const filters = [
    { id: 'status', label: 'Status', value: 'Active' },
    { id: 'owner', label: 'Owner', value: 'Me' }
  ]

  const bar = (props: Partial<LumenFilterBarProps> = {}): ReactElement => (
    <LumenFilterBar filters={filters} onRemoveFilter={() => undefined} {...props}>
      {createElement('Control', { key: 'search' })}
      {createElement('Control', { key: 'view' })}
    </LumenFilterBar>
  )

  it('removes filters through named buttons and resets while filters are active', () => {
    const removed = vi.fn<(id: string) => void>()
    const reset = vi.fn<() => void>()
    const root = render(bar({ onRemoveFilter: removed, onReset: reset }))

    invoke(pressable(root, 'Remove Status: Active'), 'onPress')

    expect(removed).toHaveBeenCalledWith('status')

    const resetButton = all(root, 'Pressable').find(node => textOf(node) === 'Reset filters')

    if (!resetButton) throw new Error('Missing reset')

    invoke(resetButton, 'onPress')

    expect(reset).toHaveBeenCalledTimes(1)

    rerender(root, bar({ filters: [], onReset: reset }))

    expect(all(root, 'Pressable').some(node => textOf(node) === 'Reset filters')).toBe(false)
  })

  it('keeps the first filter for a repeated id instead of throwing', () => {
    const repeated = [...filters, { id: 'status', label: 'Status', value: 'Archived' }]
    const root = render(bar({ filters: repeated }))

    expect(
      all(root, 'Pressable')
        .map(node => prop(node, 'accessibilityLabel'))
        .filter(label => typeof label === 'string' && label.startsWith('Remove'))
    ).toEqual(['Remove Status: Active', 'Remove Owner: Me'])
  })

  it('uses a custom remove label and plain pills without a remove handler', () => {
    const labelled = render(bar({ removeLabel: filter => `Quitar ${filter.label}` }))

    expect(pressable(labelled, 'Quitar Owner')).toBeDefined()

    const plain = render(<LumenFilterBar filters={filters} />)

    expect(all(plain, 'Pressable').map(node => prop(node, 'accessibilityLabel'))).toEqual(['Filters'])
    expect(textOf(plain.container)).toContain('Status: Active')
  })

  it('turns removal and reset off and marks the bar busy while pending', () => {
    const root = render(bar({ onReset: () => undefined, pending: true }))
    const group = all(root, 'View').find(node => prop(node, 'role') === 'group')

    expect(prop(group ?? root.container, 'aria-busy')).toBe(true)
    expect(prop(pressable(root, 'Remove Owner: Me'), 'disabled')).toBe(true)
    const reset = all(root, 'Pressable').find(node => textOf(node) === 'Reset filters')

    expect(reset ? prop(reset, 'disabled') : undefined).toBe(true)
    expect(prop(pressable(root, 'Remove Owner: Me'), 'hitSlop')).toEqual({ bottom: 8, top: 8 })
  })

  it('exposes the expanded state and shows the controls only while open', () => {
    const changed = vi.fn<(open: boolean) => void>()
    const root = render(bar({ onOpenChange: changed }))

    expect(prop(pressable(root, 'Filters'), 'accessibilityState')).toEqual({ expanded: true })
    expect(all(root, 'Control')).toHaveLength(2)

    invoke(pressable(root, 'Filters'), 'onPress')

    expect(changed).toHaveBeenCalledWith(false)
    expect(prop(pressable(root, 'Filters'), 'aria-expanded')).toBe(false)
    expect(all(root, 'Control')).toHaveLength(0)

    const controlled = render(bar({ onOpenChange: changed, open: true }))

    invoke(pressable(controlled, 'Filters'), 'onPress')

    expect(all(controlled, 'Control')).toHaveLength(2)

    const closed = render(bar({ defaultOpen: false }))

    expect(all(closed, 'Control')).toHaveLength(0)
  })

  it('announces a changed result label but not the first one', () => {
    const root = render(bar({ resultLabel: '24 results' }))

    expect(textOf(root.container)).toContain('24 results')
    expect(native.announce).not.toHaveBeenCalled()

    rerender(root, bar({ resultLabel: '12 results' }))

    expect(native.announce).toHaveBeenCalledWith('12 results', { queue: true })
  })
})
