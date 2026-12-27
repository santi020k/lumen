import { enhanceLumenForm } from '@santi020k/lumen-core/form-controller'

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

export const initForms = (scope: ParentNode): void => {
  for (const form of queryScope(scope, 'form[data-ui-form]', 'form')) enhanceLumenForm(form)
}
