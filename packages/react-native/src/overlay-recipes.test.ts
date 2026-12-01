import { describe, expect, test as it } from 'vitest'

import { resolveLumenMenuPosition } from './overlay-recipes.js'

describe('React Native overlay recipes', () => {
  it('keeps anchored menus within the horizontal viewport', () => {
    expect(
      resolveLumenMenuPosition({
        anchorHeight: 44,
        anchorWidth: 44,
        anchorX: 350,
        anchorY: 40,
        itemCount: 2,
        margin: 16,
        menuWidth: 240,
        windowHeight: 800,
        windowWidth: 390
      })
    ).toEqual({ left: 134, top: 88 })
  })

  it('places a menu above its trigger when the space below is insufficient', () => {
    expect(
      resolveLumenMenuPosition({
        anchorHeight: 44,
        anchorWidth: 44,
        anchorX: 24,
        anchorY: 700,
        itemCount: 3,
        margin: 16,
        menuWidth: 240,
        windowHeight: 800,
        windowWidth: 390
      })
    ).toEqual({ left: 16, top: 524 })
  })

  it('keeps anchored menus inside safe-area insets', () => {
    expect(
      resolveLumenMenuPosition({
        anchorHeight: 44,
        anchorWidth: 44,
        anchorX: 350,
        anchorY: 700,
        bottomInset: 34,
        itemCount: 3,
        leftInset: 8,
        margin: 16,
        menuWidth: 240,
        rightInset: 12,
        topInset: 20,
        windowHeight: 800,
        windowWidth: 390
      })
    ).toEqual({ left: 122, top: 524 })
  })

  it('pins oversized menus to the safe-area origin', () => {
    expect(
      resolveLumenMenuPosition({
        anchorHeight: 44,
        anchorWidth: 44,
        anchorX: 12,
        anchorY: 12,
        bottomInset: 34,
        itemCount: 20,
        leftInset: 8,
        margin: 16,
        menuWidth: 500,
        rightInset: 12,
        topInset: 20,
        windowHeight: 500,
        windowWidth: 390
      })
    ).toEqual({ left: 24, top: 36 })
  })
})
