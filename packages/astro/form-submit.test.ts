// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

import { enhanceLumenForms } from '../elements/src/define.js'
import { initFields, initForms } from './runtime/features/forms.js'

const nextTask = async (): Promise<void> => new Promise<void>(resolve => setTimeout(resolve, 0))

afterEach(async () => {
  document.body.replaceChildren()
  document.dispatchEvent(new Event('pointercancel', { bubbles: true }))
  await nextTask()
  vi.restoreAllMocks()
})

const setup = (order?: 'astro-first' | 'elements-first') => {
  document.body.innerHTML = `
    <form id="profile" data-ui-form>
      <div class="ui-field">
        <input id="name" name="name" required data-error-required="Enter a name." />
        <p class="ui-field__error" hidden></p>
      </div>
      <button id="save"><span>Save</span></button>
      <button id="other" type="button">Other action</button>
    </form>
    <button id="external" form="profile" type="submit">Save outside form</button>
  `

  if (order === 'elements-first') enhanceLumenForms(document)

  initFields(document)
  initForms(document)

  if (order === 'astro-first') enhanceLumenForms(document)

  const form = document.querySelector<HTMLFormElement>('#profile')
  const input = document.querySelector<HTMLInputElement>('#name')
  const error = document.querySelector<HTMLParagraphElement>('.ui-field__error')
  const save = document.querySelector<HTMLButtonElement>('#save')
  const other = document.querySelector<HTMLButtonElement>('#other')
  const external = document.querySelector<HTMLButtonElement>('#external')
  const label = save?.querySelector('span')

  if (!form || !input || !error || !save || !other || !external || !label) throw new Error('Missing form fixture')

  const validate = vi.fn<(event: Event) => void>()
  const valid = vi.fn<(event: Event) => void>()
  const invalid = vi.fn<(event: Event) => void>()
  const submit = vi.fn((event: Event): void => {
    event.preventDefault()
  })

  form.addEventListener('ui:validate', validate)
  form.addEventListener('ui:valid', valid)
  form.addEventListener('ui:invalid', invalid)
  form.addEventListener('submit', submit)

  return { error, external, form, input, invalid, label, other, save, submit, valid, validate }
}

const pointerDown = (target: Element): void => {
  target.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }))
}

const pointerUp = (target: Element): void => {
  target.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, button: 0 }))
}

test.each(['astro-first', 'elements-first'] as const)(
  'preserves submit presses and single validation with %s initialization',
  async order => {
    const { error, input, save, submit, validate } = setup(order)

    input.focus()
    pointerDown(save)
    save.focus()
    save.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }))
    await nextTask()

    expect(error.hidden).toBe(true)
    expect(validate).not.toHaveBeenCalled()
    pointerUp(save)
    save.click()
    await nextTask()

    expect(error.hidden).toBe(false)
    expect(submit).toHaveBeenCalledOnce()
    expect(validate).toHaveBeenCalledOnce()
  }
)

test('keeps field feedback unchanged throughout a submit press and validates once on submission', async () => {
  const { error, input, invalid, label, save, submit, validate } = setup()

  input.focus()
  pointerDown(label)
  save.focus()
  save.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }))

  await nextTask()

  expect(error.hidden).toBe(true)
  expect(validate).not.toHaveBeenCalled()
  expect(invalid).not.toHaveBeenCalled()

  pointerUp(save)
  expect(error.hidden).toBe(true)
  save.click()

  expect(submit).toHaveBeenCalledOnce()
  expect(validate).toHaveBeenCalledOnce()
  expect(invalid).toHaveBeenCalledOnce()
  expect(error.hidden).toBe(false)
  expect(error.textContent).toBe('Enter a name.')
  expect(document.activeElement).toBe(input)

  await nextTask()

  expect(validate).toHaveBeenCalledOnce()
  expect(invalid).toHaveBeenCalledOnce()
})

test('validates the latest value and preserves custom validation when an external submitter activates', async () => {
  const { error, external, form, input, invalid, submit, validate } = setup()

  input.focus()
  pointerDown(external)
  external.focus()
  input.value = 'Reserved'

  form.addEventListener('ui:validate', () => {
    input.setCustomValidity(input.value === 'Reserved' ? 'Choose another name.' : '')
  })

  pointerUp(external)
  external.click()

  expect(submit).toHaveBeenCalledOnce()
  expect(validate).toHaveBeenCalledOnce()
  expect(invalid).toHaveBeenCalledOnce()
  expect(error.textContent).toBe('Choose another name.')

  await nextTask()
  expect(validate).toHaveBeenCalledOnce()
})

