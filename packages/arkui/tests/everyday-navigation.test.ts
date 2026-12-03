import { describe, expect, it } from 'vitest'
import {
  LumenAccordionType,
  lumenAccordionExpanded,
  lumenAccordionToggle,
  lumenAccordionValid
} from '../src/main/ets/components/Accordion'
import { lumenGaugeSegmentCount, lumenGaugeSegments } from '../src/main/ets/components/Gauge'
import {
  LumenPopoverPlacement,
  lumenPopoverAtLeft,
  lumenPopoverAtTop,
  lumenPopoverBounds
} from '../src/main/ets/components/Popover'

describe('accordion controlled state', () => {
  const items = [
    { id: 'a', title: 'First' },
    { id: 'b', title: 'Second' },
    { id: 'c', title: 'Disabled', disabled: true }
  ]
  it('single mode closes the previous section and lets the open section close', () => {
    expect(lumenAccordionToggle(items, ['a'], 'b', LumenAccordionType.Single)).toEqual(['b'])
    expect(lumenAccordionToggle(items, ['a'], 'a', LumenAccordionType.Single)).toEqual([])
    expect(lumenAccordionExpanded(items, ['unknown', 'b', 'a'], LumenAccordionType.Single)).toEqual(['b'])
  })
  it('multiple mode preserves unknown host values and never mutates input', () => {
    const value = ['unknown', 'a']
    expect(lumenAccordionToggle(items, value, 'b', LumenAccordionType.Multiple)).toEqual(['unknown', 'a', 'b'])
    expect(lumenAccordionToggle(items, value, 'a', LumenAccordionType.Multiple)).toEqual(['unknown'])
    expect(value).toEqual(['unknown', 'a'])
  })
  it('fails closed for disabled actions and ambiguous identity', () => {
    expect(lumenAccordionToggle(items, [], 'c', LumenAccordionType.Multiple)).toBeUndefined()
    expect(lumenAccordionToggle(items, [], 'a', LumenAccordionType.Multiple, true)).toBeUndefined()
    expect(lumenAccordionToggle(items, [], 'missing', LumenAccordionType.Multiple)).toBeUndefined()
    expect(lumenAccordionValid([...items, { id: 'a', title: 'Duplicate' }])).toBe(false)
    expect(lumenAccordionValid([{ id: 'a', title: ' ' }])).toBe(false)
  })
})
describe('native popup constraints', () => {
  it('maps logical start/end to physical placement in both directions', () => {
    expect(lumenPopoverAtLeft(LumenPopoverPlacement.BottomStart, false)).toBe(true)
    expect(lumenPopoverAtLeft(LumenPopoverPlacement.BottomStart, true)).toBe(false)
    expect(lumenPopoverAtLeft(LumenPopoverPlacement.TopEnd, true)).toBe(true)
    expect(lumenPopoverAtTop(LumenPopoverPlacement.TopStart)).toBe(true)
    expect(lumenPopoverAtTop(LumenPopoverPlacement.BottomEnd)).toBe(false)
  })
  it('caps width and scrolling height to room around the anchor', () => {
    expect(lumenPopoverBounds(360, 640, 100, 44)).toEqual({ width: 288, maxHeight: 474 })
    expect(lumenPopoverBounds(240, 320, 250, 44)).toEqual({ width: 208, maxHeight: 228 })
    expect(lumenPopoverBounds(20, 20, 0, 44)).toEqual({ width: 1, maxHeight: 1 })
    const fallback = lumenPopoverBounds(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN, 44)
    expect(Number.isFinite(fallback.width) && Number.isFinite(fallback.maxHeight)).toBe(true)
  })
})
describe('segmented gauge geometry', () => {
  it('renders exact partial segments instead of rounding to completed segments', () => {
    const segments = lumenGaugeSegments(10, 0.235)
    expect(segments).toHaveLength(10)
    expect(segments[0]?.fraction).toBe(1)
    expect(segments[1]?.fraction).toBe(1)
    expect(segments[2]?.fraction).toBeCloseTo(0.35)
    expect(segments[2]?.value).not.toBe(segments[2]?.track)
    expect(segments[3]?.value).toBe('')
    expect(segments.reduce((sum, segment) => sum + segment.fraction, 0) / 10).toBeCloseTo(0.235)
    expect(segments.every(segment => !/NaN|Infinity/u.test(segment.track + segment.value))).toBe(true)
  })
  it('keeps empty/full endpoints truthful and falls back for invalid segment counts', () => {
    expect(lumenGaugeSegments(2, 0).every(segment => segment.value === '')).toBe(true)
    expect(lumenGaugeSegments(24, 1).every(segment => segment.value === segment.track)).toBe(true)
    for (const invalid of [undefined, Number.NaN, 1, 25, 2.5, Number.POSITIVE_INFINITY]) {
      expect(lumenGaugeSegmentCount(invalid)).toBe(0)
      expect(lumenGaugeSegments(invalid, 0.5)).toEqual([])
    }
  })
})
