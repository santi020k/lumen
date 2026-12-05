import { act, createElement, isValidElement, type ReactElement } from 'react'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

import { LumenCalendar, type LumenCalendarProps } from './calendar-components.js'
import { createLumenTheme } from './theme.js'
import { auraTheme } from './themes/aura.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const direction = vi.hoisted(() => ({ isRTL: false }))
// Renders with the default theme unless a test switches to Aura's brand gradient.
const calendarTheme = vi.hoisted(() => ({ aura: false }))
vi.mock('react-native', () => ({
  AccessibilityInfo: {
    addEventListener: () => ({ remove: () => undefined }),
    isDarkerSystemColorsEnabled: () => Promise.resolve(false),
    isHighTextContrastEnabled: () => Promise.resolve(false)
  },
  I18nManager: direction,
  Platform: { OS: 'ios' },
  View: (props: Record<string, unknown>): ReactElement => createElement('View', props),
  ScrollView: (props: Record<string, unknown>): ReactElement => createElement('ScrollView', props),
  // Function children render in the resting (not pressed) state, as React Native does.
  Pressable: ({ children, ...props }: Record<string, unknown>): ReactElement => {
    const rendered: unknown =
      typeof children === 'function' ? Reflect.apply(children, undefined, [{ pressed: false }]) : children

    return createElement('Pressable', props, isValidElement(rendered) ? rendered : null)
  },
  Text: (props: Record<string, unknown>): ReactElement => createElement('Text', props)
}))
vi.mock('react-native-svg', () => ({
  Path: (props: Record<string, unknown>): ReactElement => createElement('Path', props),
  Svg: (props: Record<string, unknown>): ReactElement => createElement('Svg', props)
}))
vi.mock('./primitives.js', () => ({
  LumenText: (props: Record<string, unknown>): ReactElement => createElement('Text', props)
}))
vi.mock('./theme-context.js', async () => {
  const { createLumenTheme: create } = await import('./theme.js')
  const { auraTheme: aura } = await import('./themes/aura.js')
  const theme = create('light')
  const gradientTheme = create('light', { definition: aura })

  return { useLumenTheme: () => (calendarTheme.aura ? gradientTheme : theme) }
})
const roots: Root[] = []
afterEach(() => {
  act(() => {
    roots.forEach(root => {
      root.unmount()
    })
  })
  roots.length = 0
  calendarTheme.aura = false
})
const render = (props: LumenCalendarProps): Root => {
  const root = createRoot()
  roots.push(root)
  act(() => {
    root.render(<LumenCalendar {...props} />)
  })
  return root
}
const read = (instance: TestInstance, key: string): unknown => (instance.props as Record<string, unknown>)[key]
const press = (instance: TestInstance): void => {
  const callback = read(instance, 'onPress')
  if (typeof callback !== 'function') throw new Error('Missing press')
  act(() => {
    Reflect.apply(callback, undefined, [])
  })
}
const find = (root: Root, label: string): TestInstance => {
  const match = root.container.queryAll(
    instance => instance.type === 'Pressable' && read(instance, 'accessibilityLabel') === label
  )[0]
  if (!match) throw new Error(`Missing ${label}`)
  return match
}
const props = (): LumenCalendarProps => ({
  label: 'Calendar',
  visibleMonth: { year: 2026, month: 3, day: 1 },
  selectedDay: { year: 2026, month: 3, day: 8 },
  onVisibleMonthChange: vi.fn(),
  onSelectedDayChange: vi.fn()
})
test('controlled callbacks preserve selection and include event names', () => {
  const input = props()
  const root = render({
    ...input,
    events: [{ id: 'review', label: 'Review', startDay: { year: 2026, month: 3, day: 10 } }]
  })
  press(find(root, '2026-03-10, Review'))
  expect(input.onSelectedDayChange).toHaveBeenCalledWith({ year: 2026, month: 3, day: 10 })
  press(find(root, 'Next month'))
  expect(input.onVisibleMonthChange).toHaveBeenCalledWith({ year: 2026, month: 4, day: 1 })
  expect(input.selectedDay?.day).toBe(8)
})
test('disabled, read-only and out of bounds block edits even through callbacks', () => {
  for (const state of [{ disabled: true }, { readOnly: true }, { min: { year: 2026, month: 3, day: 9 } }]) {
    const input = props()
    const root = render({ ...input, ...state })
    press(find(root, '2026-03-08'))
    expect(input.onSelectedDayChange).not.toHaveBeenCalled()
  }
})
test('loading error empty and invalid bounds hide stale controls without callbacks', () => {
  for (const state of [
    { loading: true },
    { error: 'Unavailable' },
    { empty: true },
    { firstWeekday: 8 },
    { min: { year: 2026, month: 3, day: 20 }, max: { year: 2026, month: 3, day: 10 } }
  ]) {
    const input = props()
    const root = render({ ...input, ...state })
    expect(root.container.queryAll(instance => instance.type === 'Pressable')).toHaveLength(0)
    expect(input.onSelectedDayChange).not.toHaveBeenCalled()
    expect(input.onVisibleMonthChange).not.toHaveBeenCalled()
  }
})

