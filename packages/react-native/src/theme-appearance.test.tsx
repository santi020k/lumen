import { act, type ReactElement } from 'react'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, describe, expect, test as it, vi } from 'vitest'
import { LumenBadge, LumenButton, LumenText, LumenTextField } from './foundation-primitives.js'
import { LumenProvider } from './provider.js'
import { mixLumenColors, resolveLumenShadowStyle } from './recipes.js'
import { LumenRadioGroup, LumenSegmentedControl } from './selection-components.js'
import { LumenAlert, LumenCard } from './shared-components.js'
import { createLumenTheme, type LumenTheme, type LumenThemeDefinition } from './theme.js'
import { luminousTheme } from './themes/luminous.js'
import { signalTheme } from './themes/signal.js'
import { studioTheme } from './themes/studio.js'
import { voltageTheme } from './themes/voltage.js'
import { lumenColorMix, lumenRadii, lumenSpacing } from './tokens.generated.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const nativePlatform = vi.hoisted(() => ({ OS: 'ios' }))

vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)

  return {
    ActivityIndicator: host('ActivityIndicator'),
    Image: host('Image'),
    Platform: nativePlatform,
    Pressable: host('Pressable'),
    Text: host('Text'),
    TextInput: host('TextInput'),
    useColorScheme: () => 'light',
    View: host('View')
  }
})

vi.mock('react-native-svg', async () => {
  const { createElement } = await import('react')
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)

  return Object.fromEntries(
    ['Circle', 'G', 'Line', 'Path', 'Polygon', 'Polyline', 'Rect', 'Svg'].map(name => [name, host(name)])
  )
})

type Style = Record<string, unknown>

const mountedRoots: Root[] = []

afterEach(() => {
  act(() => {
    for (const root of mountedRoots) root.unmount()
  })

  mountedRoots.length = 0
  nativePlatform.OS = 'ios'
})

const isStyle = (value: unknown): value is Style => typeof value === 'object' && value !== null && !Array.isArray(value)

const flatten = (value: unknown): Style => {
  if (Array.isArray(value)) return value.reduce<Style>((style, entry) => Object.assign(style, flatten(entry)), {})

  return isStyle(value) ? value : {}
}

const styleOf = (instance: TestInstance, pressed = false): Style => {
  const style: unknown = (instance.props as Record<string, unknown>).style

  return flatten(typeof style === 'function' ? Reflect.apply(style, undefined, [{ pressed }]) : style)
}

const render = (appearance: LumenTheme | LumenThemeDefinition | undefined, element: ReactElement): Root => {
  const root = createRoot({ publicTextComponentTypes: ['Text'], textComponentTypes: ['Text'] })
  const theme =
    appearance && 'colors' in appearance
      ? appearance
      : createLumenTheme('light', appearance ? { definition: appearance } : {})

  mountedRoots.push(root)

  act(() => {
    root.render(<LumenProvider theme={theme}>{element}</LumenProvider>)
  })

  return root
}

const first = (root: Root, type: string): TestInstance => {
  const instance = root.container.queryAll(candidate => candidate.type === type)[0]

  if (!instance) throw new Error(`Expected a ${type}`)

  return instance
}

const sample = (
  <>
    <LumenText variant="title">Heading</LumenText>
    <LumenButton onPress={vi.fn()}>Save</LumenButton>
    <LumenTextField accessibilityLabel="Name" />
    <LumenCard>
      <LumenText>Body</LumenText>
    </LumenCard>
  </>
)

const lightTheme = createLumenTheme('light')
const smallShadow = resolveLumenShadowStyle(lightTheme, 'sm').boxShadow

