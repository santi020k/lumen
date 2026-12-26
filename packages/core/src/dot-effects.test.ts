// @vitest-environment jsdom
import { expect, test } from 'vitest'

import { drawingCells, drawingPath } from './dot-cells.js'
import { bindLumenDotEffect, sampleDotOutline } from './dot-effects.js'

test('a drawing is a bounded set of unique base-36 coordinates', () => {
  expect(drawingPath(drawingCells('00zz00<><x7'))).toBe('M0 0h1v1h-1ZM35 35h1v1h-1Z')
  expect([...drawingCells(`${'11'.repeat(100_000)}zz`)]).toEqual(['11'])
})

test('oversized paths and sample counts skip SVG measurement', () => {
  expect(sampleDotOutline(document, `M0 0${'H1'.repeat(100_000)}`, 280)).toEqual([])
  expect(sampleDotOutline(document, 'M0 0V1', 1_000_000)).toEqual([])
})

test('unknown effects preserve their fallback on mount and cleanup', () => {
  const root = document.createElement('div')

  root.dataset.slot = 'constructor'
  root.textContent = 'Fallback'
  const dispose = bindLumenDotEffect(root)

  dispose()
  expect(root.textContent).toBe('Fallback')
})
