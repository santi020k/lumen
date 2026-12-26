'use client'

import { composeClassName, type LumenComboboxMode, resolveLumenComboboxMode } from '@santi020k/lumen-core'
import { X } from '@santi020k/lumen-core/component-icons'
import {
  type ComponentPropsWithoutRef,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react'

import { Button } from './editorial-controls.js'
import { useFloatingPanel } from './floating-panel.js'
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

// A single select resolves a value to its first option, even if that option is disabled.
const uniqueNativeOptions = (options: readonly ResolvedComboboxOption[]): readonly ResolvedComboboxOption[] => {
  const byValue = new Map<string, ResolvedComboboxOption>()

  for (const option of options) {
    const previous = byValue.get(option.value)
    if (!previous || (previous.disabled && !option.disabled)) byValue.set(option.value, option)
  }

  return [...byValue.values()]
}

const isNativeChoice = (options: readonly ResolvedComboboxOption[], value: string): boolean =>
  value === '' || options.some(option => !option.disabled && option.value === value)

// Matches the Astro runtime: the query filters by label or value, ignoring case.
const matchesComboboxQuery = (option: ComboboxOption, query: string): boolean =>
  !query || option.label.trim().toLowerCase().includes(query) || option.value.toLowerCase().includes(query)

// Select mode shows the chosen option's label, or the value itself when no option carries it.
const comboboxLabelFor = (options: readonly ResolvedComboboxOption[], value: string): string =>
  value === '' ? '' : (options.find(option => option.value === value)?.label ?? value)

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
  /**
   * `text` (default) keeps free text: the field submits what it shows. `select` makes the field
   * choose an option: it shows the option's label, a hidden input submits the option's value under
   * `name`, typed text reverts when the list closes, and emptying the text clears the choice.
   * `value` and `defaultValue` then hold the option value, and `onChange` reports only typing.
   */
  mode?: LumenComboboxMode
  /** Called with the new value: the text in text mode, the chosen option's value in select mode. */
  onValueChange?: ((value: string) => void) | undefined
  /** Strings, or `{ value, label, disabled }` objects. Choosing an option writes its value. */
  options?: readonly (ComboboxOption | string)[]
  /** In select mode, delegate form submission and constraint validation to a native select. */
  nativeSelect?: Omit<
    ComponentPropsWithRef<'select'>,
    'children' | 'defaultValue' | 'value' | 'multiple' | 'size' | 'name' | 'required' | 'disabled' | 'form'
  >
  /** An empty catalog can have different copy from a search with no matches. */
  noOptionsMessage?: ReactNode
  /** Optional application filtering, for example to ignore accents. */
  filterOption?: (option: ComboboxOption, query: string) => boolean
  /** Commit a unique exact label on Enter or focus leaving the control. */
  commitExact?: boolean | ((options: readonly ComboboxOption[], query: string) => ComboboxOption | undefined)
  wrapperClassName?: string
}

