'use client'

import { type RefObject, useId, useLayoutEffect, useRef, useState } from 'react'

import { ChangeSummary } from './change-summary.js'
import { Alert, Button, Field, FieldError, Form, Input, Label, Stack } from './components.js'
import { type LumenRecordCommand, type LumenRecordEditorOptions, useLumenRecordEditor } from './record-editor-state.js'
import { reportLumenError } from './report-error.js'
import type { LumenReviewResult } from './review-workflow.js'

const english = {
  review: 'Review changes',
  confirm: 'Save changes',
  edit: 'Continue editing',
  discard: 'Discard changes',
  reload: 'Discard draft and load latest record',
  success: 'Changes saved',
  close: 'Close editor',
  conflict: 'This record changed elsewhere. Reload the latest record before saving.',
  unavailable: 'This record is no longer available. Your draft is retained; saving is disabled.',
  uncertain: 'The save outcome is unknown. Check its status before trying again.',
  check: 'Check save status',
  checkFailed: 'The status check failed. Your draft is retained; try the status check again.',
  before: 'Before',
  after: 'After',
  changed: 'Changed',
  unchanged: 'Unchanged'
}

export interface RecordEditorProps extends Omit<LumenRecordEditorOptions, 'uncertainMessage' | 'conflictMessage'> {
  label: string
  labels?: Partial<typeof english>
  onClose?: () => void
  reconcile?: (command: LumenRecordCommand) => Promise<Exclude<LumenReviewResult, { status: 'uncertain' }>>
}

type RecordEditorState = ReturnType<typeof useLumenRecordEditor>

interface EditorPresentation {
  editor: RecordEditorState
  text: typeof english
}

const RecordFeedback = ({
  editor,
  text,
  feedbackRef,
  checkFailed
}: EditorPresentation & {
  feedbackRef: RefObject<HTMLElement | null>
  checkFailed: boolean
}) => (
  <section ref={feedbackRef} tabIndex={-1} aria-label={text.review}>
    {editor.proposal && editor.status !== 'success' && (
      <ChangeSummary
        items={editor.changes}
        label={text.review}
        beforeLabel={text.before}
        afterLabel={text.after}
        changedLabel={text.changed}
        unchangedLabel={text.unchanged}
      />
    )}
    {(editor.status === 'failure' || editor.status === 'uncertain') && (
      <Alert variant="warning" role="alert">
        {editor.message}
      </Alert>
    )}
    {editor.status === 'success' && (
      <Alert variant="success" role="status">
        {text.success}
      </Alert>
    )}
    {checkFailed && (
      <Alert role="alert" variant="warning">
        {text.checkFailed}
      </Alert>
    )}
  </section>
)

const RecordActions = ({
  editor,
  text,
  formRef,
  check,
  checkPending,
  canCheck,
  onClose
}: EditorPresentation & {
  formRef: RefObject<HTMLFormElement | null>
  check: () => Promise<void>
  checkPending: boolean
  canCheck: boolean
  onClose: (() => void) | undefined
}) => {
  const canConfirm = ['review', 'failure', 'pending'].includes(editor.status)
  const canEdit = ['review', 'failure'].includes(editor.status)
  const canClose = editor.status === 'success' && Boolean(onClose)

  return (
    <Stack direction="horizontal" gap="related" wrap>
      {editor.status === 'editing' && (
        <Button type="submit" disabled={!editor.dirty || editor.conflict}>
          {text.review}
        </Button>
      )}
      {canConfirm && (
        <Button
          type="button"
          disabled={editor.locked || editor.conflict}
          loading={editor.status === 'pending'}
          onClick={event => {
            const { ownerDocument } = event.currentTarget

            editor.confirm().catch((error: unknown) => {
              reportLumenError(error, ownerDocument)
            })
          }}
        >
          {text.confirm}
        </Button>
      )}
      {canEdit && (
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            editor.edit()

            formRef.current?.querySelector('input')?.focus()
          }}
        >
          {text.edit}
        </Button>
      )}
      {canCheck && (
        <Button
          type="button"
          disabled={checkPending}
          loading={checkPending}
          onClick={event => {
            const { ownerDocument } = event.currentTarget

            check().catch((error: unknown) => {
              reportLumenError(error, ownerDocument)
            })
          }}
        >
          {text.check}
        </Button>
      )}
      {editor.status !== 'success' && (
        <Button
          type="button"
          variant="outline"
          disabled={editor.locked}
          onClick={() => {
            editor.reset()

            onClose?.()
          }}
        >
          {text.discard}
        </Button>
      )}
      {canClose && (
        <Button type="button" onClick={onClose}>
          {text.close}
        </Button>
      )}
    </Stack>
  )
}

