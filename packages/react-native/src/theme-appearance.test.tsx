import { act, type ReactElement } from 'react'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, describe, expect, test as it, test, vi } from 'vitest'
import { LumenBadge, LumenButton, LumenText, LumenTextField } from './foundation-primitives.js'
import { LumenStaticIconButton } from './icon-primitives.js'
import { LumenProvider, LumenThemeScope } from './provider.js'
import { mixLumenColors, resolveLumenShadowStyle } from './recipes.js'
import { LumenRadioGroup, LumenSegmentedControl } from './selection-components.js'
import { LumenAlert, LumenCard, LumenProgress } from './shared-components.js'
import { createLumenTheme, type LumenTheme, type LumenThemeDefinition } from './theme.js'
import { auraTheme } from './themes/aura.js'
import { dotsTheme } from './themes/dots.js'
import { luminousTheme } from './themes/luminous.js'
import { signalTheme } from './themes/signal.js'
import { studioTheme } from './themes/studio.js'
import { voltageTheme } from './themes/voltage.js'
import { lumenColorMix, lumenRadii, lumenSpacing, lumenSprings } from './tokens.generated.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const nativePlatform = vi.hoisted(() => ({ OS: 'ios' }))

const stopFill = vi.hoisted(() => vi.fn())
const motion = vi.hoisted(() => ({
  reduced: false,
  timing: vi.fn((_value: unknown, _config: unknown) => ({ start: vi.fn(), stop: stopFill })),
  spring: vi.fn((value: { setValue: (next: number) => void }, config: { toValue: number }) => ({
    start: () => {
      value.setValue(config.toValue)
    },
    stop: vi.fn()
  }))
}))

vi.mock('./reduced-motion.js', () => ({ useLumenReducedMotion: () => motion.reduced }))

// The platform contrast setting and its change listeners, shared with the AccessibilityInfo mock.
const contrast = vi.hoisted(() => {
  const listeners: ((enabled: boolean) => void)[] = []

  return { enabled: false, listeners }
})

vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)

  return {
    AccessibilityInfo: {
      addEventListener: (_event: string, listener: (enabled: boolean) => void) => {
        contrast.listeners.push(listener)

        return {
          remove: () => {
            contrast.listeners.splice(contrast.listeners.indexOf(listener), 1)
          }
        }
      },
      isDarkerSystemColorsEnabled: () => Promise.resolve(contrast.enabled),
      isHighTextContrastEnabled: () => Promise.resolve(contrast.enabled)
    },
    ActivityIndicator: host('ActivityIndicator'),
    // Interactive cards press through an animated Pressable.
    Animated: {
      createAnimatedComponent: (component: unknown) => component,
      spring: motion.spring,
      timing: motion.timing,
      View: host('View'),
      Value: class {
        value: number

        constructor(initial: number) {
          this.value = initial
        }

        interpolate(): string {
          return `${this.value}%`
        }

        setValue(next: number): void {
          this.value = next
        }
      }
    },
    Easing: { bezier: () => (progress: number) => progress },
    Image: host('Image'),
    Platform: nativePlatform,
    Pressable: host('Pressable'),
    StyleSheet: { flatten: (style: unknown) => flatten(style) },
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
    ['Circle', 'Defs', 'G', 'Line', 'Path', 'Pattern', 'Polygon', 'Polyline', 'Rect', 'Svg'].map(name => [
      name,
      host(name)
    ])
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
  motion.reduced = false
  motion.spring.mockClear()
  motion.timing.mockClear()
  stopFill.mockClear()
  contrast.enabled = false
  contrast.listeners.length = 0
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

// These cases check each theme's look, so they opt in to the fonts the themes name.
const render = (appearance: LumenTheme | LumenThemeDefinition | undefined, element: ReactElement): Root => {
  const root = createRoot({ publicTextComponentTypes: ['Text'], textComponentTypes: ['Text'] })
  const theme =
    appearance && 'colors' in appearance
      ? appearance
      : createLumenTheme('light', { ...(appearance && { definition: appearance }), fonts: 'bundled' })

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

describe('theme fonts', () => {
  const mount = (element: ReactElement): Root => {
    const root = createRoot({ publicTextComponentTypes: ['Text'], textComponentTypes: ['Text'] })

    mountedRoots.push(root)

    act(() => {
      root.render(element)
    })

    return root
  }

  it('renders the system font unless the app opts in to bundled fonts', () => {
    const system = mount(
      <LumenProvider definition={luminousTheme}>
        <LumenText>Body</LumenText>
      </LumenProvider>
    )

    const bundled = mount(
      <LumenProvider definition={luminousTheme} fonts="bundled">
        <LumenText>Body</LumenText>
      </LumenProvider>
    )

    expect(styleOf(first(system, 'Text'))).not.toHaveProperty('fontFamily')
    expect(styleOf(first(bundled, 'Text'))).toHaveProperty('fontFamily', 'Manrope')
  })

  it('passes the provider font choice to a theme scope', () => {
    const scoped = (fonts: 'bundled' | 'system'): Root =>
      mount(
        <LumenProvider fonts={fonts}>
          <LumenThemeScope definition={studioTheme}>
            <LumenText>Body</LumenText>
          </LumenThemeScope>
        </LumenProvider>
      )

    expect(styleOf(first(scoped('system'), 'Text'))).not.toHaveProperty('fontFamily')
    expect(styleOf(first(scoped('bundled'), 'Text'))).toHaveProperty('fontFamily', 'Inter')
  })
})

describe('themed primitives', () => {
  it('give the default appearance token depth and lighter card edges', () => {
    const root = render(undefined, sample)
    const button = styleOf(first(root, 'Pressable'))
    const card = styleOf(first(root, 'View'))

    // With bundled fonts the default theme names Inter; hosts that don't register it fall back to the
    // system font.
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

// A decorative icon for the static icon button checks.
const Glyph = (): ReactElement | null => null

describe('aura brand gradient fills', () => {
  const aura = createLumenTheme('light', { definition: auraTheme })
  const stops = auraTheme.brandGradient.light

  const propOf = (instance: TestInstance, name: string): unknown => {
    const props: Record<string, unknown> = instance.props

    return props[name]
  }

  const within = (instance: TestInstance, type: string): TestInstance[] =>
    instance.queryAll(candidate => candidate.type === type)

  const pressableNodes = (root: Root): TestInstance[] => within(root.container, 'Pressable')

  const imageOf = (colors: readonly string[]): string => `linear-gradient(135deg, ${colors.join(', ')})`

  // Gradient fills are the views that carry a CSS background image.
  const fillsOf = (host: TestInstance): TestInstance[] =>
    within(host, 'View').filter(view => typeof styleOf(view).backgroundImage === 'string')

  const fillOf = (host: TestInstance): TestInstance => {
    const [fill] = fillsOf(host)

    if (!fill) throw new Error('Expected a gradient fill')

    return fill
  }

  it('fills enabled primary actions with the gradient under a transparent edge', () => {
    const root = render(auraTheme, <LumenButton onPress={vi.fn()}>Save</LumenButton>)
    const [button] = pressableNodes(root)

    if (!button) throw new Error('Expected a button')

    const fill = fillOf(button)

    expect(styleOf(button)).toMatchObject({
      backgroundColor: aura.colors.brandSolid,
      borderColor: 'transparent',
      borderRadius: 8,
      borderWidth: 1,
      boxShadow: resolveLumenShadowStyle(aura, 'sm').boxShadow
    })
    // The fill reaches the outer edge, like web `background-origin: border-box`, and stays out of the way.
    // Native views get both background image keys: React Native 0.86 reads only the prefixed one.
    expect(styleOf(fill)).toEqual({
      backgroundImage: imageOf(stops),
      borderRadius: 8,
      bottom: -1,
      experimental_backgroundImage: imageOf(stops),
      left: -1,
      position: 'absolute',
      right: -1,
      top: -1
    })
    expect(propOf(fill, 'aria-hidden')).toBe(true)
    expect(propOf(fill, 'importantForAccessibility')).toBe('no-hide-descendants')
    expect(propOf(fill, 'pointerEvents')).toBe('none')
    expect(within(button, 'View')[0]).toBe(fill)
    expect(within(root.container, 'Svg')).toHaveLength(0)
    expect(styleOf(first(root, 'Text'))).toMatchObject({ color: aura.colors.onBrand, fontFamily: 'Geist' })
  })

  it('passes only the standard background image to the web renderer', () => {
    nativePlatform.OS = 'web'

    const root = render(auraTheme, <LumenButton onPress={vi.fn()}>Save</LumenButton>)
    const fill = fillOf(first(root, 'Pressable'))

    expect(styleOf(fill)).toMatchObject({ backgroundImage: imageOf(stops), bottom: -1, top: -1 })
    expect(styleOf(fill)).not.toHaveProperty('experimental_backgroundImage')
  })

  it('keeps a visible offset outline and draws the gradient inside it', () => {
    const outlined = createLumenTheme('light', {
      definition: { ...signalTheme, brandGradient: auraTheme.brandGradient }
    })
    const root = render(outlined, <LumenButton onPress={vi.fn()}>Save</LumenButton>)
    const button = first(root, 'Pressable')
    const { borderRadius, borderWidth } = styleOf(button)

    if (typeof borderRadius !== 'number' || typeof borderWidth !== 'number') {
      throw new Error('Expected a numeric border radius and width')
    }

    expect(styleOf(button).borderColor).toBe(outlined.colors.line)
    expect(borderWidth).toBeGreaterThan(0)
    expect(styleOf(fillOf(button))).toMatchObject({
      borderRadius: Math.max(0, borderRadius - borderWidth),
      bottom: 0,
      left: 0,
      right: 0,
      top: 0
    })
  })

  it('keeps secondary, disabled and tone actions solid and fades the gradient while loading', () => {
    const root = render(
      auraTheme,
      <>
        <LumenButton intent="secondary" onPress={vi.fn()}>
          Cancel
        </LumenButton>
        <LumenButton disabled onPress={vi.fn()}>
          Locked
        </LumenButton>
        <LumenButton loading onPress={vi.fn()}>
          Saving
        </LumenButton>
        <LumenButton onPress={vi.fn()} tone="danger">
          Delete
        </LumenButton>
        <LumenButton intent="success" onPress={vi.fn()}>
          Approve
        </LumenButton>
      </>
    )

    const [, , loading] = pressableNodes(root)

    if (!loading) throw new Error('Expected the loading button')

    // Like the web `.ui-button--loading`, the loading action keeps its gradient under the loading fade.
    expect(fillsOf(root.container)).toEqual(fillsOf(loading))
    expect(fillsOf(loading)).toHaveLength(1)
    expect(styleOf(loading)).toMatchObject({
      backgroundColor: aura.colors.brandSolid,
      borderColor: 'transparent',
      opacity: 0.8
    })
    expect(styleOf(fillOf(loading))).toMatchObject({ backgroundImage: imageOf(stops), bottom: -1, top: -1 })
  })

  it('fills primary icon actions and solid neutral badges, but not soft badges', () => {
    const root = render(
      auraTheme,
      <>
        <LumenStaticIconButton icon={Glyph} intent="primary" label="Add" onPress={vi.fn()} />
        <LumenStaticIconButton icon={Glyph} label="More" onPress={vi.fn()} />
        <LumenBadge variant="solid">New</LumenBadge>
        <LumenBadge>Draft</LumenBadge>
        <LumenBadge tone="danger" variant="solid">
          Failed
        </LumenBadge>
      </>
    )
    const [primary, quiet] = pressableNodes(root)

    if (!primary || !quiet) throw new Error('Expected two icon buttons')

    expect(fillsOf(primary)).toHaveLength(1)
    expect(styleOf(primary)).toMatchObject({ backgroundColor: aura.colors.brandSolid, borderColor: 'transparent' })
    expect(fillsOf(quiet)).toHaveLength(0)
    expect(fillsOf(root.container)).toHaveLength(2)

    const badge = within(root.container, 'View').find(
      view => styleOf(view).backgroundColor === aura.colors.brandSolid && styleOf(view).alignSelf === 'flex-start'
    )

    if (!badge) throw new Error('Expected the solid badge')

    expect(styleOf(badge)).toMatchObject({ borderColor: 'transparent', borderRadius: lumenRadii.full })
    expect(styleOf(fillOf(badge))).toMatchObject({ bottom: -1, borderRadius: lumenRadii.full, top: -1 })
  })

  it('fills default progress but leaves a custom color solid', () => {
    const root = render(
      auraTheme,
      <>
        <LumenProgress label="Upload" value={40} />
        <LumenProgress color="#0A7F5A" label="Sync" value={60} />
        <LumenProgress label="Queued" value={0} />
      </>
    )
    const gradients = fillsOf(root.container)

    expect(gradients).toHaveLength(1)

    const fill = within(root.container, 'View').find(view => styleOf(view).width === '40%')

    if (!fill) throw new Error('Expected the progress fill')

    expect(styleOf(fill)).toMatchObject({ backgroundColor: aura.colors.brandSolid })
    expect(styleOf(fillOf(fill))).toMatchObject({ bottom: 0, borderRadius: lumenRadii.full, top: 0 })
  })

  it('falls back to the solid fill while the platform asks for more contrast', async () => {
    contrast.enabled = true

    const root = render(auraTheme, <LumenButton onPress={vi.fn()}>Save</LumenButton>)

    await act(async () => {
      await Promise.resolve()
    })

    expect(fillsOf(root.container)).toHaveLength(0)
    expect(styleOf(first(root, 'Pressable'))).toMatchObject({
      backgroundColor: aura.colors.brandSolid,
      borderColor: 'transparent'
    })

    act(() => {
      for (const listener of [...contrast.listeners]) listener(false)
    })

    expect(fillsOf(root.container)).toHaveLength(1)

    act(() => {
      for (const listener of [...contrast.listeners]) listener(true)
    })

    expect(fillsOf(root.container)).toHaveLength(0)
  })

  it('reads Android high contrast text', async () => {
    nativePlatform.OS = 'android'
    contrast.enabled = true

    const root = render(auraTheme, <LumenButton onPress={vi.fn()}>Save</LumenButton>)

    await act(async () => {
      await Promise.resolve()
    })

    expect(fillsOf(root.container)).toHaveLength(0)
  })

  it('keeps every fill solid when the theme drops its gradient', () => {
    const root = render(
      { ...auraTheme, brandGradient: null },
      <>
        <LumenButton onPress={vi.fn()}>Save</LumenButton>
        <LumenBadge variant="solid">New</LumenBadge>
        <LumenProgress label="Upload" value={40} />
      </>
    )

    expect(fillsOf(root.container)).toHaveLength(0)
    expect(styleOf(first(root, 'Pressable'))).toMatchObject({
      backgroundColor: aura.colors.brandSolid,
      borderColor: aura.colors.brandSolid
    })
  })

  it('lights the dark scheme with a bloom and keeps its dark label on the lighter gradient', () => {
    const dark = createLumenTheme('dark', { definition: auraTheme })
    const root = render(dark, <LumenButton onPress={vi.fn()}>Save</LumenButton>)

    expect(styleOf(fillOf(first(root, 'Pressable'))).backgroundImage).toBe(imageOf(auraTheme.brandGradient.dark))
    expect(styleOf(first(root, 'Text'))).toMatchObject({ color: auraTheme.dark.onBrand })
    expect(styleOf(first(root, 'Pressable')).boxShadow).toEqual(resolveLumenShadowStyle(dark, 'sm').boxShadow)
  })
})

test('retargets the progress fill without delaying accessible values and stops on reduced motion', () => {
  const root = render(lightTheme, <LumenProgress value={10} />)
  const update = (value: number): void => {
    act(() => {
      root.render(
        <LumenProvider theme={lightTheme}>
          <LumenProgress value={value} />
        </LumenProvider>
      )
    })
  }

  expect(motion.timing).not.toHaveBeenCalled()
  update(60)
  expect(motion.timing).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ duration: lightTheme.durations.standard, toValue: 60, useNativeDriver: false })
  )
  expect(first(root, 'View').props).toMatchObject({ 'aria-valuenow': 60 })

  update(40)
  expect(stopFill).toHaveBeenCalledTimes(1)
  motion.reduced = true
  update(40)
  expect(stopFill).toHaveBeenCalledTimes(2)
  update(80)
  expect(motion.timing).toHaveBeenCalledTimes(2)
  expect(first(root, 'View').props).toMatchObject({ 'aria-valuenow': 80 })
})

describe('interactive card and action motion', () => {
  const trigger = (root: Root, name: 'onFocus' | 'onHoverIn' | 'onPressIn' | 'onPressOut'): void => {
    const handler = (first(root, 'Pressable').props as Record<string, unknown>)[name]

    if (typeof handler !== 'function') throw new Error(`Expected ${name}`)

    act(() => {
      Reflect.apply(handler, undefined, ['event'])
    })
  }

  it('adds the full control spring to a translated button and settles on release', () => {
    const root = render(
      lightTheme,
      <LumenButton pressMotion="spring" style={({ pressed }) => pressed && { transform: [{ translateY: 3 }] }}>
        Next round
      </LumenButton>
    )

    trigger(root, 'onPressIn')
    expect(styleOf(first(root, 'Pressable')).transform).toEqual([{ translateY: 3 }, { scale: { value: 0.975 } }])
    trigger(root, 'onPressOut')
    expect(styleOf(first(root, 'Pressable')).transform).toEqual([{ scale: { value: 1 } }])
  })

  it('uses the expressive press scale for icon buttons', () => {
    const root = render(auraTheme, <LumenStaticIconButton icon={Glyph} label="Add" pressMotion="spring" />)

    trigger(root, 'onPressIn')
    expect(motion.spring).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ stiffness: lumenSprings.bouncy.stiffness, toValue: 0.95 })
    )
  })

  it('leaves ordinary buttons still and respects reduced motion on opted-in actions', () => {
    const ordinary = render(lightTheme, <LumenButton>Save</LumenButton>)

    trigger(ordinary, 'onPressIn')
    motion.reduced = true
    const reduced = render(lightTheme, <LumenButton pressMotion="spring">Save</LumenButton>)

    trigger(reduced, 'onPressIn')
    expect(styleOf(first(reduced, 'Pressable')).transform).toBeUndefined()
    expect(motion.spring).not.toHaveBeenCalled()
  })

  it('uses the theme spring, preserves pressed translations and forwards both press events', () => {
    const onPressIn = vi.fn()
    const onPressOut = vi.fn()
    const root = render(
      lightTheme,
      <LumenCard
        onPress={vi.fn()}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={({ pressed }) => [{ minHeight: 120 }, pressed && { transform: [{ translateY: 2 }] }]}
      >
        <LumenText>Score</LumenText>
      </LumenCard>
    )

    expect(motion.spring).not.toHaveBeenCalled()
    trigger(root, 'onPressIn')
    expect(onPressIn).toHaveBeenCalledWith('event')
    expect(motion.spring).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ stiffness: lumenSprings.fast.stiffness, toValue: 0.9875, useNativeDriver: true })
    )
    expect(styleOf(first(root, 'Pressable'))).toMatchObject({
      borderColor: lightTheme.colors.brand,
      minHeight: 120,
      opacity: 0.84,
      transform: [{ translateY: 2 }, { scale: { value: 0.9875 } }]
    })

    trigger(root, 'onPressOut')
    expect(onPressOut).toHaveBeenCalledWith('event')
    expect(styleOf(first(root, 'Pressable'))).toMatchObject({ opacity: 1, transform: [{ scale: { value: 1 } }] })
  })

  it('keeps a caller scale and skips both halves of that press', () => {
    const root = render(
      lightTheme,
      <LumenCard onPress={vi.fn()} style={({ pressed }) => pressed && { transform: [{ scale: 0.95 }] }}>
        <LumenText>Open</LumenText>
      </LumenCard>
    )

    trigger(root, 'onPressIn')
    expect(styleOf(first(root, 'Pressable')).transform).toEqual([{ scale: 0.95 }])
    trigger(root, 'onPressOut')
    expect(motion.spring).not.toHaveBeenCalled()
  })

  it.each(['disabled', 'reduced'])('resets an active web press when %s', reason => {
    nativePlatform.OS = 'web'

    const theme = createLumenTheme('light', { motionIntensity: 'expressive' })
    const style = vi.fn(() => ({ minHeight: 80 }))
    const onFocus = vi.fn()
    const card = (disabled: boolean): ReactElement => (
      <LumenCard disabled={disabled} onFocus={onFocus} onLongPress={vi.fn()} style={style}>
        <LumenText>Options</LumenText>
      </LumenCard>
    )
    const root = render(theme, card(false))

    trigger(root, 'onFocus')
    trigger(root, 'onHoverIn')
    trigger(root, 'onPressIn')
    expect(onFocus).toHaveBeenCalledWith('event')
    expect(style).toHaveBeenLastCalledWith({ focused: true, hovered: true, pressed: true })
    expect(motion.spring).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ stiffness: lumenSprings.bouncy.stiffness, toValue: 0.975, useNativeDriver: false })
    )

    motion.reduced = reason === 'reduced'
    act(() => {
      root.render(<LumenProvider theme={theme}>{card(reason === 'disabled')}</LumenProvider>)
    })

    expect(styleOf(first(root, 'Pressable')).transform).toBeUndefined()
    expect(motion.spring.mock.calls[0]?.[0]).toMatchObject({ value: 1 })
    expect(styleOf(first(root, 'Pressable')).opacity).toBe(motion.reduced ? 0.84 : 0.55)

    trigger(root, 'onPressOut')
    expect(motion.spring).toHaveBeenCalledTimes(1)
  })
})

