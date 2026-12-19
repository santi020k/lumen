import { act, createElement, type ReactElement } from 'react'
import type { PressableProps } from 'react-native'

import { createRoot, type Root, type TestInstance, type TestNode } from 'test-renderer'
import { afterEach, describe, expect, expectTypeOf, test as it, vi } from 'vitest'

import { LumenNumberField } from './advanced-form-components.js'
import { LumenDateField } from './datetime-components.js'
import type { LumenIconGraphic } from './icon-primitives.js'
import { LumenMediaThumbnail } from './media-workspace-components.js'
import { LumenMenu } from './overlay-components.js'
import { LumenNavigationBar, type LumenNavigationItem } from './platform-components.js'
import { LumenIcon, LumenText } from './primitives.js'
import { LumenProvider } from './provider.js'
import { LumenBellIconGraphic } from './static-icons/bell.generated.js'
import { LumenBellRingIconGraphic } from './static-icons/bell-ring.generated.js'
import { LumenCalendarIconGraphic } from './static-icons/calendar.generated.js'
import { LumenCheckIconGraphic } from './static-icons/check.generated.js'
import { LumenClockIconGraphic } from './static-icons/clock.generated.js'
import { LumenEllipsisIconGraphic } from './static-icons/ellipsis.generated.js'
import { LumenHouseIconGraphic } from './static-icons/house.generated.js'
import { LumenMinusIconGraphic } from './static-icons/minus.generated.js'
import { LumenPlusIconGraphic } from './static-icons/plus.generated.js'
import { createLumenTheme } from './theme.js'
import { LumenTimeField } from './time-components.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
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

    setValue(next: number): void {
      this.value = next
    }

    interpolate(config: { outputRange: readonly string[] }): { outputRange: readonly string[] } {
      return { outputRange: config.outputRange }
    }
  }

  return {
    AccessibilityInfo: {
      addEventListener: () => ({ remove: () => undefined }),
      announceForAccessibilityWithOptions: () => undefined,
      isReduceMotionEnabled: () => Promise.resolve(true),
      sendAccessibilityEvent: () => undefined
    },
    ActivityIndicator: host('ActivityIndicator'),
    Animated: {
      timing: (value: Value, config: { toValue: number }) => ({
        start: () => {
          value.setValue(config.toValue)
        },
        stop: () => undefined
      }),
      Value,
      View: host('AnimatedView')
    },
    Easing: { bezier: () => (progress: number) => progress },
    I18nManager: { isRTL: false },
    KeyboardAvoidingView: host('KeyboardAvoidingView'),
    Modal: host('Modal'),
    Platform: { OS: 'ios' },
    Pressable: ({ children, style, ...props }: PressableProps): ReactElement => {
      const state = { pressed: false }

      return createElement(
        'Pressable',
        { ...props, style: typeof style === 'function' ? style(state) : style },
        typeof children === 'function' ? children(state) : children
      )
    },
    RefreshControl: host('RefreshControl'),
    ScrollView: host('ScrollView'),
    Switch: host('Switch'),
    Text: host('Text'),
    TextInput: host('TextInput'),
    View: host('View'),
    useColorScheme: () => 'light',
    useWindowDimensions: () => ({ fontScale: 1, height: 800, scale: 2, width: 400 })
  }
})
vi.mock('@react-native-community/datetimepicker', () => ({
  DateTimePickerAndroid: { dismiss: () => undefined, open: () => undefined },
  default: (props: Record<string, unknown>): ReactElement => createElement('NativeDatePicker', props)
}))
vi.mock('react-native-svg', () => {
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)

  return Object.fromEntries(
    ['Circle', 'Ellipse', 'G', 'Line', 'Path', 'Polygon', 'Polyline', 'Rect', 'Svg'].map(name => [name, host(name)])
  )
})

const theme = createLumenTheme('light')
const { colors } = theme
const roots: Root[] = []

afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })
  roots.length = 0
})

