import { act, createElement, type ReactElement, type Ref, useImperativeHandle } from 'react'
import { View } from 'react-native'

import { createRoot, type TestInstance } from 'test-renderer'
import { expect, test, vi } from 'vitest'

import { LumenCarousel, type LumenCarouselProps } from './carousel-components.js'
import type { LumenIconGraphic } from './icon-primitives.js'
import { LumenQRCode, type LumenQRCodeProps } from './qrcode-components.js'
import { LumenChevronLeftIconGraphic } from './static-icons/chevron-left.generated.js'
import { LumenChevronRightIconGraphic } from './static-icons/chevron-right.generated.js'
import { LumenStepper, type LumenStepperProps } from './stepper-components.js'
import { lumenLightTheme } from './theme.js'

const scrollFixture = vi.hoisted(() => ({ reduced: false, scrollTo: vi.fn() }))
const direction = vi.hoisted(() => ({ isRTL: false }))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

vi.mock('./reduced-motion.js', () => ({ useLumenReducedMotion: () => scrollFixture.reduced }))
vi.mock('react-native', () => {
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)
  return {
    View: host('View'),
    ScrollView: ({
      ref,
      ...props
    }: Record<string, unknown> & {
      ref?: Ref<{ scrollTo: (options: unknown) => void }>
    }): ReactElement => {
      useImperativeHandle(ref, () => ({ scrollTo: scrollFixture.scrollTo }))
      return createElement('ScrollView', props)
    },
    Text: host('Text'),
    Pressable: host('Pressable'),
    TextInput: host('TextInput'),
    ActivityIndicator: host('ActivityIndicator'),
    I18nManager: direction,
    Platform: { OS: 'ios' }
  }
})
vi.mock('react-native-svg', () => {
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)
  return Object.fromEntries(
    [
      'Svg',
      'Path',
      'Rect',
      'Circle',
      'Line',
      'Polyline',
      'Polygon',
      'G',
      'Defs',
      'Stop',
      'LinearGradient',
      'Ellipse',
      'Text'
    ].map(name => [name, host(name)])
  )
})

const readProp = (instance: TestInstance, name: string): unknown => {
  const props = instance.props as Record<string, unknown>
  return props[name]
}

