const loadingClass = 'ui-button--loading'
const spinnerClass = 'ui-spinner'

const findSpinner = (button: HTMLElement): Element | undefined =>
  [...button.children].find(child => child.classList.contains(spinnerClass))

/**
 * Applies Button's loading state to rendered `.ui-button` markup, such as an Astro Button that a
 * client script controls. Loading sets `aria-busy` and `aria-disabled` instead of the native
 * `disabled` attribute, so a focused button keeps keyboard focus, and adds the loading class and a
 * decorative spinner. Clearing it removes all four.
 *
 * The Astro runtime cancels activation of a `.ui-button` with `aria-disabled="true"`; without it,
 * also ignore activation in your own handler. Loading owns `aria-disabled`, so keep the native
 * `disabled` attribute for a button that stays unavailable. Don't call it on markup React renders,
 * and set the `loading` attribute on an Elements `lumen-button` instead.
 */
export const setLumenButtonLoading = (button: HTMLElement, loading: boolean): void => {
  button.classList.toggle(loadingClass, loading)

  const spinner = findSpinner(button)

  if (!loading) {
    button.removeAttribute('aria-busy')

    button.removeAttribute('aria-disabled')

    spinner?.remove()

    return
  }

  button.setAttribute('aria-busy', 'true')

  button.setAttribute('aria-disabled', 'true')

  if (spinner) return

  const created = button.ownerDocument.createElement('span')

  created.setAttribute('aria-hidden', 'true')

  created.className = spinnerClass

  button.prepend(created)
}
