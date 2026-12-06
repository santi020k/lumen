// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest'

import { initLumenWorldMapZoom, normalizeLumenWorldMapZoom } from './world-map-zoom.js'

afterEach(() => {
  document.body.replaceChildren()
})

test('RTL zoom keeps the center and modified-wheel pointer in logical map coordinates', () => {
  document.body.innerHTML =
    '<figure><div data-ui-world-map-viewport style="direction:rtl"></div><button data-ui-world-map-zoom="in"></button></figure>'
  const root = document.querySelector('figure')
  const viewport = root?.querySelector<HTMLElement>('[data-ui-world-map-viewport]')
  const button = root?.querySelector('button')
  if (!root || !viewport || !button) throw new Error('Missing RTL zoom fixture')
  Object.defineProperties(viewport, {
    clientWidth: { value: 800 },
    clientHeight: { value: 320 },
    scrollWidth: { get: () => 800 * Number(viewport.style.getPropertyValue('--ui-world-map-zoom') || 1) }
  })
  const abort = new AbortController()
  initLumenWorldMapZoom(root, abort.signal)
  button.click()
  expect(viewport.scrollLeft).toBe(-200)
  const before = viewport.scrollWidth - viewport.clientWidth + viewport.scrollLeft
  viewport.dispatchEvent(new WheelEvent('wheel', { ctrlKey: true, deltaY: -100, clientX: 100, cancelable: true }))
  const after = viewport.scrollWidth - viewport.clientWidth + viewport.scrollLeft
  expect(after).toBeCloseTo((before + 100) * Math.exp(0.2) - 100)
  abort.abort()
})

test.each([
  [0, 1],
  [1.5, 1.5],
  [10, 8],
  [Number.NaN, 1],
  [Number.POSITIVE_INFINITY, 1]
])('clamps zoom %s to %s', (value, expected) => {
  expect(normalizeLumenWorldMapZoom(value)).toBe(expected)
})

// The Button stylesheet's disabled selector; native buttons match it through `:disabled` alone.
const disabledButtonStyle = '.ui-button:disabled, .ui-button[aria-disabled="true"], .ui-button--disabled'

test('zoom buttons preserve the center, clamp limits, reset and clean up listeners', () => {
  document.body.innerHTML = `<figure><div data-ui-world-map-viewport></div>
    <button class="ui-button" data-ui-world-map-zoom="out"></button><button class="ui-button" data-ui-world-map-zoom="in" disabled></button>
    <button class="ui-button" data-ui-world-map-zoom="reset"></button><output data-ui-world-map-zoom-status></output></figure>`
  const root = document.querySelector('figure')
  const viewport = document.querySelector<HTMLElement>('[data-ui-world-map-viewport]')
  const zoomIn = document.querySelector<HTMLButtonElement>('[data-ui-world-map-zoom="in"]')
  const zoomOut = document.querySelector<HTMLButtonElement>('[data-ui-world-map-zoom="out"]')
  const reset = document.querySelector<HTMLButtonElement>('[data-ui-world-map-zoom="reset"]')
  const status = document.querySelector('output')

  if (!root || !viewport || !zoomIn || !zoomOut || !reset || !status) throw new Error('Expected zoom fixture')

  Object.defineProperties(viewport, { clientWidth: { value: 800 }, clientHeight: { value: 320 } })
  const abort = new AbortController()

  initLumenWorldMapZoom(root, abort.signal)
  // Server markup rendered disabled: enabling it at runtime also drops the disabled look.
  expect(zoomIn.disabled).toBe(false)
  expect(zoomIn.matches(disabledButtonStyle)).toBe(false)
  expect(zoomOut.disabled).toBe(true)
  expect(zoomOut.matches(disabledButtonStyle)).toBe(true)
  expect(reset.disabled).toBe(true)
  zoomIn.click()
  expect(status.value).toBe('150%')
  expect(viewport.scrollLeft).toBe(200)
  expect(viewport.scrollTop).toBe(80)
  for (let index = 0; index < 20; index++) zoomIn.click()
  expect(status.value).toBe('800%')
  expect(zoomIn.disabled).toBe(true)
  expect(zoomIn.matches(disabledButtonStyle)).toBe(true)
  // The runtime leaves no class behind that would outlive the attribute.
  expect(zoomIn.classList.contains('ui-button--disabled')).toBe(false)
  zoomOut.click()
  expect(zoomOut.matches(disabledButtonStyle)).toBe(false)
  expect(status.value).toBe('750%')
  reset.click()
  expect(status.value).toBe('100%')
  expect(viewport.scrollLeft).toBe(0)
  abort.abort()
  zoomIn.click()
  expect(status.value).toBe('100%')
})
