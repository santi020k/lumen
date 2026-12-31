import {
  act,
  createContext,
  createElement,
  createRef,
  type ReactElement,
  type ReactNode,
  type Ref,
  use,
  useImperativeHandle
} from 'react'
import type { HostInstance } from 'react-native'
import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, beforeEach, describe, expect, test as it, test, vi } from 'vitest'

import { LumenControlContentContext, useLumenControlContentColor } from './control-content-context.js'
import {
  LumenCheckboxCard,
  LumenCheckboxGroup,
  LumenRadioCardGroup,
  LumenToggleButton,
  LumenToggleGroup
} from './everyday-controls.js'
import {
  LumenAccordion,
  type LumenAccordionItem,
  LumenDescriptions,
  LumenStatusDot,
  LumenTagGroup
} from './everyday-data.js'
import { LumenPopover } from './popover-components.js'
import { LumenProvider } from './provider.js'
import { resolveLumenCardBorderColor } from './recipes.js'
import { LumenHeadphonesIconGraphic } from './static-icons/headphones.generated.js'
import { LumenSectionHeader } from './structured-components.js'
import { createLumenTheme } from './theme.js'
import { LumenThemeContext, useLumenTheme } from './theme-context.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
interface NativeHandle {
  focus: () => void
  measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) => void
}
interface NativeProps {
  ref?: Ref<NativeHandle>
  children?: ReactNode | ((state: { pressed: boolean }) => ReactNode)
  [key: string]: unknown
}
const native = vi.hoisted(() => ({
  platform: { OS: 'ios' },
  reduced: true,
  focus: vi.fn(),
  announce: vi.fn(),
  animationStart: vi.fn(),
  animationStop: vi.fn(),
  appState: { currentState: 'active', listener: (_state: string): void => undefined },
  back: { listeners: new Set<() => boolean>() },
  dimensions: { listeners: new Set<() => void>() },
  measurement: { deferred: false, pending: new Set<(x: number, y: number, width: number, height: number) => void>() }
}))
vi.mock('react-native', () => {
  const host =
    (name: string) =>
    (props: NativeProps): ReactElement => {
      useImperativeHandle(props.ref, () => ({
        focus: () => {
          native.focus(props.accessibilityLabel ?? props.testID)
        },
        measureInWindow: callback => {
          if (native.measurement.deferred) native.measurement.pending.add(callback)
          else callback(30, 80, 100, 44)
        }
      }))
      const { children, ...hostProps } = props
      return createElement(name, hostProps, typeof children === 'function' ? children({ pressed: false }) : children)
    }
  class Value {
    setValue = vi.fn<(value: number) => void>()
    interpolate(config: { outputRange: readonly (number | string)[] }): readonly (number | string)[] {
      return config.outputRange
    }
  }
  const animation = (): { start: () => void; stop: () => void } => ({
    start: native.animationStart,
    stop: native.animationStop
  })
  return {
    View: host('View'),
    Text: host('Text'),
    Pressable: host('Pressable'),
    ScrollView: host('ScrollView'),
    Modal: host('Modal'),
    Platform: native.platform,
    useColorScheme: () => 'light',
    I18nManager: { isRTL: false },
    useWindowDimensions: () => ({ width: 390, height: 844 }),
    Dimensions: {
      addEventListener: (_name: string, listener: () => void) => {
        native.dimensions.listeners.add(listener)
        return {
          remove: () => {
            native.dimensions.listeners.delete(listener)
          }
        }
      }
    },
    StyleSheet: { hairlineWidth: 1 },
    Animated: {
      Value,
      View: host('AnimatedView'),
      timing: animation,
      loop: animation,
      sequence: animation,
      spring: animation
    },
    Easing: { bezier: () => (value: number) => value },
    AccessibilityInfo: {
      sendAccessibilityEvent: native.focus,
      announceForAccessibilityWithOptions: native.announce,
      announceForAccessibility: native.announce
    },
    AppState: {
      get currentState() {
        return native.appState.currentState
      },
      addEventListener: (_name: string, listener: (state: string) => void) => {
        native.appState.listener = listener
        return {
          remove: () => {
            native.appState.listener = () => undefined
          }
        }
      }
    },
    BackHandler: {
      addEventListener: (_name: string, listener: () => boolean) => {
        native.back.listeners.add(listener)
        return { remove: () => native.back.listeners.delete(listener) }
      }
    }
  }
})
vi.mock('./primitives.js', () => ({
  LumenText: (props: Record<string, unknown>) => createElement('Text', props),
  LumenIcon: (props: Record<string, unknown>) => createElement('Icon', props)
}))
vi.mock('./glyph-icon.js', () => ({ LumenGlyphIcon: (props: Record<string, unknown>) => createElement('Icon', props) }))
vi.mock('./rotating-glyph.js', () => ({
  LumenRotatingGlyph: (props: Record<string, unknown>) => createElement('Icon', props)
}))
vi.mock('./reduced-motion.js', () => ({ useLumenReducedMotion: () => native.reduced }))
vi.mock('react-native-svg', () => ({ Path: 'Path', Svg: 'Svg' }))
const roots: Root[] = []
const render = (element: ReactElement): Root => {
  const root = createRoot({ textComponentTypes: ['Text'] })
  roots.push(root)
  act(() => {
    root.render(element)
  })
  return root
}
const property = (node: TestInstance, key: string): unknown => {
  const props: Record<string, unknown> = node.props
  return props[key]
}
const nodes = (root: Root, type: string): TestInstance[] => root.container.queryAll(node => node.type === type)
const control = (root: Root, label: string): TestInstance => {
  const result = nodes(root, 'Pressable').find(node => property(node, 'accessibilityLabel') === label)
  if (!result) throw new Error(`Missing ${label}`)
  return result
}
const invoke = (node: TestInstance, name: string, ...args: readonly unknown[]): void => {
  const callback = property(node, name)
  if (typeof callback !== 'function') throw new Error(`Missing ${name}`)
  act(() => {
    Reflect.apply(callback, undefined, args)
  })
}
const contents = (node: TestInstance): string =>
  node.children.map(child => (typeof child === 'string' ? child : contents(child))).join('')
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
  native.reduced = true
  native.appState.currentState = 'active'
  vi.useRealTimers()
  native.back.listeners.clear()
  native.dimensions.listeners.clear()
  native.measurement.pending.clear()
  native.measurement.deferred = false
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

