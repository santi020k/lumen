import { act, createElement, type ReactElement } from 'react'
import type { GestureResponderEvent, PressableProps } from 'react-native'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import { LumenSettingsGroup, LumenSettingsRow } from './form-components.js'
import { LumenButton, LumenText } from './foundation-primitives.js'
import { LumenLink } from './link-components.js'
import { adaptLumenViewKeyDown } from './pressable-interaction.js'
import { resolveLumenCardBorderColor } from './recipes.js'
import { LumenListRow, LumenSectionHeader } from './structured-components.js'
import { createLumenTheme, type LumenTheme } from './theme.js'
import { LumenThemeContext } from './theme-context.js'
import { paperTheme } from './themes/paper.js'
import { lumenControlMetrics } from './tokens.generated.js'

const host = vi.hoisted(() => ({
  OS: 'ios',
  openURL: vi.fn<(url: string) => Promise<void>>(() => Promise.resolve()),
  pressed: false,
  rtl: false
}))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
vi.mock('react-native', () => {
  const hostComponent =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)

  return {
    ActivityIndicator: hostComponent('ActivityIndicator'),
    I18nManager: {
      get isRTL() {
        return host.rtl
      }
    },
    Linking: {
      openURL: (url: string) => host.openURL(url)
    },
    Platform: {
      get OS() {
        return host.OS
      }
    },
    Pressable: ({ children, style, ...props }: PressableProps): ReactElement => {
      const state = { pressed: host.pressed }

      return createElement(
        'Pressable',
        { ...props, style: typeof style === 'function' ? style(state) : style },
        typeof children === 'function' ? children(state) : children
      )
    },
    StyleSheet: { hairlineWidth: 0.5 },
    Switch: hostComponent('Switch'),
    Text: hostComponent('Text'),
    TextInput: hostComponent('TextInput'),
    View: hostComponent('View')
  }
})
vi.mock('react-native-svg', () => {
  const svgHost =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)

  return Object.fromEntries(
    ['Circle', 'G', 'Line', 'Path', 'Polygon', 'Polyline', 'Rect', 'Svg'].map(name => [name, svgHost(name)])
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
  host.OS = 'ios'
  host.openURL.mockClear()
  host.pressed = false
  host.rtl = false
})

