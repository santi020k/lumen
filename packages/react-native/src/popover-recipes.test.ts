import { describe, expect, test as it } from 'vitest'
import { resolveLumenPopoverPosition } from './popover-recipes.js'

describe('popover placement', () => {
  const window = { windowWidth: 390, windowHeight: 844, contentHeight: 200 }
  it('starts below the anchor and flips above when the lower side does not fit', () => {
    expect(resolveLumenPopoverPosition({ ...window, anchor: { x: 20, y: 100, width: 100, height: 44 } })).toEqual({
      left: 20,
      top: 150,
      width: 288,
      maxHeight: 686
    })
    expect(resolveLumenPopoverPosition({ ...window, anchor: { x: 20, y: 700, width: 100, height: 44 } })).toEqual({
      left: 20,
      top: 494,
      width: 288,
      maxHeight: 686
    })
  })
  it('resolves logical start in RTL and clamps narrow windows', () => {
    expect(
      resolveLumenPopoverPosition({ ...window, rtl: true, anchor: { x: 100, y: 100, width: 250, height: 44 } }).left
    ).toBe(62)
    expect(
      resolveLumenPopoverPosition({ ...window, windowWidth: 220, anchor: { x: 200, y: 100, width: 20, height: 44 } })
        .width
    ).toBe(188)
    expect(
      resolveLumenPopoverPosition({ ...window, windowWidth: 220, anchor: { x: 200, y: 100, width: 20, height: 44 } })
        .left
    ).toBe(24)
  })
  it('caps oversized content on the larger side instead of running outside the window', () => {
    const position = resolveLumenPopoverPosition({
      ...window,
      contentHeight: 2000,
      placement: 'top-end',
      anchor: { x: 100, y: 200, width: 100, height: 44 }
    })
    expect(position).toEqual({ left: 8, top: 250, width: 288, maxHeight: 586 })
  })
})