describe('dots card halftone', () => {
  const patternsOf = (root: Root): TestInstance[] => root.container.queryAll(candidate => candidate.type === 'Pattern')
  const circlesOf = (root: Root): Record<string, unknown>[] =>
    root.container
      .queryAll(candidate => candidate.type === 'Circle')
      .map(candidate => candidate.props as Record<string, unknown>)

  it.each(['light', 'dark'] as const)('fades brand dots over the top band of a standard card in %s', scheme => {
    const theme = createLumenTheme(scheme, { definition: dotsTheme })
    const root = render(
      theme,
      <LumenCard testID="card">
        <LumenText>Body</LumenText>
      </LumenCard>
    )
    const circles = circlesOf(root)
    const base = scheme === 'dark' ? 0.38 : 0.3

    expect(patternsOf(root)).toHaveLength(3)
    expect(circles.map(circle => circle.fill)).toEqual(Array.from({ length: 3 }, () => dotsTheme[scheme].brandSolid))
    expect(circles[0]?.fillOpacity).toBeCloseTo(base * (1 - 3 / 16))
    expect(circles[2]?.fillOpacity).toBeCloseTo(base * (1 - 15 / 16))
    // The layer floats over the card's top edge without joining its layout or accessibility tree.
    const layer = root.container.queryAll(
      candidate => candidate.type === 'View' && (candidate.props as Record<string, unknown>).pointerEvents === 'none'
    )[0]

    if (!layer) throw new Error('Expected the halftone layer')

    expect(styleOf(layer)).toMatchObject({ left: 0, position: 'absolute', right: 0, top: 0 })
    expect(layer.props).toMatchObject({
      accessibilityElementsHidden: true,
      'aria-hidden': true,
      importantForAccessibility: 'no-hide-descendants'
    })
  })

  it('follows a recolored brand and an interactive card', () => {
    const root = render(
      createLumenTheme('light', { colors: { brandSolid: '#0F766E' }, definition: dotsTheme }),
      <LumenCard onPress={vi.fn()}>
        <LumenText>Open</LumenText>
      </LumenCard>
    )

    expect(circlesOf(root)[0]?.fill).toBe('#0F766E')
  })

  it('keeps muted, tonal and other themes flat', () => {
    const dots = render(
      dotsTheme,
      <>
        <LumenCard variant="muted">
          <LumenText>Grouped</LumenText>
        </LumenCard>
        <LumenCard variant="success">
          <LumenText>Saved</LumenText>
        </LumenCard>
      </>
    )
    const aura = render(
      auraTheme,
      <LumenCard>
        <LumenText>Body</LumenText>
      </LumenCard>
    )

    expect(patternsOf(dots)).toHaveLength(0)
    expect(patternsOf(aura)).toHaveLength(0)
  })

  it('drops the halftone while the platform asks for more contrast', async () => {
    contrast.enabled = true

    const root = render(
      dotsTheme,
      <LumenCard>
        <LumenText>Body</LumenText>
      </LumenCard>
    )

    await act(async () => {
      await Promise.resolve()
    })

    expect(patternsOf(root)).toHaveLength(0)
  })
})
