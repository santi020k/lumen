import { createLumenQRCodeDrawing } from '@santi020k/lumen-core/qr-code'
import { act, createElement, type ReactElement } from 'react'

import { createRoot, type TestInstance } from 'test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

import { LumenQRCode, type LumenQRCodeProps } from './qrcode-components.js'

const platform = vi.hoisted(() => ({ OS: 'ios' }))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

vi.mock('react-native', () => {
  const host =
    (name: string) =>
    (props: Record<string, unknown>): ReactElement =>
      createElement(name, props)
  return {
    View: host('View'),
    Text: host('Text'),
    Pressable: host('Pressable'),
    TextInput: host('TextInput'),
    ActivityIndicator: host('ActivityIndicator'),
    Platform: platform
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
      'RadialGradient',
      'Image',
      'Ellipse',
      'Text'
    ].map(name => [name, host(name)])
  )
})

const readProp = (instance: TestInstance, name: string): unknown => {
  const props = instance.props as Record<string, unknown>
  return props[name]
}

type Root = ReturnType<typeof createRoot>

const mountedRoots: Root[] = []

afterEach(async () => {
  platform.OS = 'ios'

  for (const root of mountedRoots.splice(0)) {
    await act(async () => {
      await Promise.resolve()
      root.unmount()
    })
  }
})

const renderQRCode = async (props: Partial<LumenQRCodeProps> = {}): Promise<Root> => {
  const root = createRoot({ publicTextComponentTypes: ['Text'], textComponentTypes: ['Text'] })

  mountedRoots.push(root)

  await act(async () => {
    await Promise.resolve()
    root.render(<LumenQRCode value="HELLO" label="Example QR" {...props} />)
  })

  return root
}

const findAllOfType = (root: Root, type: string): TestInstance[] =>
  root.container.queryAll(instance => instance.type === type)

const findOne = (root: Root, type: string): TestInstance => {
  const [instance] = findAllOfType(root, type)

  if (!instance) throw new Error(`Missing ${type}`)

  return instance
}

const first = (instances: readonly TestInstance[]): TestInstance => {
  const [instance] = instances

  if (!instance) throw new Error('Missing element')

  return instance
}

const findImageViews = (root: Root): TestInstance[] =>
  root.container.queryAll(instance => instance.type === 'View' && readProp(instance, 'accessibilityRole') === 'image')

const findAlerts = (root: Root): TestInstance[] =>
  root.container.queryAll(instance => instance.type === 'Text' && readProp(instance, 'accessibilityRole') === 'alert')

interface RenderedDrawing {
  side: number
  background: unknown
  modules: { d: unknown; fill: unknown }
  corners: { d: unknown; fill: unknown; fillRule: unknown }
}

/** Reads the drawing the component rendered: the background rectangle, then the module and corner paths. */
const readDrawing = (root: Root): RenderedDrawing => {
  const viewBox = String(readProp(findOne(root, 'Svg'), 'viewBox'))
  const [modules, corners, ...extra] = findAllOfType(root, 'Path')

  if (!modules || !corners || extra.length > 0) throw new Error('Expected one module path and one corner path')

  return {
    background: readProp(findOne(root, 'Rect'), 'fill'),
    corners: { d: readProp(corners, 'd'), fill: readProp(corners, 'fill'), fillRule: readProp(corners, 'fillRule') },
    modules: { d: readProp(modules, 'd'), fill: readProp(modules, 'fill') },
    side: Number(viewBox.split(' ')[2])
  }
}

const readLogoImage = (root: Root): { href: unknown; x: number; y: number; size: number } => {
  const image = findOne(root, 'Image')

  expect(readProp(image, 'height')).toBe(readProp(image, 'width'))

  return {
    href: readProp(image, 'href'),
    size: Number(readProp(image, 'width')),
    x: Number(readProp(image, 'x')),
    y: Number(readProp(image, 'y'))
  }
}

