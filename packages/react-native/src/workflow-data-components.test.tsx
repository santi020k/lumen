import { act, createElement, type ReactElement, type ReactNode } from 'react'
import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import { mixLumenColors, resolveLumenCardBorderColor, withLumenAlpha } from './recipes.js'
import { LumenStat } from './structured-components.js'
import { createLumenTheme } from './theme.js'
import {
  LumenAttachment,
  LumenAttachmentList,
  LumenFloatingBadge,
  LumenStatGroup,
  LumenSteps,
  type LumenStepsProps
} from './workflow-data-components.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

interface NativeProps {
  [key: string]: unknown
  children?: ReactNode | ((state: { pressed: boolean }) => ReactNode)
}

const native = vi.hoisted(() => ({
  loop: vi.fn<(inner: unknown) => void>(),
  platform: { OS: 'ios' },
  reduced: { value: true },
  rtl: { value: false },
  start: vi.fn<() => void>(),
  stop: vi.fn<() => void>()
}))

vi.mock('react-native', () => {
  const host =
    (name: string) =>
    ({ children, ...props }: NativeProps): ReactElement =>
      createElement(name, props, typeof children === 'function' ? children({ pressed: false }) : children)

  class Value {
    value: number

    constructor(initial: number) {
      this.value = initial
    }

    setValue(next: number): void {
      this.value = next
    }

    interpolate(config: { outputRange: readonly (number | string)[] }): readonly (number | string)[] {
      return config.outputRange
    }
  }

  return {
    Animated: {
      loop: (inner: unknown) => {
        native.loop(inner)

        return { start: native.start, stop: native.stop }
      },
      timing: (_value: unknown, config: Record<string, unknown>) => config,
      Value,
      View: host('AnimatedView')
    },
    I18nManager: {
      get isRTL() {
        return native.rtl.value
      }
    },
    Platform: native.platform,
    Pressable: host('Pressable'),
    Text: host('Text'),
    View: host('View')
  }
})

vi.mock('react-native-svg', () => {
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)

  return Object.fromEntries(
    ['Svg', 'Path', 'Rect', 'Circle', 'Line', 'Polyline', 'Polygon', 'G', 'Defs', 'LinearGradient', 'Stop'].map(
      name => [name, host(name)]
    )
  )
})

vi.mock('./reduced-motion.js', () => ({ useLumenReducedMotion: () => native.reduced.value }))

const theme = createLumenTheme('light')
const roots: Root[] = []

