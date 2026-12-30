// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { StarterApp } from '../templates/starters/commerce/src/lumen/commerce.js'

const emailError = 'Email: Enter an email address for the receipt.'

let container: HTMLDivElement
let root: Root

const click = (label: string) => {
  const button = [...container.querySelectorAll('button')].find(item => item.textContent?.trim() === label)

  if (!button) throw new Error(`Missing ${label}`)

  act(() => {
    button.click()
  })
}

const typeEmail = (value: string) => {
  const input = container.querySelector<HTMLInputElement>('#commerce-email')

  if (!input) throw new Error('Missing email field')

  const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')

  act(() => {
    descriptor?.set?.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

// The name stays empty, so every submission fails validation and the checkout stays open.
const emailRejected = (value: string) => {
  typeEmail(value)

  const form = container.querySelector('form')

  if (!form) throw new Error('Missing checkout form')

  act(() => {
    form.requestSubmit()
  })

  return container.textContent?.includes(emailError) ?? false
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }))
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  act(() => {
    root.render(createElement(StarterApp))
  })
  click('Add to cart')
  click('Check out')
})

afterEach(() => {
  act(() => {
    root.unmount()
  })
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

describe('commerce checkout email', () => {
  it('accepts a local part, one @ and a dotted domain, ignoring outer spaces', () => {
    expect(emailRejected('shopper@example.com')).toBe(false)
    expect(emailRejected('  shopper@mail.example.co  ')).toBe(false)
    expect(emailRejected('a.b+tag@x.io')).toBe(false)
  })

  it('rejects addresses the previous pattern rejected', () => {
    for (const value of [
      '',
      'shopper',
      'shopper@',
      '@example.com',
      'shopper@example',
      'shopper@.com',
      'shopper@example.',
      'shopper@@example.com',
      'shop@per@example.com',
      'shop per@example.com',
      'shopper@example\tshop.com',
      'shopper@example.\u00a0com'
    ]) {
      expect(emailRejected(value)).toBe(true)
    }
  })

  it('accepts 254 characters and rejects anything longer', () => {
    const domain = '@example.com'

    expect(emailRejected(`${'a'.repeat(254 - domain.length)}${domain}`)).toBe(false)
    expect(emailRejected(`${'a'.repeat(255 - domain.length)}${domain}`)).toBe(true)
  })

  it('rejects adversarial-length input before scanning it', () => {
    const started = performance.now()

    expect(emailRejected(`a@${'.'.repeat(100_000)}@`)).toBe(true)
    expect(emailRejected(`${'a'.repeat(100_000)}@example.com`)).toBe(true)
    expect(emailRejected(`a@${'a'.repeat(100_000)}!`)).toBe(true)
    expect(performance.now() - started).toBeLessThan(2000)
  })

  it('checks the length first and uses no backtracking pattern', async () => {
    const source = await readFile(
      resolve(import.meta.dirname, '../templates/starters/commerce/src/lumen/commerce.tsx'),
      'utf8'
    )

    expect(source).not.toContain('[^\\s@]+@')
    expect(source).toMatch(
      /const isReceiptEmail = \(input: string\): boolean => \{\s*if \(input\.length > maxEmailLength\)/u
    )
  })
})
