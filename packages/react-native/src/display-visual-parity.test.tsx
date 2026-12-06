import { act, createElement, type ReactElement } from 'react'
import type { PressableProps } from 'react-native'

import { createRoot, type Root, type TestInstance, type TestNode } from 'test-renderer'
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import type { LumenIconGraphic } from './icon-primitives.js'
import { LumenMediaFilmstrip, LumenMediaThumbnail } from './media-workspace-components.js'
import { LumenAlertDialog, LumenShareButton } from './overlay-components.js'
import { resolveLumenFocusRingStyle } from './overlay-recipes.js'
import { LumenText } from './primitives.js'
import { LumenProvider } from './provider.js'
import { resolveLumenActionAppearance } from './recipes.js'
import { LumenAlert, LumenAlertTitle } from './shared-components.js'
import { resolveLumenAlertIconColor, resolveLumenInlineAlertColors } from './shared-recipes.js'
import { LumenCircleCheckIconGraphic } from './static-icons/circle-check.generated.js'
import { LumenCircleXIconGraphic } from './static-icons/circle-x.generated.js'
import { LumenImageOffIconGraphic } from './static-icons/image-off.generated.js'
import { LumenInfoIconGraphic } from './static-icons/info.generated.js'
import { LumenShareIconGraphic } from './static-icons/share.generated.js'
import { LumenSparklesIconGraphic } from './static-icons/sparkles.generated.js'
import { LumenTriangleExclamationPointIconGraphic } from './static-icons/triangle-exclamation-point.generated.js'
import { LumenListRow } from './structured-components.js'
import { createLumenTheme } from './theme.js'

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
    Share: { share: () => Promise.resolve({ action: 'dismissedAction' }), sharedAction: 'sharedAction' },
    StyleSheet: { hairlineWidth: 0.5 },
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

  if (!match) throw new Error('Expected one match')

  return match
}

const labelled = (scope: Root | TestInstance, label: string): TestInstance =>
  one(scope, instance => read(instance, 'accessibilityLabel') === label)

const isSvg = (instance: TestInstance): boolean => instance.type === 'Svg'

const isInstance = (node: TestNode): node is TestInstance => typeof node !== 'string'

const artwork = (svg: TestInstance): string =>
  JSON.stringify(
    svg.children.filter(isInstance).map(child => {
      const props: Record<string, unknown> = child.props

      return { props, type: child.type }
    })
  )

const textContent = (node: TestNode): string =>
  typeof node === 'string' ? node : node.children.map(child => textContent(child)).join('')

const graphicArtwork = async (graphic: LumenIconGraphic): Promise<string> => {
  const root = createRoot()

  await act(async () => {
    root.render(createElement(graphic, { size: 24 }))

    await Promise.resolve()
  })

  const svg = root.container.queryAll(isSvg)[0]

  if (!svg) throw new Error('Expected icon artwork')

  const result = artwork(svg)

  act(() => {
    root.unmount()
  })

  return result
}

describe('alert status icons and inline tone fills', () => {
  it.each([
    ['default', LumenInfoIconGraphic],
    ['success', LumenCircleCheckIconGraphic],
    ['warning', LumenTriangleExclamationPointIconGraphic],
    ['destructive', LumenCircleXIconGraphic]
  ] as const)('leads a %s alert with its status icon in the tone color', async (variant, graphic) => {
    const root = await render(
      <LumenAlert testID="alert" variant={variant}>
        <LumenAlertTitle>Status</LumenAlertTitle>
      </LumenAlert>
    )
    const alert = one(root, instance => instance.type === 'View' && read(instance, 'testID') === 'alert')
    const svg = one(alert, isSvg)

    expect(artwork(svg)).toBe(await graphicArtwork(graphic))
    expect(read(svg, 'stroke')).toBe(resolveLumenAlertIconColor(colors, variant))
    expect(read(svg, 'width')).toBe(16)
    expect(style(alert)).toMatchObject({
      backgroundColor: resolveLumenInlineAlertColors(colors, variant).backgroundColor,
      flexDirection: 'row',
      gap: theme.spacing.md
    })
  })

  it('accepts a custom icon or omits it', async () => {
    const custom = await render(
      <LumenAlert icon={LumenSparklesIconGraphic} testID="custom">
        <LumenText>Note</LumenText>
      </LumenAlert>
    )

    expect(artwork(one(custom, isSvg))).toBe(await graphicArtwork(LumenSparklesIconGraphic))

    const plain = await render(
      <LumenAlert icon={false} testID="plain">
        <LumenText>Note</LumenText>
      </LumenAlert>
    )

    expect(all(plain, isSvg)).toHaveLength(0)
  })

  it('drops the edge on tone alerts and tints them one step stronger than toasts', () => {
    expect(resolveLumenInlineAlertColors(colors, 'default')).toEqual({
      backgroundColor: colors.surface,
      borderColor: colors.line,
      color: colors.ink
    })
    expect(resolveLumenInlineAlertColors(colors, 'destructive')).toEqual({
      backgroundColor: '#F9ECEB',
      borderColor: 'transparent',
      color: colors.ink
    })
    expect(resolveLumenInlineAlertColors(colors, 'warning').backgroundColor).toBe('#F5ECE2')
    expect(resolveLumenInlineAlertColors(createLumenTheme('dark').colors, 'success').backgroundColor).toBe('#1F2829')
    expect(resolveLumenAlertIconColor(colors, 'default')).toBe(colors.brand)
    expect(resolveLumenAlertIconColor(colors, 'destructive')).toBe(colors.danger)
  })
})

