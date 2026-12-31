// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { StarterApp } from '../templates/starters/commerce/src/lumen/commerce.js'

let container: HTMLDivElement
let root: Root

const click = (label: string) => {
  const button = [...container.querySelectorAll('button')].find(item => item.textContent?.trim() === label)

  if (!button) throw new Error(`Missing ${label}`)

  act(() => {
    button.click()
  })
}

const shippingOption = (id: string) => {
  const input = container.querySelector<HTMLInputElement>(`input[name="shipping"][value="${id}"]`)

  if (!input) throw new Error(`Missing ${id} shipping`)

  return input
}

const optionLabel = (id: string) => shippingOption(id).closest('label')?.textContent?.trim()

const total = (term: string) =>
  [...container.querySelectorAll('dt')].find(item => item.textContent?.trim() === term)?.nextElementSibling?.textContent

// The first card is the $32.00 Studio tee, Small, with four in stock.
const addTees = (count: number) => {
  for (let index = 0; index < count; index += 1) click('Add to cart')
}

const checkoutWithTees = (count: number) => {
  addTees(count)
  click('Check out')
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
})

afterEach(() => {
  act(() => {
    root.unmount()
  })
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

describe('commerce checkout shipping', () => {
  it('charges standard shipping below the free threshold and labels it with that price', () => {
    addTees(1)

    expect(container.textContent).toContain('Add $43.00 more for free standard shipping.')

    click('Check out')

    expect(optionLabel('standard')).toBe('Standard, 4–6 days · $5.00')
    expect(total('Shipping')).toBe('$5.00')
    // $32.00 + $5.00 shipping + $2.56 tax.
    expect(total('Total')).toBe('$39.56')
  })

  it('makes standard shipping free from the threshold, in the label and the totals', () => {
    addTees(3)

    expect(container.textContent).not.toContain('more for free standard shipping')

    click('Check out')

    expect(optionLabel('standard')).toBe('Standard, 4–6 days · Free')
    expect(total('Shipping')).toBe('Free')
    // $96.00 + free shipping + $7.68 tax.
    expect(total('Total')).toBe('$103.68')
  })

  it('keeps charging express shipping at the threshold', () => {
    checkoutWithTees(3)

    act(() => {
      shippingOption('express').click()
    })

    expect(optionLabel('express')).toBe('Express, 1–2 days · $12.00')
    expect(total('Shipping')).toBe('$12.00')
  })
})
