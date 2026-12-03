/**
 * A loading Button sets `aria-disabled="true"` instead of the native `disabled` attribute so a
 * keyboard user keeps focus on it, which leaves the browser free to activate it. Cancel the click
 * before any other listener sees it: that also cancels a submit button's form submission,
 * including implicit submission from a text field, which the browser performs as a click on the
 * form's default button.
 */
export const blockUnavailableButtonActivation = (event: MouseEvent): void => {
  if (!(event.target instanceof Element)) return

  const button = event.target.closest('.ui-button')

  if (button?.getAttribute('aria-disabled') !== 'true') return

  event.preventDefault()

  event.stopImmediatePropagation()
}
