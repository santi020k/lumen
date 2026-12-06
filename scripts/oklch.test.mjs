import assert from 'node:assert/strict'
import test from 'node:test'

import { formatOklch, hexToOklch } from './lib/oklch.mjs'

test('converts reference sRGB colors to OKLCH', () => {
  assert.deepEqual(hexToOklch('#FFFFFF'), { chroma: 0, hue: 0, lightness: 1 })

  assert.deepEqual(hexToOklch('#000000'), { chroma: 0, hue: 0, lightness: 0 })

  // Reference values from CSS Color 4 / OKLab for pure sRGB red and blue.
  assert.deepEqual(hexToOklch('#ff0000'), { chroma: 0.2577, hue: 29.23, lightness: 0.628 })

  assert.deepEqual(hexToOklch('#0000ff'), { chroma: 0.3132, hue: 264.05, lightness: 0.452 })
})

test('treats neutral greys as hueless', () => {
  const grey = hexToOklch('#808080')

  assert.equal(grey.hue, 0)

  assert.equal(grey.chroma, 0)
})

test('formats a CSS oklch() value', () => {
  assert.equal(formatOklch({ chroma: 0.2, hue: 280.5, lightness: 0.5 }), 'oklch(0.5 0.2 280.5)')
})

test('rejects anything other than a six-digit hex color', () => {
  for (const value of ['#fff', 'FF0000', '#GG0000', 12, '#ff0000ff']) {
    assert.throws(() => hexToOklch(value, 'color.light.brand'), /color\.light\.brand/u)
  }
})
