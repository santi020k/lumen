'use client'

import {
  composeClassName,
  createLumenAmountFieldController,
  formatLumenAmountDraft,
  getLumenAmountValue,
  type LumenAmountChangeDetail,
  type LumenAmountFieldController,
  type LumenAmountOptions
} from '@santi020k/lumen-core'
import { type ComponentPropsWithRef, useLayoutEffect, useRef, useState } from 'react'

import { reportLumenError } from './report-error.js'

export interface AmountFieldProps
  extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue' | 'type' | 'min' | 'max' | 'step'>,
    LumenAmountOptions {
  /** Visual currency code or symbol. Include the currency in the field label. */
  currencyPrefix?: string
  value?: string
  defaultValue?: string
  /**
   * Inclusive lower bound as a complete ASCII decimal string such as `"1000.50"`. An invalid bound
   * is reported with `reportError` and leaves this field without enhancement.
   */
  min?: string
  /** Inclusive upper bound as a complete ASCII decimal string; invalid bounds behave like `min`. */
  max?: string
  invalidMessage?: string
  /** Underflow validation message; `{min}` is replaced with the formatted bound. */
  rangeUnderflowMessage?: string
  /** Overflow validation message; `{max}` is replaced with the formatted bound. */
  rangeOverflowMessage?: string
  onValueChange?: (draft: string, detail: LumenAmountChangeDetail) => void
}

/** Formatting owns no currency conversion, rounding or domain validation. */
export const AmountField = ({
  value,
  currencyPrefix,
  defaultValue = '',
  locale = 'en-US',
  fractionDigits = 2,
  allowNegative = false,
  min,
  max,
  invalidMessage,
  rangeUnderflowMessage,
  rangeOverflowMessage,
  onValueChange,
  name,
  form,
  disabled,
  readOnly,
  required,
  className,
  ...props
}: AmountFieldProps) => {
  const rootRef = useRef<HTMLSpanElement>(null)
  const controllerRef = useRef<LumenAmountFieldController | undefined>(undefined)
  const latestRef = useRef({ value, onValueChange })
  const options = { locale, fractionDigits, allowNegative }
  const initial = value ?? defaultValue
  const [draft, setDraft] = useState(initial)

  useLayoutEffect(() => {
    latestRef.current = { value, onValueChange }
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: the controller reads these options from the rendered field, so it is rebuilt when they change.
  useLayoutEffect(() => {
    const root = rootRef.current

    if (!root) return

    let controller: LumenAmountFieldController

    // Invalid configuration such as a non-decimal `min` is reported and leaves only this field
    // without enhancement, so sibling components keep rendering.
    try {
      controller = createLumenAmountFieldController(root, detail => {
        setDraft(detail.draft)

        latestRef.current.onValueChange?.(detail.draft, detail)

        if (latestRef.current.value !== undefined) controller.setValue(latestRef.current.value)
      })
    } catch (error) {
      reportLumenError(error, root.ownerDocument)

      return
    }

    controllerRef.current = controller

    return () => {
      controller.destroy()

      controllerRef.current = undefined
    }
  }, [locale, fractionDigits, allowNegative, form, min, max])

  useLayoutEffect(() => {
    if (value !== undefined) controllerRef.current?.setValue(value)
  }, [value])

  return (
    <span
      ref={rootRef}
      className={currencyPrefix ? 'ui-input-group ui-amount-field__group' : undefined}
      data-ui-amount-field
      data-ui-owner="react"
      {...{
        locale,
        'fraction-digits': String(fractionDigits),
        'allow-negative': allowNegative ? '' : undefined,
        value: value ?? draft,
        'default-value': defaultValue,
        min,
        max,
        'invalid-message': invalidMessage,
        'range-underflow-message': rangeUnderflowMessage,
        'range-overflow-message': rangeOverflowMessage
      }}
    >
      {currencyPrefix && (
        <span aria-hidden="true" className="ui-amount-field__prefix">
          {currencyPrefix}
        </span>
      )}
      <input
        {...props}
        className={composeClassName('ui-input ui-amount-field', className)}
        defaultValue={formatLumenAmountDraft(initial, options)}
        data-ui-amount-input
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        form={form}
        type="text"
        inputMode="decimal"
      />
      <input
        data-ui-amount-value
        type="hidden"
        name={name}
        form={form}
        disabled={disabled}
        required={required}
        min={min}
        max={max}
        value={getLumenAmountValue(value ?? draft) ?? ''}
      />
    </span>
  )
}
