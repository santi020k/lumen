// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

import { bindOnboardingBlock, mountProductBlocks } from '../templates/shared/visual-blocks/src/lumen/product-blocks.js'

const required = <T extends Element>(value: T | null): T => {
  if (!value) throw new Error('Expected recipe control')
  return value
}

afterEach(() => {
  document.body.replaceChildren()
})

// Mirrors the installed pricing markup: a Segmented of native radios, both periods' prices, a free plan
// without a period, a plan button, and a status that carries each period's wording.
const renderPricing = () => {
  document.body.innerHTML = `<section data-product-block="pricing">
    <div aria-label="Billing period" data-billing-control role="group">
      <label><input checked name="billing" type="radio" value="monthly">Monthly</label>
      <label><input name="billing" type="radio" value="annual">Annual</label>
    </div>
    <p data-free-price>$0 / month, free forever</p>
    <p data-billing-period="monthly">$12 / month, billed monthly</p>
    <p data-billing-period="annual" hidden>$10 / month, billed annually at $120</p>
    <button data-plan="pro" data-plan-name="Pro" type="button">Choose Pro</button>
    <p data-block-status data-status-annual="Showing annual prices." data-status-monthly="Showing monthly prices." role="status">Showing monthly prices.</p>
  </section>`
  const root = required(document.querySelector<HTMLElement>('[data-product-block]'))
  return {
    annual: required(root.querySelector<HTMLElement>('[data-billing-period="annual"]')),
    button: required(root.querySelector<HTMLButtonElement>('[data-plan]')),
    free: required(root.querySelector<HTMLElement>('[data-free-price]')),
    monthly: required(root.querySelector<HTMLElement>('[data-billing-period="monthly"]')),
    root,
    status: required(root.querySelector<HTMLElement>('[data-block-status]'))
  }
}

// A Segmented reports a choice through the native radio `change` event, for pointer and keyboard input alike.
const chooseBilling = (root: HTMLElement, value: string): void => {
  const input = required(root.querySelector<HTMLInputElement>(`[data-billing-control] input[value="${value}"]`))
  input.checked = true
  input.dispatchEvent(new Event('change', { bubbles: true }))
}

test('pricing mount is idempotent, switches billing periods, announces them, emits a selection, and releases listeners', () => {
  const { annual, button, free, monthly, root, status } = renderPricing()
  const select = vi.fn()
  root.addEventListener('ui:plan-select', select)
  const cleanup = mountProductBlocks(document)
  const repeatedCleanup = mountProductBlocks(document)
  expect(monthly.hidden).toBe(false)
  expect(annual.hidden).toBe(true)
  expect(status.textContent).toBe('Showing monthly prices.')
  chooseBilling(root, 'annual')
  expect(annual.hidden).toBe(false)
  expect(monthly.hidden).toBe(true)
  expect(free.hidden).toBe(false)
  expect(status.textContent).toBe('Showing annual prices.')
  button.click()
  expect(select).toHaveBeenCalledOnce()
  expect(select).toHaveBeenCalledWith(expect.objectContaining({ detail: { billing: 'annual', plan: 'pro' } }))
  expect(status.textContent).toBe('Selected Pro with annual billing.')
  chooseBilling(root, 'monthly')
  expect(monthly.hidden).toBe(false)
  expect(annual.hidden).toBe(true)
  expect(status.textContent).toBe('Showing monthly prices.')
  repeatedCleanup()
  cleanup()
  chooseBilling(root, 'annual')
  expect(annual.hidden).toBe(true)
  expect(status.textContent).toBe('Showing monthly prices.')
  button.click()
  expect(select).toHaveBeenCalledOnce()
})

test('pricing starts from a restored billing period and leaves the status to a canceled selection', () => {
  const { annual, button, monthly, root, status } = renderPricing()
  required(root.querySelector<HTMLInputElement>('input[value="annual"]')).checked = true
  const cancel = vi.fn((event: Event) => {
    event.preventDefault()
  })
  root.addEventListener('ui:plan-select', cancel)
  const cleanup = mountProductBlocks(document)
  expect(annual.hidden).toBe(false)
  expect(monthly.hidden).toBe(true)
  expect(status.textContent).toBe('Showing annual prices.')
  button.click()
  expect(cancel).toHaveBeenCalledWith(expect.objectContaining({ detail: { billing: 'annual', plan: 'pro' } }))
  expect(status.textContent).toBe('Showing annual prices.')
  cleanup()
})

test('onboarding retains its draft, validates, and waits when application completion is canceled', () => {
  document.body.innerHTML =
    '<section><form><input data-workspace-name required><div data-onboarding-step="0"><h3 tabindex="-1">Workspace</h3></div><div data-onboarding-step="1" hidden><h3 tabindex="-1">Review</h3><span data-workspace-review></span></div><div data-onboarding-step="2" hidden><h3 tabindex="-1">Ready</h3></div><button class="ui-button" data-onboarding-next type="submit" disabled>Continue</button><button data-onboarding-back type="button" hidden>Back</button></form><p data-block-status></p></section>'
  const root = required(document.querySelector<HTMLElement>('section'))
  const input = required(root.querySelector('input'))
  const form = required(root.querySelector('form'))
  const cleanup = bindOnboardingBlock(root)
  form.dispatchEvent(new Event('submit', { cancelable: true }))
  expect(required(root.querySelector<HTMLElement>('[data-onboarding-step="1"]')).hidden).toBe(true)
  input.value = 'Draft workspace'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  const next = required(root.querySelector<HTMLButtonElement>('[data-onboarding-next]'))
  expect(next.disabled).toBe(false)
  expect(next.classList.contains('ui-button--disabled')).toBe(false)
  form.dispatchEvent(new Event('submit', { cancelable: true }))
  expect(required(root.querySelector('[data-workspace-review]')).textContent).toBe('Draft workspace')
  const canceled = (event: Event) => {
    event.preventDefault()
  }
  root.addEventListener('ui:onboarding-complete', canceled)
  form.dispatchEvent(new Event('submit', { cancelable: true }))
  expect(required(root.querySelector<HTMLElement>('[data-onboarding-step="2"]')).hidden).toBe(true)
  root.removeEventListener('ui:onboarding-complete', canceled)
  required(root.querySelector<HTMLButtonElement>('[data-onboarding-back]')).click()
  expect(input.value).toBe('Draft workspace')
  form.dispatchEvent(new Event('submit', { cancelable: true }))
  form.dispatchEvent(new Event('submit', { cancelable: true }))
  expect(required(root.querySelector<HTMLElement>('[data-onboarding-step="2"]')).hidden).toBe(false)
  cleanup()
})
