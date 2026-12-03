/**
 * Announces billing changes in the landing page pricing section. CSS already swaps the prices and the
 * visible status from the checked radio, so the section works without JavaScript. Rewriting the status
 * text gives screen readers a reliable live-region announcement.
 */

const pricing = document.querySelector<HTMLElement>('[data-starter-pricing]')

const status = pricing?.querySelector<HTMLElement>('[data-starter-pricing-status]')

const billing = pricing?.querySelector<HTMLElement>('[data-starter-pricing-billing]')

const announce = (region: HTMLElement, period: string) => {
  const message = region.getAttribute(`data-status-${period}`)

  if (message) region.replaceChildren(message)
}

if (status && billing) {
  billing.addEventListener('change', event => {
    const { target } = event

    if (target instanceof HTMLInputElement && target.checked) announce(status, target.value)
  })
}
