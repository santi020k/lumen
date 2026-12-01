// @vitest-environment jsdom
import { expect, test, vi } from 'vitest'

import { observeLumenDeviceFrame, resolveLumenDeviceFrame, resolveLumenDeviceFrameColor } from './device-frame.js'

test.each(['white', 'black', '#abc', '#abcd', '#A1b2C3', '#a1b2c3dd'])('accepts the %s hardware finish', color => {
  expect(resolveLumenDeviceFrameColor(color)).toBe(color)
})

test.each([
  undefined,
  null,
  12,
  '',
  'red',
  '#12',
  '#12345',
  '#1234567',
  '#gggggg',
  '#fff;background:red',
  '#'.repeat(100_000)
])('rejects unsupported hardware colors without creating CSS declarations', color => {
  expect(resolveLumenDeviceFrameColor(color)).toBeUndefined()
})

test('uses each screen preset and orders custom dimensions for orientation', () => {
  expect(resolveLumenDeviceFrame('iphone')).toEqual({ height: 844, width: 390 })
  expect(resolveLumenDeviceFrame('tablet', 'landscape')).toEqual({ height: 820, width: 1180 })
  expect(resolveLumenDeviceFrame('laptop', 'portrait', 1200, 700)).toEqual({ height: 1200, width: 700 })
})

test.each(['constructor', 'toString', 'valueOf', '__proto__'])(
  'unknown runtime device %s uses the laptop fallback',
  device => {
    // JavaScript callers can supply names outside the public TypeScript union.
    const dimensions: unknown = Reflect.apply(resolveLumenDeviceFrame, undefined, [device])
    const landscape: unknown = Reflect.apply(resolveLumenDeviceFrame, undefined, [device, 'landscape'])

    expect(dimensions).toEqual({ height: 800, width: 1280 })
    expect(landscape).toEqual({ height: 800, width: 1280 })
  }
)

test.each([Number.NaN, Number.POSITIVE_INFINITY, 0, -1, 16385])('rejects invalid screen dimension %s', value => {
  expect(resolveLumenDeviceFrame('laptop', undefined, value, value)).toEqual({ height: 800, width: 1280 })
})

test('scales iframe layout width on resize and removes listeners on cleanup', () => {
  const screen = document.createElement('div')
  let available = 195

  Object.defineProperty(screen, 'clientWidth', { get: () => available })
  const cleanup = observeLumenDeviceFrame(screen, 390)

  expect(screen.style.getPropertyValue('--ui-device-frame-scale')).toBe('0.5')
  available = 390
  window.dispatchEvent(new Event('resize'))
  expect(screen.style.getPropertyValue('--ui-device-frame-scale')).toBe('1')
  cleanup()
  window.dispatchEvent(new Event('resize'))
  expect(screen.style.getPropertyValue('--ui-device-frame-scale')).toBe('')
})

test('observes the owning window and disconnects on removal', () => {
  const disconnect = vi.fn()
  const observe = vi.fn()

  class Observer {
    observe = observe
    disconnect = disconnect
  }
  vi.stubGlobal('ResizeObserver', Observer)
  const cleanup = observeLumenDeviceFrame(document.createElement('div'), 390)

  expect(observe).toHaveBeenCalledOnce()
  cleanup()
  expect(disconnect).toHaveBeenCalledOnce()
  vi.unstubAllGlobals()
})

test.each([
  ['macbook-pro', 1280, 800],
  ['macbook-air', 1280, 800],
  ['imac', 1440, 810],
  ['pixel', 412, 915],
  ['ipad-pro', 834, 1194]
] as const)('resolves the %s demonstration viewport in both orientations', (device, width, height) => {
  expect(resolveLumenDeviceFrame(device)).toEqual({ height, width })
  expect(resolveLumenDeviceFrame(device, 'landscape')).toEqual({
    height: Math.min(width, height),
    width: Math.max(width, height)
  })
})
