// @vitest-environment jsdom
import { expect, test, vi } from 'vitest'
import { flightPosition, sceneLayers } from './scene-flight.js'

test('holds painted layers through a swipe and wakes only visible scenes after the last movement', () => {
  vi.useFakeTimers()
  try {
    const hero = document.createElement('div')
    const portrait = document.createElement('div')
    const suspended = (node: HTMLElement) => node.hasAttribute('data-dot-suspended')
    hero.dataset.dots = 'live'
    const { hold, layer, release } = sceneLayers([hero, portrait])
    hold()
    layer(hero, 0.4)
    expect(suspended(hero)).toBe(true)
    expect(suspended(portrait)).toBe(false)
    portrait.dataset.dots = 'live'
    layer(hero, 0)
    layer(portrait, 0.6)
    vi.advanceTimersByTime(100)
    hold()
    vi.advanceTimersByTime(100)
    expect(suspended(portrait)).toBe(true)
    vi.advanceTimersByTime(25)
    expect(suspended(hero)).toBe(true)
    expect(suspended(portrait)).toBe(false)
    hold()
    layer(hero, 1)
    release()
    expect(suspended(hero)).toBe(false)
    expect(suspended(portrait)).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
  } finally {
    vi.useRealTimers()
  }
})

test('hands scenes back to their controls near each section and in the gallery', () => {
  for (const position of [0, 0.08, 0.9, 1, 1.1, 1.9, 2, 2.6, 3]) {
    expect(flightPosition(position)).toBeUndefined()
  }
})

test('maps the same scroll distance to the same particles on either leg and in reverse', () => {
  for (const offset of [0.06, 0.38, 0.67, 0.38, 0.06]) {
    const first = flightPosition(0.1 + offset)
    const second = flightPosition(1.12 + offset)
    expect(first?.leg).toBe(1)
    expect(second?.leg).toBe(2)
    expect(first?.t).toBeCloseTo(offset / 0.745)
    expect(second?.t).toBeCloseTo(offset / 0.745)
  }
})
