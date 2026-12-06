// @vitest-environment jsdom
import { act, createElement, type ReactNode, type SyntheticEvent } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { Button } from './components.js'

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => {
    await Promise.resolve()
    root.unmount()
  })
  container.remove()
  vi.unstubAllGlobals()
})

const render = async (node: ReactNode): Promise<void> => {
  await act(async () => {
    await Promise.resolve()
    root.render(node)
  })
}

const required = <Target extends HTMLElement>(selector: string, type: new () => Target): Target => {
  const element = container.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Expected ${selector}`)

  return element
}

const click = (element: HTMLElement): MouseEvent => {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true })

  element.dispatchEvent(event)

  return event
}

const submitForm = (onClick: () => void, onSubmit: () => void, loading: boolean) =>
  createElement(
    'form',
    {
      onSubmit: (event: SyntheticEvent<HTMLFormElement>) => {
        event.preventDefault()

        onSubmit()
      }
    },
    createElement('input', { 'aria-label': 'Email', name: 'email' }),
    createElement(Button, { loading, onClick, type: 'submit' }, 'Send invite')
  )

describe('Button loading', () => {
  it('stays focusable with aria-disabled and aria-busy instead of the native disabled attribute', async () => {
    await render(createElement(Button, { loading: true }, 'Try again'))

    const button = required('button', HTMLButtonElement)

    expect(button.disabled).toBe(false)
    expect(button.hasAttribute('disabled')).toBe(false)
    expect(button.getAttribute('aria-disabled')).toBe('true')
    expect(button.getAttribute('aria-busy')).toBe('true')
    expect(button.classList.contains('ui-button--loading')).toBe(true)
    expect(button.querySelector(':scope > .ui-spinner')?.getAttribute('aria-hidden')).toBe('true')
    expect(button.tabIndex).toBe(0)

    button.focus()

    expect(document.activeElement).toBe(button)
  })

  it('keeps keyboard focus while it loads and after it settles, then activates again', async () => {
    const onClick = vi.fn()

    await render(createElement(Button, { onClick }, 'Try again'))

    const button = required('button', HTMLButtonElement)

    button.focus()

    await render(createElement(Button, { loading: true, onClick }, 'Try again'))

    expect(document.activeElement).toBe(button)
    expect(click(button).defaultPrevented).toBe(true)
    expect(onClick).not.toHaveBeenCalled()

    await render(createElement(Button, { onClick }, 'Try again'))

    expect(document.activeElement).toBe(button)
    expect(button.hasAttribute('aria-disabled')).toBe(false)
    expect(button.hasAttribute('aria-busy')).toBe(false)
    expect(click(button).defaultPrevented).toBe(false)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('does not call onClick, onClickCapture, or an ancestor click handler', async () => {
    const onClick = vi.fn()
    const onClickCapture = vi.fn()
    const ancestorClick = vi.fn()
    const nativeClick = vi.fn()

    await render(
      createElement(
        'div',
        { onClick: ancestorClick },
        createElement(Button, { loading: true, onClick, onClickCapture }, 'Save')
      )
    )

    const button = required('button', HTMLButtonElement)

    button.addEventListener('click', nativeClick)

    expect(click(button).defaultPrevented).toBe(true)
    expect(onClick).not.toHaveBeenCalled()
    expect(onClickCapture).not.toHaveBeenCalled()
    expect(ancestorClick).not.toHaveBeenCalled()
    expect(nativeClick).not.toHaveBeenCalled()
  })

  it('cancels a submit, including the click implicit submission dispatches on the default button', async () => {
    const onClick = vi.fn()
    const onSubmit = vi.fn()
    const nativeSubmit = vi.fn()

    await render(submitForm(onClick, onSubmit, true))

    const form = required('form', HTMLFormElement)
    const button = required('button', HTMLButtonElement)

    form.addEventListener('submit', nativeSubmit)

    // Pressing Enter in a text field runs implicit submission, which the browser performs by
    // firing a synthetic click at the form's default button.
    expect(click(button).defaultPrevented).toBe(true)

    button.click()

    expect(onClick).not.toHaveBeenCalled()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(nativeSubmit).not.toHaveBeenCalled()

    await render(submitForm(onClick, onSubmit, false))

    button.click()

    expect(onClick).toHaveBeenCalledOnce()
    expect(onSubmit).toHaveBeenCalledOnce()
    expect(nativeSubmit).toHaveBeenCalledOnce()
  })

  it('keeps an explicit disabled native while loading', async () => {
    await render(createElement(Button, { disabled: true, loading: true }, 'Save'))

    const button = required('button', HTMLButtonElement)

    expect(button.disabled).toBe(true)
    expect(button.getAttribute('aria-busy')).toBe('true')
    expect(button.getAttribute('aria-disabled')).toBe('true')
  })

  it('lets loading win over a consumer aria-disabled or aria-busy, and passes them through otherwise', async () => {
    await render(createElement(Button, { 'aria-busy': false, 'aria-disabled': false, loading: true }, 'Save'))

    const button = required('button', HTMLButtonElement)

    expect(button.getAttribute('aria-busy')).toBe('true')
    expect(button.getAttribute('aria-disabled')).toBe('true')

    await render(createElement(Button, { 'aria-disabled': true }, 'Save'))

    expect(button.getAttribute('aria-disabled')).toBe('true')
    expect(button.hasAttribute('aria-busy')).toBe(false)
  })

  it('keeps a loading asChild control focusable while blocking its activation', async () => {
    const onClick = vi.fn()
    const childClick = vi.fn()
    const childKeyDown = vi.fn()

    await render(
      createElement(
        Button,
        { asChild: true, loading: true, onClick },
        createElement('a', { href: '/upload', onClick: childClick, onKeyDown: childKeyDown }, 'Upload')
      )
    )

    const link = required('a', HTMLAnchorElement)

    expect(link.tabIndex).toBe(0)
    expect(link.getAttribute('aria-busy')).toBe('true')
    expect(link.getAttribute('aria-disabled')).toBe('true')
    expect(link.classList.contains('ui-button--loading')).toBe(true)
    expect(link.classList.contains('ui-button--disabled')).toBe(false)

    link.focus()

    expect(document.activeElement).toBe(link)
    expect(click(link).defaultPrevented).toBe(true)

    const enter = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter' })

    link.dispatchEvent(enter)

    expect(enter.defaultPrevented).toBe(true)
    expect(onClick).not.toHaveBeenCalled()
    expect(childClick).not.toHaveBeenCalled()
    expect(childKeyDown).not.toHaveBeenCalled()
  })
})
