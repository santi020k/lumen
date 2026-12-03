// @vitest-environment jsdom
import { act, createElement, createRef } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { Button } from './components.js'
import { Dialog, DialogClose } from './dialog.js'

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

test.each(['disabled', 'loading'] as const)('blocks %s slotted pointer and keyboard activation', async state => {
  const onClick = vi.fn()
  const onKeyDown = vi.fn()
  await act(async () => {
    await Promise.resolve()
    root.render(
      createElement(
        Button,
        {
          asChild: true,
          [state]: true
        },
        createElement('a', { href: '/upload', onClick, onKeyDown }, 'Upload')
      )
    )
  })
  const link = container.querySelector('a')
  if (!link) throw new Error('Expected slotted link')
  expect(link.getAttribute('aria-disabled')).toBe('true')
  // A disabled child leaves the tab order; a loading one stays focusable so focus survives.
  expect(link.tabIndex).toBe(state === 'disabled' ? -1 : 0)
  for (const event of [
    new MouseEvent('click', { bubbles: true, cancelable: true }),
    new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter' }),
    new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: ' ' })
  ]) {
    link.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
  }
  expect(onClick).not.toHaveBeenCalled()
  expect(onKeyDown).not.toHaveBeenCalled()
})

test('loading prevents duplicate native submission and preserves the accessible label', async () => {
  const onClick = vi.fn()
  const onSubmit = vi.fn()
  await act(async () => {
    await Promise.resolve()
    root.render(
      createElement(
        'form',
        { onSubmit },
        createElement(Button, { loading: true, onClick, type: 'submit' }, 'Save changes')
      )
    )
  })
  const button = container.querySelector('button')
  if (!button) throw new Error('Expected native button')
  expect(button.disabled).toBe(false)
  expect(button.getAttribute('aria-disabled')).toBe('true')
  expect(button.textContent).toBe('Save changes')
  expect(button.getAttribute('aria-busy')).toBe('true')
  button.click()
  expect(onClick).not.toHaveBeenCalled()
  expect(onSubmit).not.toHaveBeenCalled()
})

test('enabled slotted controls keep consumer capture and bubble handlers', async () => {
  const onClick = vi.fn()
  const onClickCapture = vi.fn()
  await act(async () => {
    await Promise.resolve()
    root.render(
      createElement(
        Button,
        {
          asChild: true,
          onClickCapture
        },
        createElement('a', { onClick, tabIndex: -1 }, 'Upload')
      )
    )
  })
  const link = container.querySelector('a')
  if (!link) throw new Error('Expected slotted link')
  link.click()
  expect(onClick).toHaveBeenCalledOnce()
  expect(onClickCapture).toHaveBeenCalledOnce()
  expect(link.tabIndex).toBe(-1)
})

test('forwards and clears refs on the rendered slotted and native controls', async () => {
  const controls: { slotted: HTMLElement | null; native: HTMLButtonElement | null } = {
    slotted: null,
    native: null
  }
  await act(async () => {
    await Promise.resolve()
    root.render(
      createElement(
        'div',
        null,
        createElement(
          Button,
          {
            asChild: true,
            ref: (element: HTMLElement | null) => {
              controls.slotted = element
            }
          },
          createElement('a', { href: '/projects' }, 'Projects')
        ),
        createElement(
          Button,
          {
            ref: (element: HTMLButtonElement | null) => {
              controls.native = element
            }
          },
          'Save'
        )
      )
    )
  })
  expect(controls.slotted).toBeInstanceOf(HTMLAnchorElement)
  expect(controls.slotted).toBe(container.querySelector('a'))
  expect(controls.native).toBeInstanceOf(HTMLButtonElement)
  expect(controls.native).toBe(container.querySelector('button'))
  await act(async () => {
    await Promise.resolve()
    root.render(null)
  })
  expect(controls.slotted).toBeNull()
  expect(controls.native).toBeNull()
})

test('slotted Button and DialogClose compose child ref, click handler, and child aria state', async () => {
  const buttonRef = createRef<HTMLButtonElement>()
  const childRef = createRef<HTMLAnchorElement>()
  const cleanupRef = vi.fn()
  const buttonClick = vi.fn()
  const childClick = vi.fn()
  const closeChildRef = createRef<HTMLAnchorElement>()
  const closeChildClick = vi.fn()
  const onOpenChange = vi.fn()

  await act(async () => {
    await Promise.resolve()
    root.render(
      createElement(
        'div',
        null,
        createElement(
          Button,
          {
            asChild: true,
            onClick: buttonClick,
            ref: node => {
              buttonRef.current = node

              return cleanupRef
            }
          },
          createElement(
            'a',
            { 'aria-busy': 'true', 'aria-disabled': 'true', href: '/docs', onClick: childClick, ref: childRef },
            'Docs'
          )
        ),
        createElement(
          Dialog,
          { onOpenChange, open: true },
          createElement(
            DialogClose,
            { asChild: true },
            createElement('a', { href: '#close', onClick: closeChildClick, ref: closeChildRef }, 'Close')
          )
        )
      )
    )
  })

  const link = container.querySelector<HTMLAnchorElement>('a[href="/docs"]')
  const closeLink = container.querySelector<HTMLAnchorElement>('a[href="#close"]')

  if (!link || !closeLink) throw new Error('Expected slotted links')

  expect(buttonRef.current).toBe(link)
  expect(childRef.current).toBe(link)
  expect(link.getAttribute('aria-busy')).toBe('true')
  expect(link.getAttribute('aria-disabled')).toBe('true')
  expect(closeChildRef.current).toBe(closeLink)

  await act(async () => {
    await Promise.resolve()
    link.click()
    closeLink.click()
  })

  expect(childClick).toHaveBeenCalledOnce()
  expect(buttonClick).toHaveBeenCalledOnce()
  expect(closeChildClick).toHaveBeenCalledOnce()
  expect(onOpenChange).toHaveBeenCalledWith(false)

  await act(async () => {
    await Promise.resolve()
    root.render(null)
  })

  expect(cleanupRef).toHaveBeenCalledOnce()
  expect(childRef.current).toBeNull()
  expect(closeChildRef.current).toBeNull()
})
