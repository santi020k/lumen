// @vitest-environment jsdom

import { setLumenFormValidator } from '@santi020k/lumen-core'
import { afterEach, beforeAll, describe, expect, test as it, vi } from 'vitest'

import { defineLumenElements, enhanceLumenForms } from '../index.js'

beforeAll(() => {
  defineLumenElements(['Field', 'FieldError', 'Input', 'Label', 'Textarea'])
})

afterEach(() => {
  document.body.replaceChildren()

  vi.restoreAllMocks()
})

const element = <Type extends Element>(selector: string, type: abstract new () => Type): Type => {
  const match = document.querySelector(selector)

  if (!(match instanceof type)) throw new Error(`Missing ${selector}`)

  return match
}

const nextTask = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 0))

const render = (html: string) => {
  document.body.innerHTML = html

  return { field: element('lumen-field', HTMLElement), input: element('input', HTMLInputElement) }
}

const describedText = (control: Element): (string | null | undefined)[] =>
  (control.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .filter(Boolean)
    .map(id => document.querySelector(`#${id}`)?.textContent)

describe('lumen-field with a label', () => {
  it('wires a lumen-input to its label, hint and error', () => {
    const { field, input } = render(`
      <lumen-field label="Email" hint="Work address" required>
        <lumen-input name="email" type="email"></lumen-input>
      </lumen-field>`)
    const label = element('label', HTMLLabelElement)

    expect(label.className).toBe('ui-label')
    expect(label.control).toBe(input)
    expect(label.textContent).toBe('Email*')
    expect(label.querySelector('.ui-field__required')?.getAttribute('aria-hidden')).toBe('true')
    expect(input.required).toBe(true)
    expect(describedText(input)).toEqual(['Work address', ''])
    expect([...field.children].map(child => child.localName)).toEqual(['label', 'lumen-input', 'p', 'p'])
  })

  it('wires a native control and keeps its own ID and descriptions', () => {
    const { input } = render(`
      <p id="note">Shown on your profile</p>
      <lumen-field label="Name"><input id="name" aria-describedby="note" required /></lumen-field>`)
    const label = element('label', HTMLLabelElement)

    expect(label.htmlFor).toBe('name')
    expect(label.textContent).toBe('Name*')
    expect(describedText(input)).toEqual(['Shown on your profile', ''])
  })

  it('follows attribute changes', () => {
    const { field, input } = render('<lumen-field label="Name" hint="First"><input /></lumen-field>')

    field.setAttribute('label', 'Full name')
    field.setAttribute('hint', 'As on your passport')

    expect(element('label', HTMLLabelElement).textContent).toBe('Full name')
    expect(describedText(input)).toEqual(['As on your passport', ''])

    field.removeAttribute('hint')

    expect(describedText(input)).toEqual([''])

    field.removeAttribute('label')

    expect([...field.children]).toEqual([input])
  })

  it('shows an error until the value changes', () => {
    const { field, input } = render('<lumen-field label="Email" error="That email is taken."><input /></lumen-field>')
    const error = element('[data-ui-field-error]', HTMLElement)

    expect(error.hidden).toBe(false)
    expect(error.textContent).toBe('That email is taken.')
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(field.dataset.invalid).toBe('true')

    input.dispatchEvent(new Event('input', { bubbles: true }))

    expect(field.hasAttribute('error')).toBe(false)
    expect(error.hidden).toBe(true)
    expect(input.hasAttribute('aria-invalid')).toBe(false)
  })

  it('clears a failed submit as soon as the value is valid', async () => {
    const { field, input } = render(`
      <form data-ui-form>
        <lumen-field label="Name" required><lumen-input name="name"></lumen-input></lumen-field>
      </form>`)
    const form = element('form', HTMLFormElement)

    enhanceLumenForms(document)

    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))

    const error = field.querySelector<HTMLElement>('[data-ui-field-error]')

    expect(error?.hidden).toBe(false)
    expect(input.getAttribute('aria-invalid')).toBe('true')

    input.value = 'Ada'
    input.dispatchEvent(new InputEvent('input', { bubbles: true }))
    await nextTask()

    expect(error?.hidden).toBe(true)
    expect(input.hasAttribute('aria-invalid')).toBe(false)
  })

  it('keeps a lumen-input in step with a rule about another field', async () => {
    render(`
      <form data-ui-form>
        <lumen-field label="Start"><lumen-input name="start" value="5"></lumen-input></lumen-field>
        <lumen-field label="End"><lumen-input name="end" value="3"></lumen-input></lumen-field>
      </form>`)

    const form = element('form', HTMLFormElement)
    const start = element('lumen-input[name="start"] input', HTMLInputElement)
    const host = element('lumen-input[name="end"]', HTMLElement)
    const end = element('lumen-input[name="end"] input', HTMLInputElement)
    const hostValidity = vi.fn()

    Object.defineProperty(host, 'setCustomValidity', { value: hostValidity })

    setLumenFormValidator(form, values =>
      Number(values.get('end')) < Number(values.get('start')) ? { end: 'Choose a later end.' } : null
    )

    enhanceLumenForms(document)

    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))

    expect(end.validationMessage).toBe('Choose a later end.')
    expect(hostValidity).toHaveBeenLastCalledWith('Choose a later end.')

    start.value = '1'
    start.dispatchEvent(new Event('input', { bubbles: true }))

    await nextTask()

    expect(end.validity.valid).toBe(true)
    expect(hostValidity).toHaveBeenLastCalledWith('')
  })

  it('connects a control that is added later', async () => {
    document.body.innerHTML = '<lumen-field label="Name"></lumen-field>'

    const input = document.createElement('input')

    element('lumen-field', HTMLElement).append(input)

    await nextTask()

    expect(element('label', HTMLLabelElement).control).toBe(input)
  })
})

describe('lumen-field without a label', () => {
  it('leaves authored children alone', () => {
    const { field, input } = render('<lumen-field><input id="name" /></lumen-field>')

    expect([...field.children]).toEqual([input])
    expect(input.hasAttribute('aria-describedby')).toBe(false)
  })
})
