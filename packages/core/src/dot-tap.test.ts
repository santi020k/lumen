// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

import { bindLumenDotPreview } from './dot-preview.js'
import { watchDotTap } from './dot-tap.js'

const point = (target: Element, type: string, x = 10, pointerType = 'touch', pointerId = 1) => {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: 20 })
  Object.defineProperties(event, {
    pointerType: { value: pointerType },
    isPrimary: { value: pointerId === 1 },
    pointerId: { value: pointerId }
  })
  target.dispatchEvent(event)
  return event
}

afterEach(() => {
  vi.useRealTimers()
  document.body.replaceChildren()
})

test('only a completed single-finger tap activates a dot layer without cancelling native input', () => {
  const area = document.createElement('div')
  const hit = vi.fn()
  const stop = watchDotTap(area, hit)

  point(area, 'pointerdown')
  point(area, 'pointermove', 50)
  point(area, 'pointerup')
  point(area, 'pointerdown')
  point(area, 'pointercancel')
  point(area, 'pointerup')
  point(area, 'pointerdown')
  point(area, 'pointerdown', 10, 'touch', 2)
  point(area, 'pointerup')
  point(area, 'pointerdown', 10, 'mouse')
  point(area, 'pointerup', 10, 'mouse')
  expect(hit).not.toHaveBeenCalled()

  expect(point(area, 'pointerdown').defaultPrevented).toBe(false)
  expect(point(area, 'pointerup', 14).defaultPrevented).toBe(false)
  stop()
  point(area, 'pointerdown')
  point(area, 'pointerup')
  expect(hit).toHaveBeenCalledTimes(1)
})

test('touch previews survive pointerout, follow a new icon and expire after the most recent tap', () => {
  vi.useFakeTimers()
  const grid = document.createElement('div')
  const preview = document.createElement('div')
  const icon = (size: number) => {
    const button = document.createElement('button')
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', `0 0 ${size} ${size}`)
    button.append(svg)
    grid.append(button)
    return button
  }
  const tap = (button: HTMLElement) => {
    point(button, 'pointerdown')
    point(button, 'pointerup')
    point(button, 'pointerout')
    button.focus()
    button.click()
  }
  preview.hidden = true
  preview.append(document.createElementNS('http://www.w3.org/2000/svg', 'svg'))
  document.body.append(grid, preview)
  const stop = bindLumenDotPreview(grid, preview, 'button')
  const first = icon(12)
  const second = icon(24)
  const copied = vi.fn()
  grid.addEventListener('click', copied)

  tap(first)
  vi.advanceTimersByTime(1000)
  expect(preview.hidden).toBe(false)
  tap(second)
  vi.advanceTimersByTime(1000)
  expect(preview.hidden).toBe(false)
  expect(preview.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 24 24')
  expect(copied).toHaveBeenCalledTimes(2)
  vi.advanceTimersByTime(900)
  expect(preview.hidden).toBe(true)

  tap(first)
  window.dispatchEvent(new Event('scroll'))
  expect(preview.hidden).toBe(true)
  tap(first)
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  expect(preview.hidden).toBe(true)
  tap(second)
  point(document.body, 'pointerdown')
  expect(preview.hidden).toBe(true)
  stop()
  tap(first)
  expect(preview.hidden).toBe(true)
})
