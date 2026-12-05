'use client'

import {
  formatLumenInlineEditLabel,
  getLumenInlineEditValidationMessage,
  type LumenHeadingLevel,
  type LumenInlineEditLabels,
  normalizeLumenInlineEditValue,
  resolveLumenHeadingLevel,
  resolveLumenInlineEditLabels
} from '@santi020k/lumen-core'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import {
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore
} from 'react'

import { Button } from './editorial-controls.js'
import { Field, FieldError } from './form-primitives.js'
import { Label } from './label.js'
import { Input, Textarea } from './server-components.js'

export interface InlineEditChangeDetails {
  /** The `name` prop, or an empty string. */
  name: string
  previousValue: string
  /**
   * Keeps the editor open with focus in the field. Call it before `onValueChange` returns; a later
   * call has no effect.
   */
  preventDefault: () => void
}

export interface InlineEditProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'defaultValue' | 'onChange'> {
  /** The initial committed value when `value` is not set. */
  defaultValue?: string
  /** Renders the read-mode value as a heading of this level. Values clamp to 1-6. */
  headingLevel?: LumenHeadingLevel
  /** Names the field, its Edit button, and the saved announcement. */
  label: string
  /** Overrides button text and the saved announcement. `{label}` becomes the field label. */
  labels?: Partial<LumenInlineEditLabels>
  maxLength?: number
  /** Edits with a Textarea. Enter adds a line; Control or Command with Enter saves. */
  multiline?: boolean
  /** The field's form name, also passed to `onValueChange` as `details.name`. */
  name?: string
  /** Receives the trimmed value after a valid save that changed it. */
  onValueChange?: (value: string, details: InlineEditChangeDetails) => void
  /** Applies to the single-line field only. */
  pattern?: string
  /** Hint in the empty field, also shown muted in read mode while the value is empty. */
  placeholder?: string
  required?: boolean
  /** The committed value. Setting it makes the component controlled. */
  value?: string
}

type FocusRequest = 'control' | 'trigger'

const subscribeNothing = (): (() => void) => () => undefined

/**
 * Shows one value as text with an Edit button that swaps in a labelled field with Save and Cancel.
 * Lumen trims and validates the value, then asks the host through `onValueChange`; persistence stays
 * in the application.
 */