describe('everyday selection', () => {
  it('an uncontrolled toggle updates native checked state; a controlled toggle only requests changes', () => {
    const changed = vi.fn()
    const root = render(<LumenToggleButton label="Bold" onPressedChange={changed} />)
    invoke(control(root, 'Bold'), 'onPress')
    expect(property(control(root, 'Bold'), 'accessibilityState')).toEqual({ checked: true, disabled: false })
    expect(changed).toHaveBeenLastCalledWith(true)
    act(() => {
      root.render(<LumenToggleButton label="Bold" pressed={false} onPressedChange={changed} />)
    })
    invoke(control(root, 'Bold'), 'onPress')
    expect(property(control(root, 'Bold'), 'accessibilityState')).toEqual({ checked: false, disabled: false })
  })
  it('web toggles report aria-pressed and disabled toggles cannot change', () => {
    native.platform.OS = 'web'
    const changed = vi.fn()
    const root = render(<LumenToggleButton label="Bold" pressed disabled onPressedChange={changed} />)
    expect(property(control(root, 'Bold'), 'aria-pressed')).toBe(true)
    invoke(control(root, 'Bold'), 'onPress')
    expect(changed).not.toHaveBeenCalled()
  })
  it('toggle groups preserve independent selections', () => {
    const changed = vi.fn()
    const root = render(
      <LumenToggleGroup
        label="Formatting"
        defaultValue={['bold']}
        items={[
          { value: 'bold', label: 'Bold' },
          { value: 'italic', label: 'Italic' }
        ]}
        onValueChange={changed}
      />
    )
    invoke(control(root, 'Italic'), 'onPress')
    expect(changed).toHaveBeenLastCalledWith(['bold', 'italic'])
    invoke(control(root, 'Bold'), 'onPress')
    expect(changed).toHaveBeenLastCalledWith(['italic'])
  })
  it('checkbox groups retain host-owned selection and disable individual choices', () => {
    const changed = vi.fn()
    const root = render(
      <LumenCheckboxGroup
        label="Channels"
        value={['email']}
        onValueChange={changed}
        options={[
          { value: 'email', label: 'Email' },
          { value: 'sms', label: 'SMS', disabled: true }
        ]}
        errorMessage="Choose a channel"
      />
    )
    invoke(control(root, 'Email'), 'onPress')
    expect(changed).toHaveBeenLastCalledWith([])
    invoke(control(root, 'SMS'), 'onPress')
    expect(changed).toHaveBeenCalledTimes(1)
    expect(property(control(root, 'Email'), 'accessibilityState')).toEqual({ checked: true, disabled: false })
    expect(property(control(root, 'Email'), 'accessibilityHint')).toBe('Channels. Choose a channel')
  })
  it('a selection card is one checkbox with its description as a hint', () => {
    const changed = vi.fn()
    const root = render(
      <LumenCheckboxCard label="Support" description="Next business day" checked={false} onCheckedChange={changed} />
    )
    expect(nodes(root, 'Pressable')).toHaveLength(1)
    expect(property(control(root, 'Support'), 'accessibilityRole')).toBe('checkbox')
    expect(property(control(root, 'Support'), 'accessibilityHint')).toBe('Next business day')
    invoke(control(root, 'Support'), 'onPress')
    expect(changed).toHaveBeenCalledWith(true)
  })
  it('a selection card label keeps ink text inside inherited content color, as on web', () => {
    const theme = createLumenTheme('light')
    const root = render(
      <LumenThemeContext value={theme}>
        <LumenControlContentContext value="#123456">
          <LumenCheckboxCard label="Support" checked={false} onCheckedChange={() => undefined} />
        </LumenControlContentContext>
      </LumenThemeContext>
    )
    const label = nodes(root, 'Text').find(node => contents(node) === 'Support')
    if (!label) throw new Error('Missing selection card label')
    expect(property(label, 'style')).toMatchObject({ color: theme.colors.ink })
  })
  it('vertical selection groups stack full-width options and only horizontal groups wrap', () => {
    const options = [
      { value: 'one', label: 'One' },
      { value: 'two', label: 'Two' }
    ]
    const styles = (root: Root): unknown[] => nodes(root, 'View').map(node => property(node, 'style'))
    const vertical = render(
      <>
        <LumenCheckboxGroup label="Channels" options={options} value={[]} onValueChange={() => undefined} />
        <LumenRadioCardGroup label="Plan" options={options} value="one" onValueChange={() => undefined} />
      </>
    )
    const horizontal = render(
      <LumenRadioCardGroup
        label="Plan"
        orientation="horizontal"
        options={options}
        value="one"
        onValueChange={() => undefined}
      />
    )
    expect(styles(vertical)).toContainEqual({ flexDirection: 'column', flexWrap: 'nowrap', gap: 12 })
    expect(styles(vertical)).not.toContainEqual(expect.objectContaining({ flexDirection: 'column', flexWrap: 'wrap' }))
    expect(styles(horizontal)).toContainEqual({ flexDirection: 'row', flexWrap: 'wrap', gap: 12 })
  })
  it('selection cards align to the top and centre the indicator and icon on the first label line, as on web', () => {
    const theme = createLumenTheme('light')
    const root = render(
      <LumenThemeContext value={theme}>
        <LumenCheckboxCard
          label="Support"
          description="Next business day"
          icon={LumenHeadphonesIconGraphic}
          checked={false}
          onCheckedChange={() => undefined}
        />
      </LumenThemeContext>
    )
    const cardStyle = property(control(root, 'Support'), 'style')
    if (typeof cardStyle !== 'function') throw new Error('Missing selection card style')
    const resolved: unknown = Reflect.apply(cardStyle, undefined, [{ pressed: false }])
    expect(resolved).toContainEqual(expect.objectContaining({ alignItems: 'flex-start' }))
    const firstLine = theme.fontSizes.md * 1.5
    const indicator = nodes(root, 'View').find(node => property(node, 'accessibilityElementsHidden') === true)
    if (!indicator) throw new Error('Missing selection indicator')
    expect(property(indicator, 'style')).toMatchObject({ width: 18, height: 18, marginTop: (firstLine - 18) / 2 })
    const icon = nodes(root, 'Icon').find(node => property(node, 'icon') === LumenHeadphonesIconGraphic)
    if (!icon) throw new Error('Missing selection card icon')
    expect(property(icon, 'style')).toEqual({ marginTop: (firstLine - 20) / 2 })
  })
  it('selection card descriptions use ink-soft 14px text while marks stay on the label line, as on web', () => {
    const theme = createLumenTheme('light')
    const root = render(
      <LumenThemeContext value={theme}>
        <LumenCheckboxCard
          label="Support"
          description="Next business day"
          checked={false}
          onCheckedChange={() => undefined}
        />
        <LumenRadioCardGroup
          label="Plan"
          options={[{ value: 'one', label: 'One', description: 'Billed monthly' }]}
          value="one"
          onValueChange={() => undefined}
        />
      </LumenThemeContext>
    )
    for (const text of ['Next business day', 'Billed monthly']) {
      const description = nodes(root, 'Text').find(node => contents(node) === text)
      if (!description) throw new Error(`Missing ${text}`)
      expect(property(description, 'tone')).toBe('soft')
      expect(property(description, 'style')).toEqual({
        fontSize: theme.fontSizes.sm,
        lineHeight: theme.fontSizes.sm * 1.5
      })
    }
    const marks = nodes(root, 'View').filter(node => property(node, 'accessibilityElementsHidden') === true)
    expect(marks).toHaveLength(2)
    for (const mark of marks)
      expect(property(mark, 'style')).toMatchObject({ marginTop: (theme.fontSizes.md * 1.5 - 18) / 2 })
  })
  it('selection card marks use brand like web accent-color while standalone checkboxes keep brand-solid', () => {
    const theme = createLumenTheme('light')
    const root = render(
      <LumenThemeContext value={theme}>
        <LumenCheckboxCard label="Support" checked onCheckedChange={() => undefined} />
        <LumenRadioCardGroup
          label="Plan"
          options={[{ value: 'one', label: 'One' }]}
          value="one"
          onValueChange={() => undefined}
        />
        <LumenCheckboxGroup
          label="Channels"
          options={[{ value: 'email', label: 'Email' }]}
          value={['email']}
          onValueChange={() => undefined}
        />
      </LumenThemeContext>
    )
    const marks = nodes(root, 'View')
      .filter(node => property(node, 'accessibilityElementsHidden') === true)
      .map(node => property(node, 'style'))
    const brand = { backgroundColor: theme.colors.brand, borderColor: theme.colors.brand }
    expect(theme.colors.brand).not.toBe(theme.colors.brandSolid)
    expect(marks).toHaveLength(3)
    const [cardMark, radioCardMark, checkboxMark] = marks
    expect(cardMark).toMatchObject(brand)
    expect(radioCardMark).toMatchObject(brand)
    expect(checkboxMark).toMatchObject({
      backgroundColor: theme.colors.brandSolid,
      borderColor: theme.colors.brandSolid
    })
  })
  it('group descriptions and errors use 14px helper text so they never outrank the group label', () => {
    const theme = createLumenTheme('light')
    const root = render(
      <LumenThemeContext value={theme}>
        <LumenCheckboxGroup
          label="Channels"
          description="Choose where to receive updates."
          errorMessage="Choose a channel"
          options={[{ value: 'email', label: 'Email' }]}
          value={[]}
          onValueChange={() => undefined}
        />
        <LumenRadioCardGroup
          label="Plan"
          errorMessage="Choose a plan"
          options={[{ value: 'one', label: 'One' }]}
          value="one"
          onValueChange={() => undefined}
        />
      </LumenThemeContext>
    )
    const helper = { fontSize: theme.fontSizes.sm, lineHeight: theme.fontSizes.sm * 1.5 }
    for (const text of ['Choose where to receive updates.', 'Choose a channel', 'Choose a plan']) {
      const node = nodes(root, 'Text').find(entry => contents(entry) === text)
      if (!node) throw new Error(`Missing ${text}`)
      expect([property(node, 'style')].flat()).toContainEqual(helper)
    }
  })
  it('radio cards move and select with arrow keys while skipping disabled choices', () => {
    native.platform.OS = 'web'
    const changed = vi.fn()
    const root = render(
      <LumenRadioCardGroup
        label="Shipping"
        value="one"
        onValueChange={changed}
        options={[
          { value: 'one', label: 'One' },
          { value: 'two', label: 'Two', disabled: true },
          { value: 'three', label: 'Three' }
        ]}
      />
    )
    invoke(control(root, 'One'), 'onKeyDown', {
      nativeEvent: { key: 'ArrowRight' },
      defaultPrevented: false,
      preventDefault: vi.fn()
    })
    expect(changed).toHaveBeenCalledWith('three')
    expect(native.focus).toHaveBeenCalled()
  })
})

