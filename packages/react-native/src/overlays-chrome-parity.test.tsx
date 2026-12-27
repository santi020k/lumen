import { act, createElement, type ReactElement } from 'react'
import type { PressableProps } from 'react-native'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import { resolveLumenAgendaPanelStyle, resolveLumenAgendaRowStyle } from './agenda-recipes.js'
import { LumenSkeleton } from './content-components.js'
import { lumenSkeletonPulse, resolveLumenSkeletonMotion } from './content-recipes.js'
import { resolveLumenCountPillStyle } from './count-pill-recipes.js'
import { resolveLumenGhostIconButtonAppearance } from './ghost-icon-button-recipes.js'
import { resolveLumenKanbanCardChrome, resolveLumenKanbanColumnChrome } from './kanban-recipes.js'
import { LumenAlertDialog, LumenMenu, LumenSheet } from './overlay-components.js'
import {
  lumenMenuMetrics,
  resolveLumenMenuItemAppearance,
  resolveLumenOverlayDividers,
  resolveLumenScrimColor
} from './overlay-recipes.js'
import { LumenNavigationBar } from './platform-components.js'
import { LumenButton } from './primitives.js'
import { mixLumenColors, resolveLumenCardBorderColor, resolveLumenShadowStyle } from './recipes.js'
import { LumenSchedule } from './schedule-components.js'
import { resolveLumenScheduleEventChrome, resolveLumenScheduleGridStyle } from './schedule-recipes.js'
import { LumenHouseIconGraphic } from './static-icons/house.generated.js'
import { LumenSectionHeader } from './structured-components.js'
import { createLumenTheme } from './theme.js'
import { LumenThemeContext } from './theme-context.js'

interface TimingConfig {
  duration: number
  toValue: number
  useNativeDriver: boolean
}

const motion = vi.hoisted(() => {
  const timings: TimingConfig[] = []
  const values: { value: number }[] = []

  return { loops: 0, reduced: true, stops: 0, timings, values }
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
      isReduceMotionEnabled: () => Promise.resolve(motion.reduced),
      sendAccessibilityEvent: () => undefined
    },
    ActivityIndicator: host('ActivityIndicator'),
    Animated: {
      loop: () => ({
        start: () => {
          motion.loops += 1
        },
        stop: () => {
          motion.stops += 1
        }
      }),
      sequence: (animations: readonly unknown[]) => ({ animations }),
      timing: (_value: Value, config: TimingConfig) => {
        motion.timings.push(config)

        return { start: () => undefined, stop: () => undefined }
      },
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
    ScrollView: host('ScrollView'),
    StyleSheet: { hairlineWidth: 0.5 },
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
    ['Circle', 'Defs', 'G', 'Line', 'Path', 'Pattern', 'Polygon', 'Polyline', 'Rect', 'Svg'].map(name => [
      name,
      host(name)
    ])
  )
})

const light = createLumenTheme('light')
const dark = createLumenTheme('dark')
const roots: Root[] = []

afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })
  roots.length = 0
  motion.loops = 0
  motion.reduced = true
  motion.stops = 0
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

