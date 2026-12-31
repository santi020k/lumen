// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

import { createLumenChartInteractionController } from './chart-interaction.js'

const controllers: ReturnType<typeof createLumenChartInteractionController>[] = []
afterEach(() => {
  controllers.forEach(controller => {
    controller.destroy()
  })
  controllers.length = 0
  document.body.replaceChildren()
})

const fixture = (group = '') => {
  const root = document.createElement('div')
  root.dataset.uiChartSync = group
  root.innerHTML = `<button data-ui-chart-toggle="a" aria-pressed="true" disabled>A</button>
    <div data-ui-chart-interaction-plot tabindex="0"><svg><g data-ui-chart-series="a"></g><line data-ui-chart-crosshair></line></svg></div>
    <div data-ui-chart-inspection hidden><div data-ui-chart-point="0" data-ui-chart-position="44" hidden><strong>Start</strong><span data-ui-chart-series-value="a">A: 5</span></div><div data-ui-chart-point="10" data-ui-chart-position="596" hidden><strong>End</strong><span data-ui-chart-series-value="a">A: 9</span></div></div>
    <p data-ui-chart-announcement></p>`
  document.body.append(root)
  const controller = createLumenChartInteractionController(root)
  controllers.push(controller)
  const plot = root.querySelector<HTMLElement>('[data-ui-chart-interaction-plot]')
  if (!plot) throw new Error('Expected chart plot')
  return { root, plot, controller }
}

test('supports keyboard boundaries, polite announcements, Escape, and exact-identity synchronization', () => {
  const first = fixture('report')
  const second = fixture('report')
  const unrelated = fixture('other')
  const listener = vi.fn()
  first.root.addEventListener('ui:chart-cursor-change', listener)
  first.plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }))
  expect(first.root.querySelector('[data-ui-chart-announcement]')?.textContent).toBe('End. A: 9')
  expect(second.root.querySelector('[data-ui-chart-point="10"]')?.hasAttribute('hidden')).toBe(false)
  expect(unrelated.root.querySelector('[data-ui-chart-inspection]')?.hasAttribute('hidden')).toBe(true)
  expect(listener).toHaveBeenCalledOnce()
  second.root.dispatchEvent(new Event('pointerleave'))
  expect(first.root.querySelector('[data-ui-chart-point="10"]')?.hasAttribute('hidden')).toBe(false)
  first.plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
  expect(first.root.querySelector('[data-ui-chart-inspection]')?.hasAttribute('hidden')).toBe(true)
  expect(second.root.querySelector('[data-ui-chart-inspection]')?.hasAttribute('hidden')).toBe(true)
})

test('toggles visible series without removing their source data and releases listeners on destruction', () => {
  const { root, plot, controller } = fixture()
  const button = root.querySelector('button')
  const mark = root.querySelector<SVGElement>('[data-ui-chart-series]')
  const value = root.querySelector('[data-ui-chart-series-value]')
  if (!button || !mark || !value) throw new Error('Missing chart series controls')
  button.click()
  expect(button.getAttribute('aria-pressed')).toBe('false')
  expect(mark.style.display).toBe('none')
  expect(value.textContent).toBe('A: 5')
  controller.destroy()
  const listener = vi.fn()
  root.addEventListener('ui:chart-cursor-change', listener)
  plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
  expect(listener).not.toHaveBeenCalled()
  expect(mark.style.display).toBe('')
  expect(button.getAttribute('aria-pressed')).toBe('true')
  expect(value.hasAttribute('hidden')).toBe(false)
  const replacement = createLumenChartInteractionController(root)
  controllers.push(replacement)
  plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
  expect(root.querySelector('[data-ui-chart-announcement]')?.textContent).toBe('Start. A: 5')
  button.click()
  expect(button.getAttribute('aria-pressed')).toBe('false')
  expect(value.hasAttribute('hidden')).toBe(true)
})