test('container measurement fits the seven-day grid and retains minimum touch width', () => {
  const onLayout = vi.fn()
  const root = render({ ...props(), onLayout })
  const outer = root.container.queryAll(
    instance => instance.type === 'View' && read(instance, 'accessibilityLabel') === 'Calendar'
  )[0]
  if (!outer) throw new Error('Missing calendar container')
  const callback = read(outer, 'onLayout')
  if (typeof callback !== 'function') throw new Error('Missing layout callback')
  // The frame pads 16pt and draws a 1pt edge on each side, so a 400pt calendar lays out a 366pt grid.
  for (const width of [400, 280, Number.NaN]) {
    const event = { nativeEvent: { layout: { width, height: 500, x: 0, y: 0 } } }
    act(() => {
      Reflect.apply(callback, undefined, [event])
    })
    const grid = root.container.queryAll(
      instance =>
        instance.type === 'View' &&
        read(instance, 'style') !== null &&
        typeof read(instance, 'style') === 'object' &&
        Reflect.get(read(instance, 'style') as Record<string, unknown>, 'width') === (width === 400 ? 366 : 308)
    )
    expect(grid).toHaveLength(1)
    expect(onLayout).toHaveBeenLastCalledWith(event)
  }
})

test('rejects decoded weekday labels unless exactly seven strings are supplied', () => {
  for (const value of [
    null,
    {},
    Array(7),
    [1, 2, 3, 4, 5, 6, 7],
    ['Mon'],
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', {}]
  ]) {
    const input = props()
    Object.defineProperty(input, 'weekdayLabels', { value, enumerable: true })
    const root = render(input)
    expect(
      root.container.queryAll(node => node.type === 'Text' && read(node, 'children') === 'Invalid calendar')
    ).toHaveLength(1)
  }
})

const mergeStyle = (style: unknown): Record<string, unknown> => {
  if (Array.isArray(style)) {
    const layers: readonly unknown[] = style

    return layers.reduce<Record<string, unknown>>((merged, layer) => Object.assign(merged, mergeStyle(layer)), {})
  }

  return typeof style === 'object' && style !== null ? { ...style } : {}
}
const styleOf = (instance: TestInstance): Record<string, unknown> => {
  const style = read(instance, 'style')

  return mergeStyle(typeof style === 'function' ? Reflect.apply(style, undefined, [{ pressed: false }]) : style)
}

test('points the month chevrons outward when the renderer leaves isRTL undefined', () => {
  const pathOf = (root: Root, label: string): string =>
    find(root, label)
      .queryAll(instance => instance.type === 'Path')
      .map(path => String(read(path, 'd')))
      .join('|')
  const ltrNext = pathOf(render(props()), 'Next month')

  // react-native-web implements only I18nManager.getConstants(), so isRTL is undefined there.
  Reflect.deleteProperty(direction, 'isRTL')

  try {
    const web = render(props())

    expect(pathOf(web, 'Next month')).toBe(ltrNext)
    expect(pathOf(web, 'Previous month')).not.toBe(ltrNext)
  } finally {
    direction.isRTL = false
  }
})

test('the frame, header and day states follow the web calendar', () => {
  const { colors, radii } = createLumenTheme('light')
  const root = render({ ...props(), today: { year: 2026, month: 3, day: 8 } })
  const frame = root.container.queryAll(
    instance =>
      instance.type === 'View' && styleOf(instance).padding === 16 && styleOf(instance).borderRadius === radii.lg
  )[0]

  if (!frame) throw new Error('Missing calendar frame')
  expect(styleOf(frame)).toMatchObject({ backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1 })
  expect(styleOf(frame)).toHaveProperty('boxShadow')
  const next = find(root, 'Next month')

  expect(styleOf(next)).toMatchObject({ backgroundColor: 'transparent', borderRadius: radii.sm, height: 36, width: 36 })
  expect(read(next, 'hitSlop')).toBe(4)
  expect(next.queryAll(instance => instance.type === 'Svg')).toHaveLength(1)
  expect(
    root.container.queryAll(instance => instance.type === 'Text' && read(instance, 'children') === '›')
  ).toHaveLength(0)

  const dayFace = (label: string): TestInstance => {
    const face = find(root, label).queryAll(instance => instance.type === 'View')[0]

    if (!face) throw new Error(`Missing face for ${label}`)

    return face
  }
  const numeral = (label: string): Record<string, unknown> => {
    const text = find(root, label).queryAll(instance => instance.type === 'Text')[0]

    if (!text) throw new Error(`Missing numeral for ${label}`)

    return styleOf(text)
  }

  // The selected day is also today: a solid brand fill, on-brand semibold numeral and an on-brand dot.
  expect(styleOf(dayFace('2026-03-08, Today'))).toMatchObject({
    backgroundColor: colors.brandSolid,
    borderRadius: radii.sm,
    height: 36,
    width: 36
  })
  expect(numeral('2026-03-08, Today')).toMatchObject({
    color: colors.onBrand,
    fontVariant: ['tabular-nums'],
    fontWeight: '600'
  })
  const marker = find(root, '2026-03-08, Today').queryAll(
    instance => instance.type === 'View' && read(instance, 'aria-hidden') === true
  )

  expect(marker.map(styleOf)).toEqual([
    expect.objectContaining({ backgroundColor: colors.onBrand, bottom: 3, height: 4 })
  ])
  expect(numeral('2026-03-09')).toMatchObject({ color: colors.ink, fontWeight: '400' })
  // Days outside the visible month read in muted ink.
  expect(numeral('2026-02-28')).toMatchObject({ color: colors.inkMuted })
  expect(find(root, '2026-03-09').queryAll(instance => read(instance, 'aria-hidden') === true)).toHaveLength(0)
})

