// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test } from 'vitest'

import { useFormValidation } from './hooks.js'
import { SeatMap } from './seat-map.js'

let container: HTMLDivElement
let root: Root

const Fixture = () => {
  const { formProps } = useFormValidation()

  return (
    <form {...formProps}>
      <div data-ui-field>
        <input data-error-required="Enter an email." id="email" required />
        <p data-ui-field-error hidden id="email-error" />
      </div>
      <div data-invalid="true" data-ui-field>
        <input aria-invalid="true" defaultValue="taken" id="name" />
        <p data-ui-field-error id="name-error">
          Name already taken
        </p>
      </div>
    </form>
  )
}

const SeatFixture = () => {
  const { formProps } = useFormValidation()

  return (
    <form {...formProps}>
      <div data-ui-field>
        <SeatMap label="Choose your seats" name="seats" plan="oo" required />
        <p data-ui-field-error hidden id="seats-error" />
      </div>
    </form>
  )
}

const get = (selector: string): HTMLElement => {
  const element = container.querySelector<HTMLElement>(selector)

  if (!element) throw new Error(`Expected ${selector}`)

  return element
}

const getForm = (): HTMLFormElement => {
  const form = container.querySelector('form')

  if (!form) throw new Error('Expected the form')

  return form
}

const reset = async (): Promise<void> => {
  await act(async () => {
    getForm().reset()

    await new Promise(resolve => setTimeout(resolve, 0))
  })
}

beforeEach(() => {
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)

  container = document.createElement('div')

  document.body.append(container)

  root = createRoot(container)

  act(() => {
    root.render(<Fixture />)
  })
})

afterEach(() => {
  act(() => {
    root.unmount()
  })

  container.remove()

  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT')
})

test('keeps a server error when its valid field loses focus', () => {
  act(() => {
    get('#name').focus()

    get('#name').blur()
  })

  expect(get('#name').getAttribute('aria-invalid')).toBe('true')
  expect(get('#name-error').hidden).toBe(false)
  expect(get('#name-error').textContent).toBe('Name already taken')
})

test('clears generated errors only when a reset is accepted', async () => {
  act(() => {
    getForm().requestSubmit()
  })

  expect(get('#email-error').textContent).toBe('Enter an email.')

  getForm().addEventListener(
    'reset',
    event => {
      event.preventDefault()
    },
    { once: true }
  )

  await reset()

  expect(get('#email').getAttribute('aria-invalid')).toBe('true')
  expect(get('#email-error').hidden).toBe(false)

  await reset()

  expect(get('#email').hasAttribute('aria-invalid')).toBe(false)
  expect(get('#email-error').hidden).toBe(true)
  expect(get('#name-error').textContent).toBe('Name already taken')
})

test('clears a required SeatMap error when another seat is chosen', async () => {
  act(() => {
    root.render(<SeatFixture />)
  })

  act(() => {
    getForm().requestSubmit()
  })

  expect(get('#seats-error').textContent).toBe('Choose a seat')

  await act(async () => {
    get('input[value="A2"]').click()

    await new Promise(resolve => setTimeout(resolve, 0))
  })

  expect(get('#seats-error').hidden).toBe(true)
})
