// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { bindQuestionForm } from '../templates/shared/dom/question-form/src/lumen/question-form-controller.js'

const markup = `<form data-question-form>
  <div data-question-progress hidden><span data-slot="progress-indicator"></span></div>
  <p data-question-status data-template="Question {current} of {total}" hidden></p>
  <fieldset data-question><legend>Name</legend><input name="name" required></fieldset>
  <fieldset data-question><legend>Goal</legend><textarea name="goal"></textarea></fieldset>
  <fieldset data-question><legend>Email</legend><input name="email" required type="email"></fieldset>
  <button data-question-back hidden type="button">Back</button>
  <button data-question-next hidden type="button">Next</button>
  <button data-question-submit type="submit">Send</button>
</form>`

const get = <Type extends Element>(selector: string, type: new () => Type): Type => {
  const element = document.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Missing ${selector}`)

  return element
}

const visible = () =>
  [...document.querySelectorAll<HTMLElement>('[data-question]')].flatMap((question, index) =>
    question.hidden ? [] : [index]
  )

const submitForm = () => {
  const event = new SubmitEvent('submit', { bubbles: true, cancelable: true })

  get('form', HTMLFormElement).dispatchEvent(event)

  return event
}

let dispose: () => void

beforeEach(() => {
  document.body.innerHTML = markup
  dispose = bindQuestionForm(get('form', HTMLFormElement))
})

afterEach(() => {
  dispose()
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

describe('bindQuestionForm', () => {
  it('starts on the first question without moving focus', () => {
    expect(visible()).toEqual([0])
    expect(document.activeElement).toBe(document.body)
    expect(get('[data-question-status]', HTMLElement).textContent).toBe('Question 1 of 3')
    expect(get('[data-question-back]', HTMLElement).hidden).toBe(true)
    expect(get('[data-question-submit]', HTMLElement).hidden).toBe(true)
  })

  it('stays on an invalid question and moves on once it is answered', () => {
    const report = vi.spyOn(HTMLInputElement.prototype, 'reportValidity')

    get('[data-question-next]', HTMLElement).click()
    expect(visible()).toEqual([0])
    expect(report).toHaveBeenCalledOnce()

    get('[name="name"]', HTMLInputElement).value = 'Ada'
    get('[data-question-next]', HTMLElement).click()
    expect(visible()).toEqual([1])
    expect(document.activeElement).toBe(get('[name="goal"]', HTMLElement))
    expect(get('[data-question-progress]', HTMLElement).getAttribute('aria-valuenow')).toBe('67')
  })

  it('moves on with Enter, but not from a text area or while composing text', () => {
    const press = (selector: string, init: KeyboardEventInit = {}) =>
      get(selector, HTMLElement).dispatchEvent(
        new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter', ...init })
      )

    get('[name="name"]', HTMLInputElement).value = 'Ada'
    press('[name="name"]', { isComposing: true })
    expect(visible()).toEqual([0])

    press('[name="name"]')
    expect(visible()).toEqual([1])

    press('[name="goal"]')
    expect(visible()).toEqual([1])
  })

  it('treats an early submit as Next until the last question', () => {
    const outer = vi.fn()

    get('form', HTMLFormElement).addEventListener('submit', outer)
    get('[name="name"]', HTMLInputElement).value = 'Ada'

    expect(submitForm().defaultPrevented).toBe(true)
    expect(visible()).toEqual([1])
    expect(outer).not.toHaveBeenCalled()
  })

  it('returns to the first invalid question, then submits every answer', () => {
    const name = get('[name="name"]', HTMLInputElement)

    name.value = 'Ada'
    get('[data-question-next]', HTMLElement).click()
    get('[data-question-next]', HTMLElement).click()
    expect(visible()).toEqual([2])

    get('[name="email"]', HTMLInputElement).value = 'ada@example.com'
    name.value = ''
    expect(submitForm().defaultPrevented).toBe(true)
    expect(visible()).toEqual([0])

    name.value = 'Ada'
    get('[data-question-next]', HTMLElement).click()
    get('[data-question-next]', HTMLElement).click()
    expect(submitForm().defaultPrevented).toBe(false)
    expect(Object.fromEntries(new FormData(get('form', HTMLFormElement)))).toEqual({
      email: 'ada@example.com',
      goal: '',
      name: 'Ada'
    })
  })

  it('restores the complete form when it is disposed', () => {
    dispose()

    expect(visible()).toEqual([0, 1, 2])
    expect(get('form', HTMLFormElement).noValidate).toBe(false)
    expect(get('[data-question-next]', HTMLElement).hidden).toBe(true)
    expect(get('[data-question-submit]', HTMLElement).hidden).toBe(false)
  })

  it('rejects incomplete markup', () => {
    document.body.innerHTML = '<form></form>'

    expect(() => bindQuestionForm(get('form', HTMLFormElement))).toThrow('Incomplete question form.')
  })
})
