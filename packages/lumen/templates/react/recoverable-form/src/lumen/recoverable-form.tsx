'use client'

import './recoverable-form.css'

import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Descriptions,
  ErrorSummary,
  Field,
  FieldError,
  Form,
  Input,
  Label,
  type LumenFormControl,
  type LumenFormIssue,
  RadioGroup,
  Stepper,
  Textarea,
  useLumenAsyncCheck,
  useLumenBeforeUnload,
  useLumenFormSteps,
  useLumenFormWorkflow
} from '@santi020k/lumen-react'
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react'

import {
  createDraftStore,
  createLatestRequestGuard,
  type DraftStorage,
  type DraftValues,
  getBrowserDraftStorage,
  hasDraftContent,
  pickDraftValues,
  type RecoverableDraft,
  readFormText
} from './recoverable-form-model.js'

export interface ProjectRequestValues {
  contactEmail: string
  projectName: string
  summary: string
  timeline: string
}

export type ProjectNameAvailability = 'available' | 'taken'

export interface RecoverableFormProps {
  /** Turns on draft saving when no draft exists yet. People can still change it. Defaults to off. */
  defaultAutosave?: boolean
  /** Short kebab-case ID that keeps this form's draft apart from others on the same origin. */
  draftId?: string
  /**
   * Field names a draft may keep. Leave out anything personal or secret. Names that look like
   * credentials, payment, or contact details are never stored, even when listed here.
   */
  draftFields?: readonly string[]
  /** Drafts older than this are discarded. Defaults to seven days. */
  maxDraftAgeMs?: number
  /** Checks a project name on the server. The signal aborts when a newer check starts. */
  onCheckName?: (name: string, signal: AbortSignal) => Promise<ProjectNameAvailability>
  /** Lets your router block in-app navigation while there are unsaved changes. */
  onDirtyChange?: (dirty: boolean) => void
  /**
   * Sends the request. Reject to show a retry; report the real error before rejecting. The signal
   * aborts when a newer attempt starts or the form unmounts.
   */
  onSubmit?: (values: ProjectRequestValues, signal: AbortSignal) => Promise<void>
  /** Storage for drafts. Defaults to localStorage in the browser and nothing on the server. */
  storage?: DraftStorage
}

interface StepDefinition {
  description: string
  fields: readonly string[]
  id: string
  title: string
}

const steps: readonly StepDefinition[] = [
  { description: 'Name and goal', fields: ['projectName', 'summary'], id: 'project', title: 'Project' },
  { description: 'Timing and contact', fields: ['timeline', 'contactEmail'], id: 'details', title: 'Details' },
  { description: 'Check and send', fields: ['confirm'], id: 'review', title: 'Review' }
]

// The contact email is personal data, so the default allowlist leaves it out.
const defaultDraftFields = ['projectName', 'summary', 'timeline'] as const

const timelineOptions = [
  { label: 'This month', value: 'month' },
  { label: 'This quarter', value: 'quarter' },
  { label: 'No fixed date', value: 'flexible' }
] as const

const autosaveDelayMs = 600
const submitFailureMessage = 'Could not send the request. Your answers are still here. Try again in a moment.'

const delay = (milliseconds: number, signal: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, milliseconds)

    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)

        reject(new Error('The request was cancelled.'))
      },
      { once: true }
    )
  })

// Example stand-ins so the starter runs on its own. Pass your own handlers instead.
const exampleCheckName = async (name: string, signal: AbortSignal): Promise<ProjectNameAvailability> => {
  await delay(700, signal)

  return name.trim().toLowerCase() === 'atlas' ? 'taken' : 'available'
}

const exampleSubmit = async (attempt: number, signal: AbortSignal): Promise<void> => {
  await delay(900, signal)

  // The first attempt fails so the retry path is visible.
  if (attempt === 1) throw new Error('Example failure')
}

// Your own copy for each native constraint. An empty string means the control is valid.
const fieldMessage = (control: LumenFormControl): string => {
  if (control.name === 'projectName' && !control.value.trim()) return 'Enter a project name.'
  if (control.validity.valid) return ''

  if (control.validity.valueMissing) {
    switch (control.name) {
      case 'projectName':
        return 'Enter a project name.'
      case 'timeline':
        return 'Choose a timeline.'
      case 'contactEmail':
        return 'Enter an email address.'
      case 'confirm':
        return 'Confirm the details before sending.'
      default:
        return control.validationMessage
    }
  }

  if (control.validity.typeMismatch) return 'Enter an email address like name@example.com.'

  if (control.validity.tooLong) return 'Shorten this answer.'

  return control.validationMessage
}