const render = async (element: ReactElement): Promise<Root> => {
  const root = createRoot()

  roots.push(root)

  // The reduced-motion preference resolves asynchronously; settle it inside act.
  await act(async () => {
    root.render(<LumenProvider theme={theme}>{element}</LumenProvider>)

    await Promise.resolve()
  })

  return root
}

const read = (instance: TestInstance, key: string): unknown => {
  const props: Record<string, unknown> = instance.props

  return props[key]
}

const flattenStyle = (entry: unknown, result: Record<string, unknown> = {}): Record<string, unknown> => {
  if (Array.isArray(entry)) {
    const items: readonly unknown[] = entry

    for (const item of items) flattenStyle(item, result)
  } else if (typeof entry === 'object' && entry !== null) {
    Object.assign(result, entry)
  }

  return result
}

const style = (instance: TestInstance): Record<string, unknown> => flattenStyle(read(instance, 'style'))

const all = (scope: Root | TestInstance, predicate: (instance: TestInstance) => boolean): TestInstance[] =>
  ('container' in scope ? scope.container : scope).queryAll(predicate)

const one = (scope: Root | TestInstance, predicate: (instance: TestInstance) => boolean): TestInstance => {
  const matches = all(scope, predicate)

  expect(matches).toHaveLength(1)

  const match = matches[0]

  if (!match) throw new Error('Missing rendered node')

  return match
}

const labelled = (scope: Root | TestInstance, label: string): TestInstance =>
  one(scope, instance => read(instance, 'accessibilityLabel') === label)

const texts = (scope: Root | TestInstance): unknown[] =>
  all(scope, instance => instance.type === 'Text').map(instance => read(instance, 'children'))

const isInstance = (node: TestNode): node is TestInstance => typeof node !== 'string'

const isSvg = (instance: TestInstance): boolean => instance.type === 'Svg'

const isHiddenIcon = (instance: TestInstance): boolean =>
  instance.type === 'View' && read(instance, 'aria-hidden') === true

const withRole =
  (role: string, label: string): ((instance: TestInstance) => boolean) =>
  instance =>
    read(instance, 'accessibilityRole') === role && read(instance, 'accessibilityLabel') === label

/** The drawing inside an icon, without the size and color props on its outer Svg. */
const artwork = (svg: TestInstance): string =>
  JSON.stringify(
    svg.children.filter(isInstance).map(child => {
      const props: Record<string, unknown> = child.props

      return { props, type: child.type }
    })
  )

const graphicArtwork = async (graphic: LumenIconGraphic): Promise<string> =>
  artwork(one(await render(createElement(graphic)), isSvg))

describe('decorative icons', () => {
  it('hide their whole subtree, like component chrome glyphs', async () => {
    const root = await render(
      <>
        <LumenIcon decorative icon={LumenCheckIconGraphic} />
        <LumenIcon icon={LumenCheckIconGraphic} label="Complete" />
      </>
    )
    const decorative = one(root, isHiddenIcon)

    expect(read(decorative, 'importantForAccessibility')).toBe('no-hide-descendants')
    expect(read(decorative, 'accessibilityElementsHidden')).toBe(true)
    expect(read(decorative, 'accessible')).toBe(false)
    expect(read(decorative, 'accessibilityLabel')).toBeUndefined()

    const informative = one(root, instance => read(instance, 'accessibilityRole') === 'image')

    expect(read(informative, 'accessibilityLabel')).toBe('Complete')
    expect(read(informative, 'aria-hidden')).toBeUndefined()
    expect(read(informative, 'importantForAccessibility')).toBe('yes')
  })
})

