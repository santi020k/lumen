import { expect, test, vi } from 'vitest'

import {
  resolveLumenCommandAnnouncement,
  resolveLumenCommandListMaxHeight,
  resolveLumenCommandScrollOffset
} from './command-hooks.js'

vi.mock('react-native', () => ({ AccessibilityInfo: {}, Platform: { OS: 'ios' } }))

const viewport = { height: 100, offset: 50 }

test('keeps a visible row where it is', () => {
  expect(resolveLumenCommandScrollOffset({ bottom: 120, top: 60 }, viewport, 6)).toBeNull()
})

test('reveals rows above and below the viewport with the inset', () => {
  expect(resolveLumenCommandScrollOffset({ bottom: 76, top: 40 }, viewport, 6)).toBe(34)
  expect(resolveLumenCommandScrollOffset({ bottom: 180, top: 144 }, viewport, 6)).toBe(86)
  expect(resolveLumenCommandScrollOffset({ bottom: 36, top: 2 }, viewport, 6)).toBe(0)
})

test('aligns a row taller than the viewport to its top', () => {
  expect(resolveLumenCommandScrollOffset({ bottom: 400, top: 200 }, viewport, 6)).toBe(194)
})

test('ignores unusable measurements', () => {
  expect(resolveLumenCommandScrollOffset({ bottom: Number.NaN, top: 0 }, viewport)).toBeNull()
  expect(resolveLumenCommandScrollOffset({ bottom: 10, top: 20 }, viewport)).toBeNull()
  expect(resolveLumenCommandScrollOffset({ bottom: 300, top: 200 }, { height: 0, offset: 0 })).toBeNull()
  expect(resolveLumenCommandScrollOffset({ bottom: 300, top: 200 }, viewport, Number.POSITIVE_INFINITY)).toBeNull()
})

test('sizes the result list from the window height', () => {
  expect(resolveLumenCommandListMaxHeight(800)).toBe(240)
  expect(resolveLumenCommandListMaxHeight(1366)).toBe(410)
  expect(resolveLumenCommandListMaxHeight(375)).toBe(144)
  expect(resolveLumenCommandListMaxHeight(4000)).toBe(480)
  expect(resolveLumenCommandListMaxHeight(Number.NaN)).toBe(240)
  expect(resolveLumenCommandListMaxHeight(0)).toBe(240)
})

test('combines a new count with the highlight and announces highlight moves alone', () => {
  const base = { active: 'Open file', count: '4 results' }

  expect(resolveLumenCommandAnnouncement(null, base)).toBeUndefined()
  expect(resolveLumenCommandAnnouncement(base, null)).toBeUndefined()
  expect(resolveLumenCommandAnnouncement(base, base)).toBeUndefined()
  expect(resolveLumenCommandAnnouncement(base, { ...base, active: 'Save file' })).toBe('Save file')
  expect(resolveLumenCommandAnnouncement(base, { active: 'Save file', count: '1 result' })).toBe('1 result, Save file')
  expect(resolveLumenCommandAnnouncement(base, { active: '', count: '' })).toBe('')
  expect(resolveLumenCommandAnnouncement(base, { ...base, active: '' })).toBeUndefined()
})
