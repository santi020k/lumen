// cspell:words Subió
import { act, createElement, type ReactElement } from 'react'
import type { PressableProps } from 'react-native'

import { createRoot, type Root, type TestInstance, type TestNode } from 'test-renderer'
import { afterEach, describe, expect, test as it, test, vi } from 'vitest'

import { LumenInputOTP } from './advanced-form-components.js'
import { LumenDisclosure } from './content-components.js'
import { resolveLumenDisclosureIndicatorRotation, resolveLumenDisclosureState } from './content-recipes.js'
import { useLumenControlContentColor } from './control-content-context.js'
import { LumenSearchField, LumenSettingsGroup, LumenSettingsRow } from './form-components.js'
import { resolveLumenListBoxSurfaceStyle, resolveLumenListOptionAppearance } from './list-box-recipes.js'
import { resolveLumenOTPActiveIndex, resolveLumenOTPCellAppearance, resolveLumenOTPGroups } from './otp-recipes.js'
import { LumenText } from './primitives.js'
import { resolveLumenRatingStarColor } from './rating-recipes.js'
import { resolveLumenCardBorderColor, resolveLumenShadowStyle } from './recipes.js'
import { LumenCard } from './shared-components.js'
import { LumenEmptyState, LumenErrorState, LumenStat } from './structured-components.js'
import {
  type LumenMetricTone,
  type LumenStatColors,
  resolveLumenEmptyStatePanel,
  resolveLumenErrorStatePanel,
  resolveLumenErrorStateToneColor,
  resolveLumenStatColors
} from './structured-recipes.js'
import { createLumenTheme } from './theme.js'
import { LumenThemeContext } from './theme-context.js'
import { LumenPicker } from './value-components.js'

interface TimingConfig {
  duration: number
  toValue: number
  useNativeDriver: boolean
}

const motion = vi.hoisted(() => {
  const timings: TimingConfig[] = []
  const values: { value: number }[] = []

  return { reduced: true, timings, values }
})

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

      motion.values.push(this)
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
      isReduceMotionEnabled: () => Promise.resolve(motion.reduced)
    },
    ActivityIndicator: host('ActivityIndicator'),
    Animated: {
      timing: (value: Value, config: TimingConfig) => {
        motion.timings.push(config)

        return {
          start: () => {
            value.setValue(config.toValue)
          },
          stop: () => undefined
        }
      },
      Value,
      View: host('AnimatedView')
    },
    Easing: { bezier: () => (progress: number) => progress },
    I18nManager: { isRTL: false },
    Platform: { OS: 'ios' },
    Pressable: ({ children, style, ...props }: PressableProps): ReactElement => {
      const state = { pressed: false }

      return createElement(
        'Pressable',
        { ...props, style: typeof style === 'function' ? style(state) : style },
        typeof children === 'function' ? children(state) : children
      )
    },
    ScrollView: host('ScrollView'),
    StyleSheet: { hairlineWidth: 0.5 },
    Switch: host('Switch'),
    Text: host('Text'),
    TextInput: host('TextInput'),
    View: host('View'),
    useColorScheme: () => 'light',
    useWindowDimensions: () => ({ fontScale: 1, height: 800, scale: 2, width: 400 })
  }
})
vi.mock('react-native-svg', () => {
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)

  return Object.fromEntries(
    [
      'Circle',
      'Defs',
      'Ellipse',
      'G',
      'Line',
      'LinearGradient',
      'Path',
      'Polygon',
      'Polyline',
      'Rect',
      'Stop',
      'Svg',
      'Text'
    ].map(name => [name, host(name)])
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
  motion.reduced = true
  motion.timings.length = 0
  motion.values.length = 0
})

