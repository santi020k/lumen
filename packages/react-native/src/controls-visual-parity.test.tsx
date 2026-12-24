import { act, type ComponentRef, createElement, createRef, type ReactElement, type ReactNode } from 'react'
import type { PressableProps, Switch } from 'react-native'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import { LumenNumberField } from './advanced-form-components.js'
import { LumenImageComparison } from './comparison-components.js'
import { LumenToggle } from './form-components.js'
import { resolveLumenSwitchColors } from './form-recipes.js'
import { LumenBadge, LumenButton } from './foundation-primitives.js'
import { LumenCheckbox, LumenSegmentedControl } from './selection-components.js'
import { createLumenTheme, type LumenTheme } from './theme.js'
import { LumenThemeContext } from './theme-context.js'
import { auraTheme } from './themes/aura.js'
import { luminousTheme } from './themes/luminous.js'
import { LumenSlider } from './value-components.js'

const platform = vi.hoisted(() => ({ OS: 'ios' }))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
vi.mock('react-native', () => {
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)

  return {
    AccessibilityInfo: {
      addEventListener: () => ({ remove: () => undefined }),
      isReduceMotionEnabled: () => Promise.resolve(true)
    },
    ActivityIndicator: host('ActivityIndicator'),
    Animated: {
      timing: () => ({ start: () => undefined, stop: () => undefined }),
      Value: class {
        interpolate(): Record<string, never> {
          return {}
        }

        setValue(): void {
          // Static style assertions do not advance animation values.
        }
      },
      View: host('AnimatedView')
    },
    Easing: { bezier: () => (progress: number) => progress },
    FlatList: host('FlatList'),
    I18nManager: { isRTL: false },
    Image: host('Image'),
    Platform: platform,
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
    ['Circle', 'Defs', 'G', 'Line', 'LinearGradient', 'Path', 'Polygon', 'Polyline', 'Rect', 'Stop', 'Svg'].map(
      name => [name, host(name)]
    )
  )
})

const light = createLumenTheme('light')
const dark = createLumenTheme('dark')
const roots: Root[] = []

afterEach(() => {
  platform.OS = 'ios'

  for (const root of roots.splice(0)) {
    act(() => {
      root.unmount()
    })
  }
})

const render = (element: ReactNode, theme: LumenTheme = light): Root => {
  const root = createRoot()

  roots.push(root)

  act(() => {
    root.render(<LumenThemeContext value={theme}>{element}</LumenThemeContext>)
  })

  return root
}

const read = (instance: TestInstance, name: string): unknown => {
  const props: Record<string, unknown> = instance.props

  return props[name]
}

const flatten = (entry: unknown, result: Record<string, unknown> = {}): Record<string, unknown> => {
  if (Array.isArray(entry)) {
    const items: readonly unknown[] = entry

    for (const item of items) flatten(item, result)
  } else if (typeof entry === 'object' && entry !== null) {
    Object.assign(result, entry)
  }

  return result
}

const styleOf = (instance: TestInstance): Record<string, unknown> => flatten(read(instance, 'style'))

const views = (root: Root, predicate: (style: Record<string, unknown>) => boolean): TestInstance[] =>
  root.container.queryAll(instance => instance.type === 'View' && predicate(styleOf(instance)))

const labelled = (root: Root, label: string): TestInstance => {
  const match = root.container.queryAll(instance => read(instance, 'accessibilityLabel') === label)[0]

  if (!match) throw new Error(`Missing ${label}`)

  return match
}

const textColor = (root: Root, text: string): unknown => {
  const node = root.container.queryAll(instance => instance.type === 'Text' && instance.children.includes(text))[0]

  if (!node) throw new Error(`Missing text ${text}`)

  return styleOf(node).color
}