const formatSavedAt = (timestamp: number): string =>
  new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(timestamp)

const readValues = (form: HTMLFormElement): ProjectRequestValues => {
  const data = new FormData(form)

  return {
    contactEmail: readFormText(data, 'contactEmail').trim(),
    projectName: readFormText(data, 'projectName').trim(),
    summary: readFormText(data, 'summary').trim(),
    timeline: readFormText(data, 'timeline')
  }
}

const readDraftValues = (form: HTMLFormElement, allowlist: readonly string[]): Record<string, string> => {
  const data = new FormData(form)
  const values: Record<string, string> = {}

  for (const name of allowlist) values[name] = readFormText(data, name)

  return pickDraftValues(values, allowlist)
}

// Writes restored text into the uncontrolled controls. Radios accept only one of their own values.
const applyDraftValues = (form: HTMLFormElement, values: DraftValues): void => {
  for (const [name, value] of Object.entries(values)) {
    const control = form.elements.namedItem(name)

    if (control instanceof RadioNodeList) {
      for (const node of Array.from(control)) {
        if (node instanceof HTMLInputElement) node.checked = node.value === value
      }
    } else if (
      control instanceof HTMLTextAreaElement ||
      (control instanceof HTMLInputElement && control.type === 'text')
    ) {
      control.value = value
    }
  }
}

const isControlInvalid = (form: HTMLFormElement, name: string): boolean => {
  const control = form.elements.namedItem(name)

  if (control instanceof RadioNodeList) {
    const first = control[0]

    return first instanceof HTMLInputElement && !first.validity.valid
  }

  return (control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement) && !control.validity.valid
}

// The first step holding an invalid answer, so a failed submission opens the step that needs work.
const firstInvalidStep = (form: HTMLFormElement, valueIssues: readonly LumenFormIssue[]): number =>
  steps.findIndex(step =>
    step.fields.some(name => isControlInvalid(form, name) || valueIssues.some(issue => issue.name === name))
  )

/**
 * A three-step project request that survives reloads. Drafts are opt-in, keep only allowlisted
 * non-sensitive fields, and are offered back with Restore and Discard instead of being applied
 * silently. Each step validates before moving on, and a failed send keeps every answer and offers a
 * retry that ignores responses from earlier attempts.
 */
const subscribe = () => () => undefined
const client = () => true
const server = () => false