test('the heading shows the localized month and year, and a locale localizes the weekdays', () => {
  const heading = (root: Root): readonly unknown[] =>
    root.container.queryAll(instance => instance.type === 'Text').map(instance => read(instance, 'children'))

  const english = render({ ...props(), locale: 'en-US' })

  expect(heading(english)).toContain('March 2026')
  expect(heading(english)).not.toContain('2026-03')
  expect(heading(english)).toContain('Mon')

  const spanish = render({ ...props(), locale: 'es' })

  expect(heading(spanish)).toContain('marzo de 2026')
  expect(heading(spanish).some(text => typeof text === 'string' && text.startsWith('lun'))).toBe(true)

  // An explicit formatter and weekday labels still win.
  const custom = render({
    ...props(),
    formatMonth: () => 'Q1 · March',
    locale: 'es',
    weekdayLabels: ['S', 'M', 'T', 'W', 'T', 'F', 'S']
  })

  expect(heading(custom)).toContain('Q1 · March')
  expect(heading(custom)).toContain('M')
})

test('narrow phone frames give up side padding so all seven 44pt columns fit without scrolling', () => {
  const { radii } = createLumenTheme('light')
  const root = render(props())
  const outer = root.container.queryAll(
    instance => instance.type === 'View' && read(instance, 'accessibilityLabel') === 'Calendar'
  )[0]
  const callback = outer ? read(outer, 'onLayout') : undefined

  if (typeof callback !== 'function') throw new Error('Missing layout callback')
  // A 326pt calendar has 324pt inside its edges: 8pt on each side leaves exactly 7 × 44pt for the grid.
  act(() => {
    Reflect.apply(callback, undefined, [{ nativeEvent: { layout: { height: 500, width: 326, x: 0, y: 0 } } }])
  })
  const frame = root.container.queryAll(
    instance =>
      instance.type === 'View' && styleOf(instance).borderRadius === radii.lg && styleOf(instance).padding === 16
  )[0]

  if (!frame) throw new Error('Missing calendar frame')
  expect(styleOf(frame)).toMatchObject({ padding: 16, paddingHorizontal: 8 })
  expect(root.container.queryAll(instance => instance.type === 'View' && styleOf(instance).width === 308)).toHaveLength(
    1
  )
  expect(
    root.container.queryAll(
      instance =>
        instance.type === 'View' &&
        styleOf(instance).paddingHorizontal === 8 &&
        styleOf(instance).justifyContent === 'space-between'
    )
  ).toHaveLength(1)
})

test('a gradient theme fills the selected day and fades it with the cell when the day is unavailable', () => {
  calendarTheme.aura = true

  const aura = createLumenTheme('light', { definition: auraTheme })
  const image = `linear-gradient(135deg, ${auraTheme.brandGradient.light.join(', ')})`

  const selectedFace = (root: Root): { face: TestInstance; fills: TestInstance[] } => {
    const views = find(root, '2026-03-08').queryAll(instance => instance.type === 'View')
    const [face] = views

    if (!face) throw new Error('Missing the selected day face')

    return { face, fills: views.filter(view => styleOf(view).backgroundImage === image) }
  }

  const available = selectedFace(render(props()))

  expect(styleOf(available.face)).toMatchObject({ backgroundColor: aura.colors.brandSolid, opacity: 1 })
  expect(available.fills).toHaveLength(1)

  // Like the web `td[aria-disabled]`, an unavailable selection keeps its gradient and only fades.
  const unavailable = selectedFace(render({ ...props(), disabled: true }))

  expect(styleOf(unavailable.face)).toMatchObject({ backgroundColor: aura.colors.brandSolid, opacity: 0.42 })
  expect(unavailable.fills).toHaveLength(1)

  const [fill] = unavailable.fills

  if (!fill) throw new Error('Missing the unavailable selection gradient')

  // The fill sits inside the faded face, so the face's opacity fades the gradient with it.
  expect(styleOf(fill)).toMatchObject({ borderRadius: aura.radii.sm, position: 'absolute' })
  expect(unavailable.face.queryAll(instance => instance === fill)).toHaveLength(1)
})
