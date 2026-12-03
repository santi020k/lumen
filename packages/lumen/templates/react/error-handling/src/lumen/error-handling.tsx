'use client'

import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  ErrorSummary,
  Field,
  FieldError,
  Form,
  Icon,
  Input,
  Item,
  Label,
  type LumenFormControl,
  SectionHeader,
  ToastProvider,
  useLumenFormWorkflow,
  useToast
} from '@santi020k/lumen-react'
import { useEffect, useId, useRef, useState } from 'react'

/** A failure your data layer has already classified and mapped. Every field is safe to show. */
export interface ActivityFailure {
  /** Choose offline only after your app has classified the failure as connectivity. */
  kind?: 'error' | 'offline'
  /** Opaque request or correlation ID. Never a token, database key, stack trace, or personal data. */
  reference?: string
}

export interface InviteValues {
  email: string
  name: string
}

export interface ErrorHandlingProps {
  /** Supporting sentence under the title. */
  description?: string
  /** The mapped failure recent activity shows on first render. Defaults to an example. */
  failure?: ActivityFailure
  /** Sends the invite. Reject to show a form-level error; report the real error before rejecting. */
  onInvite?: (values: InviteValues) => Promise<void>
  /**
   * Loads recent activity again. Resolve with nothing on success, or with the newly mapped failure.
   * The signal aborts when the section unmounts. Defaults to an example that fails once.
   */
  onRetry?: (signal: AbortSignal) => Promise<ActivityFailure | undefined>
  /** Saves the current view. Reject to show a brief failure toast. Defaults to an example failure. */
  onSaveView?: () => Promise<void>
  /** Section title. */
  title?: string
}

// Example content shown once recent activity loads. Replace it with your own data.
const activity = [
  { action: 'moved Website refresh to Review', id: 'activity-1', person: 'Maya Patel', time: '12 min ago' },
  { action: 'shared the Q3 roadmap', id: 'activity-2', person: 'Jon Reyes', time: '1 hr ago' },
  { action: 'created Mobile onboarding', id: 'activity-3', person: 'Riley Chen', time: 'Yesterday' }
] as const

// User-safe copy for each failure kind. Never show the caught error or the provider's message.
const failureDescriptions = {
  error: 'Your projects are safe. Try again, or share the reference with support if this keeps happening.',
  offline: 'Check your connection, then try again.'
} as const

const sendFailureMessage = 'Could not send the invite. Check the details and try again in a moment.'

const delay = (milliseconds: number, signal?: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, milliseconds)

    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)

        reject(new Error('The request was cancelled.'))
      },
      { once: true }
    )
  })

// Example stand-ins so the starter runs on its own. Pass your own handlers instead.
const exampleInvite = (): Promise<void> => delay(700)

const exampleSaveView = async (): Promise<void> => {
  await delay(500)

  throw new Error('Example failure')
}

// Your own copy for each native constraint. An empty string means the control is valid.
const inviteMessage = (control: LumenFormControl): string => {
  if (control.validity.valid) return ''

  if (control.validity.valueMissing) return control.name === 'email' ? 'Enter an email address.' : 'Enter their name.'

  if (control.validity.typeMismatch) return 'Enter an email address like name@example.com.'

  return control.validationMessage
}

const readText = (data: FormData, name: string): string => {
  const value = data.get(name)

  return typeof value === 'string' ? value.trim() : ''
}

