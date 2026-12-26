// @vitest-environment jsdom
// cspell:words Insira mais
import { afterEach, describe, expect, test as it } from 'vitest'

import { getLumenValidationMessageAttributes, readControlReport } from './form-messages.js'
import { resolveLumenValidationMessages } from './locale.js'

const render = (control: string, { field = '', form = '', lang = 'en' } = {}): HTMLInputElement => {
  document.body.innerHTML = `<div lang="${lang}"><form ${form}><div data-ui-field ${field}>${control}</div></form></div>`

  const input = document.querySelector('input')

  if (!input) throw new Error('Expected an input')

  return input
}

const attributesOf = (locale: string): string =>
  Object.entries(getLumenValidationMessageAttributes(resolveLumenValidationMessages(locale)))
    .map(([name, message]) => `${name}="${message}"`)
    .join(' ')

afterEach(() => {
  document.body.replaceChildren()
})

describe('the message for a failed constraint', () => {
  it('prefers the control, then its Field, then the form', () => {
    const form = 'data-error-required="Form text"'
    const field = 'data-error-required="Field text"'

    expect(readControlReport(render('<input required data-error-required="Own text">', { field, form }))).toEqual({
      generic: false,
      message: 'Own text'
    })
    expect(readControlReport(render('<input required>', { field, form }))).toEqual({
      generic: false,
      message: 'Field text'
    })
    // The form's text could be about any field, so a summary names this one.
    expect(readControlReport(render('<input required>', { form }))).toEqual({ generic: true, message: 'Form text' })
  })

  it('tells an email address from a web address', () => {
    const form = attributesOf('en')

    expect(readControlReport(render('<input type="email" value="ada">', { form })).message).toBe(
      'Enter an email address, such as name@example.com.'
    )
    expect(readControlReport(render('<input type="url" value="ada">', { form })).message).toBe(
      'Enter a web address, such as https://example.com.'
    )
  })

  it('writes limits for the page’s language', () => {
    const number = '<input type="number" min="1500" value="1">'

    expect(readControlReport(render(number, { form: attributesOf('en') })).message).toBe('Enter 1,500 or more.')
    expect(readControlReport(render(number, { form: attributesOf('pt'), lang: 'pt-BR' })).message).toBe(
      'Insira 1.500 ou mais.'
    )
  })

  it('writes a date limit as a date', () => {
    const date = '<input type="date" min="2026-03-01" value="2026-02-01">'

    expect(readControlReport(render(date, { form: attributesOf('en') })).message).toBe('Choose Mar 1, 2026 or later.')
    expect(readControlReport(render(date, { form: 'data-error-min="From {min}"' })).message).toBe('From Mar 1, 2026')
  })

  it('uses the default step and leaves a limit the control doesn’t have', () => {
    const number = '<input type="number" min="0" value="1.5" data-error-step="Steps of {step}, up to {max} {other}">'

    expect(readControlReport(render(number)).message).toBe('Steps of 1, up to {max} {other}')
  })
})

describe('getLumenValidationMessageAttributes', () => {
  it('leaves out messages that are empty or missing', () => {
    expect(getLumenValidationMessageAttributes({ min: ' ', required: 'Fill this in.' })).toEqual({
      'data-error-required': 'Fill this in.'
    })
    expect(getLumenValidationMessageAttributes(undefined)).toEqual({})
  })
})
