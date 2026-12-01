// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, test } from 'vitest'

import { defineLumenStatusDot } from './status-dot.js'

const mount = (attributes: Readonly<Record<string, string>> = {}): HTMLElement => {
  const element = document.createElement('lumen-status-dot')

  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)

  document.body.append(element)

  return element
}

beforeAll(() => {
  defineLumenStatusDot()
})

afterEach(() => {
  document.body.replaceChildren()
})

describe('lumen-status-dot', () => {
  test('hides an unlabelled dot from assistive technology', () => {
    const element = mount()

    expect(element.className).toBe('ui-status-dot')
    expect(element.getAttribute('aria-hidden')).toBe('true')
    expect(element.hasAttribute('role')).toBe(false)
  })

  test('maps tone and pulse attributes to classes', () => {
    const element = mount({ pulse: '', tone: 'warning' })

    expect(element.classList.contains('ui-status-dot--warning')).toBe(true)
    expect(element.classList.contains('ui-status-dot--pulse')).toBe(true)
  })

  test('names a labelled dot and updates when the label is removed', () => {
    const element = mount({ label: 'Degraded', tone: 'warning' })

    expect(element.getAttribute('role')).toBe('img')
    expect(element.getAttribute('aria-label')).toBe('Degraded')
    expect(element.hasAttribute('aria-hidden')).toBe(false)

    element.removeAttribute('label')

    expect(element.hasAttribute('role')).toBe(false)
    expect(element.hasAttribute('aria-label')).toBe(false)
    expect(element.getAttribute('aria-hidden')).toBe('true')
  })

  test('drops classes for a removed tone', () => {
    const element = mount({ tone: 'danger' })

    element.setAttribute('tone', 'success')

    expect(element.classList.contains('ui-status-dot--danger')).toBe(false)
    expect(element.classList.contains('ui-status-dot--success')).toBe(true)
  })
})