describe('switch', () => {
  it('uses a brand-solid track and an on-brand knob when checked, in both schemes', () => {
    for (const theme of [light, dark]) {
      expect(resolveLumenSwitchColors(theme, true)).toEqual({
        knob: theme.colors.onBrand,
        knobShadow: false,
        track: theme.colors.brandSolid,
        trackBorder: theme.colors.brandSolid
      })
    }

    // The dark default knob is dark ink on a light track, so it never disappears into the fill.
    expect(resolveLumenSwitchColors(dark, true).knob).not.toBe(resolveLumenSwitchColors(dark, true).track)
  })

  it('draws the unchecked edge and knob in ink-muted, flat by default and raised in named themes', () => {
    const named = createLumenTheme('light', { definition: luminousTheme })

    for (const [theme, knobShadow] of [
      [light, false],
      [named, true]
    ] as const) {
      expect(resolveLumenSwitchColors(theme, false)).toEqual({
        knob: theme.colors.inkMuted,
        knobShadow,
        track: theme.colors.surfaceStrong,
        trackBorder: theme.colors.inkMuted
      })
    }
  })

  it('gives the system switch the same knob and track', () => {
    for (const value of [false, true]) {
      const root = render(<LumenToggle label="Updates" onValueChange={vi.fn()} value={value} />)
      const host = root.container.queryAll(instance => instance.type === 'Switch')[0]
      const { knob, track } = resolveLumenSwitchColors(light, value)

      expect(host?.props.thumbColor).toBe(knob)
      expect(host?.props.trackColor).toMatchObject({ [String(value)]: track })
    }
  })

  it('draws the web switch itself with the knob inside the track', () => {
    platform.OS = 'web'

    const root = render(<LumenToggle label="Updates" onValueChange={vi.fn()} value />)

    const switchHost = root.container.queryAll(instance => instance.type === 'Switch')[0]

    if (!switchHost) throw new Error('Missing switch host')
    expect(styleOf(switchHost)).toMatchObject({ opacity: 0, position: 'absolute' })

    const [track] = views(root, style => style.backgroundColor === light.colors.brandSolid)

    if (!track) throw new Error('Missing switch track')

    const trackStyle = styleOf(track)
    const knob = track.queryAll(instance => instance.type === 'View')[0]

    if (!knob) throw new Error('Missing switch knob')

    expect(trackStyle).toMatchObject({ height: 22, justifyContent: 'flex-end', width: 40 })
    expect(styleOf(knob)).toMatchObject({ backgroundColor: light.colors.onBrand, height: 16, width: 16 })
    expect(Number(styleOf(knob).height)).toBeLessThan(Number(trackStyle.height))
  })

  it('runs a gradient theme under the checked web track and keeps unchecked and disabled tracks solid', () => {
    platform.OS = 'web'

    const aura = createLumenTheme('light', { definition: auraTheme })

    // Gradient fills are the views that carry a CSS background image.
    const fills = (instance: TestInstance): TestInstance[] =>
      instance.queryAll(
        candidate => candidate.type === 'View' && typeof styleOf(candidate).backgroundImage === 'string'
      )

    const gradients = (root: Root): TestInstance[] => fills(root.container)

    const checked = render(<LumenToggle label="Updates" onValueChange={vi.fn()} value />, aura)
    const [track] = views(checked, style => style.backgroundColor === aura.colors.brandSolid)

    if (!track) throw new Error('Missing switch track')

    expect(styleOf(track)).toMatchObject({ borderColor: 'transparent', borderRadius: aura.radii.full })
    const [fill] = fills(track)

    if (!fill) throw new Error('Missing switch gradient')

    // The web renderer takes the standard CSS background image and the fill covers the track's border.
    expect(styleOf(fill)).toMatchObject({
      backgroundImage: `linear-gradient(135deg, ${auraTheme.brandGradient.light.join(', ')})`,
      borderRadius: aura.radii.full,
      position: 'absolute'
    })
    expect(styleOf(fill)).not.toHaveProperty('experimental_backgroundImage')
    expect(fills(track)).toHaveLength(1)
    expect(gradients(render(<LumenToggle label="Off" onValueChange={vi.fn()} value={false} />, aura))).toHaveLength(0)
    expect(gradients(render(<LumenToggle disabled label="Locked" onValueChange={vi.fn()} value />, aura))).toHaveLength(
      0
    )
  })

  it('preserves web Switch identity and ref while exposing only the outer switch action', () => {
    platform.OS = 'web'
    const ref = createRef<ComponentRef<typeof Switch>>()
    const changed = vi.fn()
    const onLayout = vi.fn()
    const root = render(
      <LumenToggle
        label="Updates"
        nativeID="updates"
        onLayout={onLayout}
        onValueChange={changed}
        ref={ref}
        testID="updates-control"
        value={false}
      />
    )
    const control = root.container.queryAll(instance => instance.type === 'Switch')[0]
    const outer = root.container.queryAll(instance => instance.type === 'Pressable')[0]

    if (!control || !outer) throw new Error('Missing switch hosts')
    expect(read(control, 'ref')).toBe(ref)
    expect(read(control, 'testID')).toBe('updates-control')
    expect(read(control, 'nativeID')).toBe('updates')
    expect(read(control, 'onLayout')).toBe(onLayout)
    expect(read(control, 'aria-hidden')).toBe(true)
    expect(read(control, 'importantForAccessibility')).toBe('no-hide-descendants')
    expect(read(control, 'disabled')).toBe(true)
    expect(read(control, 'pointerEvents')).toBe('none')
    expect(read(control, 'onValueChange')).toBeUndefined()
    expect(read(outer, 'accessibilityRole')).toBe('switch')
    const press = read(outer, 'onPress')

    if (typeof press !== 'function') throw new Error('Missing switch press')
    act(() => {
      Reflect.apply(press, undefined, [])
    })
    expect(changed.mock.calls).toEqual([[true]])
  })

  it('keeps the native switch on iOS with on-brand and brand-solid colors', () => {
    const root = render(<LumenToggle label="Updates" onValueChange={vi.fn()} value />)
    const control = root.container.queryAll(instance => instance.type === 'Switch')[0]

    if (!control) throw new Error('Missing native switch')

    expect(read(control, 'thumbColor')).toBe(light.colors.onBrand)
    expect(read(control, 'trackColor')).toEqual({ false: light.colors.surfaceStrong, true: light.colors.brandSolid })
  })
})

