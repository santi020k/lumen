// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, test as it } from 'vitest'

import {
  defineLumenChoiceList,
  defineLumenFieldGroup,
  defineLumenFormActions,
  defineLumenFormSection
} from './form-layout.js'

beforeAll(() => {
  defineLumenChoiceList()
  defineLumenFieldGroup()
  defineLumenFormActions()
  defineLumenFormSection()
})

afterEach(() => {
  document.body.replaceChildren()
})

describe('form layout elements', () => {
  it.each([
    ['lumen-field-group', 'ui-field-group', 'field-group', 'group'],
    ['lumen-choice-list', 'ui-choice-list', 'choice-list', 'group'],
    ['lumen-form-section', 'ui-form-section', 'form-section', 'region']
  ])('%s applies its class, slot and role around authored parts', (tag, className, slot, role) => {
    document.body.innerHTML = `<${tag} aria-labelledby="name"><div data-slot="${slot}-legend" id="name">Card details</div></${tag}>`

    const element = document.querySelector(tag)

    expect(element?.classList.contains(className)).toBe(true)
    expect(element?.getAttribute('data-slot')).toBe(slot)
    expect(element?.getAttribute('role')).toBe(role)
    expect(element?.getAttribute('aria-labelledby')).toBe('name')
    expect(document.getElementById('name')?.textContent).toBe('Card details')
  })

  it('lumen-form-actions toggles its sticky class', () => {
    document.body.innerHTML =
      '<lumen-form-actions><p data-slot="form-actions-status" role="status"></p></lumen-form-actions>'

    const element = document.querySelector('lumen-form-actions')

    expect(element?.classList.contains('ui-form-actions')).toBe(true)
    expect(element?.classList.contains('ui-form-actions--sticky')).toBe(false)

    element?.setAttribute('sticky', '')
    expect(element?.classList.contains('ui-form-actions--sticky')).toBe(true)

    element?.removeAttribute('sticky')
    expect(element?.classList.contains('ui-form-actions--sticky')).toBe(false)
  })
})