describe('themed primitives', () => {
  it('give the default appearance token depth and lighter card edges', () => {
    const root = render(undefined, sample)
    const button = styleOf(first(root, 'Pressable'))
    const card = styleOf(first(root, 'View'))

    // The default theme names Inter; hosts that don't register it fall back to the system font.
    expect(styleOf(first(root, 'Text'))).toHaveProperty('fontFamily', 'Inter')
    expect(styleOf(first(root, 'Text'))).not.toHaveProperty('letterSpacing')
    expect(button).toMatchObject({ borderRadius: lumenRadii.sm, borderWidth: 1, boxShadow: smallShadow })
    expect(styleOf(first(root, 'TextInput'))).toMatchObject({
      borderWidth: 1,
      boxShadow: smallShadow,
      fontSize: lightTheme.fontSizes.md,
      minHeight: 44,
      paddingVertical: lumenSpacing.sm
    })
    expect(card).toMatchObject({
      borderColor: mixLumenColors(lightTheme.colors.line, lightTheme.colors.surface, lumenColorMix.cardBorder),
      boxShadow: smallShadow
    })
  })

  it('flattens muted cards and tone alerts while the neutral alert keeps its resting shadow', () => {
    const root = render(
      undefined,
      <>
        <LumenCard variant="muted">
          <LumenText>Grouped</LumenText>
        </LumenCard>
        <LumenAlert testID="neutral">
          <LumenText>Note</LumenText>
        </LumenAlert>
        <LumenAlert testID="danger" variant="destructive">
          <LumenText>Failed</LumenText>
        </LumenAlert>
      </>
    )
    const byTestId = (testID: string): TestInstance => {
      const match = root.container.queryAll(
        candidate => candidate.type === 'View' && (candidate.props as Record<string, unknown>).testID === testID
      )[0]

      if (!match) throw new Error(`Expected ${testID}`)

      return match
    }

    expect(styleOf(first(root, 'View'))).toMatchObject({ borderColor: 'transparent' })
    expect(styleOf(first(root, 'View'))).not.toHaveProperty('boxShadow')
    expect(styleOf(byTestId('neutral'))).toMatchObject({ boxShadow: smallShadow })
    expect(styleOf(byTestId('danger'))).not.toHaveProperty('boxShadow')
    // Inline tone alerts drop the edge and tint 9% of the tone into the surface (styles.css `.ui-alert--destructive`).
    expect(styleOf(byTestId('danger'))).toMatchObject({ backgroundColor: '#F9ECEB', borderColor: 'transparent' })
  })

  it('repaints disabled buttons with the neutral palette at full opacity', () => {
    const root = render(
      undefined,
      <LumenButton disabled onPress={vi.fn()}>
        Save
      </LumenButton>
    )
    const text = root.container.queryAll(candidate => candidate.type === 'Text')[0]

    if (!text) throw new Error('Expected a button label')

    expect(styleOf(first(root, 'Pressable'))).toMatchObject({
      backgroundColor: lightTheme.colors.surfaceMuted,
      borderColor: lightTheme.colors.line,
      opacity: 1
    })
    expect(styleOf(first(root, 'Pressable'))).not.toHaveProperty('boxShadow')
    expect(styleOf(text)).toMatchObject({ color: lightTheme.colors.inkMuted })
  })

  it('gives tone badges an opaque surface and a hairline edge', () => {
    const root = render(undefined, <LumenBadge tone="danger">Failed</LumenBadge>)

    expect(styleOf(first(root, 'View'))).toMatchObject({
      backgroundColor: '#FBF2F2',
      borderColor: '#CAA6AA',
      borderWidth: 1
    })
  })

  it('luminous renders Manrope, pill actions and soft card depth', () => {
    const root = render(luminousTheme, sample)
    const title = styleOf(first(root, 'Text'))

    expect(title).toMatchObject({ fontFamily: 'Manrope', fontWeight: '700' })
    expect(title.letterSpacing).toBeCloseTo(-0.03 * 24)
    expect(styleOf(first(root, 'Pressable')).borderRadius).toBe(lumenRadii.full)
    expect(styleOf(first(root, 'TextInput')).fontFamily).toBe('Manrope')
    expect(styleOf(first(root, 'View')).boxShadow).toHaveLength(2)
  })

  it('voltage tightens padding without shrinking the 44pt target', () => {
    const root = render(voltageTheme, sample)
    const input = styleOf(first(root, 'TextInput'))

    expect(input).toMatchObject({ fontFamily: 'Inter', minHeight: 44, paddingVertical: lumenSpacing.xs })
    expect(styleOf(first(root, 'Pressable'))).toMatchObject({ borderRadius: voltageTheme.radii.sm, minHeight: 44 })
  })

  it('signal outlines actions with an offset shadow that settles on press', () => {
    const root = render(signalTheme, sample)
    const button = first(root, 'Pressable')

    expect(styleOf(button)).toMatchObject({
      borderColor: signalTheme.light.line,
      borderWidth: 1.5,
      boxShadow: [{ offsetX: 2, offsetY: 2, blurRadius: 0, color: signalTheme.light.line }]
    })
    expect(styleOf(button, true)).not.toHaveProperty('boxShadow')
    expect(styleOf(first(root, 'TextInput')).borderWidth).toBe(1.5)
  })

  it('studio keeps cards flat and bordered, fills actions with ink and stays compact on 44pt targets', () => {
    const studio = createLumenTheme('light', { definition: studioTheme })
    const root = render(studioTheme, sample)
    const title = styleOf(first(root, 'Text'))
    const card = styleOf(first(root, 'View'))

    expect(title).toMatchObject({ fontFamily: 'Inter', fontWeight: '600' })
    expect(title.letterSpacing).toBeCloseTo(-0.02 * 24)
    expect(styleOf(first(root, 'Pressable'))).toMatchObject({
      backgroundColor: studioTheme.light.ink,
      borderRadius: 4,
      borderWidth: 1,
      boxShadow: resolveLumenShadowStyle(studio, 'sm').boxShadow,
      minHeight: 44
    })
    expect(styleOf(first(root, 'TextInput'))).toMatchObject({
      borderRadius: 4,
      fontFamily: 'Inter',
      fontSize: 16,
      minHeight: 44,
      paddingVertical: lumenSpacing.xs
    })
    expect(card).toMatchObject({
      borderColor: studioTheme.light.line,
      borderRadius: 8,
      borderWidth: 1,
      gap: studio.spacing.md
    })
    expect(card).not.toHaveProperty('boxShadow')

    const action = render(studioTheme, <LumenButton onPress={vi.fn()}>Save</LumenButton>)

    expect(styleOf(first(action, 'Text'))).toMatchObject({ color: studioTheme.light.onBrand })
  })
  it('plain appearance border widths keep 1pt controls and widen only cards', () => {
    const root = render(createLumenTheme('light', { appearance: { borderWidth: 2 } }), sample)

    expect(styleOf(first(root, 'Pressable')).borderWidth).toBe(1)
    expect(styleOf(first(root, 'TextInput')).borderWidth).toBe(1)
    expect(styleOf(first(root, 'View')).borderWidth).toBe(2)
  })

  it('android keeps the system font for a bundled variable font', () => {
    nativePlatform.OS = 'android'
    const root = render(luminousTheme, sample)

    expect(styleOf(first(root, 'Text'))).not.toHaveProperty('fontFamily')
    expect(styleOf(first(root, 'Text'))).toMatchObject({ fontWeight: '700' })
    expect(styleOf(first(root, 'TextInput'))).not.toHaveProperty('fontFamily')
  })

  it('android renders a registered static family', () => {
    nativePlatform.OS = 'android'
    const root = render(
      { ...luminousTheme, typography: { ...luminousTheme.typography, androidFamily: 'manrope_static' } },
      sample
    )

    expect(styleOf(first(root, 'Text')).fontFamily).toBe('manrope_static')
    expect(styleOf(first(root, 'TextInput')).fontFamily).toBe('manrope_static')
  })

  it('selection group labels, options, and descriptions use the theme font', () => {
    const options = [
      { label: 'Design', value: 'design' },
      { description: 'Builds and ships changes', label: 'Develop', value: 'develop' }
    ]

    const root = render(
      undefined,
      <>
        <LumenSegmentedControl label="Primary role" onValueChange={vi.fn()} options={options} value="develop" />
        <LumenRadioGroup label="Review role" onValueChange={vi.fn()} options={options} value="design" />
      </>
    )

    const texts = root.container.queryAll(candidate => candidate.type === 'Text')

    expect(texts.length).toBeGreaterThanOrEqual(7)

    for (const text of texts) expect(styleOf(text)).toHaveProperty('fontFamily', 'Inter')
  })
})

