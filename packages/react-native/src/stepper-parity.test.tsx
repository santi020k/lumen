import { act, createElement, type ReactElement } from 'react'

import { createRoot, type Root, type TestInstance } from 'test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

import { LumenStepper, type LumenStepperProps } from './stepper-components.js'
import {
  isLumenStepItemsValid,
  lumenStepperMetrics,
  resolveLumenStepAppearance,
  resolveLumenStepState
} from './stepper-recipes.js'
import { createLumenTheme } from './theme.js'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const platform = vi.hoisted(() => ({ OS: 'web' }))
// `reduced` stays undefined (no answer yet, so no motion) unless a test sets it before rendering.
const motion = vi.hoisted(() => ({
  reduced: undefined as boolean | undefined,
  runs: [] as { finish: () => void; stop: () => void; options: Record<string, unknown> }[]
}))
vi.mock('react-native', () => ({
  AccessibilityInfo: {
    addEventListener: () => ({ remove: () => undefined }),
    isReduceMotionEnabled: () =>
      motion.reduced === undefined ? new Promise<boolean>(() => undefined) : Promise.resolve(motion.reduced)
  },
  Animated: {
    Value: class {
      value: number

      constructor(value: number) {
        this.value = value
      }
    },
    View: (props: Record<string, unknown>): ReactElement => createElement('Animated.View', props),
    timing: (_value: unknown, options: Record<string, unknown>) => {
      let done: ((result: { finished: boolean }) => void) | undefined
      const run = {
        options,
        finish: () => done?.({ finished: true }),
        stop: vi.fn()
      }

      motion.runs.push(run)

      return {
        start: (callback: (result: { finished: boolean }) => void) => {
          done = callback
        },
        stop: run.stop
      }
    }
  },
  Platform: platform,
  View: (props: Record<string, unknown>): ReactElement => createElement('View', props),
  Text: (props: Record<string, unknown>): ReactElement => createElement('Text', props),
  ScrollView: (props: Record<string, unknown>): ReactElement => createElement('ScrollView', props)
}))
vi.mock('./primitives.js', () => ({
  LumenText: (props: Record<string, unknown>): ReactElement => createElement('Text', props)
}))
vi.mock('react-native-svg', () => ({
  Path: (props: Record<string, unknown>): ReactElement => createElement('Path', props),
  Svg: (props: Record<string, unknown>): ReactElement => createElement('Svg', props)
}))
vi.mock('./theme-context.js', async () => {
  const { createLumenTheme: create } = await import('./theme.js')
  const theme = create('light')

  return { useLumenTheme: () => theme }
})
const roots: Root[] = []
afterEach(() => {
  act(() => {
    roots.forEach(root => {
      root.unmount()
    })
  })
  roots.length = 0
  motion.reduced = undefined
  motion.runs.length = 0
})
const render = (props: LumenStepperProps): Root => {
  const root = createRoot()
  roots.push(root)
  act(() => {
    root.render(<LumenStepper {...props} />)
  })
  return root
}
const steps = [
  { id: 'choose', title: 'Choose a longer accessible experience' },
  { id: 'review', title: 'Review', description: 'Details' },
  { id: 'confirm', title: 'Confirm' }
]
const states = (value: number): string[] => steps.map((_, index) => resolveLumenStepState(index, value, steps.length))
const read = (row: TestInstance, key: string): unknown => (row.props as Record<string, unknown>)[key]
test('controlled progression normalizes boundaries without changing host values', () => {
  expect(states(0)).toEqual(['current', 'upcoming', 'upcoming'])
  expect(states(1)).toEqual(['complete', 'current', 'upcoming'])
  expect(states(3)).toEqual(['complete', 'complete', 'complete'])
  expect(states(99)).toEqual(states(3))
  expect(states(-1)).toEqual(states(0))
  expect(states(Number.NaN)).toEqual(states(0))
  expect(states(Number.POSITIVE_INFINITY)).toEqual(states(0))
  expect(states(1.9)).toEqual(states(1))
  const props = { label: 'Progress', steps, currentStep: -1 }
  render(props)
  expect(props.currentStep).toBe(-1)
})
test('stable IDs reject duplicates and blank keys, while empty progression is valid', () => {
  expect(isLumenStepItemsValid(steps)).toBe(true)
  expect(isLumenStepItemsValid([])).toBe(true)
  expect(isLumenStepItemsValid([{ id: ' ' }])).toBe(false)
  expect(isLumenStepItemsValid([{ id: 'same' }, { id: 'same' }])).toBe(false)
  const reservedIdSteps = [
    { id: '__proto__', title: 'Prototype' },
    { id: 'constructor', title: 'Constructor' }
  ]

  expect(isLumenStepItemsValid(reservedIdSteps)).toBe(true)
  const root = render({
    label: 'Progreso',
    steps: [steps[0] ?? { id: 'choose', title: 'Choose' }, { id: 'choose', title: 'Duplicate' }],
    currentStep: 1,
    invalidText: 'Pasos no disponibles'
  })
  expect(root.container.queryAll(instance => instance.props.accessible === true)).toHaveLength(0)
  expect(root.container.queryAll(instance => instance.props.accessibilityRole === 'alert')).toHaveLength(1)
})
test('localized noninteractive steps expose current/state once; markers remain decorative', () => {
  const root = render({
    label: 'Progreso',
    steps,
    currentStep: 1,
    formatState: state => ({ complete: 'Completado', current: 'Actual', upcoming: 'Pendiente' })[state]
  })
  const rows = root.container.queryAll(instance => instance.type === 'View' && instance.props.accessible === true)
  expect(rows.map(row => read(row, 'accessibilityValue'))).toEqual([
    { text: 'Completado' },
    { text: 'Actual' },
    { text: 'Pendiente' }
  ])
  expect(rows.map(row => read(row, 'aria-current'))).toEqual([undefined, 'step', undefined])
  expect(rows.map(row => read(row, 'accessibilityState'))).toEqual([
    { selected: false },
    { selected: true },
    { selected: false }
  ])
  expect(rows[1]?.props.accessibilityLabel).toBe('2 / 3, Review, Details, Actual')
  platform.OS = 'ios'
  act(() => {
    root.render(<LumenStepper label="Progress" steps={steps} currentStep={1} />)
  })
  const nativeRows = root.container.queryAll(instance => instance.type === 'View' && instance.props.accessible === true)
  expect(nativeRows[1]?.props.accessibilityLabel).toBe('2 / 3, Review, Details')
  platform.OS = 'web'
  expect(rows.every(row => row.props.onPress === undefined)).toBe(true)
  // Three markers, three content blocks, two connectors and the complete step's check stay decorative.
  expect(
    root.container.queryAll(
      instance => instance.type === 'View' && instance.props.importantForAccessibility === 'no-hide-descendants'
    )
  ).toHaveLength(9)
})