test('exposes accessible content, updates controlled value and announces localized errors', async () => {
  const root = createRoot({ publicTextComponentTypes: ['Text'], textComponentTypes: ['Text'] })
  const findRole = (role: string): TestInstance => {
    const result = root.container.queryAll(
      instance =>
        (instance.type === 'View' || instance.type === 'Text') && readProp(instance, 'accessibilityRole') === role
    )[0]
    if (!result) throw new Error('Missing accessible element')
    return result
  }
  await act(async () => {
    await Promise.resolve()
    root.render(<LumenQRCode value="HELLO" label="Example QR" />)
  })
  expect(readProp(findRole('image'), 'accessibilityValue')).toEqual({ text: 'HELLO' })
  expect(readProp(findRole('image'), 'accessibilityLabel')).toBe('Example QR')
  await act(async () => {
    await Promise.resolve()
    root.render(<LumenQRCode value="" label="Example QR" errorLabel="Empty value" />)
  })
  expect(readProp(findRole('alert'), 'children')).toBe('Empty value')
  expect(
    root.container.queryAll(instance => instance.type === 'View' && readProp(instance, 'accessibilityRole') === 'image')
  ).toHaveLength(0)
  await act(async () => {
    await Promise.resolve()
    root.render(<LumenQRCode value="HELLO" label="Example QR" size={Number.NaN} errorLabel="Invalid size" />)
  })
  expect(readProp(findRole('alert'), 'children')).toBe('Invalid size')
  expect(
    root.container.queryAll(instance => instance.type === 'View' && readProp(instance, 'accessibilityRole') === 'image')
  ).toHaveLength(0)
  await act(async () => {
    await Promise.resolve()
    root.render(<LumenQRCode value="RESTORED" label="Example QR" />)
  })
  expect(readProp(findRole('image'), 'accessibilityValue')).toEqual({ text: 'RESTORED' })
  await act(async () => {
    await Promise.resolve()
    root.unmount()
  })
})

const renderDrawingProps = async (): Promise<Record<string, unknown>> => {
  const root = await renderQRCode()

  return findOne(root, 'Svg').props as Record<string, unknown>
}

test('hides the web drawing with aria-hidden alone, so no native-only attribute reaches the DOM', async () => {
  platform.OS = 'web'

  const props = await renderDrawingProps()

  expect(props['aria-hidden']).toBe(true)

  for (const nativeOnly of ['accessible', 'accessibilityElementsHidden', 'importantForAccessibility']) {
    expect(props).not.toHaveProperty(nativeOnly)
  }
})

test('hides the native drawing and its descendants behind the labeled image view', async () => {
  const props = await renderDrawingProps()

  expect(props).toMatchObject({ accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' })
  expect(props).not.toHaveProperty('accessible')
  expect(props).not.toHaveProperty('aria-hidden')
})

test('renders the shared paths, gradient and image clearing behind one accessible label', async () => {
  for (const gradient of ['linear', 'radial'] as const) {
    const style = { color: '#1d4ed8', gradient, gradientColor: '#7c3aed', shape: 'rounded', corners: 'circle' } as const
    const model = createLumenQRCodeDrawing('HELLO', { ...style, logo: true })

    if (model.status !== 'ready' || !model.logo || !model.gradient) throw new Error('Expected a styled drawing')

    const root = await renderQRCode({ ...style, logo: 7 })
    const drawing = readDrawing(root)

    expect(drawing.side).toBe(model.side)
    expect(drawing.modules).toEqual(model.modules)
    expect(drawing.corners).toEqual({ ...model.corners, fillRule: 'evenodd' })
    expect(readProp(findOne(root, gradient === 'linear' ? 'LinearGradient' : 'RadialGradient'), 'id')).toBe(
      model.gradient.id
    )
    expect(findAllOfType(root, 'Stop').map(stop => readProp(stop, 'stopColor'))).toEqual([
      style.color,
      style.gradientColor
    ])
    expect(readLogoImage(root)).toEqual({ ...model.logo, href: 7 })
    expect(findImageViews(root)).toHaveLength(1)
    expect(readProp(first(findImageViews(root)), 'accessibilityLabel')).toBe('Example QR')
  }
})

test('an element logo stays decorative and does not intercept presses', async () => {
  const root = await renderQRCode({ logo: createElement('LogoIcon') })
  const frame = findOne(root, 'LogoIcon').parent
  if (!frame) throw new Error('Missing logo frame')
  expect(readProp(frame, 'pointerEvents')).toBe('none')
  expect(readProp(frame, 'accessibilityElementsHidden')).toBe(true)
  expect(readProp(frame, 'importantForAccessibility')).toBe('no-hide-descendants')
  expect(findAllOfType(root, 'Image')).toHaveLength(0)
})

test('a logo that exceeds the high correction capacity exposes the localized error', async () => {
  const root = await renderQRCode({ value: 'A'.repeat(2400), logo: 7, errorLabel: 'Too long' })
  expect(readProp(first(findAlerts(root)), 'children')).toBe('Too long')
  expect(findImageViews(root)).toHaveLength(0)
})
