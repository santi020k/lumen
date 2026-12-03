// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import type { LumenRuntimeFeature } from './runtime/types.js'

const registry = vi.hoisted(() => {
  const features: LumenRuntimeFeature[] = []

  return { features }
})

vi.mock('./runtime/features.js', () => ({ runtimeFeatures: registry.features }))

let listeners = vi.spyOn(document, 'addEventListener')

beforeEach(async () => {
  vi.resetModules()
  registry.features.length = 0
  document.body.replaceChildren()
  delete document.documentElement.dataset.uiPrimitivesGlobalBound
  listeners = vi.spyOn(document, 'addEventListener')

  const { installRuntime } = await import('./runtime/loader.js')

  installRuntime()
})

afterEach(() => {
  for (const [type, listener, options] of listeners.mock.calls) document.removeEventListener(type, listener, options)
  vi.restoreAllMocks()
})

const required = <Target extends HTMLElement>(selector: string, type: new () => Target): Target => {
  const element = document.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Expected ${selector}`)

  return element
}

const click = (element: Element): MouseEvent => {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true })

  element.dispatchEvent(event)

  return event
}

// Astro Button's server-rendered loading markup.
const loadingForm = `
  <form>
    <input name="email" aria-label="Email" />
    <button aria-busy="true" aria-disabled="true" class="ui-button ui-button--default ui-button--loading" data-slot="button" type="submit">
      <span aria-hidden="true" class="ui-spinner"></span><span class="ui-button__content">Send invite</span>
    </button>
  </form>
`

describe('runtime button activation guard', () => {
  it('cancels a loading submit button, including the click implicit submission dispatches', () => {
    document.body.innerHTML = loadingForm

    const form = required('form', HTMLFormElement)
    const button = required('button', HTMLButtonElement)
    const submit = vi.fn((event: Event) => {
      event.preventDefault()
    })
    const action = vi.fn()

    form.addEventListener('submit', submit)
    button.addEventListener('click', action)

    // Enter in a text field submits implicitly by firing a click at the form's default button.
    expect(click(button).defaultPrevented).toBe(true)

    button.click()

    expect(click(required('.ui-button__content', HTMLSpanElement)).defaultPrevented).toBe(true)
    expect(action).not.toHaveBeenCalled()
    expect(submit).not.toHaveBeenCalled()

    button.removeAttribute('aria-disabled')

    button.click()

    expect(action).toHaveBeenCalledOnce()
    expect(submit).toHaveBeenCalledOnce()
  })

  it('keeps the button focusable while it blocks activation', () => {
    document.body.innerHTML = loadingForm

    const button = required('button', HTMLButtonElement)

    button.focus()

    expect(document.activeElement).toBe(button)
    expect(click(button).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(button)
  })

  it('cancels a slotted link styled as a button', () => {
    document.body.innerHTML = '<a aria-disabled="true" class="ui-button" href="#next">Next</a>'

    expect(click(required('a', HTMLAnchorElement)).defaultPrevented).toBe(true)
  })

  it('leaves enabled buttons, aria-disabled="false", and other aria-disabled controls alone', () => {
    document.body.innerHTML = `
      <button class="ui-button" data-enabled type="button">Save</button>
      <button aria-disabled="false" class="ui-button" data-false type="button">Save</button>
      <button aria-disabled="true" class="ui-reorderable-list__move" data-other type="button">Up</button>
    `

    for (const selector of ['[data-enabled]', '[data-false]', '[data-other]']) {
      const action = vi.fn()
      const button = required(selector, HTMLButtonElement)

      button.addEventListener('click', action)

      expect(click(button).defaultPrevented).toBe(false)
      expect(action).toHaveBeenCalledOnce()
    }
  })

  it('stops a blocked click before the runtime loads or replays a controller', () => {
    const load = vi.fn(() => Promise.resolve({ init: () => undefined }))

    registry.features.push({ name: 'control', selector: '[data-control]', load })
    document.body.innerHTML =
      '<div data-control><button aria-disabled="true" class="ui-button" type="button">Open</button></div>'

    expect(click(required('button', HTMLButtonElement)).defaultPrevented).toBe(true)
    expect(load).not.toHaveBeenCalled()
  })
})