test('accordion variants use the web disclosure inset: card 16, flush 4, hairline 0', () => {
  const items = [{ value: 'one', title: 'One' }]
  for (const [variant, inset] of [
    ['default', 16],
    ['flush', 4],
    ['hairline', 0]
  ] as const) {
    const root = render(
      <LumenAccordion variant={variant} defaultValue={['one']} items={items} renderContent={() => 'Body'} />
    )
    expect(property(control(root, 'One'), 'style')).toMatchObject({ paddingHorizontal: inset, paddingVertical: 16 })
    expect(nodes(root, 'View').map(node => property(node, 'style'))).toContainEqual({
      paddingHorizontal: inset,
      paddingBottom: 16
    })
  }
})

test('with reduced motion, accordion text mounts lazily and disappears immediately on close', () => {
  const content = vi.fn((item: LumenAccordionItem) => (item.value === 'one' ? item.title : 2))
  const root = render(
    <LumenAccordion
      items={[
        { value: 'one', title: 'One' },
        { value: 'two', title: 'Two' }
      ]}
      defaultValue={['one']}
      renderContent={content}
    />
  )
  const bodies = (): string[] =>
    nodes(root, 'Text')
      .filter(node => property(node, 'tone') === 'soft')
      .map(contents)
  expect(content).not.toHaveBeenCalledWith({ value: 'two', title: 'Two' })
  expect(bodies()).toEqual(['One'])
  invoke(control(root, 'Two'), 'onPress')
  expect(bodies()).toEqual(['One', '2'])
  invoke(control(root, 'One'), 'onPress')
  expect(bodies()).toEqual(['2'])
})

