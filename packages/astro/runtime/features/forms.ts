import {
  bindLumenFormBlurValidation,
  flushLumenFormReset,
  handleLumenFormReset,
  isLumenFieldErrorShown,
  validateLumenFormControl
} from '@santi020k/lumen-core/forms'

import { getScopeTarget } from '../relationships.js'
import { queryScope } from '../scope.js'

// cspell:words spinbutton
import { nextRuntimeId } from './shared.js'

const fieldControlSelector = [
  'input:not([type="hidden"])',
  'select',
  'textarea',
  '[contenteditable="true"]',
  '[role="combobox"]',
  '[role="listbox"]',
  '[role="spinbutton"]',
  '[role="textbox"]'
].join(',')

const fieldDescriptionSelector = '[data-ui-field-hint], [data-ui-field-error], .ui-field__hint, .ui-field__error'

const isFormElement = (element: EventTarget | null): element is Element => {
  try {
    return element !== null && Element.prototype.matches.call(element, '*')
  } catch {
    return false
  }
}

const isFormHtmlElement = (element: EventTarget | null): element is HTMLElement =>
  isFormElement(element) && element.namespaceURI === 'http://www.w3.org/1999/xhtml'

const getFieldControl = (root: HTMLElement): HTMLElement | null => {
  const controlId = root.dataset.uiFieldControl

  if (controlId) {
    const control = getScopeTarget(root, controlId)

    if (isFormHtmlElement(control)) return control
  }

  return root.querySelector<HTMLElement>(fieldControlSelector)
}

const getFieldDescriptionId = (element: HTMLElement): string => {
  if (!element.id) {
    element.id = nextRuntimeId('ui-field-description', element.ownerDocument)
  }

  return element.id
}

type NativeFormControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

const isNativeFormControl = (element: EventTarget | null): element is NativeFormControl =>
  isFormHtmlElement(element) && element.matches('input, select, textarea')

const getFormControls = (form: HTMLFormElement): NativeFormControl[] =>
  [...form.elements].filter(isNativeFormControl).filter(control => !control.disabled && control.type !== 'hidden')

const validateForm = (form: HTMLFormElement): NativeFormControl[] =>
  getFormControls(form).filter(control => !validateLumenFormControl(control, form))

const bindFields = (root: HTMLElement): void => {
  if (root.dataset.uiFieldBound === 'true') return

  const control = getFieldControl(root)

  if (!control) return

  root.dataset.uiFieldBound = 'true'

  const existingIds = control.getAttribute('aria-describedby')?.trim().split(/\s+/) ?? []
  const configuredIds = root.dataset.uiFieldDescribedby?.trim().split(/\s+/) ?? []

  const descriptionIds = [...root.querySelectorAll<HTMLElement>(fieldDescriptionSelector)].map(element =>
    getFieldDescriptionId(element)
  )

  const describedBy = [...new Set([...existingIds, ...configuredIds, ...descriptionIds].filter(Boolean))]

  if (describedBy.length) {
    control.setAttribute('aria-describedby', describedBy.join(' '))
  }
}

export const initFields = (scope: ParentNode): void => {
  for (const root of queryScope(scope, '.ui-field, [data-ui-field]')) bindFields(root)
}

const validateBlurControl = (control: NativeFormControl, form: HTMLFormElement): void => {
  const valid = validateLumenFormControl(control, form)

  form.dispatchEvent(
    new CustomEvent(valid ? 'ui:valid' : 'ui:invalid', {
      bubbles: true,
      detail: valid ? { control, form } : { control, controls: [control], form }
    })
  )
}

const bindForms = (form: HTMLFormElement): void => {
  bindLumenFormBlurValidation(form, control => {
    validateBlurControl(control, form)
  })

  if (form.dataset.uiFormBound === 'true') return

  form.dataset.uiFormBound = 'true'

  form.noValidate = true

  const setStatus = (status: 'error' | 'idle' | 'submitting'): void => {
    form.dataset.status = status

    if (status === 'submitting') form.setAttribute('aria-busy', 'true')
    else form.removeAttribute('aria-busy')
  }

  form.addEventListener('click', event => {
    const target = event.target

    if (!isFormElement(target)) return

    const link = target.closest<HTMLAnchorElement>('[data-ui-error-summary] a[href^="#"]')
    const controlId = link?.hash.slice(1)
    const control = controlId ? getScopeTarget(form, controlId) : null

    if (
      !link ||
      !isFormHtmlElement(control) ||
      !(isNativeFormControl(control) ? control.form === form : form.contains(control))
    )
      return

    event.preventDefault()

    control.focus({ preventScroll: true })

    control.scrollIntoView({ behavior: 'smooth', block: 'center' })
  })

  form.addEventListener('submit', event => {
    flushLumenFormReset(form)

    if (form.dataset.status === 'submitting') {
      event.preventDefault()

      return
    }

    const invalidControls = validateForm(form)

    if (invalidControls.length) {
      event.preventDefault()

      setStatus('error')

      const firstInvalid = invalidControls[0]
      const errorSummary = form.querySelector<HTMLElement>('[data-ui-error-summary]:not([hidden])')

      form.dispatchEvent(
        new CustomEvent('ui:invalid', {
          bubbles: true,
          detail: { control: firstInvalid, controls: invalidControls, form }
        })
      )

      if (errorSummary) {
        errorSummary.focus({ preventScroll: true })
      } else {
        firstInvalid?.focus({ preventScroll: true })

        // A FieldError already shows the message; the browser's bubble would repeat it beside the field.
        if (firstInvalid && !isLumenFieldErrorShown(firstInvalid)) firstInvalid.reportValidity()
      }

      return
    }

    form.dispatchEvent(
      new CustomEvent('ui:valid', {
        bubbles: true,
        detail: { controls: getFormControls(form), form }
      })
    )

    setStatus('submitting')

    queueMicrotask(() => {
      if (event.defaultPrevented) setStatus('idle')
    })
  })

  form.addEventListener('reset', event => {
    handleLumenFormReset(form, event, () => {
      setStatus('idle')
    })
  })
}

export const initForms = (scope: ParentNode): void => {
  for (const form of queryScope(scope, 'form[data-ui-form]', 'form')) bindForms(form)
}