test('state words are announced but not drawn; complete markers show a check instead of the number', () => {
  const root = render({
    label: 'Progreso',
    steps,
    currentStep: 1,
    formatState: state => ({ complete: 'Completado', current: 'Actual', upcoming: 'Pendiente' })[state]
  })
  const texts = root.container
    .queryAll(instance => instance.type === 'Text')
    .map(instance => read(instance, 'children'))

  expect(texts).not.toContain('Completado')
  expect(texts).not.toContain('Actual')
  expect(texts).not.toContain('Pendiente')
  expect(texts).toEqual(expect.arrayContaining([2, 3]))
  expect(texts).not.toContain(1)
  expect(root.container.queryAll(instance => instance.type === 'Svg')).toHaveLength(1)
})

test('step appearance follows the web stepper states', () => {
  const theme = createLumenTheme('light')
  const { colors } = theme
  const complete = resolveLumenStepAppearance(theme, 'complete')
  const current = resolveLumenStepAppearance(theme, 'current')
  const upcoming = resolveLumenStepAppearance(theme, 'upcoming')

  expect(complete).toMatchObject({
    marker: { backgroundColor: colors.brandSolid, borderColor: colors.brandSolid, boxShadow: [] },
    showCheck: true,
    checkColor: colors.onBrand,
    titleColor: colors.inkSoft,
    connectorColor: colors.brand
  })

  // The fill follows brandSolid, not brand, so the onBrand check stays legible; the connector keeps brand.
  const solid = resolveLumenStepAppearance(
    { ...theme, colors: { ...colors, brand: '#e0e0ff', brandSolid: '#3030a0' } },
    'complete'
  )

  expect(solid.marker).toMatchObject({ backgroundColor: '#3030a0', borderColor: '#3030a0' })
  expect(solid.connectorColor).toBe('#e0e0ff')
  expect(current).toMatchObject({
    marker: { backgroundColor: colors.brandSoft, borderColor: colors.brand },
    numberColor: colors.brand,
    showCheck: false,
    titleColor: colors.ink,
    connectorColor: colors.line
  })
  expect(current.marker.boxShadow).toEqual([
    expect.objectContaining({ blurRadius: 0, spreadDistance: lumenStepperMetrics.ringWidth })
  ])
  expect(String(current.marker.boxShadow[0]?.color)).toMatch(/^rgba\(\d+, \d+, \d+, 0\.1\)$/u)
  expect(upcoming).toMatchObject({
    marker: { backgroundColor: colors.surface, borderColor: colors.line, boxShadow: [] },
    numberColor: colors.inkMuted,
    showCheck: false,
    titleColor: colors.inkMuted,
    connectorColor: colors.line
  })
})
test('horizontal layout scrolls and vertical layout preserves long text; empty renders no steps', () => {
  const root = render({ label: 'Progress', steps, currentStep: 0, orientation: 'horizontal' })
  expect(
    root.container.queryAll(instance => instance.type === 'ScrollView' && instance.props.horizontal === true)
  ).toHaveLength(1)
  act(() => {
    root.render(<LumenStepper label="Progress" steps={steps} currentStep={3} orientation="vertical" />)
  })
  expect(root.container.queryAll(instance => instance.type === 'ScrollView')).toHaveLength(0)
  act(() => {
    root.render(<LumenStepper label="Progress" steps={[]} currentStep={0} />)
  })
  expect(root.container.queryAll(instance => instance.props.accessible === true)).toHaveLength(0)
})