test('flush accordion markers keep their space and fill with the brand color only when open', () => {
  const theme = createLumenTheme('light')
  const root = render(
    <LumenThemeContext value={theme}>
      <LumenAccordion variant="flush" items={[{ value: 'one', title: 'One' }]} renderContent={() => 'Body'} />
    </LumenThemeContext>
  )
  const marker = (): unknown => {
    const first = control(root, 'One').children[0]
    if (!first || typeof first === 'string') throw new Error('Missing flush marker')
    return property(first, 'style')
  }
  expect(marker()).toMatchObject({ width: 3, height: 20, backgroundColor: 'transparent' })
  invoke(control(root, 'One'), 'onPress')
  expect(marker()).toMatchObject({ width: 3, height: 20, backgroundColor: theme.colors.brand })
})

test('the accordion plus turns into a minus as the panel opens', () => {
  const root = render(
    <LumenAccordion icon="plus" items={[{ value: 'one', title: 'One' }]} renderContent={() => 'Body'} />
  )
  const degrees = (): unknown[] => nodes(root, 'Icon').map(node => property(node, 'degrees'))
  expect(degrees()).toEqual([undefined, 90])
  invoke(control(root, 'One'), 'onPress')
  expect(degrees()).toEqual([undefined, 0])
  invoke(control(root, 'One'), 'onPress')
  expect(degrees()).toEqual([undefined, 90])
})

test('single accordions close siblings and do not render collapsed or disabled content', () => {
  const content = vi.fn((item: LumenAccordionItem) => item.title)
  const root = render(
    <LumenAccordion
      type="single"
      items={[
        { value: 'one', title: 'One' },
        { value: 'two', title: 'Two' },
        { value: 'disabled', title: 'Disabled', disabled: true }
      ]}
      renderContent={content}
    />
  )
  expect(content).not.toHaveBeenCalled()
  invoke(control(root, 'One'), 'onPress')
  expect(property(control(root, 'One'), 'accessibilityState')).toMatchObject({ expanded: true })
  expect(property(control(root, 'One'), 'aria-expanded')).toBe(true)
  expect(property(control(root, 'Disabled'), 'aria-disabled')).toBe(true)
  invoke(control(root, 'Two'), 'onPress')
  expect(property(control(root, 'One'), 'accessibilityState')).toMatchObject({ expanded: false })
  invoke(control(root, 'Disabled'), 'onPress')
  expect(property(control(root, 'Two'), 'accessibilityState')).toMatchObject({ expanded: true })
  invoke(control(root, 'Two'), 'onPress')
  expect(property(control(root, 'Two'), 'accessibilityState')).toMatchObject({ expanded: false })
})

test('switching an accordion to single mode normalizes unknown and reverse-ordered values by item order', () => {
  const items = [
    { value: 'one', title: 'One' },
    { value: 'two', title: 'Two' }
  ]
  const changed = vi.fn()
  const tree = (type: 'single' | 'multiple'): ReactElement => (
    <LumenAccordion
      type={type}
      items={items}
      value={['missing', 'two', 'one']}
      onValueChange={changed}
      renderContent={item => item.title}
    />
  )
  const root = render(tree('multiple'))
  expect(property(control(root, 'Two'), 'accessibilityState')).toMatchObject({ expanded: true })
  act(() => {
    root.render(tree('single'))
  })
  expect(property(control(root, 'One'), 'accessibilityState')).toMatchObject({ expanded: true })
  expect(property(control(root, 'Two'), 'accessibilityState')).toMatchObject({ expanded: false })
  invoke(control(root, 'One'), 'onPress')
  expect(changed).toHaveBeenLastCalledWith([])
  invoke(control(root, 'Two'), 'onPress')
  expect(changed).toHaveBeenLastCalledWith(['two'])
})

