// @vitest-environment jsdom

import { afterEach, beforeAll, describe, expect, test as it } from 'vitest'

import { defineLumenButton } from './button.js'

const effects = ['orbit', 'shine', 'launch'] as const

const effectClasses = (button: Element): string[] =>
  [...button.classList].filter(className => className.startsWith('ui-button--effect-'))

beforeAll(() => {
  defineLumenButton()
})
afterEach(() => {
  document.body.replaceChildren()
})

describe('Button effects', () => {
  it('adds no effect class by default', () => {
    const button = document.createElement('lumen-button')

    document.body.append(button)

    expect(effectClasses(button)).toEqual([])
    expect(button.classList.contains('ui-button--default')).toBe(true)

    for (const effect of effects) expect(button.hasAttribute(effect)).toBe(false)
  })

  it.each(effects)('toggles %s with its attribute', effect => {
    const button = document.createElement('lumen-button')

    document.body.append(button)

    button.setAttribute(effect, '')
    expect(effectClasses(button)).toEqual([`ui-button--effect-${effect}`])
    button.setAttribute(effect, 'false')
    expect(effectClasses(button)).toEqual([])
    button.setAttribute(effect, 'true')
    expect(effectClasses(button)).toEqual([`ui-button--effect-${effect}`])
    button.removeAttribute(effect)
    expect(effectClasses(button)).toEqual([])
    expect(button.classList.contains('ui-button--default')).toBe(true)
  })

  it('reads effects present before connection', () => {
    const button = document.createElement('lumen-button')

    button.setAttribute('shine', '')
    document.body.append(button)

    expect(effectClasses(button)).toEqual(['ui-button--effect-shine'])
  })

  it('combines every effect with a variant, shape, tone and liquid', () => {
    const button = document.createElement('lumen-button')

    button.setAttribute('variant', 'outline')
    button.setAttribute('tone', 'success')
    button.setAttribute('shape', 'pill')
    button.setAttribute('liquid', '')

    for (const effect of effects) button.setAttribute(effect, '')

    document.body.append(button)

    expect(effectClasses(button)).toEqual([
      'ui-button--effect-orbit',
      'ui-button--effect-shine',
      'ui-button--effect-launch'
    ])
    expect(button.classList.contains('ui-button--outline')).toBe(true)
    expect(button.classList.contains('ui-button--tone-success')).toBe(true)
    expect(button.classList.contains('ui-button--pill')).toBe(true)
    expect(button.getAttribute('data-ui-liquid')).toBe('true')

    button.removeAttribute('shine')
    expect(effectClasses(button)).toEqual(['ui-button--effect-orbit', 'ui-button--effect-launch'])
    expect(button.classList.contains('ui-button--outline')).toBe(true)
  })

  it('keeps a matching variant independent of its effect', () => {
    const button = document.createElement('lumen-button')

    button.setAttribute('variant', 'launch')
    document.body.append(button)

    expect(button.classList.contains('ui-button--launch')).toBe(true)
    expect(effectClasses(button)).toEqual([])
    button.setAttribute('launch', '')
    expect(button.classList.contains('ui-button--launch')).toBe(true)
    expect(effectClasses(button)).toEqual(['ui-button--effect-launch'])
  })
})
