// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest'

import { initSelects } from './runtime/features/select.js'

afterEach(() => {
  document.body.replaceChildren()
})

const selectMarkup = (attributes = ''): string => `<div data-ui-select>
    <select data-ui-select-native id="city" name="city" ${attributes}>
      <option value="lima">Lima</option>
      <option value="quito">Quito</option>
    </select>
    <div data-ui-select-control hidden>
      <button data-ui-select-trigger type="button"><span data-ui-select-value></span></button>
      <div data-ui-select-list hidden></div>
    </div>
  </div>`

const query = (selector: string): HTMLElement => {
  const element = document.querySelector(selector)

  if (!(element instanceof HTMLElement)) throw new Error(`Missing ${selector}`)

  return element
}

const trigger = (): HTMLElement => query('[data-ui-select-trigger]')
const listbox = (): HTMLElement => query('[data-ui-select-list]')

const click = (element: Element): MouseEvent => {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true })

  element.dispatchEvent(event)

  return event
}

test('names the trigger from a wrapping label without the value or option text', () => {
  document.body.innerHTML = `<label>Destination ${selectMarkup()}</label>`

  initSelects(document)

  expect(trigger().getAttribute('aria-label')).toBe('Destination')

  expect(listbox().getAttribute('aria-label')).toBe('Destination')
})

test('names the trigger from an external label', () => {
  document.body.innerHTML = `<label for="city">Home city</label>${selectMarkup()}`

  initSelects(document)

  expect(trigger().getAttribute('aria-label')).toBe('Home city')
})

test('a label added after setup focuses the trigger and names it', () => {
  document.body.innerHTML = selectMarkup()

  initSelects(document)

  expect(trigger().hasAttribute('aria-label')).toBe(false)

  document.body.insertAdjacentHTML('afterbegin', '<label for="city">Late label</label>')

  const nativeClicks: boolean[] = []

  query('select').addEventListener('click', event => {
    nativeClicks.push(event.defaultPrevented)
  })

  click(query('label'))

  expect(document.activeElement).toBe(trigger())

  expect(nativeClicks).toEqual([true])

  expect(trigger().getAttribute('aria-label')).toBe('Late label')

  expect(trigger().getAttribute('aria-expanded')).toBe('false')
})

test('label-derived names refresh on focus while authored names are preserved', () => {
  document.body.innerHTML = `<label for="city">Home city</label>${selectMarkup()}`

  initSelects(document)

  query('label').textContent = 'Current city'

  trigger().focus()

  expect(trigger().getAttribute('aria-label')).toBe('Current city')

  document.body.innerHTML = `<label for="city">Home city</label>${selectMarkup('aria-label="Billing city"')}`

  initSelects(document)

  trigger().focus()

  expect(trigger().getAttribute('aria-label')).toBe('Billing city')
})

test('label activation does not focus the trigger of a disabled select', () => {
  document.body.innerHTML = `<button id="before" type="button">Before</button>${selectMarkup('disabled')}`

  initSelects(document)

  query('#before').focus()

  document.body.insertAdjacentHTML('afterbegin', '<label for="city">Late label</label>')

  click(query('label'))

  expect(document.activeElement).not.toBe(trigger())
})