test('multiple accordions preserve temporarily hidden expansion values in controlled updates', () => {
  const changed = vi.fn()
  const root = render(
    <LumenAccordion
      items={[
        { value: 'one', title: 'One' },
        { value: 'two', title: 'Two' }
      ]}
      value={['remote', 'one']}
      onValueChange={changed}
      renderContent={item => item.title}
    />
  )
  invoke(control(root, 'Two'), 'onPress')
  expect(changed).toHaveBeenCalledWith(['remote', 'one', 'two'])
})

test.each([
  [
    'LumenAccordion',
    () => (
      <LumenAccordion
        type="single"
        items={[
          { value: 'same', title: 'One' },
          { value: 'same', title: 'Two' }
        ]}
        renderContent={() => 'Content'}
      />
    )
  ],
  [
    'LumenToggleGroup',
    () => (
      <LumenToggleGroup
        label="Format"
        items={[
          { value: 'same', label: 'One' },
          { value: 'same', label: 'Two' }
        ]}
      />
    )
  ],
  [
    'LumenCheckboxGroup',
    () => (
      <LumenCheckboxGroup
        label="Options"
        value={[]}
        onValueChange={() => undefined}
        options={[
          { value: 'same', label: 'One' },
          { value: 'same', label: 'Two' }
        ]}
      />
    )
  ],
  [
    'LumenRadioCardGroup',
    () => (
      <LumenRadioCardGroup
        label="Options"
        value="same"
        onValueChange={() => undefined}
        options={[
          { value: 'same', label: 'One' },
          { value: 'same', label: 'Two' }
        ]}
      />
    )
  ],
  [
    'LumenTagGroup',
    () => (
      <LumenTagGroup
        label="Topics"
        tags={[
          { value: 'same', label: 'One' },
          { value: 'same', label: 'Two' }
        ]}
      />
    )
  ],
  [
    'LumenDescriptions',
    () => (
      <LumenDescriptions
        items={[
          { label: 'Same', value: 'One' },
          { label: 'Same', value: 'Two' }
        ]}
      />
    )
  ]
] satisfies readonly (readonly [string, () => ReactElement])[])(
  '%s rejects duplicate collection values',
  (name, element) => {
    expect(() => render(element())).toThrow(`${name} values must be unique.`)
  }
)

test('tags request removal without deleting host data, then restore focus when the host updates', () => {
  const remove = vi.fn()
  const root = render(
    <LumenTagGroup
      label="Topics"
      tags={[
        { value: 'one', label: 'One' },
        { value: 'two', label: 'Two' }
      ]}
      onRemove={remove}
    />
  )
  invoke(control(root, 'Remove One'), 'onPress')
  expect(remove).toHaveBeenCalledWith('one')
  expect(control(root, 'Remove One')).toBeDefined()
  act(() => {
    root.render(<LumenTagGroup label="Topics" tags={[{ value: 'two', label: 'Two' }]} onRemove={remove} />)
  })
  expect(native.focus).toHaveBeenCalled()
})

test('tag focus follows surviving neighbors when the host batches several removals', () => {
  const remove = vi.fn()
  const tags = ['A', 'B', 'C', 'D'].map(value => ({ value, label: value }))
  const root = render(<LumenTagGroup label="Topics" tags={tags} onRemove={remove} />)
  invoke(control(root, 'Remove B'), 'onPress')
  act(() => {
    root.render(<LumenTagGroup label="Topics" tags={tags.slice(2)} onRemove={remove} />)
  })
  expect(native.focus).toHaveBeenCalledWith('Remove C')
  expect(native.focus).not.toHaveBeenCalledWith('Remove D')
})

test('tag focus returns to the group when replacements have no surviving prior neighbor', () => {
  const remove = vi.fn()
  const root = render(<LumenTagGroup label="Topics" tags={[{ value: 'old', label: 'Old' }]} onRemove={remove} />)
  invoke(control(root, 'Remove Old'), 'onPress')
  act(() => {
    root.render(<LumenTagGroup label="Topics" tags={[{ value: 'new', label: 'New' }]} onRemove={remove} />)
  })
  expect(native.focus).toHaveBeenCalledWith('Topics')
  expect(native.focus).not.toHaveBeenCalledWith('Remove New')
})

test('descriptions clamp invalid columns and preserve label/detail order', () => {
  const root = render(<LumenDescriptions columns={0} items={[{ label: 'Status', value: 'Ready' }]} />)
  expect(nodes(root, 'Text').map(contents)).toEqual(['Status', 'Ready'])
})

test('description dividers use the same softened line as the frame, as on web', () => {
  const theme = createLumenTheme('light')
  const border = resolveLumenCardBorderColor(theme)
  const root = render(
    <LumenThemeContext value={theme}>
      <LumenDescriptions
        columns={2}
        items={[
          { label: 'Order', value: '#1042' },
          { label: 'Status', value: 'Processing' },
          { label: 'Delivery', value: 'December 8' }
        ]}
      />
    </LumenThemeContext>
  )
  const cells = nodes(root, 'View').filter(node => property(node, 'accessible') === true)
  expect(border).not.toBe(theme.colors.line)
  expect(cells).toHaveLength(3)
  for (const cell of cells) expect(property(cell, 'style')).toMatchObject({ borderColor: border })
})