describe('slider', () => {
  it('fills the active track and thumb with the brand and draws ticks only on coarse scales', () => {
    const root = render(<LumenSlider label="Volume" max={100} min={0} onValueChange={vi.fn()} step={25} value={50} />)
    const brand = views(root, style => style.backgroundColor === light.colors.brand)

    expect(brand.map(styleOf)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ width: '50%' }),
        expect.objectContaining({ borderColor: light.colors.surface, height: 20, width: 20 })
      ])
    )
    expect(views(root, style => style.backgroundColor === light.colors.brandSolid)).toHaveLength(0)

    const ticks = views(root, style => style.position === 'absolute' && style.width === 2)

    expect(ticks.map(tick => styleOf(tick).start)).toEqual(['25%', '50%', '75%'])

    const fine = render(<LumenSlider label="Speed" max={100} min={0} onValueChange={vi.fn()} step={1} value={50} />)

    expect(views(fine, style => style.position === 'absolute' && style.width === 2)).toHaveLength(0)
  })
})

describe('badge variants', () => {
  it('renders solid and outline badges and keeps soft as the default', () => {
    const root = render(
      <>
        <LumenBadge testID="soft">Soft</LumenBadge>
        <LumenBadge testID="solid" variant="solid">
          Solid
        </LumenBadge>
        <LumenBadge testID="outline" variant="outline">
          Outline
        </LumenBadge>
      </>
    )
    const badge = (id: string): Record<string, unknown> => {
      const match = root.container.queryAll(instance => read(instance, 'testID') === id)[0]

      if (!match) throw new Error(`Missing ${id}`)

      return styleOf(match)
    }

    expect(badge('soft')).toMatchObject({ backgroundColor: light.colors.surfaceMuted })
    expect(badge('solid')).toMatchObject({ backgroundColor: light.colors.brandSolid })
    expect(textColor(root, 'Solid')).toBe(light.colors.onBrand)
    expect(badge('outline')).toMatchObject({ backgroundColor: 'transparent', borderColor: light.colors.line })
  })
})

describe('outline button', () => {
  it('turns its label brand while pressed and back to ink on release', () => {
    const root = render(
      <LumenButton accessibilityLabel="Discard" intent="outline">
        Discard
      </LumenButton>
    )
    const button = labelled(root, 'Discard')

    expect(styleOf(button)).toMatchObject({
      backgroundColor: light.colors.surface,
      borderColor: light.colors.line,
      borderWidth: 1
    })
    expect(textColor(root, 'Discard')).toBe(light.colors.ink)

    const pressIn = read(button, 'onPressIn')
    const pressOut = read(button, 'onPressOut')

    if (typeof pressIn !== 'function' || typeof pressOut !== 'function') throw new Error('Missing press handlers')

    act(() => {
      Reflect.apply(pressIn, undefined, [{}])
    })

    expect(textColor(root, 'Discard')).toBe(light.colors.brand)

    act(() => {
      Reflect.apply(pressOut, undefined, [{}])
    })

    expect(textColor(root, 'Discard')).toBe(light.colors.ink)
  })

  it('still calls consumer press handlers', () => {
    const onPressIn = vi.fn()
    const root = render(
      <LumenButton accessibilityLabel="Save" intent="outline" onPressIn={onPressIn}>
        Save
      </LumenButton>
    )
    const pressIn = read(labelled(root, 'Save'), 'onPressIn')

    if (typeof pressIn !== 'function') throw new Error('Missing press handler')

    act(() => {
      Reflect.apply(pressIn, undefined, [{}])
    })

    expect(onPressIn).toHaveBeenCalledOnce()
  })
})

describe('number field', () => {
  it('attaches bordered minus and plus actions to the field row', () => {
    const root = render(<LumenNumberField label="Seats" min="1" onValueChange={vi.fn()} value="3" />)
    const decrease = labelled(root, 'Decrease value')
    const increase = labelled(root, 'Increase value')
    const stepLabels = new Set(['Decrease value', 'Increase value'])
    const row = root.container.queryAll(
      instance =>
        instance.type === 'View' &&
        styleOf(instance).flexDirection === 'row' &&
        instance.queryAll(child => child.type === 'TextInput').length === 1 &&
        instance.queryAll(child => stepLabels.has(String(read(child, 'accessibilityLabel')))).length === 2
    )

    expect(row.length).toBeGreaterThan(0)

    for (const action of [decrease, increase]) {
      expect(styleOf(action)).toMatchObject({
        backgroundColor: light.colors.surface,
        borderColor: light.colors.line,
        height: 44,
        width: 44
      })
    }
  })
})