const settle = async (): Promise<void> => {
  await act(async () => {
    await Promise.resolve()
  })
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

const one = (scope: Root | TestInstance, predicate: (instance: TestInstance) => boolean): TestInstance => {
  const match = ('container' in scope ? scope.container : scope).queryAll(predicate)[0]

  if (!match) throw new Error('Missing rendered node')

  return match
}

const invoke = (instance: TestInstance, key: string, ...parameters: unknown[]): void => {
  const action = read(instance, key)

  if (typeof action !== 'function') throw new Error(`Missing ${key}`)

  act(() => {
    Reflect.apply(action, undefined, parameters)
  })
}

describe('overlay scrim and frames', () => {
  it('shares one scrim per scheme: an ink wash in light schemes and black at 60% in dark ones', () => {
    expect(resolveLumenScrimColor('light')).toBe('rgba(17, 17, 24, 0.48)')
    expect(resolveLumenScrimColor('dark')).toBe('rgba(0, 0, 0, 0.6)')
  })

  it('paints the same scrim behind alert dialogs and sheets', () => {
    const scrim = resolveLumenScrimColor('light')

    const dialog = render(
      <LumenAlertDialog confirmLabel="Delete" onConfirm={vi.fn()} onDismiss={vi.fn()} title="Delete?" visible />
    )

    expect(style(one(dialog, instance => read(instance, 'accessibilityViewIsModal') === true))).toMatchObject({
      backgroundColor: scrim
    })

    const sheet = render(
      <LumenSheet onDismiss={vi.fn()} title="Edit" visible>
        <LumenButton>Body</LumenButton>
      </LumenSheet>
    )

    expect(style(one(sheet, instance => read(instance, 'aria-hidden') === true))).toMatchObject({
      backgroundColor: scrim
    })
  })

  it('frames dialogs with the surface line and titles them in 18pt semibold over a 14pt ink-soft description', () => {
    const root = render(
      <LumenAlertDialog
        confirmLabel="Delete"
        description="This removes the project."
        onConfirm={vi.fn()}
        onDismiss={vi.fn()}
        title="Delete project?"
        visible
      />
    )
    const title = one(root, instance => instance.type === 'Text' && read(instance, 'children') === 'Delete project?')
    const description = one(
      root,
      instance => instance.type === 'Text' && read(instance, 'children') === 'This removes the project.'
    )
    const frame = one(root, instance => style(instance).maxWidth === 440)

    expect(style(title)).toMatchObject({ color: light.colors.ink, fontSize: 18, fontWeight: '600', lineHeight: 25 })
    expect(style(description)).toMatchObject({ color: light.colors.inkSoft, fontSize: 14, lineHeight: 22 })
    expect(style(frame)).toMatchObject({
      backgroundColor: light.colors.surface,
      borderColor: resolveLumenCardBorderColor(light),
      borderRadius: light.radii.lg
    })
  })
})

describe('overlay dividers', () => {
  it('draws no divider while the body fits or before it is measured', () => {
    expect(resolveLumenOverlayDividers({ contentHeight: 0, offset: 0, viewportHeight: 0 })).toEqual({
      bottom: false,
      top: false
    })
    expect(resolveLumenOverlayDividers({ contentHeight: 200, offset: 0, viewportHeight: 200.5 })).toEqual({
      bottom: false,
      top: false
    })
    expect(resolveLumenOverlayDividers({ contentHeight: Number.NaN, offset: 0, viewportHeight: 200 })).toEqual({
      bottom: false,
      top: false
    })
  })

  it('shows the footer divider while content remains below and the header divider once scrolled', () => {
    expect(resolveLumenOverlayDividers({ contentHeight: 500, offset: 0, viewportHeight: 200 })).toEqual({
      bottom: true,
      top: false
    })
    expect(resolveLumenOverlayDividers({ contentHeight: 500, offset: 120, viewportHeight: 200 })).toEqual({
      bottom: true,
      top: true
    })
    expect(resolveLumenOverlayDividers({ contentHeight: 500, offset: 300, viewportHeight: 200 })).toEqual({
      bottom: false,
      top: true
    })
    expect(resolveLumenOverlayDividers({ contentHeight: 500, offset: -12, viewportHeight: 200 }).top).toBe(false)
  })

  it('reveals sheet dividers only while the scrolling body runs beneath the heading and actions', () => {
    const root = render(
      <LumenSheet actions={<LumenButton>Save</LumenButton>} onDismiss={vi.fn()} title="Edit" visible>
        <LumenButton>Body</LumenButton>
      </LumenSheet>
    )
    const body = (): TestInstance => one(root, instance => instance.type === 'ScrollView')
    const line = resolveLumenCardBorderColor(light)

    expect(style(body())).toMatchObject({
      borderBottomColor: 'transparent',
      borderBottomWidth: 1,
      borderTopColor: 'transparent',
      borderTopWidth: 1
    })

    invoke(body(), 'onLayout', { nativeEvent: { layout: { height: 200 } } })
    invoke(body(), 'onContentSizeChange', 320, 500)
    expect(style(body())).toMatchObject({ borderBottomColor: line, borderTopColor: 'transparent' })

    invoke(body(), 'onScroll', { nativeEvent: { contentOffset: { y: 300 } } })
    expect(style(body())).toMatchObject({ borderBottomColor: 'transparent', borderTopColor: line })
  })

  it('keeps divider edges off sheets without a heading or actions', () => {
    const root = render(
      <LumenSheet onDismiss={vi.fn()} visible>
        <LumenButton>Body</LumenButton>
      </LumenSheet>
    )

    expect(style(one(root, instance => instance.type === 'ScrollView'))).toMatchObject({
      borderBottomWidth: 0,
      borderTopWidth: 0
    })
  })
})

describe('menu items', () => {
  it('are quiet ink rows that fill with the muted surface while pressed', () => {
    expect(resolveLumenMenuItemAppearance(light, { destructive: false, disabled: false, pressed: false })).toEqual({
      backgroundColor: 'transparent',
      color: light.colors.ink,
      opacity: 1
    })
    expect(
      resolveLumenMenuItemAppearance(light, { destructive: false, disabled: false, pressed: true }).backgroundColor
    ).toBe(light.colors.surfaceMuted)
  })

  it('mix danger into ink for destructive items and mute disabled ones', () => {
    expect(resolveLumenMenuItemAppearance(dark, { destructive: true, disabled: false, pressed: false }).color).toBe(
      mixLumenColors(dark.colors.danger, dark.colors.ink, 0.65)
    )
    expect(resolveLumenMenuItemAppearance(light, { destructive: true, disabled: true, pressed: true })).toEqual({
      backgroundColor: 'transparent',
      color: light.colors.inkMuted,
      opacity: 0.55
    })
  })
})

describe('navigation bar', () => {
  const items = [
    { icon: LumenHouseIconGraphic, label: 'Home', value: 'home' },
    { icon: LumenHouseIconGraphic, label: 'Search', value: 'search' },
    { label: 'Inbox', value: 'inbox' }
  ]

  const destination = (root: Root, label: string): TestInstance =>
    one(root, instance => instance.type === 'Pressable' && read(instance, 'accessibilityLabel') === label)

  const pill = (scope: TestInstance): Record<string, unknown> =>
    style(one(scope, instance => instance.type === 'View' && style(instance).minHeight === 32))

  it('puts the selected destination on a brand-soft pill with an ink label', () => {
    const root = render(<LumenNavigationBar items={items} onValueChange={vi.fn()} value="home" />)
    const home = destination(root, 'Home')

    expect(pill(home)).toMatchObject({ backgroundColor: light.colors.brandSoft, borderRadius: light.radii.full })
    expect(style(one(home, instance => instance.type === 'Text'))).toMatchObject({
      color: light.colors.ink,
      fontSize: 12,
      fontWeight: '500'
    })
  })

  it('leaves other destinations muted without a pill, including label-only ones', () => {
    const root = render(<LumenNavigationBar items={items} onValueChange={vi.fn()} value="home" />)

    for (const label of ['Search', 'Inbox']) {
      const item = destination(root, label)

      expect(pill(item).backgroundColor).toBe('transparent')
      expect(style(one(item, instance => instance.type === 'Text')).color).toBe(light.colors.inkMuted)
    }
  })

  it('draws a surface-line hairline along the top edge', () => {
    const root = render(<LumenNavigationBar items={items} onValueChange={vi.fn()} value="inbox" />)

    expect(style(one(root, instance => read(instance, 'accessibilityRole') === 'tablist'))).toMatchObject({
      borderColor: resolveLumenCardBorderColor(light),
      borderTopWidth: 1
    })
    expect(pill(destination(root, 'Inbox')).backgroundColor).toBe(light.colors.brandSoft)
  })
})

describe('skeleton pulse', () => {
  it('pulses from rest to 55% and back over 1.6s unless reduced motion holds it still', () => {
    expect(resolveLumenSkeletonMotion(false)).toEqual({ animated: true, legDuration: 800, opacities: [1, 0.55, 1] })
    expect(resolveLumenSkeletonMotion(true)).toEqual({ animated: false, legDuration: 0, opacities: [1] })
  })

  it('clips a single tiled fill to the shape and keeps one accessible loading label', async () => {
    const root = render(<LumenSkeleton height={40} label="Loading profile" pattern="dots" shape="circle" />)

    await settle()

    const view = one(root, instance => instance.type === 'AnimatedView')
    const tile = one(root, instance => instance.type === 'Pattern')
    const dot = one(root, instance => instance.type === 'Circle')
    const fill = one(root, instance => instance.type === 'Rect')
    const tileId = read(tile, 'id')

    if (typeof tileId !== 'string') throw new Error('Expected a tile ID')

    expect(style(view)).toMatchObject({ borderRadius: 20, height: 40, overflow: 'hidden', width: 40 })
    expect(style(view).backgroundColor).toBeUndefined()
    expect(read(view, 'accessibilityLabel')).toBe('Loading profile')
    expect(read(view, 'accessibilityRole')).toBe('progressbar')
    expect(read(tile, 'patternUnits')).toBe('userSpaceOnUse')
    expect(read(dot, 'fill')).toBe(light.colors.inkMuted)
    expect(read(fill, 'fill')).toBe(`url(#${tileId})`)
    expect(motion.loops).toBe(0)
  })

  it('loops the pulse on the strong surface with the small radius', async () => {
    motion.reduced = false

    const root = render(<LumenSkeleton />)

    await settle()

    expect(motion.loops).toBe(1)
    expect(motion.timings.map(({ duration, toValue }) => ({ duration, toValue }))).toEqual([
      { duration: 800, toValue: lumenSkeletonPulse.dimOpacity },
      { duration: 800, toValue: lumenSkeletonPulse.restOpacity }
    ])
    expect(style(one(root, instance => instance.type === 'AnimatedView'))).toMatchObject({
      backgroundColor: light.colors.surfaceStrong,
      borderRadius: light.radii.sm
    })

    act(() => {
      root.unmount()
    })
    roots.length = 0
    expect(motion.stops).toBe(1)
  })

  it('stays at full opacity without starting a loop when reduced motion is on', async () => {
    motion.reduced = true

    render(<LumenSkeleton shape="rectangle" />)
    await settle()

    expect(motion.loops).toBe(0)
    expect(motion.timings).toHaveLength(0)
    expect(motion.values.map(value => value.value)).toEqual([lumenSkeletonPulse.restOpacity])
  })
})

describe('section header', () => {
  it('titles sections in 18pt bold ink beside a muted count pill', () => {
    const root = render(<LumenSectionHeader count="12" subtitle="Updated today" title="Projects" />)
    const title = one(root, instance => instance.type === 'Text' && read(instance, 'children') === 'Projects')
    const count = one(root, instance => instance.type === 'Text' && read(instance, 'children') === '12')
    const subtitle = one(root, instance => instance.type === 'Text' && read(instance, 'children') === 'Updated today')

    expect(style(title)).toMatchObject({ color: light.colors.ink, fontSize: 18, fontWeight: '700' })
    expect(style(count)).toMatchObject(resolveLumenCountPillStyle(light).label)
    expect(read(count, 'numberOfLines')).toBe(1)
    expect(style(subtitle)).toMatchObject({ color: light.colors.inkMuted, fontSize: 14 })
  })

  it('draws the count as a full-radius pill on the muted surface with a line edge', () => {
    expect(resolveLumenCountPillStyle(light)).toMatchObject({
      container: {
        backgroundColor: light.colors.surfaceMuted,
        borderColor: light.colors.line,
        borderRadius: light.radii.full,
        borderWidth: 1,
        minHeight: 22,
        paddingHorizontal: 8
      },
      label: { color: light.colors.inkSoft, fontSize: 12, fontVariant: ['tabular-nums'], fontWeight: '700' }
    })
  })
})

describe('schedule and agenda chrome', () => {
  it('renders events as brand-soft blocks with a 3pt leading brand bar', () => {
    expect(resolveLumenScheduleEventChrome(light)).toEqual({
      container: {
        backgroundColor: light.colors.brandSoft,
        borderRadius: light.radii.sm / 2,
        borderStartColor: light.colors.brand,
        borderStartWidth: 3,
        paddingHorizontal: 8,
        paddingVertical: 6
      },
      time: { color: light.colors.inkSoft, fontSize: 12, fontVariant: ['tabular-nums'], lineHeight: 16 },
      title: { color: light.colors.ink, fontSize: 13, fontWeight: '500', lineHeight: 18 }
    })
    expect(resolveLumenScheduleGridStyle(dark)).toMatchObject({
      column: { borderColor: resolveLumenCardBorderColor(dark), borderStartWidth: 1 },
      hourLabel: { color: dark.colors.inkMuted, fontSize: 12 }
    })
  })

  it('applies the event chrome, the event time, and the framed panel in the rendered schedule', () => {
    const root = render(
      <LumenSchedule
        dayCount={1}
        events={[
          {
            event: { id: 'review', label: 'Review', startDay: { day: 8, month: 3, year: 2026 } },
            endMinute: 660,
            startMinute: 600
          }
        ]}
        label="Schedule"
        locale="en-US"
        onEventPress={vi.fn()}
        onSelectedDayChange={vi.fn()}
        selectedDay={{ day: 8, month: 3, year: 2026 }}
      />
    )
    const event = one(
      root,
      instance =>
        instance.type === 'Pressable' && read(instance, 'accessibilityLabel') === 'Sun, Mar 8, 10:00 – 11:00, Review'
    )
    const panel = one(root, instance => instance.type === 'View' && read(instance, 'accessibilityLabel') === 'Schedule')

    expect(style(event)).toMatchObject(resolveLumenScheduleEventChrome(light).container)
    expect(event.queryAll(instance => instance.type === 'Text').map(instance => read(instance, 'children'))).toEqual([
      'Review',
      '10:00 – 11:00'
    ])
    expect(style(panel)).toMatchObject(resolveLumenAgendaPanelStyle(light))
  })

  it('frames agendas as one surface panel with hairline rows and muted tabular times', () => {
    expect(resolveLumenAgendaPanelStyle(light)).toEqual({
      backgroundColor: light.colors.surface,
      borderColor: resolveLumenCardBorderColor(light),
      borderRadius: light.radii.lg,
      borderWidth: 1,
      gap: 8,
      padding: 16,
      ...resolveLumenShadowStyle(light, 'sm')
    })

    const row = resolveLumenAgendaRowStyle(light, true)

    expect(row.divider).toEqual({ backgroundColor: resolveLumenCardBorderColor(light), height: 1 })
    expect(row.row).toMatchObject({ backgroundColor: light.colors.surfaceMuted, minHeight: 44 })
    expect(row.time).toMatchObject({ color: light.colors.inkMuted, fontSize: 13, fontVariant: ['tabular-nums'] })
    expect(row.heading).toMatchObject({ color: light.colors.inkMuted, fontSize: 13, fontWeight: '600' })
    expect(resolveLumenAgendaRowStyle(light, false).row.backgroundColor).toBe('transparent')
  })
})

describe('kanban chrome', () => {
  it('sets columns on a muted surface without a frame with the large radius', () => {
    expect(resolveLumenKanbanColumnChrome(light)).toMatchObject({
      column: { backgroundColor: light.colors.surfaceMuted, borderRadius: light.radii.lg, gap: 8, padding: 12 },
      heading: { color: light.colors.ink, fontSize: 13, fontWeight: '600' }
    })
  })

  it('pads cards 12×14 with a 14pt medium ink title and bleeds the controls to the icon inset', () => {
    expect(resolveLumenKanbanCardChrome(dark)).toEqual({
      card: { gap: 8, paddingHorizontal: 14, paddingVertical: 12 },
      controls: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -13 },
      // The drag handle sits in the title row's end corner, bleeding only into the card padding.
      grip: { flexShrink: 0, marginEnd: -13, marginVertical: -12 },
      header: { alignItems: 'flex-start', flexDirection: 'row', gap: 8 },
      meta: { color: dark.colors.inkMuted, fontSize: 12, lineHeight: 18 },
      tag: { alignSelf: 'flex-start' },
      title: { color: dark.colors.ink, fontSize: 14, fontWeight: '500', lineHeight: 20 }
    })
  })

  it('uses quiet 44pt ghost controls that fill while pressed and fade when disabled', () => {
    expect(resolveLumenGhostIconButtonAppearance(light, { disabled: false, pressed: false })).toEqual({
      container: {
        alignItems: 'center',
        backgroundColor: 'transparent',
        borderRadius: light.radii.md,
        height: 44,
        justifyContent: 'center',
        opacity: 1,
        width: 44
      },
      iconColor: light.colors.inkSoft
    })
    expect(resolveLumenGhostIconButtonAppearance(light, { disabled: false, pressed: true }).container).toMatchObject({
      backgroundColor: light.colors.surfaceMuted
    })
    expect(resolveLumenGhostIconButtonAppearance(light, { disabled: true, pressed: true })).toMatchObject({
      container: { backgroundColor: 'transparent', opacity: 0.5 },
      iconColor: light.colors.inkMuted
    })
  })
})