test('description IDs preserve child state across reordered items with repeated labels', () => {
  const tree = (reversed: boolean): ReactElement => {
    const first = { id: 'first', label: 'Option', value: <LumenToggleButton label="First option" /> }
    const second = { id: 'second', label: 'Option', value: <LumenToggleButton label="Second option" /> }
    return <LumenDescriptions items={reversed ? [second, first] : [first, second]} />
  }
  const root = render(tree(false))
  invoke(control(root, 'First option'), 'onPress')
  act(() => {
    root.render(tree(true))
  })
  expect(nodes(root, 'Pressable').map(node => property(node, 'accessibilityLabel'))).toEqual([
    'Second option',
    'First option'
  ])
  expect(property(control(root, 'First option'), 'accessibilityState')).toMatchObject({ checked: true })
  expect(property(control(root, 'Second option'), 'accessibilityState')).toMatchObject({ checked: false })
})

test('descriptions reject duplicate IDs even when their labels differ', () => {
  expect(() =>
    render(
      <LumenDescriptions
        items={[
          { id: 'same', label: 'One', value: 'First' },
          { id: 'same', label: 'Two', value: 'Second' }
        ]}
      />
    )
  ).toThrow('LumenDescriptions values must be unique.')
})

test('status dots are decorative without a meaningful label and respect reduced motion', () => {
  const root = render(<LumenStatusDot pulse label=" " />)
  expect(property(nodes(root, 'View')[0] ?? root.container, 'accessibilityElementsHidden')).toBe(true)
  expect(native.animationStart).not.toHaveBeenCalled()
  act(() => {
    root.render(<LumenStatusDot label=" Connected " />)
  })
  expect(property(nodes(root, 'View')[0] ?? root.container, 'accessibilityLabel')).toBe('Connected')
})

const ViewForTest = (): ReactElement => createElement('Content')
const popoverTree = (open: boolean, changed: (open: boolean) => void): ReactElement => (
  <LumenProvider>
    <ViewForTest />
    <LumenPopover open={open} onOpenChange={changed} label="Preferences" trigger="Open">
      <ViewForTest />
    </LumenPopover>
  </LumenProvider>
)
const modal = (root: Root): TestInstance => {
  const instance = nodes(root, 'Modal')[0]
  if (!instance) throw new Error('Missing native modal')
  return instance
}

test('section help defaults to a named popover and restores focus to its trigger', () => {
  const root = render(<LumenSectionHeader title="Feedback" help={{ label: 'Help', message: 'Omit passwords.' }} />)
  const trigger = control(root, 'Help')
  expect(property(trigger, 'aria-expanded')).toBe(false)
  invoke(trigger, 'onPress')
  expect(contents(modal(root))).toContain('Omit passwords.')
  expect(property(modal(root), 'accessibilityLabel')).toBe('Help')
  invoke(modal(root), 'onRequestClose')
  expect(nodes(root, 'Modal')).toHaveLength(0)
  expect(native.focus).toHaveBeenCalledWith('Help')
})

test('popover uses a named native modal, exposes expanded state, and returns focus after close', () => {
  const changed = vi.fn()
  const root = render(popoverTree(true, changed))
  expect(property(control(root, 'Preferences'), 'accessibilityState')).toEqual({ expanded: true })
  expect(property(control(root, 'Preferences'), 'aria-expanded')).toBe(true)
  expect(property(modal(root), 'accessibilityLabel')).toBe('Preferences')
  expect(property(modal(root), 'transparent')).toBe(true)
  expect(nodes(root, 'View').some(node => property(node, 'accessibilityViewIsModal') === true)).toBe(true)
  invoke(modal(root), 'onShow')
  expect(native.focus).toHaveBeenCalledWith('Preferences')
  invoke(modal(root), 'onRequestClose')
  expect(changed).toHaveBeenLastCalledWith(false)
  const escapeTarget = nodes(root, 'View').find(node => typeof property(node, 'onAccessibilityEscape') === 'function')
  if (!escapeTarget) throw new Error('Missing accessibility escape handler')
  invoke(escapeTarget, 'onAccessibilityEscape')
  const outside = nodes(root, 'Pressable').find(node => property(node, 'accessible') === false)
  if (!outside) throw new Error('Missing outside target')
  expect(property(outside, 'aria-hidden')).toBe(true)
  invoke(outside, 'onPress')
  expect(changed).toHaveBeenCalledTimes(3)
  native.focus.mockClear()
  act(() => {
    root.render(popoverTree(false, changed))
  })
  expect(native.focus).toHaveBeenCalledWith('Preferences')
  expect(nodes(root, 'Modal')).toHaveLength(0)
  expect(nodes(root, 'Content')).toHaveLength(1)
})

test('popover respects a live motion change without replaying its entrance', () => {
  native.reduced = false
  const changed = vi.fn()
  const root = render(popoverTree(true, changed))
  expect(native.animationStart).toHaveBeenCalledTimes(1)

  native.reduced = true
  act(() => {
    root.render(popoverTree(true, changed))
  })
  expect(native.animationStop).toHaveBeenCalledTimes(1)

  native.reduced = false
  act(() => {
    root.render(popoverTree(true, changed))
  })
  expect(native.animationStart).toHaveBeenCalledTimes(1)
})

test('popover moves focus to the supplied initial control when the native modal is shown', () => {
  const ref = createRef<HostInstance>()
  const root = render(
    <LumenPopover open onOpenChange={() => undefined} label="Preferences" trigger="Open" initialFocusRef={ref}>
      <LumenCheckboxCard ref={ref} label="Daily summary" checked onCheckedChange={() => undefined} />
    </LumenPopover>
  )
  invoke(modal(root), 'onShow')
  expect(native.focus).toHaveBeenCalledWith('Daily summary')
})

