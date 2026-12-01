import { queryScope } from '../scope.js'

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

  setVisible(false)
}

export const initPasswordFields = (scope: ParentNode): void => {
  for (const root of queryScope(scope, '[data-ui-password-field]')) bindPasswordFields(root)
}
