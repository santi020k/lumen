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

test('liquid reveals follow content changes, cancel on focus, and respect local reduced motion', async () => {
  const root = document.createElement('div')
  root.dataset.slot = 'dot-transition'
  root.dataset.uiLiquid = 'true'
  const frames: Keyframe[][] = []
  let cancellations = 0
  Object.defineProperty(root, 'animate', {
    value: (keyframes: Keyframe[]) => {
      frames.push(keyframes)
      return {
        cancel: () => {
          cancellations += 1
        }
      }
    }
  })
  const cleanup = bindLumenDotEffect(root)
  root.textContent = 'Ready'
  await Promise.resolve()
  expect(frames[0]?.[0]?.clipPath).toContain('polygon(')
  root.dispatchEvent(new FocusEvent('focusin'))
  expect(cancellations).toBe(1)
  root.dataset.uiMotion = 'reduce'
  root.dataset.phase = 'saved'
  await Promise.resolve()
  expect(frames).toHaveLength(1)
  delete root.dataset.uiMotion
  delete root.dataset.uiLiquid
  root.textContent = 'Next'
  await Promise.resolve()
  expect(frames[1]?.[0]?.maskImage).toContain('radial-gradient')
  cleanup()
  root.textContent = 'After cleanup'
  await Promise.resolve()
  expect(frames).toHaveLength(2)
})
