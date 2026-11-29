import { expect, test } from 'vitest'

import {
  formatLumenMarqueeDuration,
  lumenMarqueeClassNames,
  lumenMarqueeSpeedSeconds,
  normalizeLumenMarqueeDirection,
  normalizeLumenMarqueeGap,
  normalizeLumenMarqueeSpeed,
  resolveLumenMarqueeDuration
} from './marquee.js'

test.each([
  ['left', 'left'],
  ['right', 'right'],
  ['up', 'up'],
  ['down', 'down'],
  ['LEFT', 'left'],
  ['diagonal', 'left'],
  [undefined, 'left'],
  [null, 'left'],
  [3, 'left']
])('normalizes direction %s to %s', (input, expected) => {
  expect(normalizeLumenMarqueeDirection(input)).toBe(expected)
})

test('falls back to the medium gap and normal speed for unknown input', () => {
  expect(normalizeLumenMarqueeGap('xl')).toBe('xl')
  expect(normalizeLumenMarqueeGap('2xl')).toBe('md')
  expect(normalizeLumenMarqueeGap({})).toBe('md')
  expect(normalizeLumenMarqueeSpeed('slow')).toBe('slow')
  expect(normalizeLumenMarqueeSpeed('warp')).toBe('normal')
})

test.each([
  ['fast', undefined, lumenMarqueeSpeedSeconds.fast],
  ['slow', undefined, lumenMarqueeSpeedSeconds.slow],
  ['unknown', undefined, lumenMarqueeSpeedSeconds.normal],
  ['fast', 45, 45],
  ['fast', '12.5', 12.5],
  ['fast', 0.5, 2],
  ['fast', 1e9, 600],
  ['slow', 0, lumenMarqueeSpeedSeconds.slow],
  ['slow', -10, lumenMarqueeSpeedSeconds.slow],
  ['slow', Number.NaN, lumenMarqueeSpeedSeconds.slow],
  ['slow', Number.POSITIVE_INFINITY, lumenMarqueeSpeedSeconds.slow],
  ['slow', '', lumenMarqueeSpeedSeconds.slow],
  ['slow', '30s', lumenMarqueeSpeedSeconds.slow],
  ['slow', null, lumenMarqueeSpeedSeconds.slow]
])('resolves speed %s with duration %s to %s seconds per loop', (speed, duration, expected) => {
  expect(resolveLumenMarqueeDuration(speed, duration)).toBe(expected)
})

test('formats the duration as a CSS time value', () => {
  expect(formatLumenMarqueeDuration('normal')).toBe('36s')
  expect(formatLumenMarqueeDuration('normal', 24)).toBe('24s')
})

test('rejects an adversarially long duration string without hanging', () => {
  const started = performance.now()

  expect(resolveLumenMarqueeDuration('fast', '9'.repeat(100_000))).toBe(lumenMarqueeSpeedSeconds.fast)
  expect(resolveLumenMarqueeDuration('fast', `${'1'.repeat(100_000)}x`)).toBe(lumenMarqueeSpeedSeconds.fast)
  expect(performance.now() - started).toBeLessThan(1000)
})

test('composes modifier classes for direction axis, gap, fade, and hover pausing', () => {
  expect(lumenMarqueeClassNames()).toEqual([
    'ui-marquee',
    'ui-marquee--left',
    'ui-marquee--horizontal',
    'ui-marquee--gap-md',
    'ui-marquee--pause-on-hover'
  ])
  expect(lumenMarqueeClassNames({ direction: 'down', fade: true, gap: 'lg', pauseOnHover: false })).toEqual([
    'ui-marquee',
    'ui-marquee--down',
    'ui-marquee--vertical',
    'ui-marquee--gap-lg',
    'ui-marquee--fade'
  ])
})