test('controlled step changes fade only the drawing, after mount and without Reduce Motion', async () => {
  motion.reduced = false
  const root = render({ label: 'Progress', steps, currentStep: 0 })
  await act(async () => {
    await Promise.resolve()
  })
  const fades = (): TestInstance[] => root.container.queryAll(instance => instance.type === 'Animated.View')

  // No entrance: the first state draws without an outgoing face.
  expect(fades()).toHaveLength(0)
  expect(motion.runs).toHaveLength(0)

  act(() => {
    root.render(<LumenStepper label="Progress" steps={steps} currentStep={1} />)
  })
  const rows = root.container.queryAll(instance => instance.type === 'View' && instance.props.accessible === true)

  // Accessibility reads the new states at once.
  expect(rows.map(row => read(row, 'accessibilityValue'))).toEqual([
    { text: 'Complete' },
    { text: 'Current' },
    { text: 'Upcoming' }
  ])
  // Two markers and the first connector fade; the unchanged third step stays idle.
  expect(fades()).toHaveLength(3)
  expect(motion.runs).toHaveLength(2)
  expect(motion.runs[0]?.options).toMatchObject({ duration: createLumenTheme('light').durations.standard, toValue: 0 })
  // The fades are absolute overlays, so the rows keep their layout.
  for (const fade of fades()) expect(read(fade, 'style')).toMatchObject({ position: 'absolute' })

  act(() => {
    motion.runs.forEach(run => {
      run.finish()
    })
  })
  expect(fades()).toHaveLength(0)
})

test('Reduce Motion swaps step states without fades', async () => {
  motion.reduced = true
  const root = render({ label: 'Progress', steps, currentStep: 0 })
  await act(async () => {
    await Promise.resolve()
  })
  act(() => {
    root.render(<LumenStepper label="Progress" steps={steps} currentStep={2} />)
  })
  expect(root.container.queryAll(instance => instance.type === 'Animated.View')).toHaveLength(0)
  expect(motion.runs).toHaveLength(0)
  const rows = root.container.queryAll(instance => instance.type === 'View' && instance.props.accessible === true)

  expect(rows.map(row => read(row, 'accessibilityState'))).toEqual([
    { selected: false },
    { selected: false },
    { selected: true }
  ])
})

test('decoded steps require their own string title before rendering accessible rows', () => {
  const malformed: readonly unknown[] = [
    { id: 'review' },
    { id: 'review', title: undefined },
    { id: 'review', title: 7 },
    Object.create({ id: 'review', title: 'Inherited' })
  ]

  for (const step of malformed) {
    const props: LumenStepperProps = { label: 'Progress', steps: [], currentStep: 0, invalidText: 'Steps unavailable' }

    Object.defineProperty(props, 'steps', { value: [step], enumerable: true })
    const root = render(props)

    expect(root.container.queryAll(instance => instance.props.accessible === true)).toHaveLength(0)
    expect(root.container.queryAll(instance => instance.props.accessibilityRole === 'alert')).toHaveLength(1)
  }
})