afterEach(() => {
  act(() => {
    for (const root of roots) root.unmount()
  })

  roots.length = 0
  native.platform.OS = 'ios'
  native.reduced.value = true
  native.rtl.value = false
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

const all = (root: Root, type: string): TestInstance[] => root.container.queryAll(node => node.type === type)

const where = (root: Root, name: string, value: unknown): TestInstance[] =>
  root.container.queryAll(node => prop(node, name) === value)

const one = (nodes: readonly TestInstance[], what: string): TestInstance => {
  const [match] = nodes

  if (!match) throw new Error(`Missing ${what}`)

  return match
}

const invoke = (node: TestInstance, name: string, ...args: readonly unknown[]): void => {
  const callback = prop(node, name)

  if (typeof callback !== 'function') throw new Error(`Missing ${name}`)

  act(() => {
    Reflect.apply(callback, undefined, args)
  })
}

const render = (element: ReactElement): Root => {
  const root = createRoot({ textComponentTypes: ['Text'] })

  roots.push(root)

  act(() => {
    root.render(element)
  })

  return root
}

const layout = (
  width: number
): { nativeEvent: { layout: { height: number; width: number; x: number; y: number } } } => ({
  nativeEvent: { layout: { height: 2, width, x: 0, y: 0 } }
})

describe('LumenAttachment', () => {
  const frameOf = (root: Root): TestInstance => one(all(root, 'View'), 'attachment frame')

  it('reads the name and meta as one element and stays quiet without a press handler', () => {
    const root = render(<LumenAttachment meta="PDF · 2 MB" name="Report.pdf" />)
    const element = one(where(root, 'accessible', true), 'accessible element')

    expect(prop(element, 'accessibilityLabel')).toBe('Report.pdf, PDF · 2 MB')
    expect(prop(element, 'accessibilityState')).toEqual({ busy: false })
    expect(all(root, 'Pressable')).toHaveLength(0)
    expect(styleOf(frameOf(root))).toMatchObject({
      backgroundColor: theme.colors.surface,
      borderColor: resolveLumenCardBorderColor(theme),
      borderRadius: theme.radii.md
    })
  })

  it('makes the name and meta one button and keeps trailing actions separate', () => {
    const opened = vi.fn<() => void>()
    const root = render(
      <LumenAttachment
        name="Report.pdf"
        onPress={opened}
        trailing={createElement('Pressable', { accessibilityLabel: 'Download Report.pdf' })}
      />
    )
    const [main, download] = all(root, 'Pressable')

    if (!main || !download) throw new Error('Missing controls')

    expect(prop(main, 'accessibilityRole')).toBe('button')
    expect(prop(main, 'accessibilityLabel')).toBe('Report.pdf')
    expect(main.queryAll(node => node.type === 'Pressable')).toHaveLength(0)
    expect(prop(download, 'accessibilityLabel')).toBe('Download Report.pdf')

    invoke(main, 'onPress')

    expect(opened).toHaveBeenCalledTimes(1)

    invoke(main, 'onPressIn')

    expect(styleOf(frameOf(root))).toMatchObject({
      backgroundColor: mixLumenColors(theme.colors.surfaceMuted, theme.colors.surface, 0.5),
      borderColor: withLumenAlpha(theme.colors.brand, 0.42)
    })

    invoke(main, 'onPressOut')

    expect(styleOf(frameOf(root)).borderColor).toBe(resolveLumenCardBorderColor(theme))
  })

  it('exposes busy uploads and holds a static bar under reduced motion', () => {
    const root = render(<LumenAttachment busy name="Hero.png" onPress={() => undefined} />)
    const main = one(all(root, 'Pressable'), 'pressable attachment')

    expect(prop(main, 'accessibilityState')).toEqual({ busy: true })
    expect(prop(main, 'aria-busy')).toBe(true)

    const bar = one(
      all(root, 'View').filter(node => styleOf(node).height === 2),
      'busy bar'
    )

    expect(prop(bar, 'accessibilityElementsHidden')).toBe(true)

    invoke(bar, 'onLayout', layout(200))

    expect(styleOf(bar).backgroundColor).toBe(withLumenAlpha(theme.colors.brand, 0.45))
    expect(native.start).not.toHaveBeenCalled()
  })

  it('sweeps a brand gradient along the reading direction', () => {
    native.reduced.value = false

    const root = render(<LumenAttachment busy name="Hero.png" />)
    const bar = one(
      all(root, 'View').filter(node => styleOf(node).height === 2),
      'busy bar'
    )

    invoke(bar, 'onLayout', layout(200))

    expect(native.loop.mock.calls[0]?.[0]).toMatchObject({ duration: 1600, toValue: 1 })
    expect(native.start).toHaveBeenCalledTimes(1)

    const sweep = one(all(root, 'AnimatedView'), 'sweep')

    expect(styleOf(sweep).width).toBe(80)
    expect(styleOf(sweep).transform).toEqual([{ translateX: [-240, 240] }])

    native.rtl.value = true

    act(() => {
      root.render(<LumenAttachment busy name="Hero.png" meta="Uploading" />)
    })

    expect(styleOf(one(all(root, 'AnimatedView'), 'sweep')).transform).toEqual([{ translateX: [240, -240] }])
  })

  it('uses the file icon by default and a custom leading slot when given', () => {
    const root = render(<LumenAttachment name="Notes.txt" />)

    expect(all(root, 'Svg')).toHaveLength(1)

    act(() => {
      root.render(<LumenAttachment leading={createElement('Avatar')} name="Notes.txt" />)
    })

    expect(all(root, 'Avatar')).toHaveLength(1)
    expect(all(root, 'Svg')).toHaveLength(0)
  })
})

describe('LumenAttachmentList', () => {
  it('frames named rows with dividers and drops each row frame', () => {
    const root = render(
      <LumenAttachmentList label="Project files">
        <LumenAttachment name="One.pdf" />
        <LumenAttachment name="Two.pdf" />
        {null}
        <LumenAttachment name="Three.pdf" />
      </LumenAttachmentList>
    )
    const list = one(where(root, 'accessibilityRole', 'list'), 'list')
    const items = where(root, 'role', 'listitem')

    expect(prop(list, 'accessibilityLabel')).toBe('Project files')
    expect(styleOf(list)).toMatchObject({ borderRadius: theme.radii.md, overflow: 'hidden' })
    expect(items).toHaveLength(3)
    expect(items.map(item => styleOf(item).borderTopWidth)).toEqual([undefined, 1, 1])

    const rowFrame = one(
      items[1]?.children.filter((child): child is TestInstance => typeof child !== 'string') ?? [],
      'row'
    )

    expect(styleOf(rowFrame)).toMatchObject({ backgroundColor: 'transparent', borderRadius: 0, borderWidth: 0 })

    const content = one(where(root, 'accessibilityLabel', 'Two.pdf'), 'row content')

    expect(styleOf(content).paddingVertical).toBe(12)
  })
})

describe('LumenFloatingBadge', () => {
  const anchor = createElement('Anchor')
  const pillOf = (root: Root): TestInstance | undefined =>
    all(root, 'View').find(node => styleOf(node).position === 'absolute')

  it('caps the count, hides at zero, and can show zero', () => {
    const capped = render(<LumenFloatingBadge count={128}>{anchor}</LumenFloatingBadge>)
    const pill = pillOf(capped)

    expect(pill ? textOf(pill) : undefined).toBe('99+')
    expect(pill ? styleOf(pill) : {}).toMatchObject({
      backgroundColor: theme.colors.danger,
      borderColor: theme.colors.canvas,
      borderWidth: 2,
      end: -8,
      minHeight: 24,
      top: -8
    })

    const hidden = render(<LumenFloatingBadge count={0}>{anchor}</LumenFloatingBadge>)

    expect(pillOf(hidden)).toBeUndefined()

    const zero = render(
      <LumenFloatingBadge count={0} showZero>
        {anchor}
      </LumenFloatingBadge>
    )
    const zeroPill = pillOf(zero)

    expect(zeroPill ? textOf(zeroPill) : undefined).toBe('0')
  })

  it('is decorative by default and an accessible element with a label', () => {
    const decorative = render(<LumenFloatingBadge count={3}>{anchor}</LumenFloatingBadge>)
    const hiddenPill = pillOf(decorative)

    expect(hiddenPill ? prop(hiddenPill, 'accessibilityElementsHidden') : undefined).toBe(true)
    expect(hiddenPill ? prop(hiddenPill, 'accessible') : undefined).toBe(false)

    const labelled = render(
      <LumenFloatingBadge count={3} label="3 unread messages">
        {anchor}
      </LumenFloatingBadge>
    )
    const namedPill = pillOf(labelled)

    expect(namedPill ? prop(namedPill, 'accessible') : undefined).toBe(true)
    expect(namedPill ? prop(namedPill, 'accessibilityLabel') : undefined).toBe('3 unread messages')
  })
})

describe('LumenStatGroup', () => {
  const statFrames = (root: Root): TestInstance[] =>
    root.container.queryAll(node => node.type === 'View' && prop(node, 'accessible') === true)

  it('names the group and lays stats out in measured columns', () => {
    const root = render(
      <LumenStatGroup label="This month">
        <LumenStat label="Revenue" value="$48k" />
        <LumenStat label="Customers" value="1,284" />
        <LumenStat label="Churn" value="2%" />
      </LumenStatGroup>
    )
    const group = one(where(root, 'role', 'group'), 'group')
    const cells = (): TestInstance[] =>
      group.children.filter((child): child is TestInstance => typeof child !== 'string')

    expect(prop(group, 'accessibilityLabel')).toBe('This month')
    expect(styleOf(group).gap).toBe(16)
    expect(cells().map(cell => styleOf(cell).flexBasis)).toEqual([160, 160, 160])

    invoke(group, 'onLayout', layout(358))

    expect(cells().map(cell => styleOf(cell).width)).toEqual([171, 171, 171])
    expect(statFrames(root).map(frame => styleOf(frame).borderWidth)).toEqual([1, 1, 1])
  })

  it('draws one frame with interior dividers and strips LumenStat cards', () => {
    const root = render(
      <LumenStatGroup dividers label="Support">
        <LumenStat label="Open" value="38" />
        <LumenStat label="Median reply" value="1h" />
        <LumenStat label="Satisfaction" value="96%" />
        {createElement('Custom', { key: 'custom' })}
      </LumenStatGroup>
    )
    const group = one(where(root, 'role', 'group'), 'group')

    invoke(group, 'onLayout', layout(358))

    const cells = group.children.filter((child): child is TestInstance => typeof child !== 'string')

    expect(styleOf(group)).toMatchObject({ borderRadius: theme.radii.lg, gap: 0, overflow: 'hidden' })
    expect(cells.map(cell => [styleOf(cell).borderStartWidth, styleOf(cell).borderTopWidth])).toEqual([
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1]
    ])
    expect(statFrames(root).map(frame => [styleOf(frame).borderRadius, styleOf(frame).borderWidth])).toEqual([
      [0, 0],
      [0, 0],
      [0, 0]
    ])
    expect(all(root, 'Custom')).toHaveLength(1)
  })
})

describe('LumenSteps', () => {
  const steps = [
    { body: 'Run the installer.', id: 'install', title: 'Install' },
    { id: 'configure', title: 'Configure' },
    { body: 'Ship it.', id: 'ship', title: 'Ship' }
  ]

  const numbers = (props: Partial<LumenStepsProps>): string[] => {
    const root = render(<LumenSteps steps={steps} {...props} />)

    return where(root, 'aria-hidden', true).map(marker => textOf(marker))
  }

  it('is an ordered list with heading titles, hidden markers and step bodies', () => {
    const root = render(<LumenSteps label="Get started" steps={steps} />)
    const list = one(where(root, 'role', 'list'), 'list')

    expect(prop(list, 'accessibilityLabel')).toBe('Get started')
    expect(where(root, 'role', 'listitem')).toHaveLength(3)
    expect(where(root, 'accessibilityRole', 'header').map(textOf)).toEqual(['Install', 'Configure', 'Ship'])
    expect(where(root, 'aria-hidden', true).every(marker => prop(marker, 'accessibilityElementsHidden') === true)).toBe(
      true
    )
    expect(textOf(root.container)).toContain('Run the installer.')
  })

  it('announces each displayed number with its title while the markers stay hidden', () => {
    const headings = (props: Partial<LumenStepsProps>): unknown[] =>
      where(render(<LumenSteps steps={steps} {...props} />), 'accessibilityRole', 'header').map(node =>
        prop(node, 'accessibilityLabel')
      )

    expect(headings({})).toEqual(['1. Install', '2. Configure', '3. Ship'])
    expect(headings({ start: 4 })).toEqual(['4. Install', '5. Configure', '6. Ship'])
  })

  it('renders every step with unique keys when ids repeat', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const root = render(<LumenSteps steps={[...steps, { id: 'ship', title: 'Ship again' }]} />)

    expect(where(root, 'accessibilityRole', 'header').map(textOf)).toEqual([
      'Install',
      'Configure',
      'Ship',
      'Ship again'
    ])
    expect(error).not.toHaveBeenCalled()

    error.mockRestore()
  })

  it('numbers from a clamped start', () => {
    expect(numbers({})).toEqual(['1', '2', '3'])
    expect(numbers({ start: 4 })).toEqual(['4', '5', '6'])
    expect(numbers({ start: 2.7 })).toEqual(['2', '3', '4'])
    expect(numbers({ start: -1 })).toEqual(['-1', '0', '1'])
    expect(numbers({ start: 2_000_000 })).toEqual(['1', '2', '3'])
    expect(numbers({ start: Number.NaN })).toEqual(['1', '2', '3'])
  })

  it('joins markers with a rail except after the last step', () => {
    const rails = (props: Partial<LumenStepsProps>): number => {
      const root = render(<LumenSteps steps={steps} {...props} />)

      return all(root, 'View').filter(node => styleOf(node).width === 2).length
    }

    expect(rails({ layout: 'rail' })).toBe(2)
    expect(rails({ layout: 'list' })).toBe(0)
    expect(rails({})).toBe(0)
  })

  it('renders custom bodies in the soft body color', () => {
    const root = render(
      <LumenSteps renderBody={(step, index) => createElement('Body', { index, title: step.title })} steps={steps} />
    )

    expect(all(root, 'Body').map(body => prop(body, 'index'))).toEqual([0, 1, 2])
  })
})