export const RecordEditor = ({ labels, onClose, reconcile, label, ...options }: RecordEditorProps) => {
  const text = { ...english, ...labels }
  const editor = useLumenRecordEditor({ ...options, uncertainMessage: text.uncertain, conflictMessage: text.conflict })
  const id = useId()
  const feedbackRef = useRef<HTMLElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const checkingRef = useRef(false)
  const [checkPending, setCheckPending] = useState(false)
  const [checkFailed, setCheckFailed] = useState(false)
  const mountedRef = useRef(false)

  useLayoutEffect(() => {
    mountedRef.current = true

    return () => {
      mountedRef.current = false
    }
  }, [])

  useLayoutEffect(() => {
    if (
      editor.status === 'review' ||
      editor.status === 'failure' ||
      editor.status === 'uncertain' ||
      editor.status === 'success'
    )
      feedbackRef.current?.focus()
  }, [editor.status])

  useLayoutEffect(() => {
    const name = Object.keys(editor.errors).find(key => editor.errors[key])
    const control = name ? formRef.current?.elements.namedItem(name) : undefined

    if (control instanceof HTMLElement) control.focus()
  }, [editor.errors])

  const check = async () => {
    if (!reconcile || !editor.proposal || checkingRef.current) return

    checkingRef.current = true

    setCheckPending(true)

    setCheckFailed(false)

    try {
      const result = await reconcile(editor.proposal)

      if (mountedRef.current) editor.reconcile(result)
    } catch {
      if (mountedRef.current) setCheckFailed(true)
    } finally {
      checkingRef.current = false

      if (mountedRef.current) setCheckPending(false)
    }
  }

  return (
    <Form
      ref={formRef}
      aria-label={label}
      enhance={false}
      aria-busy={editor.locked}
      onSubmit={event => {
        event.preventDefault()

        if (!event.currentTarget.reportValidity()) return

        editor.review()
      }}
    >
      <Stack gap="group">
        <fieldset disabled={editor.locked || editor.status === 'success'}>
          <legend>{label}</legend>
          <Stack gap="related">
            {options.fields.map((field, index) => (
              <Field key={field.key} controlId={`${id}-${index}`}>
                <Label htmlFor={`${id}-${index}`}>{field.label}</Label>
                <Input
                  id={`${id}-${index}`}
                  name={field.key}
                  required={field.required}
                  maxLength={field.maxLength}
                  value={editor.draft[field.key] ?? ''}
                  aria-invalid={Boolean(editor.errors[field.key])}
                  aria-describedby={editor.errors[field.key] ? `${id}-${index}-error` : undefined}
                  onChange={event => {
                    editor.setValue(field.key, event.currentTarget.value)
                  }}
                />
                {editor.errors[field.key] && (
                  <FieldError id={`${id}-${index}-error`}>{editor.errors[field.key]}</FieldError>
                )}
              </Field>
            ))}
          </Stack>
        </fieldset>
        {editor.conflict && editor.status !== 'success' && (
          <Alert variant="warning" role="alert">
            {options.available === false ? text.unavailable : text.conflict}
            <Button
              hidden={options.available === false}
              disabled={editor.locked}
              type="button"
              onClick={() => {
                editor.reset()
              }}
            >
              {text.reload}
            </Button>
          </Alert>
        )}
        <RecordFeedback editor={editor} text={text} feedbackRef={feedbackRef} checkFailed={checkFailed} />
        <RecordActions
          editor={editor}
          text={text}
          formRef={formRef}
          check={check}
          checkPending={checkPending}
          canCheck={editor.status === 'uncertain' && Boolean(reconcile)}
          onClose={onClose}
        />
      </Stack>
    </Form>
  )
}
