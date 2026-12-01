// @vitest-environment jsdom

import { afterEach, beforeAll, describe, expect, test as it } from 'vitest'

import { defineLumenButton } from './button.js'

beforeAll(() => {
  defineLumenButton()
})
afterEach(() => {
  document.body.replaceChildren()
})

describe('Button semantic tone', () => {
  it('updates and removes color independently of prominence', () => {
    const button = document.createElement('lumen-button')

    button.setAttribute('variant', 'ghost')
    button.setAttribute('tone', 'danger')
    document.body.append(button)

    expect(button.classList.contains('ui-button--ghost')).toBe(true)
    expect(button.classList.contains('ui-button--tone-danger')).toBe(true)
    button.setAttribute('tone', 'success')
    expect(button.classList.contains('ui-button--tone-danger')).toBe(false)
    expect(button.classList.contains('ui-button--tone-success')).toBe(true)
    button.removeAttribute('tone')
    expect(button.classList.contains('ui-button--tone-success')).toBe(false)
    expect(button.classList.contains('ui-button--ghost')).toBe(true)
  })

  it('retains disabled and pending semantics with tone', () => {
    const button = document.createElement('lumen-button')

    button.setAttribute('tone', 'danger')
    button.setAttribute('loading', 'true')
    document.body.append(button)

    expect(button.getAttribute('aria-busy')).toBe('true')
    expect(button.getAttribute('aria-disabled')).toBe('true')
    expect(button.classList.contains('ui-button--tone-danger')).toBe(true)
  })
})
