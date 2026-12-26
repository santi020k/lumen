'use client'

import type { LumenFormErrors, LumenFormStatus } from '@santi020k/lumen-core/forms'
import { createContext } from 'react'

export interface FormState {
  /** Invalid controls, returned errors and the failure message, in the order they appear. */
  errors: LumenFormErrors
  /** True while `submit` runs. */
  pending: boolean
  status: LumenFormStatus
}

export interface FormContextValue extends FormState {
  /** What the last attempt reported. A field that only lost focus doesn't open the ErrorSummary. */
  summary: LumenFormErrors
}

/** The state of the enclosing Form or DialogForm, read by labelled Fields and ErrorSummary. */
export const FormContext = createContext<FormContextValue | null>(null)
