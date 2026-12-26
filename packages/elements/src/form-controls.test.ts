import { afterEach, beforeAll, expect, test } from 'vitest'

import { defineLumenElements } from './index.js'

beforeAll(() => {
  defineLumenElements()
})

afterEach(() => {
  document.body.replaceChildren()
})

const settle = () =>
  new Promise(resolve => {
    setTimeout(resolve, 0)
  })

const query = <Target extends Element>(selector: string, type: new () => Target): Target => {
  const element = document.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Expected ${selector} to match ${type.name}`)

  return element
}

test('transfer submits its selected items and restores them on reset', async () => {
  const item = (value: string) =>
    `<li class="ui-transfer__item"><input data-ui-transfer-item type="checkbox" value="${value}"></li>`

  document.body.innerHTML = `<form><lumen-transfer name="team">
    <ul data-side="source" data-ui-transfer-list>${item('ana')}</ul>
    <button data-ui-transfer-move="target" type="button"></button>
    <ul data-side="target" data-ui-transfer-list>${item('cho')}</ul>
  </lumen-transfer></form>`

  const form = query('form', HTMLFormElement)

  expect(new FormData(form).getAll('team')).toEqual(['cho'])

  query('[value="ana"]', HTMLInputElement).checked = true
  query('[data-ui-transfer-move]', HTMLButtonElement).click()
  expect(new FormData(form).getAll('team')).toEqual(['cho', 'ana'])

  form.reset()
  await settle()
  expect(new FormData(form).getAll('team')).toEqual(['cho'])
})

test('tree select marks the selected item and returns to the first value on reset', async () => {
  document.body.innerHTML = `<form><lumen-tree-select>
    <button data-ui-trigger type="button"><span data-ui-tree-select-value>Alpha</span></button>
    <div data-ui-panel hidden>
      <button aria-selected="true" data-value="a" type="button">Alpha</button>
      <button aria-selected="false" data-value="b" type="button">Beta</button>
    </div>
    <input data-ui-tree-select-input name="area" type="hidden" value="a">
  </lumen-tree-select></form>`

  const form = query('form', HTMLFormElement)
  const beta = query('[data-value="b"]', HTMLButtonElement)

  query('[data-ui-trigger]', HTMLButtonElement).click()
  beta.click()
  expect(new FormData(form).get('area')).toBe('b')
  expect(beta.dataset.active).toBe('true')

  form.reset()
  await settle()
  expect(new FormData(form).get('area')).toBe('a')
  expect(query('[data-ui-tree-select-value]', HTMLElement).textContent).toBe('Alpha')
  expect(beta.dataset.active).toBe('false')
})

test('input otp selects a filled digit and shows validation on its segments', async () => {
  document.body.innerHTML = '<lumen-input-otp aria-label="Code" length="4" value="1234"></lumen-input-otp>'
  await settle()

  const input = query('[data-ui-input-otp-native]', HTMLInputElement)
  const segments = document.querySelectorAll<HTMLButtonElement>('[data-ui-input-otp-segment]')

  segments[1]?.click()
  expect([input.selectionStart, input.selectionEnd]).toEqual([1, 2])

  input.setAttribute('aria-invalid', 'true')
  await settle()
  expect(query('lumen-input-otp', HTMLElement).dataset.invalid).toBe('true')
})

test('password field hides the password on an accepted submission', async () => {
  document.body.innerHTML = '<form><lumen-password-field name="password"></lumen-password-field></form>'
  await settle()

  const form = query('form', HTMLFormElement)
  const input = query('input', HTMLInputElement)

  expect(input.getAttribute('spellcheck')).toBe('false')

  query('[data-ui-password-toggle]', HTMLButtonElement).click()
  form.addEventListener(
    'submit',
    event => {
      event.preventDefault()
    },
    { once: true }
  )
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  expect(input.type).toBe('text')

  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  expect(input.type).toBe('password')
})

test('date range picker keeps the limits of the page', async () => {
  document.body.innerHTML = `<lumen-date-range-picker>
    <input id="start" min="2027-01-01" max="2027-12-31" type="date">
    <input id="end" type="date" value="2027-04-02">
  </lumen-date-range-picker>`
  await settle()

  const start = query('#start', HTMLInputElement)
  const end = query('#end', HTMLInputElement)

  expect(start.max).toBe('2027-04-02')

  end.value = ''
  end.dispatchEvent(new Event('change', { bubbles: true }))
  expect(start.max).toBe('2027-12-31')
  expect(start.min).toBe('2027-01-01')
})

test('mentions skips email addresses and disabled suggestions', () => {
  document.body.innerHTML = `<lumen-mentions>
    <textarea data-ui-mentions-input></textarea>
    <div data-ui-mentions-list hidden>
      <button data-ui-mentions-option data-value="josé" disabled type="button">José</button>
      <button data-ui-mentions-option data-value="josefa" type="button">Josefa</button>
    </div>
  </lumen-mentions>`

  const input = query('textarea', HTMLTextAreaElement)
  const list = query('[data-ui-mentions-list]', HTMLElement)
  const type = (value: string) => {
    input.value = value
    input.setSelectionRange(value.length, value.length)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }

  type('write to ana@jos')
  expect(list.hidden).toBe(true)

  type('Hi @jos')
  expect(list.hidden).toBe(false)
  input.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter' }))
  expect(input.value).toBe('Hi @josefa ')
})

test('rating draws its stars and works as a form control', async () => {
  document.body.innerHTML =
    '<form><lumen-rating aria-label="Rate" max="4" name="score" star-label="{star} de {max}" value="2"></lumen-rating></form>'

  const form = query('form', HTMLFormElement)
  const rating = query('lumen-rating', HTMLElement)
  const stars = () => [...rating.querySelectorAll<HTMLButtonElement>('.ui-rating__star')]
  const score = () => new FormData(form).get('score')

  expect(stars().map(star => star.getAttribute('aria-label'))).toEqual(['1 de 4', '2 de 4', '3 de 4', '4 de 4'])
  expect(stars().every(star => star.querySelector('svg'))).toBe(true)
  expect(score()).toBe('2')

  stars()[2]?.click()
  expect(score()).toBe('3')

  form.reset()
  await settle()
  expect(score()).toBe('2')

  rating.setAttribute('max', '6')
  rating.setAttribute('value', '5')
  expect(stars()).toHaveLength(6)
  expect(score()).toBe('5')

  rating.setAttribute('max', 'Infinity')
  expect(stars()).toHaveLength(5)
})

test('a read-only rating is an image that names its score', () => {
  document.body.innerHTML = '<lumen-rating readonly value="4.5"></lumen-rating>'

  const rating = query('lumen-rating', HTMLElement)

  expect(rating.getAttribute('role')).toBe('img')
  expect(rating.getAttribute('aria-label')).toBe('4.5 out of 5')

  rating.setAttribute('value', '3')
  expect(rating.getAttribute('aria-label')).toBe('3 out of 5')

  rating.removeAttribute('readonly')
  expect(rating.getAttribute('role')).toBe('radiogroup')
  expect(rating.hasAttribute('aria-label')).toBe(false)
})