describe('optional native overlay chrome', () => {
  it('adds a localized dialog close action without changing confirmation', async () => {
    const onDismiss = vi.fn()
    const onConfirm = vi.fn()
    const root = render(
      <LumenAlertDialog
        visible
        title="Delete?"
        closeLabel="Cerrar"
        confirmLabel="Delete"
        onConfirm={onConfirm}
        onDismiss={onDismiss}
      />
    )
    await settle()
    const close = one(
      root,
      instance => instance.type === 'Pressable' && read(instance, 'accessibilityLabel') === 'Cerrar'
    )
    const handler = read(close, 'onPress')
    if (typeof handler === 'function')
      act(() => {
        Reflect.apply(handler, undefined, [])
      })
    expect(onDismiss).toHaveBeenCalledOnce()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('blocks the optional sheet close action when dismissal is disabled', async () => {
    const onDismiss = vi.fn()
    const root = render(
      <LumenSheet visible title="Settings" closeLabel="Cerrar" dismissible={false} onDismiss={onDismiss}>
        <LumenButton>Save</LumenButton>
      </LumenSheet>
    )
    await settle()
    const close = one(
      root,
      instance => instance.type === 'Pressable' && read(instance, 'accessibilityLabel') === 'Cerrar'
    )
    expect(read(close, 'disabled')).toBe(true)
    const handler = read(close, 'onPress')
    if (typeof handler === 'function')
      act(() => {
        Reflect.apply(handler, undefined, [])
      })
    expect(onDismiss).not.toHaveBeenCalled()
  })

  it.each(['light', 'dark'] as const)(
    'draws %s menu separators to the surface frame, including Classic, without adding focusable items',
    async scheme => {
      for (const flatCards of [false, true]) {
        const scopedTheme = createLumenTheme(scheme, { definition: { light: {}, dark: {}, flatCards } })
        const root = render(
          <LumenThemeContext value={scopedTheme}>
            <LumenMenu
              accessibilityLabel="Actions"
              trigger={<LumenButton>Open</LumenButton>}
              items={[
                { label: 'First', separatorBefore: true, onPress: vi.fn() },
                { label: 'Delete', separatorBefore: true, onPress: vi.fn() }
              ]}
            />
          </LumenThemeContext>
        )
        await settle()
        expect(
          root.container.queryAll(
            instance => instance.type === 'Pressable' && read(instance, 'accessibilityRole') === 'menuitem'
          )
        ).toHaveLength(2)
        const separators = root.container.queryAll(
          instance => instance.type === 'View' && style(instance).height === 0.5
        )
        expect(separators).toHaveLength(1)
        const frame = one(root, instance => instance.type === 'View' && read(instance, 'accessibilityRole') === 'menu')
        const line = resolveLumenCardBorderColor(scopedTheme)
        expect(style(frame).borderColor).toBe(line)
        expect(style(frame).padding).toBe(lumenMenuMetrics.padding)
        for (const separator of separators) {
          expect(style(separator)).toMatchObject({
            backgroundColor: line,
            marginHorizontal: -lumenMenuMetrics.padding
          })
          expect(read(separator, 'accessible')).toBe(false)
        }
        expect(line === scopedTheme.colors.line).toBe(flatCards)
      }
    }
  )
})