test('controlled opening waits for the host update and ignores stale anchor measurements', () => {
  const changed = vi.fn()
  native.measurement.deferred = true
  const root = render(popoverTree(false, changed))
  invoke(control(root, 'Preferences'), 'onPress')
  expect(changed).toHaveBeenCalledWith(true)
  expect(nodes(root, 'Modal')).toHaveLength(0)
  act(() => {
    root.render(popoverTree(true, changed))
  })
  expect(nodes(root, 'Modal')).toHaveLength(0)
  act(() => {
    root.render(popoverTree(false, changed))
  })
  act(() => {
    for (const callback of native.measurement.pending) callback(0, 0, 100, 44)
  })
  expect(nodes(root, 'Content')).toHaveLength(1)
  expect(nodes(root, 'Modal')).toHaveLength(0)
})

test('reopening waits for a new anchor and ignores callbacks from the closed session', () => {
  native.measurement.deferred = true
  const changed = vi.fn()
  const root = render(popoverTree(true, changed))
  const closedSessionMeasurements = [...native.measurement.pending]
  native.measurement.pending.clear()
  expect(native.dimensions.listeners.size).toBe(1)

  act(() => {
    root.render(popoverTree(false, changed))
  })
  expect(native.dimensions.listeners.size).toBe(0)
  act(() => {
    root.render(popoverTree(true, changed))
  })
  expect(native.dimensions.listeners.size).toBe(1)
  act(() => {
    for (const callback of closedSessionMeasurements) callback(10, 20, 100, 44)
  })
  expect(nodes(root, 'Modal')).toHaveLength(0)

  act(() => {
    for (const callback of native.measurement.pending) callback(30, 80, 100, 44)
  })
  expect(nodes(root, 'Modal')).toHaveLength(1)
  act(() => {
    root.render(<ViewForTest />)
  })
  expect(native.dimensions.listeners.size).toBe(0)
})

test('closing clears the accepted anchor and child state before another open session', () => {
  const tree = (open: boolean): ReactElement => (
    <LumenPopover open={open} onOpenChange={() => undefined} label="Preferences" trigger="Open">
      <LumenToggleButton label="Edited preference" />
    </LumenPopover>
  )
  const root = render(tree(true))
  invoke(control(root, 'Edited preference'), 'onPress')
  expect(property(control(root, 'Edited preference'), 'accessibilityState')).toMatchObject({ checked: true })

  act(() => {
    root.render(tree(false))
  })
  native.measurement.deferred = true
  act(() => {
    root.render(tree(true))
  })
  expect(nodes(root, 'Modal')).toHaveLength(0)
  act(() => {
    for (const callback of native.measurement.pending) callback(30, 80, 100, 44)
  })
  expect(property(control(root, 'Edited preference'), 'accessibilityState')).toMatchObject({ checked: false })
})

test('open popovers retain edited child state during deferred anchor measurement and context updates', () => {
  const tree = (form: string): ReactElement => (
    <FormContext value={form}>
      <LumenPopover open onOpenChange={() => undefined} label="Preferences" trigger="Open">
        <LumenToggleButton label="Edited preference" />
        <ThemeProbe />
      </LumenPopover>
    </FormContext>
  )
  const root = render(tree('initial form'))
  invoke(control(root, 'Edited preference'), 'onPress')
  expect(property(control(root, 'Edited preference'), 'accessibilityState')).toMatchObject({ checked: true })
  const previousModal = modal(root)
  native.measurement.deferred = true
  invoke(control(root, 'Preferences'), 'onLayout')
  act(() => {
    root.render(tree('updated form'))
  })
  expect(modal(root)).toBe(previousModal)
  expect(property(control(root, 'Edited preference'), 'accessibilityState')).toMatchObject({ checked: true })
  const probe = nodes(root, 'ThemeProbe')[0]
  if (!probe) throw new Error('Missing updated context probe')
  expect(property(probe, 'form')).toBe('updated form')
  act(() => {
    for (const callback of native.measurement.pending) callback(20, 80, 100, 44)
  })
  expect(property(control(root, 'Edited preference'), 'accessibilityState')).toMatchObject({ checked: true })
})

test('window changes preserve the open panel and edited child state while its anchor is measured again', () => {
  const root = render(
    <LumenPopover open onOpenChange={() => undefined} label="Preferences" trigger="Open">
      <LumenToggleButton label="Edited preference" />
    </LumenPopover>
  )
  invoke(control(root, 'Edited preference'), 'onPress')
  const previousModal = modal(root)
  native.measurement.deferred = true
  act(() => {
    for (const listener of native.dimensions.listeners) listener()
  })
  expect(native.measurement.pending.size).toBe(1)
  expect(modal(root)).toBe(previousModal)
  expect(property(control(root, 'Edited preference'), 'accessibilityState')).toMatchObject({ checked: true })
  act(() => {
    for (const callback of native.measurement.pending) callback(60, 100, 100, 44)
  })
  expect(modal(root)).toBe(previousModal)
  expect(property(control(root, 'Edited preference'), 'accessibilityState')).toMatchObject({ checked: true })
})

