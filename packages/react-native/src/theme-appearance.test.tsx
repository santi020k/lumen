import { act, type ReactElement } from 'react'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, describe, expect, test as it, vi } from 'vitest'
import { LumenButton, LumenText, LumenTextField } from './foundation-primitives.js'
import { LumenProvider } from './provider.js'
import { LumenCard } from './shared-components.js'
import { createLumenTheme, type LumenTheme, type LumenThemeDefinition } from './theme.js'
import { luminousTheme } from './themes/luminous.js'
import { signalTheme } from './themes/signal.js'
import { voltageTheme } from './themes/voltage.js'
import { lumenRadii, lumenSpacing } from './tokens.generated.js'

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

describe('themed primitives', () => {
  it('keep the default appearance unchanged', () => {
    const root = render(undefined, sample)
    const button = styleOf(first(root, 'Pressable'))

    // The default theme names Inter; hosts that don't register it fall back to the system font.
    expect(styleOf(first(root, 'Text'))).toHaveProperty('fontFamily', 'Inter')
    expect(styleOf(first(root, 'Text'))).not.toHaveProperty('letterSpacing')
    expect(button).toMatchObject({ borderRadius: lumenRadii.sm, borderWidth: 1 })
    expect(button).not.toHaveProperty('boxShadow')
    expect(styleOf(first(root, 'TextInput'))).toMatchObject({
      borderWidth: 1,
      minHeight: 44,
      paddingVertical: lumenSpacing.sm
    })
    expect(styleOf(first(root, 'View'))).not.toHaveProperty('boxShadow')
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
})