test('controls navigation, reconciles swipes and guards disabled and status states', async () => {
  const root = createRoot({ publicTextComponentTypes: ['Text'], textComponentTypes: ['Text'] })
  const slides = [
    { id: 'a', label: 'A' },
    { id: 'b', label: 'B' },
    { id: 'c', label: 'C' }
  ]
  const emissions: number[] = []
  let index = 0
  let disabled = false
  let status: 'ready' | 'loading' | 'error' = 'ready'
  const render = async (): Promise<void> => {
    await act(async () => {
      await Promise.resolve()
      root.render(
        <LumenCarousel
          label="Slides"
          slides={slides}
          index={index}
          onIndexChange={next => emissions.push(next)}
          renderSlide={slide => <View accessibilityLabel={slide.label} />}
          disabled={disabled}
          status={status}
          labels={{ loading: 'Loading fixture', invalid: 'Invalid fixture' }}
        />
      )
    })
  }
  const find = (predicate: (node: TestInstance) => boolean): TestInstance => {
    const found = root.container.queryAll(predicate)[0]
    if (!found) throw new Error('Missing carousel control')
    return found
  }
  const invoke = async (node: TestInstance, key: string, input?: unknown): Promise<void> => {
    const callback = readProp(node, key)
    const isCallback = (value: unknown): value is (argument: unknown) => void => typeof value === 'function'
    if (!isCallback(callback)) throw new Error('Missing handler')
    await act(async () => {
      await Promise.resolve()
      callback(input)
    })
  }
  const radio = (name: string): TestInstance =>
    find(
      node =>
        node.type === 'Pressable' &&
        readProp(node, 'accessibilityRole') === 'radio' &&
        readProp(node, 'accessibilityLabel') === name
    )
  const viewport = (): TestInstance => find(node => node.type === 'ScrollView')
  await render()
  expect(
    readProp(
      find(node => node.type === 'View' && readProp(node, 'accessibilityLabel') === 'B, slide 2 of 3'),
      'aria-hidden'
    )
  ).toBe(true)
  expect(
    readProp(
      find(node => node.type === 'View' && readProp(node, 'accessibilityLabel') === 'A, slide 1 of 3'),
      'aria-hidden'
    )
  ).toBe(false)
  await invoke(radio('B, slide 2 of 3'), 'onPress')
  expect(emissions).toEqual([1])
  expect(readProp(radio('A, slide 1 of 3'), 'aria-checked')).toBe(true)
  expect(readProp(radio('B, slide 2 of 3'), 'aria-checked')).toBe(false)
  expect(readProp(radio('A, slide 1 of 3'), 'accessibilityState')).toEqual({
    checked: true,
    selected: true,
    disabled: false
  })
  index = 1
  await render()
  expect(readProp(radio('B, slide 2 of 3'), 'accessibilityState')).toEqual({
    checked: true,
    selected: true,
    disabled: false
  })
  await invoke(viewport(), 'onLayout', { nativeEvent: { layout: { width: 350 } } })
  expect(scrollFixture.scrollTo).toHaveBeenLastCalledWith({ x: 350, animated: false })
  index = 2
  await render()
  expect(scrollFixture.scrollTo).toHaveBeenLastCalledWith({ x: 700, animated: true })
  index = 1
  await render()
  await invoke(viewport(), 'onMomentumScrollEnd', { nativeEvent: { contentOffset: { x: 700 } } })
  expect(emissions).toEqual([1])
  scrollFixture.reduced = true
  await render()
  expect(scrollFixture.scrollTo).toHaveBeenLastCalledWith({ x: 350, animated: false })
  index = 0
  await render()
  expect(scrollFixture.scrollTo).toHaveBeenLastCalledWith({ x: 0, animated: false })
  scrollFixture.reduced = false
  index = 1
  await render()
  await invoke(viewport(), 'onScrollBeginDrag')
  await invoke(viewport(), 'onMomentumScrollEnd', { nativeEvent: { contentOffset: { x: 700 } } })
  expect(emissions).toEqual([1, 2])
  expect(scrollFixture.scrollTo).toHaveBeenLastCalledWith({ x: 350, animated: false })
  disabled = true
  await render()
  await invoke(radio('C, slide 3 of 3'), 'onPress')
  await invoke(viewport(), 'onMomentumScrollEnd', { nativeEvent: { contentOffset: { x: 0 } } })
  expect(emissions).toEqual([1, 2])
  expect(readProp(viewport(), 'scrollEnabled')).toBe(false)
  status = 'loading'
  await render()
  expect(root.container.queryAll(node => node.type === 'ScrollView')).toHaveLength(0)
  expect(
    root.container.queryAll(node => node.type === 'Text' && readProp(node, 'children') === 'Loading fixture')
  ).toHaveLength(1)
  scrollFixture.scrollTo.mockClear()
  status = 'ready'
  await render()
  expect(scrollFixture.scrollTo).toHaveBeenLastCalledWith({ x: 350, animated: false })
  expect(emissions).toEqual([1, 2])
  index = 99
  await render()
  expect(
    root.container.queryAll(node => node.type === 'Text' && readProp(node, 'children') === 'Invalid fixture')
  ).toHaveLength(1)
  await act(async () => {
    await Promise.resolve()
    root.unmount()
  })
})

const paths = (instance: TestInstance): string[] =>
  instance
    .queryAll(node => node.type === 'Path')
    .map(node => {
      const path = readProp(node, 'd')
      return typeof path === 'string' ? path : ''
    })

const graphicPaths = async (graphic: LumenIconGraphic): Promise<string[]> => {
  const root = createRoot()
  await act(async () => {
    await Promise.resolve()
    root.render(createElement(graphic))
  })
  const result = paths(root.container)
  await act(async () => {
    await Promise.resolve()
    root.unmount()
  })
  return result
}

