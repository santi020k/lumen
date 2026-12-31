// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import {
  enhanceLumenForm,
  type LumenFormSubmitDetail,
  lumenFormFailureMessage,
  lumenFormSubmitEventName,
  readLumenFormSubmitDetail
} from './form-controller.js'
import type { LumenFormErrorInput } from './forms.js'
import { bindLumenSeatMap } from './seat-map-controller.js'

const markup = `
<form data-ui-form data-status="idle" class="ui-form">
  <section data-ui-error-summary hidden tabindex="-1" aria-labelledby="summary-heading">
    <h2 id="summary-heading">There is a problem</h2>
    <ul></ul>
  </section>
  <div class="ui-field" data-ui-field>
    <label for="name">Name <span aria-hidden="true">*</span></label>
    <input id="name" name="name" required />
    <p data-ui-field-error hidden></p>
  </div>
  <div class="ui-field" data-ui-field>
    <label for="email">Email</label>
    <input data-error-required="Enter an email." id="email" name="email" required type="email" value="ada@example.com" />
    <p data-ui-field-error hidden></p>
  </div>
  <button class="ui-button" name="intent" value="save">Save</button>
  <button class="ui-button" formnovalidate name="intent" value="draft">Save draft</button>
</form>`

const query = <Type extends Element>(selector: string, type: abstract new () => Type): Type => {
  const element = document.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Expected ${selector}`)

  return element
}

const browserMessage = 'Please fill out this field.'

const nextTask = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 0))

let listeners = new AbortController()

const fixture = (html = markup) => {
  document.body.innerHTML = html

  const form = query('form', HTMLFormElement)
  const name = query('#name', HTMLInputElement)

  // jsdom has no messages of its own.
  Object.defineProperty(name, 'validationMessage', { get: () => (name.validity.valid ? '' : browserMessage) })

  enhanceLumenForm(form)

  return {
    email: query('#email', HTMLInputElement),
    form,
    links: () => [...document.querySelectorAll('[data-ui-error-summary] li')].map(item => item.textContent),
    messages: () => [...document.querySelectorAll('[data-ui-field-error]')].map(item => item.textContent),
    name,
    summary: query('[data-ui-error-summary]', HTMLElement)
  }
}

const submit = (form: HTMLFormElement, submitter: HTMLElement | null = null): SubmitEvent => {
  const event = new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter })

  form.dispatchEvent(event)

  return event
}

const edit = async (control: HTMLInputElement, value: string): Promise<void> => {
  control.value = value

  control.dispatchEvent(new Event('input', { bubbles: true }))

  await nextTask()
}

const onSubmitRequest = (handler: (detail: LumenFormSubmitDetail, event: Event) => void): void => {
  document.addEventListener(
    lumenFormSubmitEventName,
    event => {
      const detail = readLumenFormSubmitDetail(event)

      if (detail) handler(detail, event)
    },
    { signal: listeners.signal }
  )
}

beforeEach(() => {
  listeners = new AbortController()

  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: vi.fn() })
})

afterEach(() => {
  listeners.abort()

  document.body.replaceChildren()

  Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView')

  vi.restoreAllMocks()
})

describe('failed validation', () => {
  it('fills the ErrorSummary, names the field in browser messages and focuses the summary', () => {
    const { email, form, links, summary } = fixture()

    email.value = ''

    expect(submit(form).defaultPrevented).toBe(true)
    expect(form.dataset.status).toBe('error')
    expect(summary.hidden).toBe(false)
    expect(document.activeElement).toBe(summary)
    // The decorative mark isn't part of the label, and an authored message already names its field.
    expect(links()).toEqual([`Name: ${browserMessage}`, 'Enter an email.'])
    expect(summary.querySelector('a')?.getAttribute('href')).toBe('#name')
  })

  it('drops each entry when its control is fixed and hides the empty summary', async () => {
    const { email, form, links, messages, name, summary } = fixture()

    email.value = ''

    submit(form)

    await edit(name, 'Ada')

    expect(links()).toEqual(['Enter an email.'])
    expect(messages()).toEqual(['', 'Enter an email.'])

    await edit(email, 'ada@example.com')

    expect(summary.hidden).toBe(true)
    expect(email.hasAttribute('aria-invalid')).toBe(false)
  })

  it('stays quiet while someone types in a field that has not failed', async () => {
    const { email, messages } = fixture()

    await edit(email, 'not-an-email')

    expect(messages()).toEqual(['', ''])
    expect(email.hasAttribute('aria-invalid')).toBe(false)
  })

  it('focuses the first invalid control when there is no summary', () => {
    const { form, name, summary } = fixture()

    summary.remove()

    submit(form)

    expect(document.activeElement).toBe(name)
  })

  it('moves focus from a summary link to its control', () => {
    const { form, name, summary } = fixture()

    submit(form)

    const click = new MouseEvent('click', { bubbles: true, cancelable: true })

    summary.querySelector('a')?.dispatchEvent(click)

    expect(click.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(name)
  })

  it('skips validation for a formnovalidate button', () => {
    const { form } = fixture()
    const values: (FormDataEntryValue | null)[] = []

    onSubmitRequest((detail, event) => {
      values.push(detail.values.get('intent'))

      event.preventDefault()
    })

    submit(form, query('[formnovalidate]', HTMLButtonElement))

    expect(values).toEqual(['draft'])
    expect(form.dataset.status).toBe('idle')
  })
})

describe('submission', () => {
  it('stays pending until the promise settles and ignores repeated submits', async () => {
    const { form, name } = fixture()
    const requests: LumenFormSubmitDetail[] = []
    let finish: (value: LumenFormErrorInput) => void = () => undefined

    onSubmitRequest(detail => {
      requests.push(detail)

      detail.waitUntil(
        new Promise<LumenFormErrorInput>(resolve => {
          finish = resolve
        })
      )
    })

    name.value = 'Ada'

    expect(submit(form).defaultPrevented).toBe(true)
    expect(form.dataset.status).toBe('submitting')
    expect(form.getAttribute('aria-busy')).toBe('true')
    expect(submit(form).defaultPrevented).toBe(true)
    expect(requests).toHaveLength(1)
    expect(requests[0]?.values.get('name')).toBe('Ada')

    finish(undefined)

    await nextTask()

    expect(form.dataset.status).toBe('success')
    expect(form.hasAttribute('aria-busy')).toBe(false)

    await edit(name, 'Grace')

    expect(form.dataset.status).toBe('idle')
  })

  it('waits for every listener after a rejection and keeps the other field errors', async () => {
    const { form, links, messages, name } = fixture()
    let finish: (value: LumenFormErrorInput) => void = () => undefined
    const save = new Promise<LumenFormErrorInput>(resolve => {
      finish = resolve
    })
    const requested = vi.fn()

    onSubmitRequest(({ waitUntil }) => {
      requested()
      waitUntil(Promise.reject(new Error('offline')))
      waitUntil(Promise.reject(new Error('timeout')))
    })
    onSubmitRequest(({ waitUntil }) => {
      waitUntil(save)
    })

    name.value = 'Ada'
    submit(form)
    await nextTask()

    expect(form.getAttribute('aria-busy')).toBe('true')
    expect(submit(form).defaultPrevented).toBe(true)
    expect(requested).toHaveBeenCalledTimes(1)

    finish({ email: 'That email is taken.' })
    await nextTask()

    expect(form.hasAttribute('aria-busy')).toBe(false)
    expect(form.dataset.status).toBe('error')
    expect(links()).toEqual([lumenFormFailureMessage, 'That email is taken.'])
    expect(messages()).toEqual(['', 'That email is taken.'])
  })

  it.each([true, false])('ignores stale submission results after an edit (rejected field %s)', async rejected => {
    const { form, name, email, messages, links } = fixture()
    name.value = 'Ada'
    onSubmitRequest(({ waitUntil }) => {
      waitUntil(Promise.resolve(rejected ? { fields: [{ name: 'email', message: 'Taken' }] } : undefined))
    })
    submit(form)
    email.value = 'grace@example.com'
    await nextTask()
    expect(form.dataset.status).toBe('idle')
    expect(messages()).toEqual(['', ''])
    expect(links()).toEqual([])
  })

  it.each(['checkbox', 'radio'])('drops stale errors when another %s in the group changes', async type => {
    const { form, name, links } = fixture()
    name.value = 'Ada'
    const first = document.createElement('input')
    first.type = type
    first.name = 'choice'
    const second = document.createElement('input')
    second.type = type
    second.name = first.name
    form.append(first, second)
    onSubmitRequest(({ waitUntil }) => {
      waitUntil(Promise.resolve({ fields: [{ name: 'choice', message: 'Choose another option' }] }))
    })
    submit(form)
    second.checked = true
    await nextTask()
    expect(form.dataset.status).toBe('idle')
    expect(links()).toEqual([])
  })

  it('shows returned errors until the value they describe changes', async () => {
    const { email, form, links, messages, name, summary } = fixture()

    onSubmitRequest(({ waitUntil }) => {
      waitUntil(
        Promise.resolve({
          fields: [{ message: 'That email is taken.', name: 'email' }],
          form: ['Try another account.']
        })
      )
    })

    name.value = 'Ada'

    submit(form)

    await nextTask()

    expect(form.dataset.status).toBe('error')
    expect(links()).toEqual(['Try another account.', 'That email is taken.'])
    expect(messages()).toEqual(['', 'That email is taken.'])
    expect(document.activeElement).toBe(summary)

    email.focus()

    email.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))

    await nextTask()

    expect(messages()).toEqual(['', 'That email is taken.'])

    await edit(email, 'grace@example.com')

    expect(messages()).toEqual(['', ''])
    expect(links()).toEqual(['Try another account.'])
  })

  it.each([
    ['', lumenFormFailureMessage],
    ['The invite was not sent.', 'The invite was not sent.']
  ])('shows the failure message when a request rejects (%j)', async (failureMessage, expected) => {
    const { form, links, name } = fixture()

    form.dataset.failureMessage = failureMessage

    onSubmitRequest(({ waitUntil }) => {
      waitUntil(Promise.reject(new Error('offline')))
    })

    name.value = 'Ada'

    submit(form)

    await nextTask()

    expect(links()).toEqual([expected])
    expect(name.value).toBe('Ada')
  })

  it('unlocks when a later listener cancels the submit', async () => {
    const { form, name } = fixture()

    form.addEventListener('submit', event => {
      event.preventDefault()
    })

    name.value = 'Ada'

    submit(form)

    await nextTask()

    expect(form.dataset.status).toBe('idle')
  })
})

describe('errors the page rendered', () => {
  it('links the summary by name and clears a message once its value changes', async () => {
    const { email, messages, summary } = fixture(
      markup
        .replace('data-ui-error-summary hidden', 'data-ui-error-summary')
        .replace('<ul></ul>', '<ul><li data-ui-error-name="email">That email is taken.</li></ul>')
        .replace('id="email"', 'aria-invalid="true" id="email"')
        .replace(
          /(ada@example\.com" \/>\s*)<p data-ui-field-error hidden><\/p>/u,
          '$1<p data-ui-field-error>That email is taken.</p>'
        )
    )

    expect(summary.querySelector('a')?.getAttribute('href')).toBe('#email')
    expect(messages()).toEqual(['', 'That email is taken.'])

    await edit(email, 'grace@example.com')

    expect(messages()).toEqual(['', ''])
    expect(email.hasAttribute('aria-invalid')).toBe(false)
    expect(summary.hidden).toBe(true)
  })
})

describe('controls that share a name', () => {
  it('clears a required SeatMap error when another seat is chosen', async () => {
    const seats = ['A1', 'A2']
      .map(id => `<label><input class="ui-seat-map__input" name="seats" type="checkbox" value="${id}" /></label>`)
      .join('')

    const { form, links, messages, name } = fixture(
      markup.replace(
        '<button class="ui-button" name="intent" value="save">',
        `<div class="ui-field" data-ui-field>
          <fieldset class="ui-seat-map" data-required data-required-label="Choose a seat.">
            <div class="ui-seat-map__viewport"><div class="ui-seat-map__plan">
              <div class="ui-seat-map__row">${seats}</div>
            </div></div>
          </fieldset>
          <p data-ui-field-error hidden></p>
        </div>$&`
      )
    )

    const unbind = bindLumenSeatMap(query('.ui-seat-map', HTMLElement))

    name.value = 'Ada'

    submit(form)

    expect(messages()).toEqual(['', '', 'Choose a seat.'])

    query('[value="A2"]', HTMLInputElement).click()

    await nextTask()

    expect(messages()).toEqual(['', '', ''])
    expect(links()).toEqual([])

    unbind()
  })
})