const render = (element: ReactElement): Root => {
  const root = createRoot()

  roots.push(root)
  act(() => {
    root.render(element)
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
  const match = all(scope, predicate)[0]

  if (!match) throw new Error('Missing rendered node')

  return match
}

const byRole =
  (role: string): ((instance: TestInstance) => boolean) =>
  instance =>
    read(instance, 'accessibilityRole') === role

const texts = (scope: Root | TestInstance): unknown[] =>
  all(scope, instance => instance.type === 'Text').map(instance => read(instance, 'children'))

const invoke = (instance: TestInstance, key: string): void => {
  const action = read(instance, key)

  if (typeof action !== 'function') throw new Error(`Missing ${key}`)

  act(() => {
    Reflect.apply(action, undefined, [])
  })
}

const isInstance = (node: TestNode): node is TestInstance => typeof node !== 'string'

/** Renders the inherited control content color, as a Lumen icon inside a tinted slot would use it. */
const ContentColorProbe = (): ReactElement => createElement('Probe', { color: useLumenControlContentColor() })

const probeColor = (root: Root): unknown =>
  read(
    one(root, instance => instance.type === 'Probe'),
    'color'
  )

describe('option list surface', () => {
  it('resolves resting, active, selected and disabled option rows', () => {
    expect(resolveLumenListOptionAppearance(theme, { active: false, disabled: false, selected: false })).toEqual({
      backgroundColor: 'transparent',
      checkColor: null,
      color: colors.ink,
      fontWeight: '400',
      opacity: 1
    })
    expect(resolveLumenListOptionAppearance(theme, { active: true, disabled: false, selected: false })).toMatchObject({
      backgroundColor: colors.surfaceMuted,
      checkColor: null
    })
    expect(resolveLumenListOptionAppearance(theme, { active: true, disabled: false, selected: true })).toEqual({
      backgroundColor: colors.brandSoft,
      checkColor: colors.brand,
      color: colors.brand,
      fontWeight: '500',
      opacity: 1
    })
    // Disabled options fade and never take the active fill; a disabled selection keeps its check.
    expect(resolveLumenListOptionAppearance(theme, { active: true, disabled: true, selected: false })).toMatchObject({
      backgroundColor: 'transparent',
      opacity: 0.55
    })
    expect(resolveLumenListOptionAppearance(theme, { active: false, disabled: true, selected: true })).toMatchObject({
      checkColor: colors.brand,
      opacity: 0.55
    })
  })

  it('frames the list with the card border, medium radius and medium shadow', () => {
    expect(resolveLumenListBoxSurfaceStyle(theme)).toEqual({
      backgroundColor: colors.surface,
      borderColor: resolveLumenCardBorderColor(theme),
      borderRadius: theme.radii.md,
      borderWidth: 1,
      boxShadow: resolveLumenShadowStyle(theme, 'md').boxShadow,
      padding: 6
    })
  })

  it('opens picker options from a field trigger and marks the selection with a check', () => {
    const onValueChange = vi.fn<(value: string) => void>()
    const root = render(
      <LumenPicker
        label="Plan"
        onValueChange={onValueChange}
        options={[
          { label: 'Free', value: 'free' },
          { label: 'Pro', value: 'pro' },
          { disabled: true, label: 'Team', value: 'team' }
        ]}
        value="pro"
      />
    )
    const trigger = one(root, byRole('combobox'))

    expect(style(trigger)).toMatchObject({
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: theme.radii.sm,
      minHeight: 44
    })
    expect(read(trigger, 'accessibilityValue')).toEqual({ text: 'Pro' })
    expect(all(root, byRole('menu'))).toHaveLength(0)

    invoke(trigger, 'onPress')

    const reopened = one(root, byRole('combobox'))
    const panel = one(root, byRole('menu'))
    const options = all(panel, byRole('menuitem'))
    const [free, pro, team] = options

    if (!free || !pro || !team) throw new Error('Missing picker options')

    expect(read(reopened, 'accessibilityState')).toEqual({ disabled: false, expanded: true })
    expect(style(reopened).borderColor).toBe(colors.brand)
    expect(style(panel)).toMatchObject(resolveLumenListBoxSurfaceStyle(theme))
    expect(style(free)).toMatchObject({ backgroundColor: 'transparent', borderRadius: theme.radii.sm, minHeight: 44 })
    expect(style(pro)).toMatchObject({ backgroundColor: colors.brandSoft })
    expect(style(team)).toMatchObject({ opacity: 0.55 })
    expect(read(team, 'accessibilityState')).toEqual({ disabled: true, selected: false })
    expect(all(free, instance => instance.type === 'Svg')).toHaveLength(0)
    expect(all(pro, instance => instance.type === 'Svg')).toHaveLength(1)
    expect(style(one(pro, instance => instance.type === 'Text'))).toMatchObject({
      color: colors.brand,
      fontSize: 14,
      fontWeight: '500'
    })

    invoke(free, 'onPress')

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('free')
    expect(all(root, byRole('menu'))).toHaveLength(0)
  })
})

describe('one-time code', () => {
  it('groups six- and eight-digit codes into halves and keeps other lengths whole', () => {
    expect(resolveLumenOTPGroups(6)).toEqual([
      [0, 1, 2],
      [3, 4, 5]
    ])
    expect(resolveLumenOTPGroups(8)).toEqual([
      [0, 1, 2, 3],
      [4, 5, 6, 7]
    ])
    expect(resolveLumenOTPGroups(4)).toEqual([[0, 1, 2, 3]])
    expect(resolveLumenOTPGroups(Number.NaN)).toEqual([[]])
  })

  it('activates the next empty cell and keeps a complete code on its last cell', () => {
    expect(resolveLumenOTPActiveIndex('', 6)).toBe(0)
    expect(resolveLumenOTPActiveIndex('123', 6)).toBe(3)
    expect(resolveLumenOTPActiveIndex('123456', 6)).toBe(5)
  })

  it('resolves resting, active, invalid and disabled cells', () => {
    expect(resolveLumenOTPCellAppearance(theme, { active: false, disabled: false, invalid: false })).toEqual({
      backgroundColor: colors.surface,
      borderColor: colors.line,
      boxShadow: [{ blurRadius: 2, color: 'rgba(26, 26, 35, 0.05)', offsetX: 0, offsetY: 1 }],
      opacity: 1
    })
    expect(resolveLumenOTPCellAppearance(theme, { active: true, disabled: false, invalid: true })).toEqual({
      backgroundColor: colors.surface,
      borderColor: colors.brand,
      boxShadow: [{ blurRadius: 0, color: 'rgba(74, 44, 221, 0.18)', offsetX: 0, offsetY: 0, spreadDistance: 3 }],
      opacity: 1
    })
    expect(resolveLumenOTPCellAppearance(theme, { active: false, disabled: false, invalid: true }).borderColor).toBe(
      '#C35B58'
    )
    expect(resolveLumenOTPCellAppearance(theme, { active: false, disabled: true, invalid: false }).opacity).toBe(0.55)
  })

  it('draws decorative cells over one hidden code input and marks the next cell while focused', () => {
    const root = render(<LumenInputOTP label="Code" onValueChange={vi.fn()} value="12" />)
    const input = one(root, instance => instance.type === 'TextInput')
    const segments = one(root, instance => instance.type === 'View' && read(instance, 'aria-hidden') === true)
    const cells = all(segments, instance => instance.type === 'View' && style(instance).maxWidth === 40)
    const rowItems = segments.children.filter(isInstance)

    expect(read(input, 'accessibilityLabel')).toBe('Code')
    expect(read(input, 'accessibilityHint')).toBe('6-digit code')
    expect(read(input, 'textContentType')).toBe('oneTimeCode')
    expect(style(input)).toMatchObject({ color: 'transparent', opacity: 0.02, position: 'absolute' })
    expect(read(segments, 'importantForAccessibility')).toBe('no-hide-descendants')
    expect(cells).toHaveLength(6)
    expect(texts(segments)).toEqual(['1', '2', '', '', '', ''])
    // The dash sits between the third and fourth cells.
    expect(rowItems).toHaveLength(7)
    expect(style(rowItems[3] ?? segments)).toMatchObject({ height: 2, width: 8 })
    expect(cells.map(cell => style(cell).borderColor)).not.toContain(colors.brand)

    invoke(input, 'onFocus')

    const focusedCells = all(root, instance => instance.type === 'View' && style(instance).maxWidth === 40)

    expect(focusedCells.map(cell => style(cell).borderColor)).toEqual([
      colors.line,
      colors.line,
      colors.brand,
      colors.line,
      colors.line,
      colors.line
    ])

    invoke(input, 'onBlur')

    expect(
      all(root, instance => instance.type === 'View' && style(instance).maxWidth === 40).map(
        cell => style(cell).borderColor
      )
    ).not.toContain(colors.brand)
  })

  it('masks digits, keeps short codes in one group and fades disabled or invalid cells', () => {
    const root = render(
      <LumenInputOTP
        enabled={false}
        errorMessage="Code expired"
        label="PIN"
        length={4}
        lengthLabel={length => `${length} numbers`}
        masked
        onValueChange={vi.fn()}
        value="12"
      />
    )
    const segments = one(root, instance => instance.type === 'View' && read(instance, 'aria-hidden') === true)
    const cells = all(segments, instance => instance.type === 'View' && style(instance).maxWidth === 40)

    expect(
      read(
        one(root, instance => instance.type === 'TextInput'),
        'accessibilityHint'
      )
    ).toBe('4 numbers')
    expect(segments.children.filter(isInstance)).toHaveLength(4)
    expect(texts(segments)).toEqual(['•', '•', '', ''])
    expect(cells.every(cell => style(cell).opacity === 0.55)).toBe(true)
    expect(cells.every(cell => style(cell).borderColor === '#C35B58')).toBe(true)
  })
})

describe('rating stars', () => {
  it('fills stars up to the score with the warning tone', () => {
    expect(resolveLumenRatingStarColor(colors, true)).toBe(colors.warning)
    expect(resolveLumenRatingStarColor(colors, false)).toBe(colors.line)
  })
})

describe('stat', () => {
  it.each<[LumenMetricTone, LumenStatColors]>([
    ['neutral', { iconColor: colors.brand, tileColor: colors.brandSoft, valueColor: colors.ink }],
    ['brand', { iconColor: colors.brand, tileColor: colors.brandSoft, valueColor: colors.brand }],
    ['accent', { iconColor: colors.accent, tileColor: '#EDE6F9', valueColor: colors.accent }],
    ['danger', { iconColor: '#752322', tileColor: '#F7E5E4', valueColor: '#752322' }],
    ['warning', { iconColor: '#6B4316', tileColor: '#F5ECE2', valueColor: '#6B4316' }],
    ['success', { iconColor: '#1A4939', tileColor: '#E4EEE9', valueColor: '#1A4939' }]
  ])('colors the %s value and icon tile', (tone, expected) => {
    expect(resolveLumenStatColors(theme, tone)).toEqual(expected)
  })

  it('prefers a theme’s legible status text for status values', () => {
    const statusTheme = createLumenTheme('light', { appearance: { statusText: '#111111' } })

    expect(resolveLumenStatColors(statusTheme, 'danger').valueColor).toBe('#111111')
    expect(resolveLumenStatColors(statusTheme, 'brand').valueColor).toBe(colors.brand)
  })

  it('reads label, value and description in order on a neutral card', () => {
    const root = render(
      <LumenStat detail="Since Monday" graphic={<ContentColorProbe />} label="Errors" tone="danger" value="12" />
    )
    const card = one(root, instance => read(instance, 'accessible') === true)
    const value = one(root, instance => instance.type === 'Text' && read(instance, 'children') === '12')

    expect(texts(root)).toEqual(['Errors', '12', 'Since Monday'])
    expect(read(card, 'accessibilityLabel')).toBe('Errors, 12, Since Monday')
    expect(style(card)).toMatchObject({
      backgroundColor: colors.surface,
      borderColor: resolveLumenCardBorderColor(theme),
      borderRadius: theme.radii.lg,
      padding: 20
    })
    expect(style(value)).toMatchObject({ color: '#752322', fontSize: 28, fontWeight: '600' })
    expect(probeColor(root)).toBe('#752322')
    expect(
      all(root, instance => instance.type === 'View' && style(instance).backgroundColor === '#F7E5E4')
    ).toHaveLength(1)
  })

  it('keeps the default value in ink', () => {
    const root = render(<LumenStat label="Visitors" value="1,204" />)

    expect(style(one(root, instance => read(instance, 'children') === '1,204')).color).toBe(colors.ink)
  })
})

describe('empty and error states', () => {
  it('draws the empty state as a dashed, softly filled panel', () => {
    expect(resolveLumenEmptyStatePanel(theme)).toEqual({
      backgroundColor: '#F7F7F9',
      borderColor: '#A8A8B2',
      borderRadius: theme.radii.lg,
      borderStyle: 'dashed',
      borderWidth: 1,
      gap: 12,
      padding: 32
    })
  })

  it('centers empty content and mutes its graphic', () => {
    const root = render(
      <LumenEmptyState description="Create one to start." graphic={<ContentColorProbe />} title="No projects" />
    )
    const panel = one(root, byRole('summary'))
    const title = one(root, instance => read(instance, 'children') === 'No projects')

    expect(style(panel)).toMatchObject({ ...resolveLumenEmptyStatePanel(theme), alignItems: 'center' })
    expect(style(title)).toMatchObject({ color: colors.ink, fontSize: 15, textAlign: 'center' })
    expect(style(one(root, instance => read(instance, 'children') === 'Create one to start.'))).toMatchObject({
      color: colors.inkMuted,
      fontSize: 14
    })
    expect(probeColor(root)).toBe(colors.inkMuted)
  })

  it('frames error states on a neutral surface by layout', () => {
    expect(resolveLumenErrorStatePanel(theme, 'default')).toEqual({
      backgroundColor: colors.surface,
      borderColor: resolveLumenCardBorderColor(theme),
      borderRadius: theme.radii.lg,
      borderStyle: 'solid',
      borderWidth: 1,
      gap: 20,
      padding: 32
    })
    expect(resolveLumenErrorStatePanel(theme, 'compact')).toMatchObject({
      borderRadius: theme.radii.md,
      gap: 12,
      padding: 20
    })
    expect(resolveLumenErrorStatePanel(theme, 'page')).toMatchObject({
      backgroundColor: 'transparent',
      borderColor: 'transparent'
    })
    expect(resolveLumenErrorStateToneColor(colors, 'error')).toBe(colors.danger)
    expect(resolveLumenErrorStateToneColor(colors, 'offline')).toBe(colors.inkMuted)
  })

  it('tints a supplied graphic by kind and reads the description in soft ink', () => {
    const root = render(
      <LumenErrorState
        announcement="off"
        description="Check the connection."
        graphic={<ContentColorProbe />}
        layout="compact"
        title="Unable to load"
      />
    )

    expect(style(one(root, byRole('summary')))).toMatchObject({ gap: 12, padding: 20 })
    expect(probeColor(root)).toBe(colors.danger)
    expect(style(one(root, instance => read(instance, 'children') === 'Unable to load'))).toMatchObject({
      color: colors.ink,
      fontSize: 16,
      fontWeight: '600'
    })
    expect(style(one(root, instance => read(instance, 'children') === 'Check the connection.')).color).toBe(
      colors.inkSoft
    )
  })
})

describe('disclosure', () => {
  it('flips the indicator while open and fades disabled headers', () => {
    expect(resolveLumenDisclosureIndicatorRotation(true)).toBe(180)
    expect(resolveLumenDisclosureIndicatorRotation(false)).toBe(0)
    expect(resolveLumenDisclosureState(false, true).opacity).toBe(0.55)
  })

  it('turns the chevron in a neutral circle with the standard motion', async () => {
    motion.reduced = false

    const root = createRoot()

    roots.push(root)

    const disclosure = (expanded: boolean): ReactElement => (
      <LumenDisclosure expanded={expanded} onExpandedChange={vi.fn()} title="Details">
        <ContentColorProbe />
      </LumenDisclosure>
    )

    await act(async () => {
      root.render(disclosure(false))

      await Promise.resolve()
    })

    const header = one(root, byRole('button'))
    const indicator = one(root, instance => instance.type === 'View' && read(instance, 'aria-hidden') === true)

    expect(read(header, 'accessibilityState')).toEqual({ disabled: false, expanded: false })
    expect(style(header)).toMatchObject({ backgroundColor: 'transparent', minHeight: 56, opacity: 1, padding: 16 })
    expect(style(indicator)).toMatchObject({
      backgroundColor: colors.surfaceMuted,
      borderRadius: theme.radii.full,
      height: 32,
      width: 32
    })
    expect(all(root, instance => instance.type === 'Probe')).toHaveLength(0)
    expect(motion.values.map(entry => entry.value)).toEqual([0])

    act(() => {
      root.render(disclosure(true))
    })

    expect(motion.timings).toEqual([expect.objectContaining({ duration: 160, toValue: 180, useNativeDriver: true })])
    expect(motion.values[0]?.value).toBe(180)
    // The body follows the header without a divider and inherits soft ink.
    expect(probeColor(root)).toBe(colors.inkSoft)
    expect(
      all(root, instance => instance.type === 'View' && style(instance).paddingBottom === 16).map(
        instance => style(instance).borderTopWidth
      )
    ).toEqual([undefined])
  })

  it('snaps the chevron under reduced motion', async () => {
    const root = createRoot()

    roots.push(root)

    await act(async () => {
      root.render(
        <LumenDisclosure expanded={false} onExpandedChange={vi.fn()} title="Details" disabled>
          <LumenText>More details</LumenText>
        </LumenDisclosure>
      )

      await Promise.resolve()
    })

    expect(style(one(root, byRole('button')))).toMatchObject({ opacity: 0.55 })

    act(() => {
      root.render(
        <LumenDisclosure expanded onExpandedChange={vi.fn()} title="Details">
          <LumenText>More details</LumenText>
        </LumenDisclosure>
      )
    })

    expect(motion.timings).toEqual([])
    expect(motion.values[0]?.value).toBe(180)
  })
})

describe('search field', () => {
  it('leads with a search icon and clears with an x icon button', () => {
    const onChangeText = vi.fn<(value: string) => void>()
    const root = render(<LumenSearchField clearLabel="Clear query" onChangeText={onChangeText} value="lumen" />)
    const clear = one(root, instance => read(instance, 'accessibilityLabel') === 'Clear query')
    const hiddenIcons = (scope: Root | TestInstance): TestInstance[] =>
      all(
        scope,
        instance => instance.type === 'View' && read(instance, 'aria-hidden') === true && style(instance).width === 16
      )

    // The leading search glyph and the clear button's decorative x are both hidden 16pt icons.
    expect(hiddenIcons(root)).toHaveLength(2)
    expect(hiddenIcons(clear)).toHaveLength(1)
    expect(read(clear, 'accessibilityRole')).toBe('button')
    expect(all(clear, instance => instance.type === 'Svg')).toHaveLength(1)
    expect(texts(root)).not.toContain('Clear query')

    invoke(clear, 'onPress')

    expect(onChangeText).toHaveBeenCalledExactlyOnceWith('')
  })

  it('lets a null graphic remove the search icon', () => {
    const root = render(<LumenSearchField graphic={null} onChangeText={vi.fn()} value="" />)

    expect(all(root, instance => instance.type === 'Svg')).toHaveLength(0)
  })
})

describe('optional native data chrome', () => {
  it('includes localized trend text in the stat name and renders a decorative arrow', () => {
    const root = render(
      <LumenStat label="Revenue" value="$120" trend={{ label: 'Subió 12 %', direction: 'up', tone: 'success' }} />
    )
    expect(
      all(
        root,
        instance => instance.type === 'View' && read(instance, 'accessibilityLabel') === 'Revenue, $120, Subió 12 %'
      )
    ).toHaveLength(1)
    expect(texts(root)).toContain('Subió 12 %')
    expect(all(root, instance => instance.type === 'Svg')).toHaveLength(1)
  })

  it.each(['light', 'dark'] as const)(
    'matches settings separators to the %s surface frame, including Classic, and preserves control labels',
    scheme => {
      for (const flatCards of [false, true]) {
        const scopedTheme = createLumenTheme(scheme, { definition: { light: {}, dark: {}, flatCards } })
        const root = render(
          <LumenThemeContext value={scopedTheme}>
            <LumenSettingsGroup testID="settings">
              <LumenSettingsRow
                title="Updates"
                control={<LumenSearchField accessibilityLabel="Updates" onChangeText={vi.fn()} value="" />}
              />
              <LumenSettingsRow
                title="Language"
                control={<LumenSearchField accessibilityLabel="Language" onChangeText={vi.fn()} value="" />}
              />
            </LumenSettingsGroup>
          </LumenThemeContext>
        )
        const separators = all(root, instance => instance.type === 'View' && style(instance).borderTopWidth === 0.5)
        expect(separators).toHaveLength(1)
        const line = resolveLumenCardBorderColor(scopedTheme)
        const frame = one(root, instance => instance.type === 'View' && read(instance, 'testID') === 'settings')
        expect(style(frame).borderColor).toBe(line)
        for (const separator of separators) expect(style(separator).borderTopColor).toBe(line)
        expect(line === scopedTheme.colors.line).toBe(flatCards)
        expect(
          all(root, instance => instance.type === 'TextInput').map(instance => read(instance, 'accessibilityLabel'))
        ).toEqual(['Updates', 'Language'])
      }
    }
  )
})

test('keeps Classic cards flat while default cards retain token depth', () => {
  for (const scheme of ['light', 'dark'] as const) {
    const flat = createLumenTheme(scheme, { definition: { light: {}, dark: {}, flatCards: true } })
    const root = render(
      <LumenThemeContext value={flat}>
        <LumenCard testID="flat-card">
          <LumenText>Card content</LumenText>
        </LumenCard>
      </LumenThemeContext>
    )
    const card = one(root, instance => instance.type === 'View' && read(instance, 'testID') === 'flat-card')
    expect(style(card).borderColor).toBe(flat.colors.line)
    expect(style(card).boxShadow).toBeUndefined()
    const ordinary = createLumenTheme(scheme)
    act(() => {
      root.render(
        <LumenThemeContext value={ordinary}>
          <LumenCard testID="flat-card">
            <LumenText>Card content</LumenText>
          </LumenCard>
        </LumenThemeContext>
      )
    })
    expect(
      style(one(root, instance => instance.type === 'View' && read(instance, 'testID') === 'flat-card')).boxShadow
    ).toEqual(resolveLumenShadowStyle(ordinary, 'sm').boxShadow)
  }
})