const render = (element: ReactElement, scopedTheme: LumenTheme = theme): Root => {
  const root = createRoot()

  roots.push(root)
  act(() => {
    root.render(<LumenThemeContext value={scopedTheme}>{element}</LumenThemeContext>)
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

const all = (root: Root, predicate: (instance: TestInstance) => boolean): TestInstance[] =>
  root.container.queryAll(predicate)

const one = (root: Root, predicate: (instance: TestInstance) => boolean): TestInstance => {
  const match = all(root, predicate)[0]

  if (!match) throw new Error('Missing rendered node')

  return match
}

const byTestId =
  (testID: string): ((instance: TestInstance) => boolean) =>
  instance =>
    read(instance, 'testID') === testID

const call = (instance: TestInstance, key: string, ...args: readonly unknown[]): void => {
  const handler = read(instance, key)

  if (typeof handler !== 'function') throw new Error(`Missing ${key} handler`)

  act(() => {
    Reflect.apply(handler, undefined, args)
  })
}

const pressEvent = {} as const satisfies Partial<GestureResponderEvent>

describe('list row', () => {
  const row = (props: Partial<Parameters<typeof LumenListRow>[0]> = {}): ReactElement => (
    <LumenListRow
      leading={<LumenText>L</LumenText>}
      testID="row"
      trailing={<LumenText testID="trailing">T</LumenText>}
      {...props}
    >
      <LumenText>Lumen UI</LumenText>
    </LumenListRow>
  )
  const isSurface = (instance: TestInstance): boolean =>
    instance.type === 'Pressable' && read(instance, 'accessible') === false

  it('stays a transparent container without a press action, so child controls keep their own semantics', () => {
    const root = render(row())
    const container = one(root, byTestId('row'))

    expect(container.type).toBe('View')
    expect(read(container, 'accessibilityRole')).toBeUndefined()
    expect(style(container).backgroundColor).toBe('transparent')
    expect(all(root, instance => instance.type === 'Pressable')).toHaveLength(0)
  })

  it('makes the leading graphic and content one button and keeps trailing content outside it', () => {
    const onPress = vi.fn()
    const root = render(row({ onPress }))
    const button = one(root, byTestId('row'))
    const surface = one(root, isSurface)

    expect(button.type).toBe('Pressable')
    expect(read(button, 'accessibilityRole')).toBe('button')
    expect(read(button, 'accessibilityState')).toEqual({ selected: false })
    expect(read(button, 'aria-current')).toBeUndefined()
    expect(button.queryAll(instance => read(instance, 'children') === 'Lumen UI')).toHaveLength(1)
    expect(button.queryAll(byTestId('trailing'))).toHaveLength(0)
    expect(surface.queryAll(byTestId('trailing'))).toHaveLength(1)
    // The surface is not an accessibility element or a tab stop.
    expect(read(surface, 'accessibilityRole')).toBeUndefined()
    expect(read(surface, 'focusable')).toBe(false)
    expect(read(surface, 'tabIndex')).toBe(-1)
    expect(style(surface).backgroundColor).toBe('transparent')

    call(button, 'onPress', pressEvent)
    expect(onPress).toHaveBeenCalledWith(pressEvent)

    // A press elsewhere on the row, such as on passive trailing content, runs the same action.
    call(surface, 'onPress', pressEvent)
    expect(onPress).toHaveBeenCalledTimes(2)
  })

  it('fills the whole row while the button or the row is pressed', () => {
    const root = render(row({ onPress: vi.fn() }))

    call(one(root, byTestId('row')), 'onPressIn', pressEvent)
    expect(style(one(root, isSurface)).backgroundColor).toBe(colors.surfaceMuted)

    call(one(root, byTestId('row')), 'onPressOut', pressEvent)
    expect(style(one(root, isSurface)).backgroundColor).toBe('transparent')

    host.pressed = true
    expect(style(one(render(row({ onPress: vi.fn() })), isSurface)).backgroundColor).toBe(colors.surfaceMuted)
  })

  it('fills on hover and draws the inset focus ring around the row only for visible button focus', () => {
    const root = render(row({ onPress: vi.fn() }))

    call(one(root, isSurface), 'onHoverIn', {})
    expect(style(one(root, isSurface)).backgroundColor).toBe(colors.surfaceMuted)

    call(one(root, isSurface), 'onHoverOut', {})
    expect(style(one(root, isSurface)).backgroundColor).toBe('transparent')
    expect(style(one(root, isSurface)).outlineWidth).toBe(0)

    // react-native-web keeps hover inside nested Pressable elements, so the button reports its own hover.
    call(one(root, byTestId('row')), 'onHoverIn', {})
    expect(style(one(root, isSurface)).backgroundColor).toBe(colors.surfaceMuted)

    call(one(root, byTestId('row')), 'onHoverOut', {})
    expect(style(one(root, isSurface)).backgroundColor).toBe('transparent')

    call(one(root, byTestId('row')), 'onFocus', {})
    expect(style(one(root, isSurface))).toMatchObject({
      outlineColor: colors.brand,
      outlineOffset: -2,
      outlineStyle: 'solid',
      outlineWidth: 2
    })
    // The button suppresses its own outline while the row draws the ring.
    expect(style(one(root, byTestId('row'))).outlineWidth).toBe(0)

    call(one(root, byTestId('row')), 'onBlur', {})
    expect(style(one(root, isSurface)).outlineWidth).toBe(0)
  })

  it('reports and draws selection on pressable and static rows', () => {
    const pressable = render(row({ onPress: vi.fn(), selected: true }))
    const button = one(pressable, byTestId('row'))

    expect(read(button, 'accessibilityState')).toEqual({ selected: true })
    // react-native-web reports a selected button as current; aria-selected is invalid on a button.
    expect(read(button, 'aria-current')).toBe(true)
    expect(read(button, 'aria-selected')).toBeUndefined()
    expect(style(one(pressable, isSurface)).backgroundColor).toBe(colors.brandSoft)

    host.pressed = true
    expect(style(one(render(row({ onPress: vi.fn(), selected: true })), isSurface)).backgroundColor).toBe(
      colors.brandSoft
    )

    const container = one(render(row({ selected: true })), byTestId('row'))

    expect(read(container, 'accessibilityState')).toEqual({ selected: true })
    expect(style(container).backgroundColor).toBe(colors.brandSoft)
  })

  it('gives host accessibility props to the button and keeps style on the row', () => {
    const root = render(
      row({
        accessibilityLabel: 'Documentation',
        accessibilityRole: 'link',
        accessibilityState: { disabled: false },
        onPress: vi.fn(),
        style: { borderRadius: 0 }
      })
    )
    const link = one(root, byTestId('row'))

    expect(read(link, 'accessibilityRole')).toBe('link')
    expect(read(link, 'accessibilityLabel')).toBe('Documentation')
    expect(read(link, 'accessibilityState')).toEqual({ disabled: false, selected: false })
    expect(style(one(root, isSurface)).borderRadius).toBe(0)
    expect(style(link).borderRadius).toBeUndefined()
  })
})

describe('key forwarding from pressable rows', () => {
  it('passes complete key events to the view key handler and drops partial ones', () => {
    const onKeyDown = vi.fn()
    const root = render(
      <LumenListRow onKeyDown={onKeyDown} onPress={vi.fn()} testID="row">
        <LumenText>Lumen UI</LumenText>
      </LumenListRow>
    )
    const complete = {
      nativeEvent: { altKey: false, code: 'Enter', ctrlKey: false, key: 'Enter', metaKey: false, shiftKey: false }
    }

    call(one(root, byTestId('row')), 'onKeyDown', complete)
    expect(onKeyDown).toHaveBeenCalledWith(complete)

    call(one(root, byTestId('row')), 'onKeyDown', { nativeEvent: { key: 'Enter' } })
    expect(onKeyDown).toHaveBeenCalledTimes(1)
  })

  it('adds no key handler when the host has none', () => {
    expect(adaptLumenViewKeyDown(undefined)).toEqual({})
  })
})

describe('section header', () => {
  const title = (scopedTheme: LumenTheme): Record<string, unknown> =>
    style(
      one(
        render(<LumenSectionHeader subtitle="Shared native contracts" title="Workspace" />, scopedTheme),
        instance => instance.type === 'Text' && read(instance, 'accessibilityRole') === 'header'
      )
    )

  it("uses Paper's serif heading face", () => {
    const paper = createLumenTheme('light', { definition: paperTheme })

    expect(title(paper).fontFamily).toBe('Georgia')

    host.OS = 'android'
    expect(title(paper).fontFamily).toBe('serif')
  })

  it('keeps the theme family, the bold default weight and -0.01em tracking elsewhere', () => {
    expect(title(createLumenTheme('light', { fonts: 'bundled' }))).toMatchObject({
      fontFamily: 'Inter',
      fontSize: 18,
      fontWeight: String(theme.fontWeights.bold),
      letterSpacing: -0.18
    })
  })

  it("applies a theme's heading weight and tracking", () => {
    const heavy = createLumenTheme('light', { appearance: { headingTracking: -0.03, headingWeight: 800 } })

    expect(title(heavy).fontWeight).toBe('800')
    expect(title(heavy).letterSpacing).toBeCloseTo(-0.54)
  })
})

describe('settings group and rows', () => {
  const line = resolveLumenCardBorderColor(theme)
  const isDivider = (instance: TestInstance): boolean =>
    instance.type === 'View' && style(instance).borderTopWidth === 0.5

  it('insets the hairline between rows to their text, past the leading graphic', () => {
    const root = render(
      <LumenSettingsGroup testID="group">
        <LumenSettingsRow graphic={<LumenText testID="graphic-a">A</LumenText>} testID="first" title="Updates" />
        <LumenSettingsRow graphic={<LumenText testID="graphic-b">B</LumenText>} testID="second" title="Language" />
      </LumenSettingsGroup>
    )
    const dividers = all(root, isDivider)

    expect(dividers).toHaveLength(1)

    const [divider] = dividers

    if (!divider) throw new Error('Missing divider')

    expect(style(divider).borderTopColor).toBe(line)
    // The divider belongs to the second row's body, which holds the copy but not the graphic.
    expect(divider.queryAll(instance => read(instance, 'children') === 'Language')).toHaveLength(1)
    expect(divider.queryAll(byTestId('graphic-b'))).toHaveLength(0)
    expect(one(root, byTestId('second')).queryAll(byTestId('graphic-b'))).toHaveLength(1)
    // Grouped rows pad themselves so a pressed fill reaches the group's edges.
    expect(style(one(root, byTestId('first'))).paddingHorizontal).toBe(theme.spacing.lg)
    expect(style(one(root, byTestId('group'))).paddingHorizontal).toBeUndefined()
  })

  it('draws a full-width hairline above any other child', () => {
    const root = render(
      <LumenSettingsGroup>
        <LumenSettingsRow title="Updates" />
        <LumenText testID="custom">Custom content</LumenText>
      </LumenSettingsGroup>
    )
    const dividers = all(root, isDivider)

    const [divider] = dividers

    if (!divider) throw new Error('Missing divider')

    expect(dividers).toHaveLength(1)
    expect(style(divider)).toMatchObject({ borderTopColor: line, paddingHorizontal: theme.spacing.lg })
    expect(divider.queryAll(byTestId('custom'))).toHaveLength(1)
  })

  it('keeps a standalone row without group padding or a divider', () => {
    const root = render(<LumenSettingsRow testID="row" title="Updates" />)

    expect(all(root, isDivider)).toHaveLength(0)
    expect(style(one(root, byTestId('row'))).paddingHorizontal).toBe(0)
  })

  it('makes a navigation row one button with a trailing chevron that flips in right-to-left layouts', () => {
    const onPress = vi.fn()
    const navigation = (): Root =>
      render(
        <LumenSettingsGroup>
          <LumenSettingsRow
            control={<LumenText>System</LumenText>}
            onPress={onPress}
            testID="appearance"
            title="Appearance"
          />
        </LumenSettingsGroup>
      )
    const root = navigation()
    const button = one(root, byTestId('appearance'))
    const chevron = (scope: Root): TestInstance =>
      one(scope, instance => instance.type === 'View' && read(instance, 'aria-hidden') === true)

    expect(button.type).toBe('Pressable')
    expect(read(button, 'accessibilityRole')).toBe('button')
    expect(style(chevron(root)).transform).toBeUndefined()

    call(button, 'onPress', pressEvent)
    expect(onPress).toHaveBeenCalledTimes(1)

    call(button, 'onHoverIn', {})
    expect(style(one(root, byTestId('appearance'))).backgroundColor).toBe(colors.surfaceMuted)

    host.rtl = true
    expect(style(chevron(navigation())).transform).toEqual([{ scaleX: -1 }])
  })

  it('has no chevron or button without onPress', () => {
    const root = render(<LumenSettingsRow control={<LumenText>On</LumenText>} title="Updates" />)

    expect(all(root, instance => instance.type === 'Pressable')).toHaveLength(0)
    expect(all(root, instance => instance.type === 'View' && read(instance, 'aria-hidden') === true)).toHaveLength(0)
  })
})

describe('link', () => {
  const link = (props: Partial<Parameters<typeof LumenLink>[0]> = {}): ReactElement => (
    <LumenLink href="https://santi020k.com" testID="link" {...props}>
      Santiago Molina
    </LumenLink>
  )

  it('exposes the link role and visible label in the theme link color', () => {
    const root = render(link())
    const pressable = one(root, byTestId('link'))
    const label = one(root, instance => instance.type === 'Text')

    expect(read(pressable, 'accessibilityRole')).toBe('link')
    expect(read(pressable, 'accessibilityState')).toEqual({ disabled: false })
    expect(read(pressable, 'disabled')).toBe(false)
    expect(style(pressable).minHeight).toBe(44)
    expect(read(label, 'children')).toMatchObject({ props: { children: 'Santiago Molina' } })
    expect(style(label)).toMatchObject({
      color: colors.brand,
      fontWeight: String(theme.fontWeights.semibold),
      textDecorationLine: 'none'
    })
  })

  it('opens a safe absolute URL, normalized, through Linking', () => {
    call(one(render(link()), byTestId('link')), 'onPress', pressEvent)

    expect(host.openURL).toHaveBeenCalledWith('https://santi020k.com/')
  })

  it('calls onPress instead of opening the URL', () => {
    const onPress = vi.fn()

    call(one(render(link({ onPress })), byTestId('link')), 'onPress', pressEvent)

    expect(onPress).toHaveBeenCalledWith(pressEvent)
    expect(host.openURL).not.toHaveBeenCalled()
  })

  it.each(['javascript:alert(1)', 'mailto:team@example.com', '/privacy', 'https://user:secret@example.com/'])(
    'never opens %s and renders it disabled',
    href => {
      const pressable = one(render(link({ href })), byTestId('link'))

      expect(read(pressable, 'disabled')).toBe(true)
      expect(read(pressable, 'accessibilityState')).toEqual({ disabled: true })
      expect(style(pressable).opacity).toBe(lumenControlMetrics.disabledOpacity)

      call(pressable, 'onPress', pressEvent)
      expect(host.openURL).not.toHaveBeenCalled()
    }
  )

  it('keeps a disabled link inert even with a press handler', () => {
    const onPress = vi.fn()
    const pressable = one(render(link({ disabled: true, onPress })), byTestId('link'))

    expect(read(pressable, 'disabled')).toBe(true)

    call(pressable, 'onPress', pressEvent)
    expect(onPress).not.toHaveBeenCalled()
    expect(host.openURL).not.toHaveBeenCalled()
  })

  it('underlines on the web and while pressed on native', () => {
    const decoration = (): unknown =>
      style(one(render(link()), instance => instance.type === 'Text')).textDecorationLine

    host.pressed = true
    expect(decoration()).toBe('underline')

    host.pressed = false
    host.OS = 'web'
    expect(decoration()).toBe('underline')
  })

  it('lets nested Lumen text keep its own size while taking the link color', () => {
    const root = render(
      <LumenLink href="https://santi020k.com">
        <LumenText variant="caption">santi020k</LumenText>
      </LumenLink>
    )
    const [outer, inner] = all(root, instance => instance.type === 'Text')

    if (!outer || !inner) throw new Error('Missing link text')

    expect(style(outer).fontSize).toBeUndefined()
    expect(style(inner)).toMatchObject({ color: colors.brand, fontSize: theme.fontSizes.xs })
  })
})

describe('button busy state', () => {
  it('reports aria-busy, which react-native-web reads, while loading', () => {
    const busy = one(render(<LumenButton loading>Saving</LumenButton>), instance => instance.type === 'Pressable')

    expect(read(busy, 'aria-busy')).toBe(true)
    expect(read(busy, 'accessibilityState')).toMatchObject({ busy: true, disabled: true })

    const idle = one(render(<LumenButton>Save</LumenButton>), instance => instance.type === 'Pressable')

    expect(read(idle, 'aria-busy')).toBeUndefined()
    expect(read(idle, 'accessibilityState')).toMatchObject({ busy: false, disabled: false })

    const hostBusy = one(
      render(<LumenButton accessibilityState={{ busy: true }}>Sync</LumenButton>),
      instance => instance.type === 'Pressable'
    )

    expect(read(hostBusy, 'aria-busy')).toBe(true)
  })
})