test('synchronizes and announces controlled keyboard selection only when the owner accepts it', () => {
  const first = fixture('controlled')
  const second = fixture('controlled')
  first.controller.setControlledCursor(0)
  first.plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
  expect(second.root.querySelector('[data-ui-chart-point="0"]')?.hasAttribute('hidden')).toBe(false)
  expect(first.root.querySelector('[data-ui-chart-announcement]')?.textContent).toBe('')
  first.controller.setControlledCursor(10)
  expect(first.root.querySelector('[data-ui-chart-announcement]')?.textContent).toBe('End. A: 9')
  expect(second.root.querySelector('[data-ui-chart-point="10"]')?.hasAttribute('hidden')).toBe(false)
})

// jsdom has no SVG geometry, so give the fixture a 640-unit plot drawn 1280px wide in a 320px viewport.
const scrollable = (plot: HTMLElement) => {
  const svg = plot.querySelector('svg')
  if (!svg) throw new Error('Expected chart svg')
  const point = { x: 0, y: 0, matrixTransform: () => ({ x: point.x / 2, y: point.y }) }
  Object.defineProperties(svg, {
    createSVGPoint: { value: () => point },
    getBoundingClientRect: { value: () => ({ height: 320, left: 0, top: 0, width: 1280 }) },
    getScreenCTM: { value: () => ({ inverse: () => ({}) }) },
    viewBox: { value: { baseVal: { width: 640 } } }
  })
  Object.defineProperties(plot, {
    clientWidth: { value: 320 },
    scrollLeft: { value: 0, writable: true },
    scrollWidth: { value: 1280 }
  })
}

const press = (plot: HTMLElement, clientX: number) => {
  plot.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX, clientY: 40 }))
}

test('keeps a pressed point under the pointer and scrolls only keyboard and programmatic selections into view', () => {
  const { root, plot } = fixture()
  scrollable(plot)
  press(plot, 1192)
  expect(root.querySelector('[data-ui-chart-announcement]')?.textContent).toBe('End. A: 9')
  expect(plot.scrollLeft).toBe(0)
  plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
  plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
  expect(plot.scrollLeft).toBe(960)
})

test('does not scroll a controlled cursor that the pointer proposed', () => {
  const { root, plot, controller } = fixture()
  scrollable(plot)
  controller.setControlledCursor(null)
  press(plot, 1192)
  controller.setControlledCursor(10)
  expect(root.querySelector('[data-ui-chart-announcement]')?.textContent).toBe('End. A: 9')
  expect(plot.scrollLeft).toBe(0)
  controller.setControlledCursor(null)
  controller.setControlledCursor(10)
  expect(plot.scrollLeft).toBe(960)
})

test('enters from the last point when navigating backwards', () => {
  const { root, plot } = fixture()
  plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
  expect(root.querySelector('[data-ui-chart-announcement]')?.textContent).toBe('End. A: 9')
})

test('pins only completed taps and leaves synchronized charts alone during touch scrolling', () => {
  const { root, plot } = fixture('touch')
  const peer = fixture('touch')
  scrollable(plot)
  const listener = vi.fn()
  root.addEventListener('ui:chart-cursor-change', listener)
  const touch = (type: string, clientX = 88, pointerId = 1) => {
    const event = new MouseEvent(type, { bubbles: true, clientX, clientY: 40 })
    Object.assign(event, { pointerId, pointerType: 'touch', isPrimary: pointerId === 1 })
    plot.dispatchEvent(event)
  }

  touch('pointerdown')
  touch('pointercancel')
  touch('pointerup')
  touch('pointerdown')
  touch('pointermove', 140)
  touch('pointerup')
  touch('pointerdown')
  touch('pointerdown', 120, 2)
  touch('pointerup')
  touch('pointerdown')
  expect(listener).not.toHaveBeenCalled()
  expect(peer.root.querySelector('[data-ui-chart-inspection]')?.hasAttribute('hidden')).toBe(true)
  touch('pointerup', 90)
  expect(listener).toHaveBeenCalledOnce()
  expect(peer.root.querySelector('[data-ui-chart-point="0"]')?.hasAttribute('hidden')).toBe(false)
  expect(plot.scrollLeft).toBe(0)
})