export const InlineEdit = ({
  className,
  defaultValue,
  headingLevel,
  id,
  label,
  labels: labelOverrides,
  maxLength,
  multiline = false,
  name,
  onValueChange,
  pattern,
  placeholder,
  required = false,
  value,
  ...props
}: InlineEditProps) => {
  const generatedId = useId()
  const baseId = id || generatedId
  const controlId = `${baseId}-control`
  const errorId = `${baseId}-error`
  const labels = resolveLumenInlineEditLabels(labelOverrides)
  const controlled = typeof value === 'string'
  const [uncontrolledValue, setUncontrolledValue] = useState(() =>
    typeof defaultValue === 'string' ? defaultValue : ''
  )
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState('')
  // False for the server render and hydration, so Edit stays hidden until the component can run.
  const enhanced = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false
  )
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const focusRequestRef = useRef<FocusRequest | null>(null)
  const committed = typeof value === 'string' ? value : uncontrolledValue
  const invalid = error !== null
  const ValueTag = headingLevel === undefined ? 'span' : (`h${resolveLumenHeadingLevel(headingLevel, 2)}` as const)

  const getControl = (): HTMLInputElement | HTMLTextAreaElement | null =>
    multiline ? textareaRef.current : inputRef.current

  // Focus moves after React shows the part that receives it: the field on open, Edit on close.
  useEffect(() => {
    const request = focusRequestRef.current

    if (request === null) return

    focusRequestRef.current = null

    if (request === 'trigger') {
      triggerRef.current?.focus()

      return
    }

    const control = getControl()

    if (!control) return

    control.focus()

    if (multiline) control.setSelectionRange(control.value.length, control.value.length)
    else control.select()
  })

  const focusWasInEditor = (): boolean => {
    const root = rootRef.current

    if (!root) return false

    const { activeElement, body } = root.ownerDocument

    // Safari leaves a pressed button unfocused, so an empty focus also came from the editor. Focus
    // elsewhere on the page, such as a host's Undo button, stays where it is.
    return !activeElement || activeElement === body || root.contains(activeElement)
  }

  const close = (): void => {
    if (focusWasInEditor()) focusRequestRef.current = 'trigger'

    setEditing(false)

    setError(null)
  }

  const open = (): void => {
    if (editing) return

    focusRequestRef.current = 'control'

    setDraft(committed)

    setError(null)

    setStatus('')

    setEditing(true)
  }

  const cancel = (): void => {
    if (editing) close()
  }

  const reportInvalid = (control: HTMLInputElement | HTMLTextAreaElement): void => {
    const message = getLumenInlineEditValidationMessage(control, rootRef.current)

    setError(message)

    // Moving focus reads the field and its error; a field that already has focus needs the status.
    if (control.ownerDocument.activeElement === control) setStatus(message)
    else control.focus()
  }

  const save = (): void => {
    const control = getControl()

    if (!editing || !control) return

    const next = normalizeLumenInlineEditValue(control.value)

    // Validate the trimmed text, so whitespace alone fails `required`.
    if (control.value !== next) control.value = next

    setDraft(next)

    if (!control.checkValidity()) {
      reportInvalid(control)

      return
    }

    if (next === committed) {
      close()

      return
    }

    const decision = { prevented: false }

    onValueChange?.(next, {
      name: name ?? '',
      previousValue: committed,
      preventDefault: () => {
        decision.prevented = true
      }
    })

    if (decision.prevented) {
      control.focus()

      return
    }

    if (!controlled) setUncontrolledValue(next)

    close()

    setStatus(formatLumenInlineEditLabel(labels.saved, label))
  }

  const updateDraft = (next: string): void => {
    setDraft(next)

    if (invalid) setError(null)
  }

  const handleEditorKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (!editing || event.nativeEvent.isComposing) return

    if (event.key === 'Escape') {
      // Escape closes only the editor, not a dialog or popover around it.
      event.preventDefault()

      event.stopPropagation()

      cancel()

      return
    }

    if (event.key !== 'Enter' || event.target !== getControl()) return

    // A multiline field keeps Enter for new lines; Control or Command with Enter saves.
    if (multiline && !event.ctrlKey && !event.metaKey) return

    event.preventDefault()

    save()
  }

  const fieldValue = editing ? draft : committed

  return (
    <div
      {...props}
      className={composeClassName('ui-inline-edit', className)}
      data-slot="inline-edit"
      data-state={editing ? 'editing' : 'reading'}
      data-ui-inline-edit=""
      data-ui-owner="react"
      id={baseId}
      ref={rootRef}
    >
      <div className="ui-inline-edit__view" data-slot="inline-edit-view" hidden={editing}>
        <ValueTag
          className="ui-inline-edit__value"
          data-empty={committed ? undefined : ''}
          data-slot="inline-edit-value"
        >
          {committed || placeholder}
        </ValueTag>
        <Button
          className="ui-inline-edit__trigger"
          data-slot="inline-edit-trigger"
          hidden={!enhanced}
          onClick={open}
          ref={triggerRef}
          size="sm"
          variant="outline"
        >
          {formatLumenInlineEditLabel(labels.edit, label)}
        </Button>
      </div>
      <Field
        className="ui-inline-edit__editor"
        controlId={controlId}
        data-slot="inline-edit-editor"
        hidden={!editing}
        invalid={invalid}
        onKeyDown={handleEditorKeyDown}
      >
        <Label data-slot="inline-edit-label" htmlFor={controlId}>
          {label}
        </Label>
        {multiline ? (
          <Textarea
            aria-describedby={errorId}
            aria-invalid={invalid || undefined}
            data-slot="inline-edit-control"
            id={controlId}
            maxLength={maxLength}
            name={name}
            onChange={event => {
              updateDraft(event.currentTarget.value)
            }}
            placeholder={placeholder}
            ref={textareaRef}
            required={required}
            rows={3}
            value={fieldValue}
          />
        ) : (
          <Input
            aria-describedby={errorId}
            aria-invalid={invalid || undefined}
            data-slot="inline-edit-control"
            id={controlId}
            maxLength={maxLength}
            name={name}
            onChange={event => {
              updateDraft(event.currentTarget.value)
            }}
            pattern={pattern}
            placeholder={placeholder}
            ref={inputRef}
            required={required}
            value={fieldValue}
          />
        )}
        <FieldError data-slot="inline-edit-error" id={errorId} message={error} />
        <div className="ui-inline-edit__actions" data-slot="inline-edit-actions">
          <Button
            data-slot="inline-edit-save"
            onClick={() => {
              save()
            }}
          >
            {labels.save}
          </Button>
          <Button data-slot="inline-edit-cancel" onClick={cancel} variant="outline">
            {labels.cancel}
          </Button>
        </div>
      </Field>
      <span aria-atomic="true" aria-live="polite" className="ui-sr-only" data-slot="inline-edit-status" role="status">
        {status}
      </span>
    </div>
  )
}
