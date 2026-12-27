// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, expect, test } from 'vitest'
import { cleanupNumberFields, initNumberFields } from './runtime/features/number-field.js'
import { runtimeFeatures } from './runtime/features.js'

afterEach(() => {
  cleanupNumberFields()
  document.body.replaceChildren()
})

const stepperMarkup = (inputAttributes = '', labels = { decrement: 'Remove seat', increment: 'Add seat' }) =>
  `<span class="ui-number-field__stepper" data-slot="number-field" data-ui-number-field>
  <button type="button" aria-label="${labels.decrement}" data-ui-number-field-step="decrement" hidden><span aria-hidden="true">−</span></button>
  <input class="ui-input ui-number-field" type="number" name="seats" ${inputAttributes} />
  <button type="button" aria-label="${labels.increment}" data-ui-number-field-step="increment" hidden><span aria-hidden="true">+</span></button>
</span>`

const query = <Target extends Element>(
  selector: string,
  type: new () => Target,
  root: ParentNode = document
): Target => {
  const element = root.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Expected ${selector} to match ${type.name}`)

  return element
}

const step = (direction: 'decrement' | 'increment', root: ParentNode = document) =>
  query(`[data-ui-number-field-step="${direction}"]`, HTMLButtonElement, root)

const flush = () => Promise.resolve()

test('NumberField renders the stepper only for number fields with a numeric step and both labels', async () => {
  const source = await readFile(
    join(dirname(fileURLToPath(import.meta.url)), 'components', 'NumberField.astro'),
    'utf8'
  )

  expect(source).toContain('stepper?: { decrement: string; increment: string }')
  expect(source).toContain("type === 'number'")
  expect(source).toContain("String(rest.step).toLowerCase() !== 'any'")
  expect(source).toContain('stepper?.decrement.trim()')
  expect(source).toContain('stepper.increment.trim()')
})

test('registers a lazy controller that skips fields owned by other adapters', () => {
  const feature = runtimeFeatures.find(candidate => candidate.name === 'number-field')

  expect(feature?.refreshSelector).toBe('[data-ui-number-field]')

  document.body.innerHTML = `<div data-ui-owner="react">${stepperMarkup()}</div><lumen-number-field>${stepperMarkup()}</lumen-number-field>`

  expect(document.querySelector(feature?.selector ?? '')).toBeNull()

  initNumberFields(document)

  for (const button of document.querySelectorAll('button')) expect(button.hidden).toBe(true)
})

test('reveals the buttons on enhancement and steps without submitting', () => {
  document.body.innerHTML = `<form>${stepperMarkup('id="seats" value="2"')}</form>`

  const form = query('form', HTMLFormElement)
  const input = query('input', HTMLInputElement)
  let submitted = false

  form.addEventListener('submit', event => {
    submitted = true
    event.preventDefault()
  })

  initNumberFields(document)

  expect(step('decrement').hidden).toBe(false)
  expect(step('increment').hidden).toBe(false)
  expect(step('increment').getAttribute('aria-controls')).toBe('seats')

  step('increment').click()

  expect(input.value).toBe('3')
  expect(submitted).toBe(false)

  step('decrement').click()

  expect(input.value).toBe('2')
})

test('respects native min, max and step and fires input and change only on a change', () => {
  document.body.innerHTML = stepperMarkup('min="0" max="10" step="5" value="5"')

  const input = query('input', HTMLInputElement)
  const events: string[] = []

  for (const type of ['input', 'change']) input.addEventListener(type, event => events.push(event.type))

  initNumberFields(document)
  step('increment').click()

  expect(input.value).toBe('10')
  expect(events).toEqual(['input', 'change'])

  step('increment').click()

  expect(input.value).toBe('10')
  expect(events).toHaveLength(2)

  step('decrement').click()
  step('decrement').click()
  step('decrement').click()

  expect(input.value).toBe('0')
})

test('keeps the buttons hidden without both nonempty labels', () => {
  document.body.innerHTML = stepperMarkup('value="1"', { decrement: ' ', increment: 'Add seat' })

  initNumberFields(document)

  expect(step('decrement').hidden).toBe(true)
  expect(step('increment').hidden).toBe(true)
})

test('hides the buttons for step="any" in any case and for a non-number type', async () => {
  document.body.innerHTML = stepperMarkup('step="ANY" value="1"')

  const input = query('input', HTMLInputElement)

  initNumberFields(document)

  expect(step('increment').hidden).toBe(true)

  input.step = '1'
  await flush()

  expect(step('increment').hidden).toBe(false)

  step('increment').click()

  expect(input.value).toBe('2')

  input.type = 'text'
  await flush()

  expect(step('decrement').hidden).toBe(true)
  expect(step('increment').hidden).toBe(true)
})

test('follows disabled and read-only changes on the input', async () => {
  document.body.innerHTML = stepperMarkup('value="1" readonly')

  const input = query('input', HTMLInputElement)

  initNumberFields(document)

  expect(step('increment').disabled).toBe(true)

  input.readOnly = false
  await flush()

  expect(step('increment').disabled).toBe(false)

  input.disabled = true
  await flush()

  expect(step('decrement').disabled).toBe(true)
  expect(step('increment').disabled).toBe(true)

  step('increment').click()

  expect(input.value).toBe('1')
})

test('enhances fields added later once', () => {
  document.body.innerHTML = '<section></section>'

  const section = query('section', HTMLElement)

  section.insertAdjacentHTML('beforeend', stepperMarkup('value="7"'))
  initNumberFields(section)
  initNumberFields(section)

  const input = query('input', HTMLInputElement, section)
  const events: string[] = []

  input.addEventListener('change', event => events.push(event.type))
  step('decrement', section).click()

  expect(input.value).toBe('6')
  expect(events).toEqual(['change'])
})

test('cleanup hides the buttons and a removed field rebinds once on remount', () => {
  document.body.innerHTML = `<section>${stepperMarkup('value="1"')}</section>`

  const section = query('section', HTMLElement)
  const root = query('[data-ui-number-field]', HTMLElement)
  const input = query('input', HTMLInputElement)

  initNumberFields(document)
  cleanupNumberFields()

  expect(step('increment').hidden).toBe(true)

  step('increment').click()

  expect(input.value).toBe('1')

  initNumberFields(document)
  root.remove()
  initNumberFields(document)

  expect(step('increment', root).hidden).toBe(true)

  section.append(root)
  initNumberFields(document)
  initNumberFields(document)
  step('increment').click()

  expect(input.value).toBe('2')
})