const ErrorHandlingSection = ({
  description = 'Status, recent activity, and invites for your workspace.',
  failure: initialFailure = { reference: 'REQ-7F3A2C' },
  onInvite = exampleInvite,
  onRetry,
  onSaveView = exampleSaveView,
  title = 'Projects'
}: ErrorHandlingProps) => {
  const id = useId()
  const toast = useToast()
  const invite = useLumenFormWorkflow({ validateControl: inviteMessage })
  const [failure, setFailure] = useState<ActivityFailure | undefined>(initialFailure)
  const [retrying, setRetrying] = useState(false)
  const [saving, setSaving] = useState(false)
  const [sending, setSending] = useState(false)
  const [sendFailed, setSendFailed] = useState(false)
  const activityRef = useRef<HTMLUListElement>(null)
  const exampleAttempts = useRef(0)
  const focusActivity = useRef(false)
  const focusSummary = useRef(false)
  const returnFocus = useRef<HTMLButtonElement | null>(null)
  const retryController = useRef<AbortController | null>(null)
  const busy = useRef({ retrying: false, saving: false, sending: false })

  const titleId = `${id}-title`
  const activityTitleId = `${id}-activity-title`
  const inviteTitleId = `${id}-invite-title`
  const summaryId = `${id}-invite-errors`
  const nameId = `${id}-name`
  const emailId = `${id}-email`
  const nameError = invite.errors.find(issue => issue.name === 'name')?.message
  const emailError = invite.errors.find(issue => issue.name === 'email')?.message

  // Example stand-in for onRetry: the first retry fails with a new reference and the next one
  // succeeds, so both outcomes are visible.
  const loadActivity =
    onRetry ??
    (async (signal: AbortSignal): Promise<ActivityFailure | undefined> => {
      exampleAttempts.current += 1

      await delay(900, signal)

      return exampleAttempts.current === 1 ? { reference: 'REQ-9C1D4E' } : undefined
    })

  // Cancel a retry that is still running when the section leaves the page.
  useEffect(
    () => () => {
      retryController.current?.abort()
    },
    []
  )

  // Button loading disables the button, and the browser drops focus from a disabled control. Once
  // the work settles, give focus back so keyboard users keep their place, unless they moved on.
  useEffect(() => {
    const button = returnFocus.current

    if (!button || (button.isConnected && button.disabled)) return

    returnFocus.current = null

    if (button.isConnected && (document.activeElement === null || document.activeElement === document.body))
      button.focus()
  })

  // The retry button is gone after a success, so keep keyboard focus where the new content starts.
  useEffect(() => {
    if (failure || !focusActivity.current) return

    focusActivity.current = false

    activityRef.current?.focus()
  }, [failure])

  // A failed send has no field to point at, so bring the summary into view the way a failed
  // submission does.
  useEffect(() => {
    if (!sendFailed || !focusSummary.current) return

    focusSummary.current = false

    document.getElementById(summaryId)?.focus()
  }, [sendFailed, summaryId])

  const retry = async (button: HTMLButtonElement) => {
    // Ignore activation while a retry is already running.
    if (busy.current.retrying) return

    const controller = new AbortController()
    const hadFocus = document.activeElement === button

    if (hadFocus) returnFocus.current = button

    busy.current.retrying = true

    retryController.current = controller

    // Keep the failure on screen; Button loading disables the action until the request settles.
    setRetrying(true)

    let next: ActivityFailure | undefined

    try {
      next = await loadActivity(controller.signal)
    } catch {
      // onRetry should resolve with a mapped failure. Anything else gets generic copy and drops the
      // previous reference, which no longer describes this failure.
      next = {}
    }

    if (controller.signal.aborted) return

    busy.current.retrying = false

    focusActivity.current = next === undefined && hadFocus

    setRetrying(false)

    // Success replaces the state with content; a failure shows its own, newly mapped details.
    setFailure(next)
  }

  const saveView = async (button: HTMLButtonElement) => {
    if (busy.current.saving) return

    if (document.activeElement === button) returnFocus.current = button

    busy.current.saving = true

    setSaving(true)

    try {
      await onSaveView()

      toast.create({ title: 'View saved', variant: 'success' })
    } catch {
      // A brief failure that blocks nothing: the filters still work, so a toast is enough.
      toast.create({
        description: 'Your filters still apply on this page. Try saving again later.',
        title: 'Could not save this view',
        variant: 'warning'
      })
    } finally {
      busy.current.saving = false

      setSaving(false)
    }
  }

  const sendInvite = async (form: HTMLFormElement) => {
    if (busy.current.sending) return

    setSendFailed(false)

    // Shows each field error and the summary, then focuses the first invalid field.
    if (!invite.validate(form)) return

    const data = new FormData(form)
    const submitter = document.activeElement

    if (submitter instanceof HTMLButtonElement && form.contains(submitter)) returnFocus.current = submitter

    busy.current.sending = true

    setSending(true)

    try {
      await onInvite({ email: readText(data, 'email'), name: readText(data, 'name') })

      form.reset()

      toast.create({
        description: 'They will get an email with a link to join Atlas.',
        title: 'Invite sent',
        variant: 'success'
      })
    } catch {
      returnFocus.current = null

      focusSummary.current = true

      setSendFailed(true)
    } finally {
      busy.current.sending = false

      setSending(false)
    }
  }

  return (
    <section aria-labelledby={titleId} className="lumen-error-handling">
      <SectionHeader
        actions={
          <Button
            loading={saving}
            onClick={event => {
              saveView(event.currentTarget).catch(reportError)
            }}
            variant="outline"
          >
            Save view
          </Button>
        }
        description={description}
        eyebrow="Atlas workspace"
        title={<span id={titleId}>{title}</span>}
      />

      {/* A persistent problem that coexists with content. Remove it once billing catches up. */}
      <Alert variant="warning">
        <Icon name="triangle-exclamation-point" />
        <strong>Billing sync is delayed.</strong>
        <p>Invoices from today can take up to an hour to appear. Projects and reports are up to date.</p>
      </Alert>

      <div className="lumen-error-handling__grid">
        <Card aria-labelledby={activityTitleId} as="section">
          <CardHeader>
            <CardTitle as="h3" id={activityTitleId}>
              Recent activity
            </CardTitle>
            <CardDescription>Updates from your team this week.</CardDescription>
          </CardHeader>
          <CardContent>
            {failure ? (
              // Polite from the first render: the initial copy is not announced, but a failed retry
              // that changes it in place is.
              <ErrorState
                actions={
                  <Button
                    loading={retrying}
                    onClick={event => {
                      retry(event.currentTarget).catch(reportError)
                    }}
                  >
                    Try again
                  </Button>
                }
                announce="polite"
                description={failureDescriptions[failure.kind ?? 'error']}
                headingLevel={4}
                id={`${id}-activity-error`}
                kind={failure.kind ?? 'error'}
                layout="compact"
                title="Could not load recent activity"
                {...(failure.reference ? { reference: failure.reference } : {})}
              />
            ) : (
              <ul
                aria-labelledby={activityTitleId}
                className="lumen-error-handling__activity"
                ref={activityRef}
                tabIndex={-1}
              >
                {activity.map(item => (
                  <Item as="li" key={item.id}>
                    <span>
                      <strong>{item.person}</strong> {item.action}
                    </span>
                    <small>{item.time}</small>
                  </Item>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card aria-labelledby={inviteTitleId} as="section">
          <CardHeader>
            <CardTitle as="h3" id={inviteTitleId}>
              Invite a teammate
            </CardTitle>
            <CardDescription>They get access to every project in Atlas.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form
              {...invite.formProps}
              aria-labelledby={inviteTitleId}
              className="lumen-error-handling__form"
              onSubmit={event => {
                event.preventDefault()

                sendInvite(event.currentTarget).catch(reportError)
              }}
              status={sending ? 'submitting' : 'idle'}
            >
              <ErrorSummary
                errors={{ fields: [...invite.errors], form: sendFailed ? [sendFailureMessage] : [] }}
                heading="Check the invite"
                id={summaryId}
              />
              <Field controlId={nameId} invalid={Boolean(nameError)}>
                <Label htmlFor={nameId}>Name</Label>
                <Input
                  aria-describedby={nameError ? `${nameId}-error` : undefined}
                  aria-invalid={nameError ? true : undefined}
                  autoComplete="name"
                  id={nameId}
                  name="name"
                  required
                />
                <FieldError id={`${nameId}-error`} message={nameError} />
              </Field>
              <Field controlId={emailId} invalid={Boolean(emailError)}>
                <Label htmlFor={emailId}>Email</Label>
                <Input
                  aria-describedby={emailError ? `${emailId}-error` : undefined}
                  aria-invalid={emailError ? true : undefined}
                  autoComplete="email"
                  id={emailId}
                  name="email"
                  required
                  type="email"
                />
                <FieldError id={`${emailId}-error`} message={emailError} />
              </Field>
              <Button className="lumen-error-handling__submit" loading={sending} type="submit">
                Send invite
              </Button>
            </Form>
          </CardContent>
        </Card>
      </div>
    </section>
  )
}

/**
 * An Atlas projects section that shows each error surface in context: a persistent Alert, an
 * ErrorState with a guarded retry, an ErrorSummary with FieldError for an invalid submission, and a
 * Toast for a brief failure. If your app already renders ToastProvider, export ErrorHandlingSection
 * instead so the section shares it.
 */
export const ErrorHandling = (props: ErrorHandlingProps) => (
  <ToastProvider>
    <ErrorHandlingSection {...props} />
  </ToastProvider>
)