describe('date and time triggers', () => {
  it('end the date trigger with a muted calendar icon instead of a text caret', async () => {
    const root = await render(<LumenDateField label="Birthday" onValueChange={vi.fn()} value={null} />)
    const trigger = labelled(root, 'Birthday, Select a date')
    const icon = one(trigger, isHiddenIcon)
    const svg = one(icon, isSvg)

    expect(style(trigger)).toMatchObject({ flexDirection: 'row', gap: theme.spacing.md, minHeight: 44 })
    expect(style(icon)).toMatchObject({ height: 16, width: 16 })
    expect(read(icon, 'importantForAccessibility')).toBe('no-hide-descendants')
    expect(read(svg, 'stroke')).toBe(colors.inkMuted)
    expect(artwork(svg)).toBe(await graphicArtwork(LumenCalendarIconGraphic))
    expect(texts(trigger)).toEqual(['Select a date'])
  })

  it('draws the time trigger as a picker field with a trailing muted clock', async () => {
    const root = await render(<LumenTimeField label="Start" onValueChange={vi.fn()} value={null} />)
    const trigger = labelled(root, 'Start, Choose a time')
    const svg = one(one(trigger, isHiddenIcon), isSvg)

    expect(read(trigger, 'accessibilityRole')).toBe('button')
    expect(read(trigger, 'accessibilityState')).toEqual({ disabled: false, expanded: false })
    expect(read(trigger, 'aria-invalid')).toBeUndefined()
    expect(style(trigger)).toMatchObject({
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: theme.radii.sm,
      flexDirection: 'row',
      minHeight: 44
    })
    expect(read(svg, 'stroke')).toBe(colors.inkMuted)
    expect(artwork(svg)).toBe(await graphicArtwork(LumenClockIconGraphic))
    // An empty value reads as a muted placeholder.
    expect(style(one(trigger, instance => instance.type === 'Text'))).toMatchObject({ color: colors.inkMuted })
  })

  it('shows a chosen time in ink and marks invalid or read-only time fields', async () => {
    const value = { hour: 9, minute: 30 }
    const chosen = await render(
      <LumenTimeField is24Hour label="Start" locale="en-US" onValueChange={vi.fn()} value={value} />
    )

    expect(style(one(labelled(chosen, 'Start, 09:30'), instance => instance.type === 'Text'))).toMatchObject({
      color: colors.ink
    })

    const invalid = await render(
      <LumenTimeField errorMessage="Choose a later time" label="End" onValueChange={vi.fn()} value={null} />
    )
    const invalidTrigger = labelled(invalid, 'End, Choose a time')

    expect(read(invalidTrigger, 'aria-invalid')).toBe(true)
    expect(read(invalidTrigger, 'accessibilityHint')).toBe('Choose a later time')
    expect(style(invalidTrigger).borderColor).not.toBe(colors.line)

    const readOnly = await render(
      <LumenTimeField is24Hour label="Locked" locale="en-US" onValueChange={vi.fn()} readOnly value={value} />
    )

    // Read-only time fields keep the existing contract: the trigger cannot open a picker.
    expect(read(labelled(readOnly, 'Locked, 09:30'), 'accessibilityState')).toEqual({
      disabled: true,
      expanded: false
    })
  })
})

describe('number field stepper', () => {
  it('steps with labelled minus and plus icon buttons instead of text buttons', async () => {
    const onValueChange = vi.fn<(value: string) => void>()
    const root = await render(<LumenNumberField label="Amount" min="0" onValueChange={onValueChange} value="0" />)
    const decrease = labelled(root, 'Decrease value')
    const increase = labelled(root, 'Increase value')

    for (const button of [decrease, increase]) {
      expect(read(button, 'accessibilityRole')).toBe('button')
      // Bordered outline icon buttons share the field row at the 44pt field height and show no text.
      expect(style(button)).toMatchObject({ borderWidth: 1, height: 44, width: 44 })
      expect(all(button, instance => instance.type === 'Text')).toHaveLength(0)
    }

    expect(style(increase).backgroundColor).not.toBe('transparent')

    expect(artwork(one(decrease, isSvg))).toBe(await graphicArtwork(LumenMinusIconGraphic))
    expect(artwork(one(increase, isSvg))).toBe(await graphicArtwork(LumenPlusIconGraphic))
    expect(read(decrease, 'disabled')).toBe(true)
    expect(read(increase, 'disabled')).toBe(false)

    const press = read(increase, 'onPress')

    if (typeof press !== 'function') throw new Error('Missing increase action')

    act(() => {
      Reflect.apply(press, undefined, [])
    })

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('1')
  })
})

