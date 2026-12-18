'use client'

import { composeClassName } from '@santi020k/lumen-core'
import { X } from '@santi020k/lumen-core/component-icons'
import {
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react'

import { Button } from './editorial-controls.js'
import { renderIconSvg } from './icon-svg.js'

/** A Combobox choice. The list shows `label`; choosing it writes `value` into the input. */
export interface ComboboxOption {
  disabled?: boolean
  label: string
  value: string
}

interface ResolvedComboboxOption {
  disabled: boolean
  label: string
  value: string
}

const emptyOptions: readonly (ComboboxOption | string)[] = []
const emptyResolvedOptions: readonly ResolvedComboboxOption[] = []

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

const resolveComboboxOption = (option: unknown): ResolvedComboboxOption | undefined => {
  if (typeof option === 'string') return { disabled: false, label: option, value: option }

  if (!isRecord(option)) return undefined

  const { disabled, label, value } = option

  if (typeof label !== 'string' || typeof value !== 'string') return undefined

  if (disabled !== undefined && typeof disabled !== 'boolean') return undefined

  return { disabled: disabled === true, label, value }
}

const isOptionList = (value: unknown): value is readonly unknown[] => Array.isArray(value)

const isResolvedOption = (option: ResolvedComboboxOption | undefined): option is ResolvedComboboxOption =>
  option !== undefined

// Decoded options fail closed: one malformed or missing entry exposes no options at all.
const resolveComboboxOptions = (options: unknown): readonly ResolvedComboboxOption[] => {
  if (!isOptionList(options)) return emptyResolvedOptions

  // Array.from reads holes as undefined, so a sparse collection is rejected too.
  const resolved = Array.from(options, resolveComboboxOption)

  return resolved.every(isResolvedOption) ? resolved : emptyResolvedOptions
}

// Matches the Astro runtime: the query filters by label or value, ignoring case.
const matchesComboboxQuery = (option: ResolvedComboboxOption, query: string): boolean =>
  !query || option.label.trim().toLowerCase().includes(query) || option.value.toLowerCase().includes(query)

const findActiveIndex = (options: readonly ResolvedComboboxOption[], activeValue: string | undefined): number =>
  activeValue === undefined ? -1 : options.findIndex(option => !option.disabled && option.value === activeValue)

const hasVisibleContent = (node: ReactNode): boolean =>
  node !== undefined && node !== null && typeof node !== 'boolean' && node !== ''

const hasAccessibleName = (name: unknown): name is string => typeof name === 'string' && name.trim() !== ''

const ignoresComboboxKeyboard = (event: KeyboardEvent, composing: boolean): boolean =>
  event.defaultPrevented || event.nativeEvent.isComposing || composing || event.altKey || event.ctrlKey || event.metaKey

const comboboxActiveId = (list: string, expanded: boolean, index: number): string | undefined =>
  expanded && index >= 0 ? `${list}-option-${index}` : undefined

const comboboxIsExpanded = (open: boolean, disabled?: boolean, readOnly?: boolean): boolean =>
  open && !disabled && !readOnly

export interface ComboboxProps extends ComponentPropsWithoutRef<'input'> {
  /** Accessible name of the in-field clear button, shown while an editable field has a value. */
  clearLabel?: string
  /** Shown in the popup and announced politely when a typed query matches no option. */
  emptyMessage?: ReactNode
  label?: ReactNode
  list: string
  /** Strings, or `{ value, label, disabled }` objects. Choosing an option writes its value. */
  options?: readonly (ComboboxOption | string)[]
  wrapperClassName?: string
}

export const Combobox = ({
  className,
  clearLabel,
  defaultValue,
  disabled,
  emptyMessage,
  readOnly,
  form,
  id,
  label,
  list,
  onBlur,
  onChange,
  onFocus,
  onKeyDown,
  options: rawOptions = emptyOptions,
  type = 'text',
  value: valueProp,
  wrapperClassName,
  ...props
}: ComboboxProps) => {
  const options = useMemo(() => resolveComboboxOptions(rawOptions), [rawOptions])
  const inputId = id ?? `${list}-input`
  const rootRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [activeValue, setActiveValue] = useState<string>()
  const composingRef = useRef(false)
  const [value, setValue] = useState(() => String(defaultValue ?? ''))
  const renderedValue = valueProp ?? value
  const query = String(renderedValue).trim().toLowerCase()

  const visibleOptions = useMemo(() => options.filter(option => matchesComboboxQuery(option, query)), [options, query])

  const activeIndex = findActiveIndex(visibleOptions, activeValue)
  const expanded = comboboxIsExpanded(open, disabled, readOnly)
  const activeId = comboboxActiveId(list, expanded, activeIndex)
  const hasEmptyMessage = hasVisibleContent(emptyMessage)
  // With a message, a query that matches nothing replaces the empty listbox with a status popup.
  const showEmpty = hasEmptyMessage && expanded && query !== '' && visibleOptions.length === 0
  const listOpen = expanded && !showEmpty

  const canClear = hasAccessibleName(clearLabel) && String(renderedValue) !== '' && !disabled && !readOnly

  const close = (): void => {
    setOpen(false)

    setActiveValue(undefined)
  }

  const commitValue = (next: string): void => {
    const input = rootRef.current?.querySelector('input')

    if (!input || disabled || readOnly) return

    // Use the native setter so React's change event observes the committed value.
    const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')

    descriptor?.set?.call(input, next)

    input.dispatchEvent(new Event('input', { bubbles: true }))

    if (valueProp === undefined) setValue(next)

    input.focus({ preventScroll: true })

    close()
  }

  const selectOption = (option: ResolvedComboboxOption): void => {
    if (option.disabled) return

    commitValue(option.value)
  }

  const navigate = (key: string): void => {
    setOpen(true)

    const enabled = visibleOptions.filter(option => !option.disabled)
    const index = expanded ? findActiveIndex(enabled, activeValue) : -1
    let next = (index + 1) % enabled.length

    if (key === 'ArrowUp') {
      next = index < 0 ? enabled.length - 1 : (index - 1 + enabled.length) % enabled.length
    }

    setActiveValue(enabled[next]?.value)
  }

  const commitActive = (event: KeyboardEvent<HTMLInputElement>): void => {
    const option = visibleOptions[activeIndex]

    if (!expanded || option === undefined || option.disabled) return

    event.preventDefault()

    selectOption(option)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    onKeyDown?.(event)

    if (ignoresComboboxKeyboard(event, composingRef.current) || disabled || readOnly) return

    switch (event.key) {
      case 'Escape':
        if (!expanded) return

        event.preventDefault()

        close()

        break

      case 'ArrowDown':
        event.preventDefault()

        navigate(event.key)

        break

      case 'ArrowUp':
        event.preventDefault()

        navigate(event.key)

        break

      case 'Enter':
        commitActive(event)

        break
    }
  }

  useEffect(() => {
    const option = activeId ? rootRef.current?.ownerDocument.getElementById(activeId) : null

    if (typeof option?.scrollIntoView === 'function') option.scrollIntoView({ block: 'nearest' })
  }, [activeId])

  // biome-ignore lint/correctness/useExhaustiveDependencies: the form prop changes which form resets the input.
  useEffect(() => {
    const input = rootRef.current?.querySelector('input')
    const owner = input?.form
    let active = true
    let resetTimer: ReturnType<typeof globalThis.setTimeout> | undefined

    const reset = (event: Event) => {
      globalThis.clearTimeout(resetTimer)

      resetTimer = globalThis.setTimeout(() => {
        if (!active || event.defaultPrevented || !input?.isConnected) return

        if (valueProp === undefined) setValue(String(defaultValue ?? ''))

        setOpen(false)

        setActiveValue(undefined)
      })
    }

    owner?.addEventListener('reset', reset)

    return () => {
      active = false

      globalThis.clearTimeout(resetTimer)

      owner?.removeEventListener('reset', reset)
    }
  }, [defaultValue, form, valueProp])

  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions lint/a11y/noStaticElementInteractions: the wrapper handles focus leaving its input and listbox; it is not itself interactive.
    <div
      className={composeClassName('ui-combobox', wrapperClassName)}
      data-ui-combobox
      onBlur={event => {
        const nextTarget = event.relatedTarget

        if (!nextTarget || !event.currentTarget.contains(nextTarget)) {
          close()
        }
      }}
      ref={rootRef}
    >
      {label && (
        <label className="ui-label" htmlFor={inputId} id={`${inputId}-label`}>
          {label}
        </label>
      )}
      <input
        {...props}
        aria-autocomplete="list"
        aria-controls={list}
        aria-expanded={listOpen}
        aria-activedescendant={activeId}
        className={composeClassName('ui-input', className)}
        id={inputId}
        disabled={disabled}
        form={form}
        readOnly={readOnly}
        role="combobox"
        type={type}
        value={renderedValue}
        onBlur={onBlur}
        onChange={event => {
          if (valueProp === undefined) {
            setValue(event.currentTarget.value)
          }

          setActiveValue(undefined)

          setOpen(true)

          onChange?.(event)
        }}
        onFocus={event => {
          if (!disabled && !readOnly) setOpen(true)

          onFocus?.(event)
        }}
        onKeyDown={handleKeyDown}
        onCompositionStart={event => {
          composingRef.current = true

          props.onCompositionStart?.(event)
        }}
        onCompositionEnd={event => {
          composingRef.current = false

          props.onCompositionEnd?.(event)
        }}
      />
      {canClear && (
        <Button
          aria-label={clearLabel}
          className="ui-combobox__clear"
          data-ui-combobox-clear
          onClick={() => {
            commitValue('')
          }}
          onMouseDown={event => {
            event.preventDefault()
          }}
          size="icon"
          variant="ghost"
        >
          {renderIconSvg(X, 'ui-combobox__clear-icon')}
        </Button>
      )}
      <div
        className="ui-combobox__list"
        hidden={!listOpen}
        id={list}
        role="listbox"
        aria-label={props['aria-label']}
        aria-labelledby={props['aria-labelledby'] ?? (label ? `${inputId}-label` : undefined)}
      >
        {visibleOptions.map((option, index) => (
          <button
            id={`${list}-option-${index}`}
            aria-selected={activeId === `${list}-option-${index}`}
            aria-disabled={option.disabled ? true : undefined}
            data-ui-combobox-option
            data-value={option.value}
            key={option.value}
            role="option"
            tabIndex={-1}
            type="button"
            onClick={() => {
              selectOption(option)
            }}
            onMouseDown={event => {
              event.preventDefault()
            }}
          >
            {option.label}
          </button>
        ))}
      </div>
      {hasEmptyMessage && (
        <div className="ui-combobox__empty" data-state={showEmpty ? 'open' : 'closed'} role="status">
          {showEmpty ? emptyMessage : null}
        </div>
      )}
    </div>
  )
}
