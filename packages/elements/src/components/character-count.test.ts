// @vitest-environment jsdom
// cspell:words Queda Quedan
import { afterEach, beforeAll, describe, expect, test as it } from 'vitest'

import { defineLumenCharacterCount, LumenCharacterCountElement } from './character-count.js'

const query = (selector: string): HTMLElement => {
  const element = document.querySelector(selector)

  if (!(element instanceof HTMLElement)) throw new Error(`Expected ${selector}`)

  return element
}

const queryOf = <Element extends HTMLElement>(selector: string, type: new () => Element): Element => {
  const element = document.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Expected ${selector}`)

  return element
}

const type = (control: HTMLInputElement | HTMLTextAreaElement, value: string): void => {
  control.value = value

  control.dispatchEvent(new Event('input', { bubbles: true }))
}

beforeAll(() => {
  defineLumenCharacterCount()
})

afterEach(() => {
  document.body.replaceChildren()
})

describe('lumen-character-count', () => {
  it('renders the value and announcer parts, links the control, and counts input', () => {
    document.body.innerHTML =
      '<textarea id="bio"></textarea><lumen-character-count for="bio" max="5"></lumen-character-count>'

    const element = queryOf('lumen-character-count', LumenCharacterCountElement)
    const control = queryOf('#bio', HTMLTextAreaElement)
    const value = query('[data-slot="character-count-value"]')

    expect(element).toBeInstanceOf(LumenCharacterCountElement)
    expect(element.classList.contains('ui-character-count')).toBe(true)
    expect(element.hasAttribute('data-ui-character-count')).toBe(true)
    expect(query('[data-slot="character-count-announcer"]').getAttribute('aria-live')).toBe('polite')
    expect(value.textContent).toBe('5 characters left')
    expect(control.getAttribute('aria-describedby')).toBe(value.id)

    type(control, 'hello!')

    expect(value.textContent).toBe('1 character over the limit')
    expect(element.dataset.state).toBe('over')
    expect(element.snapshot?.remaining).toBe(-1)
  })

  it('reads plural templates and thresholds from attributes', () => {
    document.body.innerHTML = `<input id="title"><lumen-character-count for="title" max="3" announce-at="1"
      remaining-label='{"one":"Queda {count}","other":"Quedan {count}"}'></lumen-character-count>`

    const control = queryOf('#title', HTMLInputElement)
    const announcer = query('[data-slot="character-count-announcer"]')

    type(control, 'a')

    expect(query('[data-slot="character-count-value"]').textContent).toBe('Quedan 2')
    expect(announcer.textContent).toBe('')

    type(control, 'ab')

    expect(announcer.textContent).toBe('Queda 1')
  })

  it('updates when the limit changes and unlinks when removed', () => {
    document.body.innerHTML =
      '<input id="name" value="abc"><lumen-character-count for="name" max="10"></lumen-character-count>'

    const element = queryOf('lumen-character-count', LumenCharacterCountElement)
    const control = queryOf('#name', HTMLInputElement)

    element.setAttribute('max', '4')

    expect(query('[data-slot="character-count-value"]').textContent).toBe('1 character left')

    control.value = 'abcd'

    element.refresh()

    expect(query('[data-slot="character-count-value"]').textContent).toBe('0 characters left')

    element.remove()

    expect(control.hasAttribute('aria-describedby')).toBe(false)
  })
})