describe('overlay close focus ring', () => {
  it('draws the Lumen ring only while focus is visible and otherwise removes the default outline', async () => {
    expect(resolveLumenFocusRingStyle(theme, true)).toEqual({
      outlineColor: colors.brand,
      outlineOffset: 2,
      outlineStyle: 'solid',
      outlineWidth: 2
    })
    expect(resolveLumenFocusRingStyle(theme, false)).toEqual({ outlineStyle: 'solid', outlineWidth: 0 })

    const root = await render(
      <LumenAlertDialog
        closeLabel="Close dialog"
        confirmLabel="Delete"
        onConfirm={vi.fn()}
        onDismiss={vi.fn()}
        title="Delete?"
        visible
      />
    )
    const close = (): TestInstance => labelled(root, 'Close dialog')

    expect(style(close())).toMatchObject({ outlineWidth: 0 })
    const focus = read(close(), 'onFocus')
    const blur = read(close(), 'onBlur')

    if (typeof focus !== 'function' || typeof blur !== 'function') throw new Error('Missing focus handlers')
    act(() => {
      Reflect.apply(focus, undefined, [])
    })
    // Native platforms only move focus from a keyboard or assistive technology, so focus is visible.
    expect(style(close())).toMatchObject({ outlineColor: colors.brand, outlineWidth: 2 })
    act(() => {
      Reflect.apply(blur, undefined, [])
    })
    expect(style(close())).toMatchObject({ outlineWidth: 0 })
  })
})

describe('share button', () => {
  it('is an outline action led by a decorative share icon', async () => {
    const root = await render(<LumenShareButton content={{ message: 'Release notes' }} label="Share release" />)
    const button = one(root, instance => instance.type === 'Pressable')

    const outline = resolveLumenActionAppearance(theme, {
      disabled: false,
      intent: 'outline',
      loading: false,
      pressed: false
    })

    expect(style(button)).toMatchObject({ backgroundColor: outline.backgroundColor, borderColor: outline.borderColor })
    expect(artwork(one(button, isSvg))).toBe(await graphicArtwork(LumenShareIconGraphic))
    expect(textContent(button)).toBe('Share release')
  })
})

describe('media thumbnail tiles', () => {
  it('puts the order in a corner chip and keeps the caption to one line', async () => {
    const root = await render(
      <LumenMediaThumbnail label="Lake at dusk" onSelectionChange={vi.fn()} order={2} selected={false}>
        <LumenText>Photo</LumenText>
      </LumenMediaThumbnail>
    )
    const tile = labelled(root, 'Lake at dusk')
    const caption = one(tile, instance => instance.type === 'Text' && read(instance, 'children') === 'Lake at dusk')
    const chip = one(tile, instance => instance.type === 'Text' && read(instance, 'children') === 2)

    expect(read(caption, 'numberOfLines')).toBe(1)
    expect(style(caption)).toMatchObject({ color: colors.ink, fontSize: 13, fontWeight: '500', lineHeight: 20 })
    expect(style(chip)).toMatchObject({ fontVariant: ['tabular-nums'], fontWeight: '600' })
    expect(read(tile, 'accessibilityValue')).toEqual({ text: '2' })
    expect(read(tile, 'accessibilityState')).toMatchObject({ disabled: false, selected: false })
  })

  it('replaces a failed preview with a placeholder and its state label instead of the image', async () => {
    const root = await render(
      <LumenMediaThumbnail
        label="Unavailable photo"
        onSelectionChange={vi.fn()}
        selected={false}
        state="error"
        stateLabel="Could not load preview"
      >
        <LumenText>Photo</LumenText>
      </LumenMediaThumbnail>
    )
    const tile = labelled(root, 'Unavailable photo')
    const texts = all(tile, instance => instance.type === 'Text').map(text => read(text, 'children'))

    expect(texts).not.toContain('Photo')
    expect(texts).toContain('Could not load preview')
    expect(artwork(one(tile, isSvg))).toBe(await graphicArtwork(LumenImageOffIconGraphic))
    expect(read(tile, 'accessibilityValue')).toEqual({ text: 'Could not load preview' })
    expect(read(tile, 'disabled')).toBe(true)
  })

  it('heads a filmstrip with the collection name and a muted live selection count', async () => {
    const root = await render(
      <LumenMediaFilmstrip label="Photos" selectionLabel="1 selected">
        <LumenText>Tile</LumenText>
      </LumenMediaFilmstrip>
    )
    const heading = one(root, instance => instance.type === 'Text' && read(instance, 'children') === 'Photos')
    const count = one(root, instance => instance.type === 'Text' && read(instance, 'children') === '1 selected')

    expect(style(heading)).toMatchObject({ color: colors.ink, fontWeight: '600' })
    expect(style(count)).toMatchObject({ color: colors.inkMuted, fontVariant: ['tabular-nums'] })
    expect(read(count, 'accessibilityLiveRegion')).toBe('polite')
  })
})

describe('list row', () => {
  it('is a compact transparent row with a 44pt minimum height', async () => {
    const root = await render(
      <LumenListRow testID="row">
        <LumenText>Production docs</LumenText>
      </LumenListRow>
    )
    const row = one(root, instance => instance.type === 'View' && read(instance, 'testID') === 'row')

    expect(style(row)).toMatchObject({
      backgroundColor: 'transparent',
      minHeight: 44,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: 10
    })
  })
})
