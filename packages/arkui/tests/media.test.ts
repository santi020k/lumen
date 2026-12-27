import { describe, expect, test as it } from 'vitest'
import {
  applyLumenMediaViewportAction,
  LumenImageComparisonMode,
  LumenMediaState,
  LumenMediaViewportAction,
  lumenCarouselPosition,
  lumenCarouselState,
  lumenCarouselTarget,
  lumenComparisonFraction,
  lumenMediaMaxZoom,
  lumenMediaOrder,
  lumenMediaRatio,
  lumenMediaThumbnailDisabled,
  lumenMediaViewportEqual,
  normalizeLumenMediaViewport,
  panLumenMediaViewport
} from '../src/main/ets/components/Media'

describe('ArkUI controlled media', () => {
  it('normalizes finite zoom and bounded pan, resetting pan at fit', () => {
    expect(normalizeLumenMediaViewport({ x: 8, y: -4, zoom: 6 }, 4)).toEqual({ x: 1, y: -1, zoom: 4 })
    expect(normalizeLumenMediaViewport({ x: 1, y: 1, zoom: Number.NaN })).toEqual({ x: 0, y: 0, zoom: 1 })
    expect(normalizeLumenMediaViewport({ x: Number.POSITIVE_INFINITY, y: Number.NaN, zoom: 2 })).toEqual({
      x: 0,
      y: 0,
      zoom: 2
    })
    expect(lumenMediaMaxZoom(Number.NaN)).toBe(4)
    expect(lumenMediaMaxZoom(100)).toBe(16)
    expect(lumenMediaMaxZoom(0)).toBe(1)
  })
  it('shares bounds between visible actions and gestures', () => {
    const current = { x: 0, y: 0, zoom: 2 }
    expect(panLumenMediaViewport(current, 100, -50, 200, 100)).toEqual({ x: 1, y: -1, zoom: 2 })
    expect(panLumenMediaViewport(current, 100, 100, 0, 100)).toEqual(current)
    expect(panLumenMediaViewport({ x: 0, y: 0, zoom: 1 }, 100, 100, 100, 100)).toEqual({ x: 0, y: 0, zoom: 1 })
    expect(applyLumenMediaViewportAction(current, LumenMediaViewportAction.ZoomIn)).toEqual({ x: 0, y: 0, zoom: 2.25 })
    expect(applyLumenMediaViewportAction({ x: 1, y: 1, zoom: 2 }, LumenMediaViewportAction.Fit)).toEqual({
      x: 0,
      y: 0,
      zoom: 1
    })
    expect(applyLumenMediaViewportAction(current, LumenMediaViewportAction.Left).x).toBe(-0.25)
    expect(applyLumenMediaViewportAction(current, LumenMediaViewportAction.Right).x).toBe(0.25)
    expect(applyLumenMediaViewportAction(current, LumenMediaViewportAction.Up).y).toBe(-0.25)
    expect(applyLumenMediaViewportAction(current, LumenMediaViewportAction.Down).y).toBe(0.25)
    expect(
      lumenMediaViewportEqual(current, applyLumenMediaViewportAction(current, LumenMediaViewportAction.ZoomIn, 2))
    ).toBe(true)
  })
  it('bounds image comparison, validates order, and blocks unavailable thumbnails', () => {
    expect(lumenComparisonFraction(Number.NaN)).toBe(0.5)
    expect(lumenComparisonFraction(-1)).toBe(0)
    expect(lumenComparisonFraction(2)).toBe(1)
    expect(lumenMediaRatio(Number.POSITIVE_INFINITY)).toBe(16 / 9)
    expect(lumenMediaRatio(100)).toBe(10)
    expect(lumenMediaRatio(0.01)).toBe(0.1)
    for (const order of [-1, 0, 1.5, Number.NaN]) expect(lumenMediaOrder(order)).toBe(0)
    expect(lumenMediaOrder(3)).toBe(3)
    expect(lumenMediaThumbnailDisabled(false, LumenMediaState.Ready)).toBe(false)
    expect(lumenMediaThumbnailDisabled(true, LumenMediaState.Ready)).toBe(true)
    expect(lumenMediaThumbnailDisabled(false, LumenMediaState.Loading)).toBe(true)
    expect(lumenMediaThumbnailDisabled(false, LumenMediaState.Error)).toBe(true)
    expect(LumenImageComparisonMode.SideBySide).not.toBe(LumenImageComparisonMode.Reveal)
  })
  it('accepts only unique slide identities and bounded different page requests', () => {
    const slides = [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
      { id: 'c', label: 'C' }
    ]
    expect(lumenCarouselPosition({ id: 'b', label: 'B {count}' }, 1, 3, 'diapositiva {index} de {count}')).toBe(
      'B {count}, diapositiva 2 de 3'
    )
    for (const height of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, 4097]) {
      const invalid = lumenCarouselState(slides, 0, height)
      expect(invalid.valid).toBe(false)
      expect(lumenCarouselTarget(invalid, 1)).toBe(-1)
    }
    expect(lumenCarouselState(slides, 0, 4096).valid).toBe(true)
    const state = lumenCarouselState(slides, 0)
    expect(state).toEqual({ valid: true, count: 3, index: 0, previous: -1, next: 1 })
    expect(lumenCarouselState(slides, 2).next).toBe(-1)
    expect(lumenCarouselTarget(state, 2)).toBe(2)
    for (const target of [-1, 0, 3, 0.5, Number.NaN]) expect(lumenCarouselTarget(state, target)).toBe(-1)
    for (const invalid of [
      [],
      [{ id: ' ', label: 'A' }],
      [
        { id: 'a', label: 'A' },
        { id: 'a', label: 'B' }
      ]
    ])
      expect(lumenCarouselState(invalid, 0).valid).toBe(false)
    expect(lumenCarouselState(slides, 3).valid).toBe(false)
  })
})