describe('media thumbnail selection', () => {
  it('marks a selected thumbnail with a decorative on-brand check in a brand corner badge', async () => {
    const root = await render(
      <LumenMediaThumbnail label="Landscape" onSelectionChange={vi.fn()} selected>
        <LumenText>Photo</LumenText>
      </LumenMediaThumbnail>
    )
    const button = labelled(root, 'Landscape')
    const svg = one(button, isSvg)
    const badge = one(
      button,
      instance =>
        isHiddenIcon(instance) && style(instance).backgroundColor === colors.brand && all(instance, isSvg).length === 1
    )

    expect(artwork(svg)).toBe(await graphicArtwork(LumenCheckIconGraphic))
    expect(read(svg, 'width')).toBe(14)
    expect(read(svg, 'stroke')).toBe(colors.onBrand)
    // Web `.ui-media-thumbnail[aria-pressed="true"]::before`: a 22pt brand circle with a 2pt surface ring.
    expect(style(badge)).toMatchObject({
      borderColor: colors.surface,
      borderWidth: 2,
      height: 26,
      position: 'absolute'
    })
    expect(texts(button)).not.toContain('✓ Landscape')
  })

  it('draws no check while unselected', async () => {
    const root = await render(
      <LumenMediaThumbnail label="Portrait" onSelectionChange={vi.fn()} selected={false}>
        <LumenText>Photo</LumenText>
      </LumenMediaThumbnail>
    )
    const button = labelled(root, 'Portrait')

    expect(all(button, isSvg)).toHaveLength(0)
    expect(texts(button)).toContain('Portrait')
  })
})

describe('menu trigger', () => {
  it('gives icon-only triggers a centered 44pt touch target', async () => {
    const root = await render(
      <LumenMenu
        accessibilityLabel="More actions"
        items={[{ label: 'Duplicate', onPress: vi.fn() }]}
        trigger={<LumenIcon icon={LumenEllipsisIconGraphic} />}
      />
    )
    const trigger = one(root, withRole('button', 'More actions'))

    expect(style(trigger)).toEqual({ alignItems: 'center', justifyContent: 'center', minHeight: 44, minWidth: 44 })
    // The unlabelled icon is decorative; the trigger carries the accessible name.
    expect(all(trigger, isHiddenIcon)).toHaveLength(1)
  })
})

describe('navigation item icons', () => {
  const items: readonly LumenNavigationItem[] = [
    { icon: LumenHouseIconGraphic, label: 'Home', value: 'home' },
    { icon: LumenBellIconGraphic, label: 'Updates', selectedIcon: LumenBellRingIconGraphic, value: 'updates' },
    { icon: LumenCheckIconGraphic, label: 'Done', value: 'done' }
  ]

  const destinationArtwork = (root: Root, label: string): string =>
    artwork(one(one(root, withRole('tab', label)), isSvg))

  it('draws each destination graphic and swaps to the selected graphic', async () => {
    const root = await render(<LumenNavigationBar items={items} onValueChange={vi.fn()} value="updates" />)

    expect(destinationArtwork(root, 'Home')).toBe(await graphicArtwork(LumenHouseIconGraphic))
    expect(destinationArtwork(root, 'Updates')).toBe(await graphicArtwork(LumenBellRingIconGraphic))
    expect(destinationArtwork(root, 'Done')).toBe(await graphicArtwork(LumenCheckIconGraphic))

    const resting = await render(<LumenNavigationBar items={items} onValueChange={vi.fn()} value="home" />)

    expect(destinationArtwork(resting, 'Updates')).toBe(await graphicArtwork(LumenBellIconGraphic))
  })

  it('takes graphics rather than catalog names', () => {
    expectTypeOf<{ icon: LumenIconGraphic; label: string; value: string }>().toExtend<LumenNavigationItem>()
    expectTypeOf<{ label: string; value: string }>().toExtend<LumenNavigationItem>()
    expectTypeOf<{ icon: 'house'; label: string; value: string }>().not.toExtend<LumenNavigationItem>()
    expectTypeOf<{ label: string; selectedIcon: 'bell-ring'; value: string }>().not.toExtend<LumenNavigationItem>()
  })
})
