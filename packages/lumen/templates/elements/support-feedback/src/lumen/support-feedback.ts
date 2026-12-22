import { defineLumenElements } from '@santi020k/lumen-elements/define'

import '@santi020k/lumen-elements/styles/components/button.css'
import '@santi020k/lumen-elements/styles/components/field.css'
import '@santi020k/lumen-elements/styles/components/field-error.css'
import '@santi020k/lumen-elements/styles/components/label.css'
import '@santi020k/lumen-elements/styles/components/section-header.css'
import '@santi020k/lumen-elements/styles/components/textarea.css'
import './support-feedback.css'

defineLumenElements(['Button', 'Field', 'FieldError', 'Label', 'SectionHeader', 'Textarea'])

const messageSelector = 'lumen-textarea[name="message"]'

const clearFeedbackError = (event: Event) => {
  const field = event.currentTarget
  if (!(field instanceof HTMLElement)) return

  field.querySelector('textarea')?.removeAttribute('aria-invalid')
  const error = field.closest('lumen-field')?.querySelector('lumen-field-error')
  if (error instanceof HTMLElement) {
    error.hidden = true
    error.textContent = ''
  }
}

/** Call after a rejected POST. An older response must not mark a revised draft invalid. */
export function showFeedbackError(form: HTMLFormElement, submittedMessage: string, error: string): boolean {
  const field = form.querySelector(messageSelector)
  const control = field?.querySelector('textarea')
  const feedback = field?.closest('lumen-field')?.querySelector('lumen-field-error')
  if (!field || !control || !(feedback instanceof HTMLElement) || control.value !== submittedMessage) return false

  control.setAttribute('aria-invalid', 'true')
  feedback.textContent = error
  feedback.hidden = false
  field.addEventListener('input', clearFeedbackError, { once: true })
  control.focus()
  return true
}