test('each modal dismisses its own controlled popover and removes content on unmount', () => {
  const first = vi.fn()
  const second = vi.fn()
  const root = render(
    <LumenProvider>
      <LumenPopover open onOpenChange={first} label="First" trigger="First">
        <ViewForTest />
      </LumenPopover>
      <LumenPopover open onOpenChange={second} label="Second" trigger="Second">
        <ViewForTest />
      </LumenPopover>
    </LumenProvider>
  )
  const secondModal = nodes(root, 'Modal')[1]
  if (!secondModal) throw new Error('Missing second modal')
  invoke(secondModal, 'onRequestClose')
  expect(second).toHaveBeenCalledWith(false)
  expect(first).not.toHaveBeenCalled()
  act(() => {
    root.render(
      <LumenProvider>
        <LumenPopover open onOpenChange={first} label="First" trigger="First">
          <ViewForTest />
        </LumenPopover>
      </LumenProvider>
    )
  })
  expect(nodes(root, 'Content')).toHaveLength(1)
  invoke(modal(root), 'onRequestClose')
  expect(first).toHaveBeenCalledWith(false)
  act(() => {
    root.render(
      <LumenProvider>
        <ViewForTest />
      </LumenProvider>
    )
  })
  expect(nodes(root, 'Modal')).toHaveLength(0)
})

const FormContext = createContext('missing form')
const ThemeProbe = (): ReactElement => {
  const theme = useLumenTheme()
  const color = useLumenControlContentColor()
  const form = use(FormContext)
  return createElement('ThemeProbe', { scheme: theme.scheme, color, form })
}

test('popover preserves nested consumer contexts, local Lumen theme, and inherited content color', () => {
  const tree = (form: string): ReactElement => (
    <LumenProvider scheme="light">
      <FormContext value={form}>
        <LumenThemeContext value={createLumenTheme('dark')}>
          <LumenControlContentContext value="#123456">
            <LumenPopover open onOpenChange={() => undefined} label="Local theme" trigger="Open">
              <ThemeProbe />
            </LumenPopover>
          </LumenControlContentContext>
        </LumenThemeContext>
      </FormContext>
    </LumenProvider>
  )
  const root = render(tree('profile form'))
  const probe = nodes(root, 'ThemeProbe')[0]
  if (!probe) throw new Error('Missing theme probe')
  expect(property(probe, 'scheme')).toBe('dark')
  expect(property(probe, 'color')).toBe('#123456')
  expect(property(probe, 'form')).toBe('profile form')
  act(() => {
    root.render(tree('updated form'))
  })
  const updated = nodes(root, 'ThemeProbe')[0]
  if (!updated) throw new Error('Missing updated context probe')
  expect(property(updated, 'form')).toBe('updated form')
})

test('accordion bodies and popover panels give default text ink-soft content color, as on web', () => {
  const theme = createLumenTheme('light')
  const root = render(
    <LumenThemeContext value={theme}>
      <LumenAccordion
        defaultValue={['one']}
        items={[{ value: 'one', title: 'One' }]}
        renderContent={() => <ThemeProbe />}
      />
      <LumenPopover open onOpenChange={() => undefined} label="Details" trigger="Open">
        <ThemeProbe />
      </LumenPopover>
    </LumenThemeContext>
  )
  const probes = nodes(root, 'ThemeProbe')
  expect(probes).toHaveLength(2)
  for (const probe of probes) expect(property(probe, 'color')).toBe(theme.colors.inkSoft)
})

describe('selection tile feedback', () => {
  const tile = (checked: boolean, disabled = false): ReactElement => (
    <LumenCheckboxCard
      variant="tile"
      selectionMotion="pop"
      checked={checked}
      disabled={disabled}
      label="Support"
      onCheckedChange={() => undefined}
    />
  )

  it('pops only when selected and stops when unchecked', () => {
    native.reduced = false
    const root = render(tile(true))
    expect(native.animationStart).not.toHaveBeenCalled()
    act(() => {
      root.render(tile(false))
    })
    act(() => {
      root.render(tile(true))
    })
    expect(native.animationStart).toHaveBeenCalledTimes(1)
    act(() => {
      root.render(tile(false))
    })
    expect(native.animationStop).toHaveBeenCalledTimes(1)
    act(() => {
      root.render(tile(true, true))
    })
    expect(native.animationStart).toHaveBeenCalledTimes(1)
  })

  it('keeps selected tiles still with reduced motion', () => {
    const root = render(tile(false))
    act(() => {
      root.render(tile(true))
    })
    expect(native.animationStart).not.toHaveBeenCalled()
    expect(property(control(root, 'Support'), 'aria-checked')).toBe(true)
  })

  it('keeps radio tiles evenly sized and keyboard selectable', () => {
    native.reduced = false
    native.platform.OS = 'web'
    const changed = vi.fn()
    const group = (value: string): ReactElement => (
      <LumenRadioCardGroup
        label="Plan"
        value={value}
        variant="tile"
        selectionMotion="pop"
        orientation="horizontal"
        onValueChange={changed}
        options={[
          { label: 'One', value: 'one' },
          { label: 'Two', value: 'two' }
        ]}
      />
    )
    const root = render(group('one'))
    expect(native.animationStart).not.toHaveBeenCalled()
    const frames = nodes(root, 'AnimatedView')
    expect(frames).toHaveLength(2)
    for (const frame of frames) expect(property(frame, 'style')).toMatchObject({ flexGrow: 1, flexShrink: 1 })
    invoke(control(root, 'One'), 'onKeyDown', {
      nativeEvent: { key: 'ArrowRight' },
      defaultPrevented: false,
      preventDefault: vi.fn()
    })
    expect(changed).toHaveBeenCalledWith('two')
    act(() => {
      root.render(group('two'))
    })
    expect(native.animationStart).toHaveBeenCalledTimes(1)
  })
})
