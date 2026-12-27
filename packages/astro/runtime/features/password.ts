import { queryScope } from '../scope.js'

const hidePassword = new WeakMap<HTMLInputElement, () => void>()
const submitScopes = new WeakSet<Node>()

/**
 * Hides shown passwords once a submission is accepted, so the browser saves them as passwords and not
 * as text. Listening above the form runs after validation, which can still cancel the event.
 */
const listenForPasswordSubmits = (root: HTMLElement): void => {
  const scope = root.getRootNode()

  if (submitScopes.has(scope)) return

  submitScopes.add(scope)

  scope.addEventListener('submit', event => {
    if (event.defaultPrevented || !(event.target instanceof HTMLFormElement)) return

    for (const control of event.target.elements) {
      if (control instanceof HTMLInputElement) hidePassword.get(control)?.()
    }
  })
}

const bindPasswordFields = (root: HTMLElement): void => {
  if (root.dataset.uiPasswordBound === 'true') return

  const input = root.querySelector<HTMLInputElement>('input')
  const toggle = root.querySelector<HTMLButtonElement>('[data-ui-password-toggle]')

  if (!input || !toggle) return

  root.dataset.uiPasswordBound = 'true'

  const showLabel = toggle.dataset.showLabel ?? 'Show password'
  const hideLabel = toggle.dataset.hideLabel ?? 'Hide password'

  // CSS swaps the eye and eye-off icons from aria-pressed, so only state is written here.
  const setVisible = (visible: boolean): void => {
    input.type = visible ? 'text' : 'password'

    toggle.setAttribute('aria-label', visible ? hideLabel : showLabel)

    toggle.setAttribute('aria-pressed', String(visible))
  }

  toggle.addEventListener('click', () => {
    setVisible(input.type === 'password')

    input.focus({ preventScroll: true })
  })

  const form = input.form

  form?.addEventListener('reset', () => {
    setVisible(false)
  })

  if (form) {
    const hideAfterSuccess = (): void => {
      if (form.dataset.status === 'success') setVisible(false)
    }

    const observer = new MutationObserver(hideAfterSuccess)

    observer.observe(form, { attributeFilter: ['data-status'], attributes: true })

    hideAfterSuccess()
  }

  hidePassword.set(input, () => {
    setVisible(false)
  })

  listenForPasswordSubmits(root)

  const syncDisabled = (): void => {
    toggle.disabled = input.disabled
  }

  new MutationObserver(syncDisabled).observe(input, { attributeFilter: ['disabled'], attributes: true })

  syncDisabled()

  setVisible(false)
}

export const initPasswordFields = (scope: ParentNode): void => {
  for (const root of queryScope(scope, '[data-ui-password-field]')) bindPasswordFields(root)
}
