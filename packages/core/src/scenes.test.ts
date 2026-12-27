import { expect, test } from 'vitest'

import {
  lumenMosaicColumns,
  lumenSceneAttributes,
  lumenSceneDuration,
  lumenSceneProgress,
  lumenSceneTags,
  lumenSceneViewProgress
} from './scenes.js'

test('clamps viewport distances and rejects CSS and oversized strings', () => {
  expect(lumenSceneDuration('200vh')).toBe(200)
  expect(lumenSceneDuration('1vh')).toBe(10)
  expect(lumenSceneDuration('9999vh')).toBe(1000)
  for (const value of [null, 'auto', '12vh;display:none', `${'0'.repeat(100000)}vh`]) {
    expect(lumenSceneDuration(value)).toBe(100)
  }
})

test('maps pinned travel to bounded progress', () => {
  expect([20, 0, -100, -200, -500].map(top => lumenSceneProgress(top, 200))).toEqual([0, 0, 0.5, 1, 1])
  expect(lumenSceneProgress(-10, 0)).toBe(0)
})

test('keeps switches absent when disabled and exposes independent scene tags', () => {
  expect(new Set(Object.values(lumenSceneTags)).size).toBe(10)
  const attrs = lumenSceneAttributes({ sticky: true, snap: false, from: 0.8 })
  expect(attrs['data-sticky']).toBe('')
  expect(attrs['data-snap']).toBeUndefined()
  expect(attrs['data-from']).toBe(0.8)
})

test('distributes images into at most four columns without dropping the last tile', () => {
  const images = Array.from({ length: 5 }, (_, index) => ({ src: String(index) }))
  expect(lumenMosaicColumns([])).toEqual([])
  expect(lumenMosaicColumns(images)).toEqual([[images[0], images[4]], [images[1]], [images[2]], [images[3]]])
})

test('centered scaling does not feed back into viewport progress', () => {
  const initial = lumenSceneViewProgress({ top: 100, height: 400 }, 400, 800)
  expect(lumenSceneViewProgress({ top: 200, height: 200 }, 400, 800)).toBe(initial)
  expect(lumenSceneViewProgress({ top: 0, height: 600 }, 400, 800)).toBe(initial)
})
