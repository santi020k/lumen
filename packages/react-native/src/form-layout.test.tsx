import { act, createElement, type ReactElement, type ReactNode, type Ref, useImperativeHandle } from 'react'
import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import { LumenFieldGroup, LumenTextarea } from './additional-components.js'
import { LumenCheckboxCard, LumenRadioCardGroup } from './everyday-controls.js'
import {
  LumenChoiceList,
  LumenFieldSet,
  LumenFieldSetItem,
  LumenFormActions,
  LumenFormAppearance,
  LumenFormSection
} from './form-layout.js'
import { resolveLumenFieldEdge, resolveLumenFieldFill } from './form-look-recipes.js'
import { LumenButton, LumenTextField } from './foundation-primitives.js'
import { LumenHeadphonesIconGraphic } from './static-icons/headphones.generated.js'
import { lumenLightTheme } from './theme.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

interface NativeProps {
  [key: string]: unknown
  children?: ReactNode | ((state: { pressed: boolean }) => ReactNode)
  ref?: Ref<object>
}

const native = vi.hoisted(() => ({
  announce: vi.fn<(message: string, options: { queue: boolean }) => void>(),
  highContrast: false,
  platform: { OS: 'ios' },
  window: { fontScale: 1, height: 844, width: 390 }
}))

vi.mock('react-native', () => {
  const host =
    (name: string) =>
    ({ children, ref, ...props }: NativeProps): ReactElement => {
      useImperativeHandle(ref, () => ({}))

      return createElement(name, props, typeof children === 'function' ? children({ pressed: false }) : children)
    }

  return {
    AccessibilityInfo: {
      addEventListener: () => ({ remove: () => undefined }),
      announceForAccessibility: () => undefined,
      announceForAccessibilityWithOptions: native.announce,
      isDarkerSystemColorsEnabled: () => Promise.resolve(native.highContrast),
      isReduceMotionEnabled: () => Promise.resolve(true)
    },
    Platform: native.platform,
    Pressable: host('Pressable'),
    Text: host('Text'),
    TextInput: host('TextInput'),
    useWindowDimensions: () => native.window,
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

const { colors, spacing } = lumenLightTheme
const roots: Root[] = []

// The increased-contrast setting resolves in a promise, so every render settles it before asserting.
const render = async (element: ReactElement): Promise<Root> => {
  const root = createRoot({ textComponentTypes: ['Text'] })

  roots.push(root)

  await act(async () => {
    root.render(element)

    await Promise.resolve()
  })

  return root
}

afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })

  roots.length = 0
  native.highContrast = false
  native.platform.OS = 'ios'
  native.window.fontScale = 1
  vi.clearAllMocks()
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

const find = (root: Root, description: string, matches: (node: TestInstance) => boolean): TestInstance => {
  const [match] = root.container.queryAll(matches)

  if (!match) throw new Error(`Missing ${description}`)

  return match
}

const labelled = (root: Root, type: string, label: string): TestInstance =>
  find(root, label, node => node.type === type && prop(node, 'accessibilityLabel') === label)

const input = (root: Root, label: string): TestInstance => labelled(root, 'TextInput', label)

const text = (root: Root, content: string): TestInstance =>
  find(root, content, node => node.type === 'Text' && textOf(node) === content)

const contains = (parent: TestInstance, node: TestInstance): boolean =>
  parent.queryAll(candidate => candidate === node).length > 0

/** The element whose layout callback a component measures itself with. */
const measured = (root: Root): TestInstance =>
  find(root, 'a measured view', node => typeof prop(node, 'onLayout') === 'function')

const invoke = (node: TestInstance, name: string, ...args: readonly unknown[]): void => {
  const callback = prop(node, name)

  if (typeof callback !== 'function') throw new Error(`Missing ${name}`)

  act(() => {
    Reflect.apply(callback, undefined, args)
  })
}

const layout = (node: TestInstance, width: number): void => {
  invoke(node, 'onLayout', { nativeEvent: { layout: { height: 100, width, x: 0, y: 0 } } })
}

/** Element types and flattened styles, which is everything a look may change. */
const outline = (node: TestInstance): unknown =>
  node.children.map(child => (typeof child === 'string' ? child : [child.type, styleOf(child), outline(child)]))

const Email = ({ error }: { error?: string }): ReactElement => (
  <LumenFieldGroup description="For receipts" label="Email" {...(error ? { errorMessage: error } : {})}>
    <LumenTextField onChangeText={() => undefined} value="" />
  </LumenFieldGroup>
)

describe('LumenFormAppearance', () => {
  it('renders exactly the default fields with the default values, and adds no view', async () => {
    const fields = (
      <>
        <Email error="Enter an email" />
        <LumenTextarea label="Notes" onChangeText={() => undefined} value="" />
      </>
    )

    const plain = await render(fields)

    const wrapped = await render(
      <LumenFormAppearance fieldVariant="outline" labelPlacement="top">
        {fields}
      </LumenFormAppearance>
    )

    const bare = await render(<LumenFormAppearance>{fields}</LumenFormAppearance>)

    expect(outline(wrapped.container)).toEqual(outline(plain.container))
    expect(outline(bare.container)).toEqual(outline(plain.container))
  })

  it('gives every field the nearest look and inherits what a nested appearance leaves out', async () => {
    const root = await render(
      <LumenFormAppearance fieldVariant="filled" labelPlacement="inside">
        <LumenTextField accessibilityLabel="Filled" onChangeText={() => undefined} value="" />
        <LumenFormAppearance fieldVariant="outline">
          <LumenTextField accessibilityLabel="Outline" onChangeText={() => undefined} value="" />
          <LumenFieldGroup label="Inherited">
            <LumenTextField onChangeText={() => undefined} value="" />
          </LumenFieldGroup>
        </LumenFormAppearance>
      </LumenFormAppearance>
    )

    expect(styleOf(input(root, 'Filled'))).toMatchObject({ backgroundColor: resolveLumenFieldFill(colors) })
    expect(styleOf(input(root, 'Outline'))).toMatchObject({ backgroundColor: colors.surface, borderColor: colors.line })
    expect(styleOf(text(root, 'Inherited'))).toMatchObject({ fontSize: lumenLightTheme.fontSizes.xs })
  })

  it('draws the whole border of a filled field when the system asks for more contrast', async () => {
    native.highContrast = true

    const root = await render(
      <LumenFormAppearance fieldVariant="filled">
        <LumenTextField accessibilityLabel="Email" onChangeText={() => undefined} value="" />
      </LumenFormAppearance>
    )

    expect(styleOf(input(root, 'Email'))).toMatchObject({ borderColor: resolveLumenFieldEdge(colors) })
  })
})

describe('label placement', () => {
  it('draws an inside label within a 56 tall frame and keeps the accessible name', async () => {
    const root = await render(
      <LumenFormAppearance labelPlacement="inside">
        <Email />
      </LumenFormAppearance>
    )

    const frame = find(root, 'the frame', node => node.type === 'View' && styleOf(node).minHeight === 56)
    const label = text(root, 'Email')

    expect(contains(frame, label)).toBe(true)
    expect(contains(frame, input(root, 'Email'))).toBe(true)
    expect(contains(frame, text(root, 'For receipts'))).toBe(false)
    expect(styleOf(label)).toMatchObject({ color: colors.inkMuted, fontWeight: '500' })
    expect(prop(label, 'nativeID')).toBe(prop(input(root, 'Email'), 'aria-labelledby'))
  })

  it('keeps the label on top of a control without one frame', async () => {
    const root = await render(
      <LumenFormAppearance labelPlacement="inside">
        <LumenFieldGroup label="Plan">
          <LumenCheckboxCard checked={false} label="Monthly" onCheckedChange={() => undefined} />
        </LumenFieldGroup>
      </LumenFormAppearance>
    )

    expect(styleOf(text(root, 'Plan'))).toMatchObject({
      color: colors.ink,
      fontSize: lumenLightTheme.fontSizes.sm,
      fontWeight: '600'
    })
  })

  it('puts a start label beside a wide field, and back on top when narrow', async () => {
    const root = await render(
      <LumenFormAppearance labelPlacement="start">
        <Email />
      </LumenFormAppearance>
    )

    const field = measured(root)

    expect(styleOf(field).flexDirection).toBeUndefined()

    layout(field, 480)

    expect(styleOf(field)).toMatchObject({ columnGap: 20, flexDirection: 'row' })

    layout(field, 320)

    expect(styleOf(field).flexDirection).toBeUndefined()
  })

  it('keeps a start label on top at accessibility text sizes', async () => {
    native.window.fontScale = 2

    const root = await render(
      <LumenFormAppearance labelPlacement="start">
        <Email />
      </LumenFormAppearance>
    )

    layout(measured(root), 900)

    expect(styleOf(measured(root)).flexDirection).toBeUndefined()
  })
})

describe('LumenFieldSet', () => {
  const address = (
    <LumenFieldSet legend="Address">
      <LumenFieldGroup label="Street">
        <LumenTextField onChangeText={() => undefined} value="" />
      </LumenFieldGroup>
      <LumenFieldSetItem span="half" testID="city">
        <LumenFieldGroup label="City">
          <LumenTextField onChangeText={() => undefined} value="" />
        </LumenFieldGroup>
      </LumenFieldSetItem>
      <LumenFieldSetItem span="half" testID="postcode">
        <LumenFieldGroup errorMessage="Enter a postcode" label="Postcode">
          <LumenTextField onChangeText={() => undefined} value="" />
        </LumenFieldGroup>
      </LumenFieldSetItem>
    </LumenFieldSet>
  )

  const cell = (root: Root, id: string): TestInstance => find(root, id, node => prop(node, 'testID') === id)

  const ring = (node: TestInstance): Record<string, unknown> | null => {
    const [match] = node.queryAll(
      child => prop(child, 'pointerEvents') === 'none' && styleOf(child).borderWidth !== undefined
    )

    return match ? styleOf(match) : null
  }

  it('names the group and joins its fields in one frame', async () => {
    const root = await render(address)
    const group = labelled(root, 'View', 'Address')
    const edge = resolveLumenFieldEdge(colors)

    expect(prop(group, 'role')).toBe('group')
    expect(textOf(text(root, 'Address'))).toBe('Address')
    expect(styleOf(measured(root))).toMatchObject({
      backgroundColor: edge,
      borderColor: edge,
      flexWrap: 'wrap',
      gap: 1,
      overflow: 'hidden'
    })
    // Labels become captions even though no appearance asks for inside labels.
    expect(styleOf(text(root, 'City'))).toMatchObject({ color: colors.inkMuted, fontWeight: '500' })
    expect(contains(cell(root, 'city'), text(root, 'City'))).toBe(true)
  })

  it('shows focus and errors on the cell instead of the field', async () => {
    const root = await render(address)

    expect(ring(cell(root, 'city'))).toBeNull()
    expect(ring(cell(root, 'postcode'))).toMatchObject({ borderColor: colors.danger, borderWidth: 1.5 })

    invoke(input(root, 'City'), 'onFocus', {})

    expect(ring(cell(root, 'city'))).toMatchObject({ borderColor: colors.brand, borderWidth: 2 })

    invoke(input(root, 'City'), 'onBlur', {})

    expect(ring(cell(root, 'city'))).toBeNull()
  })

  it('shares rows by span and stacks the cells when narrow or at large text sizes', async () => {
    const root = await render(address)

    expect(styleOf(cell(root, 'city'))).toMatchObject({ flexBasis: '49%' })

    layout(measured(root), 240)

    expect(styleOf(cell(root, 'city'))).toMatchObject({ flexBasis: '100%' })

    layout(measured(root), 600)

    expect(styleOf(cell(root, 'city'))).toMatchObject({ flexBasis: '49%' })

    native.window.fontScale = 2

    const large = await render(address)

    layout(measured(large), 600)

    expect(styleOf(cell(large, 'city'))).toMatchObject({ flexBasis: '100%' })
  })

  it('tints its cells in the filled look', async () => {
    const root = await render(<LumenFormAppearance fieldVariant="filled">{address}</LumenFormAppearance>)

    expect(styleOf(cell(root, 'city'))).toMatchObject({ backgroundColor: resolveLumenFieldFill(colors) })
  })
})

describe('LumenFormSection', () => {
  const section = (
    <LumenFormSection description="Shown on invoices" title="Company">
      <Email />
    </LumenFormSection>
  )

  it('titles its fields with a heading above them until it is measured wide enough', async () => {
    const root = await render(section)
    const group = labelled(root, 'View', 'Company')

    expect(prop(text(root, 'Company'), 'accessibilityRole')).toBe('header')
    expect(styleOf(group)).toMatchObject({ borderBottomWidth: 1, flexDirection: 'column', gap: 20 })

    layout(group, 640)

    expect(styleOf(group)).toMatchObject({ flexDirection: 'row', gap: 40 })
  })

  it('stays stacked at large text sizes and drops its hairline on request', async () => {
    native.window.fontScale = 1.6

    const root = await render(
      <LumenFormSection divider={false} title="Company">
        <Email />
      </LumenFormSection>
    )

    const group = labelled(root, 'View', 'Company')

    layout(group, 900)

    expect(styleOf(group).flexDirection).toBe('column')
    expect(styleOf(group)).not.toHaveProperty('borderBottomWidth')
  })
})

describe('LumenFormActions', () => {
  const actions = (status: string): ReactElement => (
    <LumenFormActions status={status}>
      <LumenButton>Save</LumenButton>
    </LumenFormActions>
  )

  it('puts the status at the start and announces its changes politely', async () => {
    const root = await render(actions('Unsaved changes'))

    expect(styleOf(text(root, 'Unsaved changes'))).toMatchObject({ marginEnd: 'auto' })
    expect(native.announce).not.toHaveBeenCalled()

    act(() => {
      root.render(actions('Saved'))
    })

    expect(native.announce).toHaveBeenCalledWith('Saved', { queue: true })
  })

  it('draws a sticky bar on the canvas clear of the bottom safe area', async () => {
    const root = await render(
      <LumenFormActions safeAreaInsets={{ bottom: 34 }} sticky testID="actions">
        <LumenButton>Save</LumenButton>
      </LumenFormActions>
    )

    expect(styleOf(find(root, 'actions', node => prop(node, 'testID') === 'actions'))).toMatchObject({
      backgroundColor: colors.canvas,
      borderTopColor: colors.line,
      borderTopWidth: 1,
      paddingBottom: spacing.md + 34
    })
  })
})

describe('selection cards', () => {
  const card = (root: Root, label: string): TestInstance => labelled(root, 'Pressable', label)

  it('draws a chip as a filled pill that still reports its state', async () => {
    const root = await render(
      <LumenCheckboxCard
        checked
        description="Twice a month"
        icon={LumenHeadphonesIconGraphic}
        label="Newsletter"
        onCheckedChange={() => undefined}
        variant="chip"
      />
    )

    const chip = card(root, 'Newsletter')

    expect(styleOf(chip)).toMatchObject({ backgroundColor: colors.brandSolid, minHeight: 44 })
    expect(styleOf(text(root, 'Newsletter'))).toMatchObject({ color: colors.onBrand })
    expect(prop(chip, 'accessibilityRole')).toBe('checkbox')
    expect(prop(chip, 'accessibilityState')).toEqual({ checked: true, disabled: false })
    expect(prop(chip, 'accessibilityHint')).toBe('Twice a month')
    expect(chip.queryAll(node => node.type === 'Text' && textOf(node) === 'Twice a month')).toHaveLength(0)
  })

  it('stacks a tile under a 28 point icon with its mark in the corner', async () => {
    const root = await render(
      <LumenRadioCardGroup
        label="Support"
        onValueChange={() => undefined}
        options={[{ icon: LumenHeadphonesIconGraphic, label: 'Phone', value: 'phone' }]}
        orientation="horizontal"
        value="phone"
        variant="tile"
      />
    )

    const tile = card(root, 'Phone')

    expect(styleOf(tile)).toMatchObject({ flexBasis: 140, flexDirection: 'column', flexGrow: 1 })
    expect(tile.queryAll(node => styleOf(node).position === 'absolute').map(styleOf)).toEqual([
      expect.objectContaining({ end: 16, top: 16 })
    ])
    expect(tile.queryAll(node => styleOf(node).height === 28)).not.toHaveLength(0)
  })
})

describe('LumenChoiceList', () => {
  it('joins checkbox cards as divided rows with the mark at the end', async () => {
    const root = await render(
      <LumenChoiceList legend="Notifications">
        <LumenCheckboxCard checked label="Email" onCheckedChange={() => undefined} variant="soft" />
        <LumenCheckboxCard checked={false} label="Push" onCheckedChange={() => undefined} />
      </LumenChoiceList>
    )

    const email = labelled(root, 'Pressable', 'Email')
    const last = email.children.at(-1)

    if (last === undefined || typeof last === 'string') throw new Error('Missing the mark')

    expect(prop(labelled(root, 'View', 'Notifications'), 'role')).toBe('group')
    expect(styleOf(email)).toMatchObject({ backgroundColor: colors.brandSoft, borderRadius: 0, borderWidth: 0 })
    expect(prop(last, 'accessibilityElementsHidden')).toBe(true)
    expect(root.container.queryAll(node => styleOf(node).borderTopWidth === 1)).toHaveLength(1)
  })

  it('draws a radio group as rows and leaves its visible label to the legend', async () => {
    const root = await render(
      <LumenChoiceList legend="Delivery speed">
        <LumenRadioCardGroup
          errorMessage="Choose a speed"
          label="Delivery"
          onValueChange={() => undefined}
          options={[
            { label: 'Standard', value: 'standard' },
            { label: 'Express', value: 'express' }
          ]}
          value="standard"
        />
      </LumenChoiceList>
    )

    const group = labelled(root, 'View', 'Delivery')

    expect(prop(group, 'accessibilityRole')).toBe('radiogroup')
    expect(root.container.queryAll(node => node.type === 'Text' && textOf(node) === 'Delivery')).toHaveLength(0)
    expect(textOf(text(root, 'Choose a speed'))).toBe('Choose a speed')
    // One divider under the message and one between the two rows.
    expect(group.queryAll(node => styleOf(node).borderTopWidth === 1)).toHaveLength(2)
  })

  it('shows the label of a radio group when the list has no legend', async () => {
    const root = await render(
      <LumenChoiceList accessibilityLabel="Delivery options">
        <LumenRadioCardGroup
          label="Delivery"
          onValueChange={() => undefined}
          options={[{ label: 'Standard', value: 'standard' }]}
          value="standard"
        />
      </LumenChoiceList>
    )

    expect(textOf(text(root, 'Delivery'))).toBe('Delivery')
  })
})
