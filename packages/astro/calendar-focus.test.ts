// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest'

import { initCalendars } from './runtime/features/calendar.js'

afterEach(() => {
  document.body.replaceChildren()
})

const press = (target: Element): MouseEvent => {
  const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 })

  target.dispatchEvent(event)

  return event
}

test('Safari-style presses keep focus on calendar navigation and days in the Astro runtime', () => {
  document.body.innerHTML = `<div data-ui-calendar data-ui-calendar-month="2026-09" data-ui-calendar-value="2026-09-10" locale="en">
    <input data-ui-calendar-input type="hidden" value="2026-09-10">
    <div class="ui-calendar__header">
      <button type="button" data-ui-calendar-prev>Previous</button>
      <strong data-ui-calendar-label></strong>
      <button type="button" data-ui-calendar-next>Next</button>
    </div>
    <table class="ui-calendar__grid" data-ui-calendar-grid role="grid"></table>
  </div>`

  initCalendars(document)

  const next = document.querySelector('[data-ui-calendar-next]')
  const day = document.querySelector<HTMLElement>('[data-date="2026-09-15"]')
  const label = document.querySelector('[data-ui-calendar-label]')

  if (!next || !day || !label) throw new Error('Missing Astro calendar fixture')

  // jsdom, like Safari, never focuses an element on mousedown.
  expect(press(next).defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(next)

  press(day)

  expect(document.activeElement).toBe(day)
  expect(press(label).defaultPrevented).toBe(false)
  expect(document.activeElement).toBe(day)
})
