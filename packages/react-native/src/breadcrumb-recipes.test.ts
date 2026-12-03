import { describe, expect, it } from 'vitest'

import { resolveLumenBreadcrumbLayout } from './breadcrumb-recipes.js'

const layout = (available: number, itemWidths: readonly number[]) =>
  resolveLumenBreadcrumbLayout({ available, itemWidths, overflowWidth: 44, separatorWidth: 32 })

describe('resolveLumenBreadcrumbLayout', () => {
  it('keeps every crumb when the trail fits, including an exact fit with fractional widths', () => {
    expect(layout(400, [60, 70, 120])).toEqual({ hidden: null, truncateCurrent: false })
    // 60.2 + 70.1 + 120.1 + 64 = 314.4
    expect(layout(314, [60.2, 70.1, 120.1])).toEqual({ hidden: null, truncateCurrent: false })
    expect(layout(0, [])).toEqual({ hidden: null, truncateCurrent: false })
  })

  it('collapses crumbs next to the root first so the crumbs nearest the current location stay visible', () => {
    const widths = [60, 70, 70, 70, 120]

    // Full: 390 + 128 = 518. Hiding index 1: 60 + 44 + 70 + 70 + 120 + 128 = 492.
    expect(layout(500, widths)).toEqual({ hidden: [1, 2], truncateCurrent: false })
    // Hiding 1–2: 60 + 44 + 70 + 120 + 96 = 390.
    expect(layout(400, widths)).toEqual({ hidden: [1, 3], truncateCurrent: false })
    // Hiding 1–3: 60 + 44 + 120 + 64 = 288.
    expect(layout(300, widths)).toEqual({ hidden: [1, 4], truncateCurrent: false })
  })

  it('tail-truncates the current crumb only when the root, overflow item and current crumb do not fit', () => {
    expect(layout(240, [60, 70, 70, 120])).toEqual({ hidden: [1, 3], truncateCurrent: true })
    // Two crumbs keep the root when it leaves readable room for the current location.
    expect(layout(150, [60, 120])).toEqual({ hidden: null, truncateCurrent: true })
    expect(layout(20, [400])).toEqual({ hidden: null, truncateCurrent: true })
  })

  it('collapses the root when keeping it would erase the current location', () => {
    expect(layout(320, [400, 100])).toEqual({ hidden: [0, 1], truncateCurrent: false })
    expect(layout(320, [400, 70, 100])).toEqual({ hidden: [0, 2], truncateCurrent: false })
    expect(layout(100, [60, 120])).toEqual({ hidden: [0, 1], truncateCurrent: true })
    expect(layout(20, [400, 120])).toEqual({ hidden: [0, 1], truncateCurrent: true })
  })

  it('treats invalid measurements as empty instead of producing NaN layouts', () => {
    expect(layout(Number.NaN, [Number.POSITIVE_INFINITY, -4, 10])).toEqual({ hidden: [0, 2], truncateCurrent: true })
    expect(layout(200, [Number.NaN, 10])).toEqual({ hidden: null, truncateCurrent: false })
  })
})