describe('checkbox', () => {
  it('announces a mixed state with a brand box and requests checked on press', () => {
    const onCheckedChange = vi.fn()
    const root = render(
      <LumenCheckbox checked={false} indeterminate label="Select all rows" onCheckedChange={onCheckedChange} />
    )
    const checkbox = labelled(root, 'Select all rows')

    expect(read(checkbox, 'aria-checked')).toBe('mixed')
    expect(read(checkbox, 'accessibilityState')).toEqual({ checked: 'mixed', disabled: false })
    expect(views(root, style => style.backgroundColor === light.colors.brandSolid)).toHaveLength(1)

    const press = read(checkbox, 'onPress')

    if (typeof press !== 'function') throw new Error('Missing press handler')

    act(() => {
      Reflect.apply(press, undefined, [])
    })

    expect(onCheckedChange).toHaveBeenCalledWith(true)
  })

  it('keeps the unchecked box and toggles normally without the mixed state', () => {
    const onCheckedChange = vi.fn()
    const root = render(<LumenCheckbox checked label="Notify me" onCheckedChange={onCheckedChange} />)
    const checkbox = labelled(root, 'Notify me')

    expect(read(checkbox, 'aria-checked')).toBe(true)

    const press = read(checkbox, 'onPress')

    if (typeof press !== 'function') throw new Error('Missing press handler')

    act(() => {
      Reflect.apply(press, undefined, [])
    })

    expect(onCheckedChange).toHaveBeenCalledWith(false)
  })
})

describe('segmented control', () => {
  const densityOptions = [
    { label: 'Compact', value: 'compact' },
    { label: 'Comfortable', value: 'comfortable' }
  ] as const

  const trackOf = (root: Root): TestInstance => {
    const track = root.container.queryAll(
      instance => instance.type === 'View' && read(instance, 'accessibilityRole') === 'radiogroup'
    )[0]

    if (!track) throw new Error('Missing segmented track')

    return track
  }

  it('hugs its labels by default, like the inline-flex web control, so segments keep their label widths', () => {
    const root = render(
      <LumenSegmentedControl
        label="Control density"
        onValueChange={vi.fn()}
        options={densityOptions}
        value="comfortable"
      />
    )

    expect(styleOf(trackOf(root))).toMatchObject({ alignSelf: 'flex-start' })

    for (const label of ['Compact', 'Comfortable']) {
      const style = styleOf(labelled(root, label))

      expect(style).toMatchObject({ flexBasis: 'auto', flexGrow: 0, flexShrink: 1 })
      expect(style).not.toHaveProperty('flex')
    }
  })

  it.each([{ alignSelf: 'stretch' }, { width: '100%' }] as const)(
    'fills the width it is given (%o) and shares it equally between segments',
    fill => {
      const root = render(
        <LumenSegmentedControl
          label="Control density"
          onValueChange={vi.fn()}
          options={densityOptions}
          style={[{ marginTop: 4 }, fill]}
          value="comfortable"
        />
      )

      expect(styleOf(trackOf(root))).toMatchObject({ alignSelf: 'stretch' })

      for (const label of ['Compact', 'Comfortable']) {
        expect(styleOf(labelled(root, label))).toMatchObject({ flexBasis: 0, flexGrow: 1, flexShrink: 1 })
      }
    }
  )
})

describe('image comparison', () => {
  it('keeps the clipped after image at the full frame width so both images line up', () => {
    const root = render(
      <LumenImageComparison
        after={{ uri: 'after.png' }}
        before={{ uri: 'before.png' }}
        label="Compare images"
        onValueChange={vi.fn()}
        value={0.4}
      />
    )
    const frame = root.container.queryAll(
      instance => instance.type === 'View' && typeof read(instance, 'onLayout') === 'function'
    )[0]
    const onLayout = frame ? read(frame, 'onLayout') : undefined

    if (typeof onLayout !== 'function') throw new Error('Missing comparison frame')

    act(() => {
      Reflect.apply(onLayout, undefined, [{ nativeEvent: { layout: { height: 180, width: 320, x: 0, y: 0 } } }])
    })

    const after = root.container.queryAll(
      instance => instance.type === 'Image' && JSON.stringify(read(instance, 'source')) === '{"uri":"after.png"}'
    )[0]

    if (!after) throw new Error('Missing after image')

    expect(styleOf(after)).toMatchObject({ maxWidth: 320, position: 'absolute', width: 320 })
  })
})