test('previous and next are outline chevron icon buttons that keep their labels, guards and navigation', async () => {
  const root = createRoot()
  const slides = [
    { id: 'a', label: 'A' },
    { id: 'b', label: 'B' },
    { id: 'c', label: 'C' }
  ]
  const onIndexChange = vi.fn()
  const render = async (
    props: Partial<Pick<LumenCarouselProps, 'disabled' | 'index' | 'labels' | 'locale'>>
  ): Promise<void> => {
    await act(async () => {
      await Promise.resolve()
      root.render(
        <LumenCarousel
          label="Slides"
          slides={slides}
          index={0}
          onIndexChange={onIndexChange}
          renderSlide={slide => <View accessibilityLabel={slide.label} />}
          {...props}
        />
      )
    })
  }
  const control = (label: string): TestInstance => {
    const found = root.container.queryAll(
      node =>
        node.type === 'Pressable' &&
        readProp(node, 'accessibilityRole') === 'button' &&
        readProp(node, 'accessibilityLabel') === label
    )[0]
    if (!found) throw new Error(`Missing ${label}`)
    return found
  }
  const press = async (label: string): Promise<void> => {
    const callback = readProp(control(label), 'onPress')
    if (typeof callback !== 'function') throw new Error('Missing handler')
    await act(async () => {
      await Promise.resolve()
      Reflect.apply(callback, undefined, [])
    })
  }
  const left = await graphicPaths(LumenChevronLeftIconGraphic)
  const right = await graphicPaths(LumenChevronRightIconGraphic)
  await render({ locale: 'es-MX', labels: { next: 'Siguiente' } })
  expect(readProp(control('Diapositiva anterior'), 'disabled')).toBe(true)
  expect(readProp(control('Siguiente'), 'disabled')).toBe(false)
  expect(
    root.container.queryAll(node => readProp(node, 'accessibilityLabel') === 'B, diapositiva 2 de 3').length
  ).toBeGreaterThan(0)
  await render({})
  const nextStyle = readProp(control('Next slide'), 'style')
  if (typeof nextStyle !== 'function') throw new Error('Missing pressable style')
  // Bordered surface actions, like the web carousel footer's outline icon buttons.
  expect(Reflect.apply(nextStyle, undefined, [{ pressed: false }])).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        backgroundColor: lumenLightTheme.colors.surface,
        borderColor: lumenLightTheme.colors.line,
        borderWidth: 1
      })
    ])
  )
  expect(control('Previous slide').queryAll(node => node.type === 'Text')).toHaveLength(0)
  expect(paths(control('Previous slide'))).toEqual(left)
  expect(paths(control('Next slide'))).toEqual(right)
  expect(readProp(control('Previous slide'), 'disabled')).toBe(true)
  expect(readProp(control('Previous slide'), 'accessibilityState')).toEqual({ disabled: true })
  expect(readProp(control('Next slide'), 'accessibilityState')).toEqual({ disabled: false })
  await press('Next slide')
  expect(onIndexChange).toHaveBeenLastCalledWith(1)
  await render({ index: 2, labels: { previous: 'Back', next: 'Forward' } })
  expect(readProp(control('Forward'), 'disabled')).toBe(true)
  await press('Back')
  expect(onIndexChange).toHaveBeenLastCalledWith(1)
  await render({ index: 1, disabled: true })
  expect(readProp(control('Previous slide'), 'disabled')).toBe(true)
  expect(readProp(control('Next slide'), 'disabled')).toBe(true)
  await press('Previous slide')
  await press('Next slide')
  expect(onIndexChange).toHaveBeenCalledTimes(2)
  direction.isRTL = true
  try {
    await render({ index: 1 })
    expect(paths(control('Previous slide'))).toEqual(right)
    expect(paths(control('Next slide'))).toEqual(left)
  } finally {
    direction.isRTL = false
  }
  await act(async () => {
    await Promise.resolve()
    root.unmount()
  })
})

test('malformed decoded carousel slides render invalid status without slide callbacks', async () => {
  const root = createRoot()
  const renderSlide = vi.fn(() => null)
  for (const raw of ['null', '{}', '[null]', '[1]', '[{}]', '[{"id":"a","label":{}}]']) {
    const decoded: unknown = JSON.parse(raw)
    const props: LumenCarouselProps = { label: 'Slides', slides: [], index: 0, onIndexChange: vi.fn(), renderSlide }
    Object.defineProperty(props, 'slides', { value: decoded })
    await act(async () => {
      await Promise.resolve()
      root.render(<LumenCarousel {...props} />)
    })
    expect(
      root.container.queryAll(
        node => node.type === 'Text' && readProp(node, 'children') === 'Invalid carousel selection'
      )
    ).toHaveLength(1)
  }
  expect(renderSlide).not.toHaveBeenCalled()
  await act(async () => {
    await Promise.resolve()
    root.unmount()
  })
})

test('decoded QR values and stepper rows reach their visible error states', async () => {
  const root = createRoot()
  for (const raw of ['null', '{}', '42', '[null]']) {
    const decoded: unknown = JSON.parse(raw)
    const props: LumenQRCodeProps = { label: 'Code', value: '' }
    Object.defineProperty(props, 'value', { value: decoded })
    await act(async () => {
      await Promise.resolve()
      root.render(<LumenQRCode {...props} />)
    })
    expect(
      root.container.queryAll(
        node => node.type === 'Text' && readProp(node, 'children') === 'Unable to generate QR code'
      )
    ).toHaveLength(1)
  }
  for (const raw of [
    'null',
    '{}',
    '[null]',
    '[1]',
    '[{"id":5}]',
    '[{"id":"a","title":{}}]',
    '[{"id":"a","title":"A","description":{}}]'
  ]) {
    const decoded: unknown = JSON.parse(raw)
    const props: LumenStepperProps = { label: 'Steps', steps: [], currentStep: 0 }
    Object.defineProperty(props, 'steps', { value: decoded })
    await act(async () => {
      await Promise.resolve()
      root.render(<LumenStepper {...props} />)
    })
    expect(
      root.container.queryAll(node => node.type === 'Text' && readProp(node, 'children') === 'Steps unavailable')
    ).toHaveLength(1)
  }
  await act(async () => {
    await Promise.resolve()
    root.unmount()
  })
})