describe('text field states', () => {
  const invoke = (instance: TestInstance, key: string): void => {
    const action = (instance.props as Record<string, unknown>)[key]

    if (typeof action !== 'function') throw new Error(`Missing ${key}`)

    act(() => {
      Reflect.apply(action, undefined, [{}])
    })
  }

  it('draws the brand focus ring while focused and forwards focus handlers', () => {
    const onFocus = vi.fn()
    const onBlur = vi.fn()
    const root = render(undefined, <LumenTextField accessibilityLabel="Name" onBlur={onBlur} onFocus={onFocus} />)

    invoke(first(root, 'TextInput'), 'onFocus')

    expect(onFocus).toHaveBeenCalledOnce()
    expect(styleOf(first(root, 'TextInput'))).toMatchObject({
      borderColor: lightTheme.colors.brand,
      boxShadow: [
        expect.objectContaining({ color: lightTheme.colors.brand, spreadDistance: 1 }),
        expect.objectContaining({ color: 'rgba(74, 44, 221, 0.18)', spreadDistance: 4 })
      ]
    })

    invoke(first(root, 'TextInput'), 'onBlur')

    expect(onBlur).toHaveBeenCalledOnce()
    expect(styleOf(first(root, 'TextInput'))).toMatchObject({
      borderColor: lightTheme.colors.line,
      boxShadow: smallShadow
    })
  })

  it('mixes danger into an invalid edge at rest and focuses in danger', () => {
    const root = render(undefined, <LumenTextField accessibilityLabel="Name" error />)

    expect(styleOf(first(root, 'TextInput'))).toMatchObject({
      borderColor: mixLumenColors(lightTheme.colors.danger, lightTheme.colors.line, lumenColorMix.invalidBorder)
    })

    invoke(first(root, 'TextInput'), 'onFocus')

    expect(styleOf(first(root, 'TextInput'))).toMatchObject({ borderColor: lightTheme.colors.danger })
  })

  it('keeps read-only fields readable and stops disabled fields from fading', () => {
    const root = render(
      undefined,
      <>
        <LumenTextField accessibilityLabel="Reference" readOnly />
        <LumenTextField accessibilityLabel="Locked" editable={false} />
      </>
    )
    const [readOnly, disabled] = root.container.queryAll(candidate => candidate.type === 'TextInput')

    if (!readOnly || !disabled) throw new Error('Expected two fields')

    expect((readOnly.props as Record<string, unknown>).readOnly).toBe(true)
    expect((readOnly.props as Record<string, unknown>).accessibilityState).toEqual({ disabled: false })
    expect(styleOf(readOnly)).toMatchObject({
      backgroundColor: lightTheme.colors.surfaceMuted,
      boxShadow: [],
      color: lightTheme.colors.ink
    })
    expect(styleOf(readOnly)).not.toHaveProperty('opacity')
    expect((disabled.props as Record<string, unknown>).readOnly).toBeUndefined()
    expect(styleOf(disabled)).toMatchObject({
      backgroundColor: lightTheme.colors.surfaceMuted,
      boxShadow: [],
      color: lightTheme.colors.inkMuted
    })
    expect(styleOf(disabled)).not.toHaveProperty('opacity')
  })
})
