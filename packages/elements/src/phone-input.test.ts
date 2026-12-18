import { getLumenPhoneFlagSource } from '@santi020k/lumen-core/phone-flag-sources'
import { loadLumenPhoneEngine } from '@santi020k/lumen-core/phone-loader'
import { afterEach, beforeAll, expect, test, vi } from 'vitest'

import { defineLumenPhoneElements } from './phone-elements.js'

defineLumenPhoneElements()
// These tests cover a loaded engine; phone-engine-loading.test.ts covers the elements before it loads.
beforeAll(async () => {
  await loadLumenPhoneEngine()
})
afterEach(() => {
  document.body.replaceChildren()
})

const mount = () => {
  const host = document.createElement('lumen-phone-input')
  host.setAttribute('country', 'CO')
  host.setAttribute('input-id', 'contact-number')
  document.body.append(host)
  const input = host.querySelector('input')
  const select = host.querySelector('select')
  if (!input || !select) throw new Error('Missing phone controls')
  return { host, input, select }
}

test('locks both generated controls when disabled or read-only changes', () => {
  const { host, input, select } = mount()
  expect(input.id).toBe('contact-number')
  host.setAttribute('readonly', '')
  expect(select.disabled).toBe(true)
  expect(input.readOnly).toBe(true)
  host.removeAttribute('readonly')
  expect(select.disabled).toBe(false)
  host.setAttribute('disabled', '')
  expect(input.disabled).toBe(true)
  expect(select.disabled).toBe(true)
})

test('synchronizes pasted numbers, flags, and visible accessible validation', () => {
  const { host, input, select } = mount()
  input.value = '3'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  expect(input.validity.customError).toBe(true)
  const error = host.querySelector<HTMLElement>('[role="alert"]')
  expect(error?.hidden).toBe(false)
  expect(error?.id).toBe(input.getAttribute('aria-errormessage'))
  input.value = '+1 212 555 0123'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  expect(select.value).toBe('US')
  expect(host.querySelector('[data-ui-phone-code]')?.textContent).toBe('+1')
  expect(error?.hidden).toBe(true)
  expect(input.validity.customError).toBe(false)
  expect(host.dataset.e164).toBe('+12125550123')
})

test('shows the flag of the latest pasted region', async () => {
  const { host, input } = mount()
  const image = host.querySelector<HTMLImageElement>('[data-slot="country-flag"] img')

  input.value = '+1 212 555 0123'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  input.value = '+57 601 555 0123'
  input.dispatchEvent(new Event('input', { bubbles: true }))

  await vi.waitFor(() => {
    expect(image?.getAttribute('src')).toBe(getLumenPhoneFlagSource('CO'))
  })
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(image?.getAttribute('src')).toBe(getLumenPhoneFlagSource('CO'))
})

test('preserves the initial country on native form reset', async () => {
  const form = document.createElement('form')
  document.body.append(form)
  const { host, input, select } = mount()
  form.append(host)
  input.value = '+1 212 555 0123'
  input.dispatchEvent(new Event('input'))
  form.reset()
  await Promise.resolve()
  expect(select.value).toBe('CO')
  expect(host.querySelector('[data-ui-phone-code]')?.textContent).toBe('+57')
})

test('registers reusable flag and phone number views with the phone family', async () => {
  expect(customElements.get('lumen-country-flag')).toBeDefined()
  const number = document.createElement('lumen-phone-number')
  number.setAttribute('country', 'CO')
  number.setAttribute('value', '+576015550123')
  number.setAttribute('link', '')
  document.body.append(number)
  expect(number.querySelector('a')?.href).toBe('tel:+576015550123')
  await vi.waitFor(() => {
    expect(number.querySelector('img')?.src).toMatch(/^data:image\/png;base64,/)
  })
  number.setAttribute('value', '3')
  expect(number.querySelector('a')).toBeNull()
})

test('falls back to the region code without loading artwork for an unknown region', () => {
  const flag = document.createElement('lumen-country-flag')

  flag.setAttribute('country', 'zz')
  document.body.append(flag)

  expect(flag.textContent).toBe('ZZ')
  expect(flag.querySelector('img')).toBeNull()
})

test('visual-size updates both phone controls and removes stale size modifiers', () => {
  const { host, input, select } = mount()

  host.setAttribute('visual-size', 'sm')
  expect(input.classList.contains('ui-input--sm')).toBe(true)
  expect(select.classList.contains('ui-select--sm')).toBe(true)
  host.setAttribute('visual-size', 'lg')
  expect(input.classList.contains('ui-input--sm')).toBe(false)
  expect(input.classList.contains('ui-input--lg')).toBe(true)
  expect(select.classList.contains('ui-select--lg')).toBe(true)
  host.removeAttribute('visual-size')
  expect(input.classList.contains('ui-input--lg')).toBe(false)
  expect(select.classList.contains('ui-select--lg')).toBe(false)
})

test('preserves user-entered value across reconnect while honoring explicit value attribute updates', () => {
  const host = document.createElement('lumen-phone-input')
  host.setAttribute('country', 'US')
  host.setAttribute('value', '2125550123')
  document.body.append(host)
  const input = host.querySelector('input')
  if (!input) throw new Error('Missing phone input')
  expect(input.value).toBe('(212) 555-0123')

  input.value = '4155550199'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  expect(input.value).toBe('(415) 555-0199')
  expect(host.dataset.e164).toBe('+14155550199')

  host.remove()
  document.body.append(host)
  expect(input.value).toBe('(415) 555-0199')
  expect(host.dataset.e164).toBe('+14155550199')

  host.setAttribute('value', '6505550100')
  expect(input.value).toBe('(650) 555-0100')
})

test('ignores stale reset microtasks after disconnect or canceled reset', async () => {
  const form = document.createElement('form')
  const host = document.createElement('lumen-phone-input')
  host.setAttribute('country', 'US')
  host.setAttribute('value', '2125550123')
  form.append(host)
  document.body.append(form)

  let changes = 0
  host.addEventListener('ui:phone-change', () => {
    changes += 1
  })

  form.addEventListener(
    'reset',
    event => {
      event.preventDefault()
    },
    { once: true }
  )
  form.reset()
  await Promise.resolve()
  expect(changes).toBe(0)

  form.reset()
  host.remove()
  await Promise.resolve()
  expect(changes).toBe(0)
})
