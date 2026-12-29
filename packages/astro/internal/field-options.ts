import type { LumenFieldSpan, LumenFormErrorInput } from '@santi020k/lumen-core'

export interface FieldOptions {
  'aria-describedby'?: string | null | undefined
  id?: string | null | undefined
  required?: boolean | null | undefined
  error?: string | null
  errors?: LumenFormErrorInput
  hint?: string
  label: string
  name: string
  span?: LumenFieldSpan
}

/** Leave native attributes on the control and let Field own the accessibility relationships. */
export const splitFieldOptions = <T extends FieldOptions>(props: T) => {
  const { 'aria-describedby': describedBy, error, errors, hint, id, label, name, required, span, ...rest } = props

  return {
    field: {
      label,
      name,
      ...(id && { controlId: id }),
      ...(describedBy && { describedBy }),
      ...(required && { required }),
      ...(error !== undefined && { error }),
      ...(errors && { errors }),
      ...(hint && { hint }),
      ...(span && { span })
    },
    rest
  }
}
