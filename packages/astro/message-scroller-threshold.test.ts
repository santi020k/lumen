// @vitest-environment jsdom
import { expect, test } from 'vitest'

import { readScrollThreshold } from './runtime/controllers/message-scroller.js'

const withThreshold = (value: string | null): HTMLElement => {
  const root = document.createElement('div')

  if (value !== null) root.setAttribute('scroll-threshold', value)

  return root
}

test.each([null, '', '  ', 'abc', 'NaN', 'Infinity', '-5'])('falls back to 32 for scroll-threshold %j', value => {
  expect(readScrollThreshold(withThreshold(value))).toBe(32)
})

test.each([
  ['0', 0],
  ['48', 48],
  ['12.5', 12.5]
])('keeps a valid scroll-threshold %s', (value, expected) => {
  expect(readScrollThreshold(withThreshold(value))).toBe(expected)
})
