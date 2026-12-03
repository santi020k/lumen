// @vitest-environment jsdom
import { afterEach, describe, expect, test as it } from 'vitest'

import { setLumenButtonLoading } from './button-loading.js'

afterEach(() => {
  document.body.replaceChildren()
})

const renderButton = (markup: string): HTMLButtonElement => {
  document.body.innerHTML = markup

  const button = document.querySelector('button')

  if (!button) throw new Error('Expected a button')

  return button
}

const spinners = (button: HTMLElement): Element[] =>
  [...button.children].filter(child => child.classList.contains('ui-spinner'))

describe('setLumenButtonLoading', () => {
  it('applies the Button loading markup without the native disabled attribute', () => {
    const button = renderButton(
      '<button class="ui-button ui-button--default" type="button"><span class="ui-button__content">Save</span></button>'
    )

    setLumenButtonLoading(button, true)

    expect(button.getAttribute('aria-busy')).toBe('true')
    expect(button.getAttribute('aria-disabled')).toBe('true')
    expect(button.classList.contains('ui-button--loading')).toBe(true)
    expect(button.disabled).toBe(false)
    expect(button.tabIndex).toBe(0)
    expect(button.firstElementChild?.outerHTML).toBe('<span aria-hidden="true" class="ui-spinner"></span>')
    expect(button.textContent).toBe('Save')
  })

  it('keeps focus on a focused button while it loads and after it settles', () => {
    const button = renderButton(
      '<button class="ui-button" type="button"><span class="ui-button__content">Retry</span></button>'
    )

    button.focus()

    setLumenButtonLoading(button, true)

    expect(document.activeElement).toBe(button)

    setLumenButtonLoading(button, false)

    expect(document.activeElement).toBe(button)
  })

  it('clears every loading hook and restores the server-rendered idle markup', () => {
    const idle =
      '<button class="ui-button ui-button--outline" type="submit"><span class="ui-button__content">Send</span></button>'
    const button = renderButton(idle)

    setLumenButtonLoading(button, true)
    setLumenButtonLoading(button, false)

    expect(button.outerHTML).toBe(idle)
  })

  it('clears a loading state rendered on the server', () => {
    const button = renderButton(
      '<button aria-busy="true" aria-disabled="true" class="ui-button ui-button--loading" type="button"><span aria-hidden="true" class="ui-spinner"></span><span class="ui-button__content">Saving</span></button>'
    )

    setLumenButtonLoading(button, false)

    expect(button.hasAttribute('aria-busy')).toBe(false)
    expect(button.hasAttribute('aria-disabled')).toBe(false)
    expect(button.classList.contains('ui-button--loading')).toBe(false)
    expect(spinners(button)).toHaveLength(0)
    expect(button.textContent).toBe('Saving')
  })

  it('is idempotent and never adds a second spinner', () => {
    const button = renderButton('<button class="ui-button" type="button">Save</button>')

    setLumenButtonLoading(button, true)
    setLumenButtonLoading(button, true)

    expect(spinners(button)).toHaveLength(1)

    setLumenButtonLoading(button, false)
    setLumenButtonLoading(button, false)

    expect(spinners(button)).toHaveLength(0)
    expect(button.textContent).toBe('Save')
  })

  it('leaves an explicit native disabled attribute alone', () => {
    const button = renderButton('<button class="ui-button" disabled type="button">Save</button>')

    setLumenButtonLoading(button, true)
    setLumenButtonLoading(button, false)

    expect(button.disabled).toBe(true)
  })

  it('only removes a spinner that is a direct child of the button', () => {
    const button = renderButton(
      '<button class="ui-button" type="button"><span class="ui-button__content"><span class="ui-spinner" data-own></span>Sync</span></button>'
    )

    setLumenButtonLoading(button, true)
    setLumenButtonLoading(button, false)

    expect(button.querySelector('[data-own]')).not.toBeNull()
  })
})