test('submits corrected values without a stale blur event or pending state', async () => {
  const { error, form, input, save, submit, valid, validate } = setup()

  input.focus()
  pointerDown(save)
  save.focus()
  input.value = 'Ada'
  pointerUp(save)
  save.click()

  expect(submit).toHaveBeenCalledOnce()
  expect(valid).toHaveBeenCalledOnce()
  expect(validate).toHaveBeenCalledOnce()
  expect(error.hidden).toBe(true)

  await nextTask()

  expect(form.dataset.status).toBe('idle')
  expect(valid).toHaveBeenCalledOnce()
  expect(validate).toHaveBeenCalledOnce()
})

test('an accepted reset from a canceled click discards pending blur before the release timer', async () => {
  const { error, form, input, save, validate } = setup()
  save.addEventListener('click', event => {
    event.preventDefault()
    form.reset()
  })

  input.focus()
  pointerDown(save)
  save.focus()
  pointerUp(save)
  save.click()
  await nextTask()

  expect(validate).not.toHaveBeenCalled()
  expect(error.hidden).toBe(true)
})

test.each(['click', 'pointercancel', 'release-away'])('finishes blur validation after a canceled %s', async outcome => {
  const { error, input, invalid, save, submit, validate } = setup()

  input.focus()
  pointerDown(save)
  save.focus()

  if (outcome === 'click') {
    save.addEventListener(
      'click',
      event => {
        event.preventDefault()
      },
      { once: true }
    )
    pointerUp(save)
    save.click()
  } else if (outcome === 'pointercancel') {
    save.dispatchEvent(new Event('pointercancel', { bubbles: true }))
  } else {
    pointerUp(document.body)
  }

  expect(error.hidden).toBe(true)
  expect(submit).not.toHaveBeenCalled()
  await nextTask()

  expect(error.hidden).toBe(false)
  expect(validate).toHaveBeenCalledOnce()
  expect(invalid).toHaveBeenCalledOnce()
  expect(document.activeElement).toBe(save)
})

test('keeps ordinary keyboard blur and non-submit pointer blur immediate', () => {
  const { error, input, other, save, validate } = setup()

  input.focus()
  save.focus()
  expect(error.hidden).toBe(false)
  expect(validate).toHaveBeenCalledOnce()

  input.value = 'Ada'
  input.focus()
  pointerDown(other)
  other.focus()

  expect(error.hidden).toBe(true)
  expect(validate).toHaveBeenCalledTimes(2)
})

test('does not defer keyboard or programmatic submission', async () => {
  const { error, form, input, invalid, submit, validate } = setup()

  input.focus()
  form.requestSubmit()

  expect(submit).toHaveBeenCalledOnce()
  expect(validate).toHaveBeenCalledOnce()
  expect(invalid).toHaveBeenCalledOnce()
  expect(error.hidden).toBe(false)

  await nextTask()
  expect(validate).toHaveBeenCalledOnce()
})

test('an accepted reset discards deferred feedback instead of restoring it later', async () => {
  const { error, form, input, save, validate } = setup()

  input.focus()
  pointerDown(save)
  save.focus()
  form.reset()
  pointerUp(document.body)
  await nextTask()

  expect(error.hidden).toBe(true)
  expect(input.hasAttribute('aria-invalid')).toBe(false)
  expect(validate).not.toHaveBeenCalled()
})

test('a canceled reset still completes the pending blur validation', async () => {
  const { error, form, input, save, validate } = setup()

  form.addEventListener(
    'reset',
    event => {
      event.preventDefault()
    },
    { once: true }
  )
  input.focus()
  pointerDown(save)
  save.focus()
  form.reset()
  pointerUp(document.body)
  await nextTask()

  expect(error.hidden).toBe(false)
  expect(validate).toHaveBeenCalledOnce()
})

test.each(['removed', 'moved'])('does not validate a deferred control that was %s', async change => {
  const { error, input, save, validate } = setup()

  input.focus()
  pointerDown(save)
  save.focus()
  if (change === 'removed') {
    input.remove()
  } else {
    const nextForm = document.createElement('form')

    document.body.append(nextForm)
    nextForm.append(input)
  }

  pointerUp(document.body)
  await nextTask()

  expect(error.hidden).toBe(true)
  expect(validate).not.toHaveBeenCalled()
})

test('supports mouse-only hosts and releases deferred validation when the window loses focus', async () => {
  const { error, input, save, validate } = setup()

  input.focus()
  save.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }))
  save.focus()

  expect(error.hidden).toBe(true)
  window.dispatchEvent(new Event('blur'))
  await nextTask()

  expect(error.hidden).toBe(false)
  expect(validate).toHaveBeenCalledOnce()
})