export const Combobox = ({
  autoComplete,
  className,
  clearLabel,
  commitExact = false,
  defaultValue,
  disabled,
  emptyMessage,
  filterOption,
  nativeSelect,
  noOptionsMessage,
  readOnly,
  form,
  id,
  label,
  list,
  mode: modeProp,
  name,
  onBlur,
  onChange,
  onFocus,
  onKeyDown,
  onValueChange,
  options: rawOptions = emptyOptions,
  type = 'text',
  value: valueProp,
  wrapperClassName,
  ...props
}: ComboboxProps) => {
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const emptyRef = useRef<HTMLDivElement>(null)
  const inputId = id ?? `${list}-input`
  const rootRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [activeValue, setActiveValue] = useState<string>()
  const composingRef = useRef(false)
  const selecting = resolveLumenComboboxMode(modeProp) === 'select'
  // Text mode: the text. Select mode: the chosen option's value.
  const [value, setValue] = useState(() => String(defaultValue ?? ''))
  // Select mode: the text typed since the list last closed, or undefined while the field shows the choice.
  const [draft, setDraft] = useState<string>()
  const native = selecting ? nativeSelect : undefined
  const usesNativeSelect = Boolean(native)
  const options = useMemo(() => {
    const resolved = resolveComboboxOptions(rawOptions)
    return usesNativeSelect ? uniqueNativeOptions(resolved) : resolved
  }, [rawOptions, usesNativeSelect])
  const selection = String(valueProp ?? value)
  const chosen = native && !isNativeChoice(options, selection) ? '' : selection
  const renderedValue = selecting ? (draft ?? comboboxLabelFor(options, chosen)) : (valueProp ?? value)
  const query = String(selecting ? (draft ?? '') : renderedValue)
    .trim()
    .toLowerCase()

  const visibleOptions = useMemo(
    () => options.filter(option => !query || (filterOption ?? matchesComboboxQuery)(option, query)),
    [options, filterOption, query]
  )

  const activeIndex = findActiveIndex(visibleOptions, activeValue)
  const expanded = comboboxIsExpanded(open, disabled, readOnly)
  const activeId = comboboxActiveId(list, expanded, activeIndex)
  const message = options.length ? emptyMessage : (noOptionsMessage ?? emptyMessage)
  const hasEmptyMessage = hasVisibleContent(message)
  // With a message, a query that matches nothing replaces the empty listbox with a status popup.
  const showEmpty =
    hasEmptyMessage && expanded && (query !== '' || hasVisibleContent(noOptionsMessage)) && visibleOptions.length === 0
  const listOpen = expanded && !showEmpty

  const canClear = hasAccessibleName(clearLabel) && String(renderedValue) !== '' && !disabled && !readOnly

  const exactMatch = () => {
    if (!commitExact || !selecting || !query) return

    if (typeof commitExact === 'function') {
      const option = commitExact(visibleOptions, query)
      return visibleOptions.find(candidate => !candidate.disabled && candidate.value === option?.value)
    }

    const matches = visibleOptions.filter(option => !option.disabled && option.label.trim().toLowerCase() === query)

    return matches.length === 1 ? matches[0] : undefined
  }

  const changeSelection = (next: string): void => {
    if (chosen === next || disabled || readOnly) return

    if (usesNativeSelect) {
      const select = rootRef.current?.querySelector<HTMLSelectElement>('select[data-ui-combobox-value]')
      if (select) {
        select.value = next
        select.dispatchEvent(new Event('change', { bubbles: true }))
        return
      }
    }

    if (valueProp === undefined) setValue(next)
    onValueChange?.(next)
  }

  const close = (commit = false): void => {
    setOpen(false)

    setActiveValue(undefined)

    if (!selecting || draft === undefined) return

    // Select mode: emptied text clears the choice; any other typed text reverts to the chosen label.
    setDraft(undefined)

    const exact = commit ? exactMatch() : undefined

    if (exact) changeSelection(exact.value)
    else if (draft.trim() === '') changeSelection('')
  }

  useFloatingPanel(usesNativeSelect && listOpen, inputRef, listRef, close, {})
  useFloatingPanel(usesNativeSelect && showEmpty, inputRef, emptyRef, close, {})

  const choose = (next: string): void => {
    if (disabled || readOnly) return

    rootRef.current?.querySelector('input')?.focus({ preventScroll: true })

    changeSelection(next)
    setDraft(undefined)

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

    if (selecting) choose(option.value)
    else commitValue(option.value)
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
    const option = visibleOptions[activeIndex] ?? exactMatch()

    if (!expanded) return

    if (option === undefined || option.disabled) {
      // Select mode reverts typed text, then lets Enter submit the form as usual.
      if (selecting) close()

      return
    }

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

        const next = String(valueProp ?? defaultValue ?? '')
        if (valueProp === undefined) setValue(next)
        const select = rootRef.current?.querySelector<HTMLSelectElement>('select[data-ui-combobox-value]')
        if (select) {
          select.value = Array.from(select.options).some(option => !option.disabled && option.value === next)
            ? next
            : ''
        }

        setDraft(undefined)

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
      data-mode={selecting ? 'select' : undefined}
      data-ui-combobox
      data-ui-owner="react"
      onBlur={event => {
        const nextTarget = event.relatedTarget

        if (!nextTarget || !event.currentTarget.contains(nextTarget)) {
          close(true)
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
        ref={inputRef}
        required={native ? undefined : props.required}
        aria-required={native && props.required ? true : props['aria-required']}
        aria-autocomplete="list"
        aria-controls={list}
        aria-expanded={listOpen}
        aria-activedescendant={activeId}
        autoComplete={selecting ? 'off' : autoComplete}
        className={composeClassName('ui-input', className)}
        id={inputId}
        disabled={disabled}
        form={form}
        name={selecting ? undefined : name}
        readOnly={readOnly}
        role="combobox"
        type={type}
        value={renderedValue}
        onBlur={onBlur}
        onClick={event => {
          props.onClick?.(event)
          if (native && !event.defaultPrevented && !disabled && !readOnly) setOpen(true)
        }}
        onChange={event => {
          const next = event.currentTarget.value

          if (selecting) {
            setDraft(next)
          } else {
            if (valueProp === undefined) setValue(next)

            onValueChange?.(next)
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
            if (selecting) choose('')
            else commitValue('')
          }}
          onKeyDown={event => {
            if (event.key !== 'Escape' || !expanded || ignoresComboboxKeyboard(event, composingRef.current)) return

            event.preventDefault()

            rootRef.current?.querySelector('input')?.focus({ preventScroll: true })

            close()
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
      {native && (
        <select
          {...native}
          className={composeClassName('ui-combobox__native', native.className)}
          data-ui-combobox-value
          tabIndex={-1}
          aria-hidden="true"
          aria-label={native['aria-label'] ?? props['aria-label']}
          aria-labelledby={
            native['aria-labelledby'] ?? props['aria-labelledby'] ?? (label ? `${inputId}-label` : undefined)
          }
          form={form}
          name={name}
          disabled={disabled}
          required={props.required && !readOnly}
          value={chosen}
          onFocus={event => {
            native.onFocus?.(event)
            inputRef.current?.focus()
          }}
          onInvalid={event => {
            native.onInvalid?.(event)
            if (event.defaultPrevented) return
            event.preventDefault()
            inputRef.current?.focus()
          }}
          onChange={event => {
            const next = event.currentTarget.value
            if (disabled || readOnly || !isNativeChoice(options, next)) {
              event.currentTarget.value = chosen
              return
            }
            if (valueProp === undefined) setValue(next)
            setDraft(undefined)
            if (next !== chosen) onValueChange?.(next)
            native.onChange?.(event)
          }}
        >
          {/* A required single select treats only its first option as the empty placeholder. */}
          <option hidden value="">
            {options.find(option => option.value === '')?.label ?? props.placeholder}
          </option>
          {options.map(option =>
            option.value === '' ? null : (
              <option key={option.value} disabled={option.disabled} value={option.value}>
                {option.label}
              </option>
            )
          )}
        </select>
      )}
      {selecting && !native && (
        <input data-ui-combobox-value disabled={disabled} form={form} name={name} type="hidden" value={chosen} />
      )}
      <div
        ref={listRef}
        className="ui-combobox__list"
        data-state={listOpen ? 'open' : 'closed'}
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
        <div ref={emptyRef} className="ui-combobox__empty" data-state={showEmpty ? 'open' : 'closed'} role="status">
          {showEmpty ? message : null}
        </div>
      )}
    </div>
  )
}