const ProjectRequest = ({
  defaultAutosave = false,
  draftFields = defaultDraftFields,
  draftId = 'project-request',
  maxDraftAgeMs,
  onCheckName = exampleCheckName,
  onDirtyChange,
  onSubmit,
  storage
}: RecoverableFormProps) => {
  const id = useId()
  const attempts = useRef(0)
  const [review, setReview] = useState<ProjectRequestValues>()
  const nameIssue = useRef<{ value: string; message: string } | undefined>(undefined)

  const validateValues = useCallback(
    (form: HTMLFormElement): readonly LumenFormIssue[] => {
      const name = readFormText(new FormData(form), 'projectName').trim().toLowerCase()

      return name && nameIssue.current?.value === name
        ? [{ controlId: `${id}-projectName`, message: nameIssue.current.message, name: 'projectName' }]
        : []
    },
    [id]
  )

  const workflow = useLumenFormWorkflow({ validateControl: fieldMessage, validateValues })
  const { formRef } = workflow
  const validateStep = useCallback(
    (names: readonly string[]) => workflow.validate(formRef.current, names),
    [workflow, formRef]
  )
  const stepper = useLumenFormSteps(steps, validateStep)
  const currentStep = steps[stepper.index] ?? steps[0]

  // Key the store on the field names, not the array, so an inline allowlist does not re-offer a
  // draft on every render.
  const draftFieldsKey = defaultDraftFields.filter(name => draftFields.includes(name)).join('\n')
  const allowlist = useMemo(() => (draftFieldsKey ? draftFieldsKey.split('\n') : []), [draftFieldsKey])

  const draftStore = useMemo(
    () =>
      createDraftStore({
        allowlist,
        draftId,
        stepCount: steps.length,
        storage: storage ?? getBrowserDraftStorage(),
        ...(maxDraftAgeMs === undefined ? {} : { maxAgeMs: maxDraftAgeMs })
      }),
    [allowlist, draftId, maxDraftAgeMs, storage]
  )

  const hydrated = useSyncExternalStore(subscribe, client, server)
  const [storedDraft, setOfferedDraft] = useState<RecoverableDraft | undefined>(() => draftStore.read())
  const offeredDraft = hydrated ? storedDraft : undefined
  const [preference, setAutosave] = useState(defaultAutosave || Boolean(storedDraft))
  const autosave = hydrated ? preference : defaultAutosave
  const [savedAt, setSavedAt] = useState<number | undefined>()
  const [saveFailed, setSaveFailed] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitFailed, setSubmitFailed] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [cleanupFailed, setCleanupFailed] = useState(false)

  const submitGuard = useRef(createLatestRequestGuard())
  const busy = useRef(false)
  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const pendingFocus = useRef<'failure' | 'first-field' | 'step' | undefined>(undefined)
  const stepHeadingRefs = useRef<(HTMLHeadingElement | null)[]>([])
  const failureRef = useRef<HTMLElement>(null)
  const firstFieldRef = useRef<HTMLInputElement>(null)
  const checkNameRef = useRef(onCheckName)
  const successRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    checkNameRef.current = onCheckName
  }, [onCheckName])

  const nameCheck = useLumenAsyncCheck(
    useCallback((name: string, signal: AbortSignal) => checkNameRef.current(name, signal), [])
  )

  const dirty = workflow.dirty && !submitted

  // Reload and tab close ask first; in-app navigation uses onDirtyChange with your router.
  useLumenBeforeUnload(dirty)

  useEffect(() => {
    onDirtyChange?.(dirty)
  }, [dirty, onDirtyChange])

  useEffect(() => {
    const submitRequests = submitGuard.current

    return () => {
      submitRequests.cancel()

      clearTimeout(autosaveTimer.current)
    }
  }, [])

  useEffect(() => {
    if (submitted) successRef.current?.focus()
  }, [submitted])

  // Move focus only after the markup it targets has rendered.
  useEffect(() => {
    const target = pendingFocus.current

    if (!target) return

    pendingFocus.current = undefined

    if (target === 'failure') failureRef.current?.focus()
    else if (target === 'first-field') firstFieldRef.current?.focus()
    else stepHeadingRefs.current[stepper.index]?.focus()
  })

  const saveDraftNow = useCallback(
    (enabled = autosave) => {
      const form = formRef.current

      // Never overwrite a draft that is still waiting for Restore or Discard. While a send runs the
      // fields are disabled, FormData reads them as empty, and a save would erase the draft.
      if (!form || !enabled || offeredDraft || busy.current) return

      const now = Date.now()
      const values = readDraftValues(form, allowlist)
      const written = draftStore.write({ savedAt: now, step: stepper.index, values })

      setSaveFailed(!written)

      if (written) setSavedAt(hasDraftContent(values) ? now : undefined)
    },
    [allowlist, autosave, draftStore, formRef, offeredDraft, stepper.index]
  )

  useEffect(() => {
    if (!hydrated || !autosave || offeredDraft || submitted) return
    const flush = () => {
      clearTimeout(autosaveTimer.current)
      saveDraftNow()
    }
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
    }
  }, [hydrated, autosave, offeredDraft, submitted, saveDraftNow])

  const scheduleDraftSave = () => {
    if (!autosave || offeredDraft) return

    clearTimeout(autosaveTimer.current)

    autosaveTimer.current = setTimeout(saveDraftNow, autosaveDelayMs)
  }

  const toggleAutosave = (checked: boolean) => {
    setAutosave(checked)

    if (checked) {
      saveDraftNow(true)
      return
    }
    setOfferedDraft(undefined)

    clearTimeout(autosaveTimer.current)

    const removed = draftStore.clear()

    setSavedAt(undefined)

    setSaveFailed(false)

    setAnnouncement(
      removed
        ? 'Drafts are off. The saved draft was removed from this device.'
        : 'Drafts are off. Clear site data to remove the previous draft.'
    )
  }

  const restoreDraft = () => {
    const form = formRef.current

    if (!form || !offeredDraft) return

    applyDraftValues(form, offeredDraft.values)

    workflow.refresh(form)

    // Start at the first step so every restored answer is validated again on the way forward.
    stepper.goTo(steps[0]?.id ?? '')

    setOfferedDraft(undefined)

    setSavedAt(offeredDraft.savedAt)

    setAnnouncement('Draft restored. Check your answers, then continue.')

    pendingFocus.current = 'first-field'
  }

  const discardDraft = () => {
    if (!draftStore.clear()) {
      setAnnouncement('Could not remove this draft. Clear site data to remove it.')
      return
    }

    setOfferedDraft(undefined)

    setSavedAt(undefined)

    setAnnouncement('Draft discarded.')

    pendingFocus.current = 'first-field'
  }

  const goToStep = (move: () => boolean) => {
    if (!move()) {
      const invalid = formRef.current?.querySelector<HTMLElement>('fieldset:not([hidden]) input:invalid')
      invalid?.focus()
      return
    }

    pendingFocus.current = 'step'

    saveDraftNow()
  }

  const advance = async () => {
    const form = formRef.current
    const input = firstFieldRef.current
    if (!form || !input || submitting || offeredDraft || nameCheck.state.status === 'pending') return

    if (stepper.index === 0) {
      const value = input.value.trim()
      nameIssue.current = undefined
      if (!workflow.validate(form, ['projectName', 'summary'])) {
        input.focus()
        return
      }
      const result = await nameCheck.run(value)
      if (!formRef.current || input.value.trim() !== value) return
      if (result !== 'available') {
        nameIssue.current = {
          value: value.toLowerCase(),
          message:
            result === 'taken'
              ? 'That name is already in use. Choose another.'
              : 'Could not check this name. Try again.'
        }
        workflow.validate(form, ['projectName'])
        input.focus()
        return
      }
    } else {
      setReview(readValues(form))
    }
    goToStep(stepper.next)
  }

  const submit = async (form: HTMLFormElement) => {
    // Ignore activation while an attempt is still running.
    if (busy.current) return

    setSubmitFailed(false)

    if (!workflow.validate(form)) {
      const invalidStep = firstInvalidStep(form, validateValues(form))

      // The earlier step is hidden, so open it and move focus to its heading.
      if (invalidStep >= 0 && invalidStep < stepper.index) {
        stepper.goTo(steps[invalidStep]?.id ?? '')

        pendingFocus.current = 'step'
      }

      return
    }

    // Keep the latest answers in the draft before the fields lock, so a failed send can be recovered.
    clearTimeout(autosaveTimer.current)

    saveDraftNow()

    const request = submitGuard.current.begin()

    busy.current = true

    setSubmitting(true)

    try {
      if (onSubmit) await onSubmit(readValues(form), request.signal)
      else {
        attempts.current += 1
        await exampleSubmit(attempts.current, request.signal)
      }

      if (!request.isCurrent()) return

      clearTimeout(autosaveTimer.current)

      if (autosave) setCleanupFailed(!draftStore.clear())

      workflow.markSaved()

      setSubmitted(true)

      setAnnouncement('Request sent.')
    } catch {
      if (!request.isCurrent()) return

      setSubmitFailed(true)

      pendingFocus.current = 'failure'
    } finally {
      if (request.isCurrent()) {
        busy.current = false

        setSubmitting(false)
      }
    }
  }

  const draftHint =
    savedAt === undefined
      ? 'Save selected answers in this browser. Your email is never saved.'
      : `Draft saved at ${formatSavedAt(savedAt)}. Your email is never saved.`
  const titleId = `${id}-title`
  const stepFields = new Set(currentStep?.fields ?? [])
  const stepErrors = workflow.errors.filter(
    (issue, index, issues) => stepFields.has(issue.name) && issues.findIndex(item => item.name === issue.name) === index
  )
  const errorFor = (name: string) => workflow.errors.find(issue => issue.name === name)?.message
  const isLastStep = stepper.index === steps.length - 1
  const checkingName = nameCheck.state.status === 'pending'

  if (submitted) {
    return (
      <Card aria-labelledby={titleId} as="section" className="lumen-recoverable-form">
        <CardHeader>
          <CardTitle as="h2" ref={successRef} tabIndex={-1} id={titleId}>
            Request sent
          </CardTitle>
          <CardDescription>
            {cleanupFailed ? 'Clear site data to remove the saved draft.' : 'Thank you for your request.'}
          </CardDescription>
        </CardHeader>
        <p className="lumen-recoverable-form__status" role="status">
          {announcement}
        </p>
      </Card>
    )
  }

  return (
    <Card aria-labelledby={titleId} as="section" className="lumen-recoverable-form">
      <CardHeader>
        <CardTitle as="h2" id={titleId}>
          Request a project
        </CardTitle>
        <CardDescription>Three steps. Only the project summary is optional.</CardDescription>
      </CardHeader>
      <CardContent className="lumen-recoverable-form__body">
        {/* Outside the form so the preference never counts as an unsaved change. */}
        <div className="lumen-recoverable-form__autosave">
          <Label className="lumen-recoverable-form__toggle">
            <Checkbox
              aria-describedby={`${id}-autosave-hint`}
              checked={autosave}
              disabled={submitting}
              onChange={event => {
                toggleAutosave(event.currentTarget.checked)
              }}
            />
            Save a draft on this device
          </Label>
          <p className="lumen-recoverable-form__hint" id={`${id}-autosave-hint`}>
            {saveFailed ? 'This browser did not save the draft. Your answers stay here until you leave.' : draftHint}
          </p>
        </div>

        {offeredDraft ? (
          <Alert aria-labelledby={`${id}-draft-title`} className="lumen-recoverable-form__draft">
            <strong id={`${id}-draft-title`}>You have a saved draft</strong>
            <p>From {formatSavedAt(offeredDraft.savedAt)}. Restore it to continue, or discard it to start over.</p>
            <div className="lumen-recoverable-form__actions">
              <Button onClick={restoreDraft} size="sm">
                Restore draft
              </Button>
              <Button onClick={discardDraft} size="sm" variant="outline">
                Discard draft
              </Button>
            </div>
          </Alert>
        ) : null}

        <Stepper
          aria-label="Progress"
          currentStep={stepper.index}
          steps={steps.map(step => ({ description: step.description, title: step.title }))}
        />

        <Form
          {...workflow.formProps}
          aria-labelledby={titleId}
          className="lumen-recoverable-form__form"
          onInput={event => {
            workflow.formProps.onInput(event)

            scheduleDraftSave()
          }}
          onKeyDown={event => {
            if (
              !isLastStep &&
              event.key === 'Enter' &&
              !event.nativeEvent.isComposing &&
              event.target instanceof HTMLInputElement
            ) {
              event.preventDefault()
              advance().catch(reportError)
            }
          }}
          onSubmit={event => {
            event.preventDefault()

            if (!isLastStep) {
              advance().catch(reportError)

              return
            }

            submit(event.currentTarget).catch(reportError)
          }}
          status={submitting ? 'submitting' : 'idle'}
        >
          <ErrorSummary id={`${id}-errors`} errors={{ fields: [...stepErrors], form: [] }} heading="Check this step" />

          {submitFailed ? (
            <Alert
              className="lumen-recoverable-form__failure"
              ref={failureRef}
              role="alert"
              tabIndex={-1}
              variant="destructive"
            >
              <strong>Not sent</strong>
              <p>{submitFailureMessage}</p>
            </Alert>
          ) : null}

          {/* Every step stays in the form so FormData and validation see all answers. */}
          <fieldset
            disabled={submitting || Boolean(offeredDraft)}
            className="lumen-recoverable-form__step"
            hidden={stepper.index !== 0}
          >
            <legend className="lumen-recoverable-form__legend">
              <h3
                ref={node => {
                  stepHeadingRefs.current[0] = node
                }}
                tabIndex={-1}
              >
                Step 1 of 3: Project
              </h3>
            </legend>
            <Field controlId={`${id}-projectName`} invalid={Boolean(errorFor('projectName'))}>
              <Label htmlFor={`${id}-projectName`}>Project name</Label>
              <Input
                aria-describedby={`${id}-projectName-hint ${id}-projectName-error`}
                aria-invalid={errorFor('projectName') ? true : undefined}
                autoComplete="off"
                id={`${id}-projectName`}
                maxLength={80}
                name="projectName"
                onInput={() => {
                  nameCheck.cancel()
                  nameIssue.current = undefined
                }}
                ref={firstFieldRef}
                required
              />
              <p role="status" className="lumen-recoverable-form__hint" id={`${id}-projectName-hint`}>
                {checkingName ? 'Checking the name…' : 'Try “Atlas” to see a name that is already in use.'}
              </p>
              <FieldError id={`${id}-projectName-error`} message={errorFor('projectName')} />
            </Field>
            <Field controlId={`${id}-summary`} invalid={Boolean(errorFor('summary'))}>
              <Label htmlFor={`${id}-summary`}>What should it achieve?</Label>
              <Textarea
                aria-describedby={`${id}-summary-error`}
                aria-invalid={errorFor('summary') ? true : undefined}
                id={`${id}-summary`}
                maxLength={2000}
                name="summary"
              />
              <FieldError id={`${id}-summary-error`} message={errorFor('summary')} />
            </Field>
          </fieldset>

          <fieldset
            disabled={submitting || Boolean(offeredDraft)}
            className="lumen-recoverable-form__step"
            hidden={stepper.index !== 1}
          >
            <legend className="lumen-recoverable-form__legend">
              <h3
                ref={node => {
                  stepHeadingRefs.current[1] = node
                }}
                tabIndex={-1}
              >
                Step 2 of 3: Details
              </h3>
            </legend>
            <RadioGroup
              aria-describedby={`${id}-timeline-error`}
              aria-invalid={errorFor('timeline') ? true : undefined}
            >
              <legend>Timeline</legend>
              {timelineOptions.map(option => (
                <label key={option.value}>
                  <input name="timeline" required type="radio" value={option.value} /> {option.label}
                </label>
              ))}
            </RadioGroup>
            <FieldError id={`${id}-timeline-error`} message={errorFor('timeline')} />
            <Field controlId={`${id}-contactEmail`} invalid={Boolean(errorFor('contactEmail'))}>
              <Label htmlFor={`${id}-contactEmail`}>Contact email</Label>
              <Input
                aria-describedby={`${id}-contactEmail-error`}
                aria-invalid={errorFor('contactEmail') ? true : undefined}
                autoComplete="email"
                id={`${id}-contactEmail`}
                name="contactEmail"
                required
                type="email"
              />
              <FieldError id={`${id}-contactEmail-error`} message={errorFor('contactEmail')} />
            </Field>
          </fieldset>

          <fieldset
            disabled={submitting || Boolean(offeredDraft)}
            className="lumen-recoverable-form__step"
            hidden={stepper.index !== 2}
          >
            <legend className="lumen-recoverable-form__legend">
              <h3
                ref={node => {
                  stepHeadingRefs.current[2] = node
                }}
                tabIndex={-1}
              >
                Step 3 of 3: Review
              </h3>
            </legend>
            {review ? (
              <Descriptions
                items={[
                  { label: 'Project', value: review.projectName },
                  { label: 'Summary', value: review.summary || 'None' },
                  { label: 'Timeline', value: timelineOptions.find(option => option.value === review.timeline)?.label },
                  { label: 'Email', value: review.contactEmail }
                ]}
              />
            ) : null}
            <p>Go back to change an answer. Nothing is sent until you choose Send request.</p>
            <Field controlId={`${id}-confirm`} invalid={Boolean(errorFor('confirm'))}>
              <Label className="lumen-recoverable-form__toggle" htmlFor={`${id}-confirm`}>
                <Checkbox
                  aria-describedby={`${id}-confirm-error`}
                  aria-invalid={errorFor('confirm') ? true : undefined}
                  id={`${id}-confirm`}
                  name="confirm"
                  required
                  value="yes"
                />
                These details are correct
              </Label>
              <FieldError id={`${id}-confirm-error`} message={errorFor('confirm')} />
            </Field>
          </fieldset>

          <div className="lumen-recoverable-form__actions">
            {stepper.index > 0 ? (
              <Button
                disabled={submitting}
                onClick={() => {
                  goToStep(stepper.previous)
                }}
                type="button"
                variant="outline"
              >
                Back
              </Button>
            ) : null}
            {isLastStep ? (
              <Button key="send" loading={submitting} type="submit">
                {submitFailed ? 'Try again' : 'Send request'}
              </Button>
            ) : (
              <Button
                key="continue"
                disabled={Boolean(offeredDraft)}
                loading={checkingName}
                type="button"
                onClick={event => {
                  event.preventDefault()
                  advance().catch(reportError)
                }}
              >
                Continue
              </Button>
            )}
          </div>
        </Form>

        {/* Announces restores, discards, and results without moving focus. */}
        <p className="lumen-recoverable-form__status" role="status">
          {announcement}
        </p>
      </CardContent>
    </Card>
  )
}

export const RecoverableForm = (props: RecoverableFormProps) => <ProjectRequest key={props.draftId} {...props} />
