import { createContext, use, useState } from 'react'

export interface LumenFieldContextValue {
  /** Spoken guidance for controls that announce field context through a hint instead of relationships. */
  description?: string
  descriptionId?: string
  error: boolean
  errorId?: string
  errorMessage?: string
  label: string
  labelId: string
  required: boolean
}

export const LumenFieldContext = createContext<LumenFieldContextValue | null>(null)

export const useLumenFieldContext = (): LumenFieldContextValue | null => use(LumenFieldContext)

export interface LumenFieldFocus<FocusEvent, BlurEvent> {
  focused: boolean
  onBlur: (event: BlurEvent) => void
  onFocus: (event: FocusEvent) => void
}

/** Tracks a field's focus for its focus ring while forwarding the caller's focus and blur handlers. */
export const useLumenFieldFocus = <FocusEvent, BlurEvent>(
  onFocus: ((event: FocusEvent) => unknown) | undefined,
  onBlur: ((event: BlurEvent) => unknown) | undefined
): LumenFieldFocus<FocusEvent, BlurEvent> => {
  const [focused, setFocused] = useState(false)

  return {
    focused,
    onBlur: event => {
      setFocused(false)

      onBlur?.(event)
    },
    onFocus: event => {
      setFocused(true)

      onFocus?.(event)
    }
  }
}
