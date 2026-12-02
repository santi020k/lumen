'use client'

import {
  bindLumenApprovalCard,
  bindLumenMessageActions,
  bindLumenPromptSuggestions,
  canSubmitLumenPrompt,
  composeClassName,
  createLumenPromptComposerController,
  type LumenApprovalResponseDetail,
  type LumenApprovalStatus,
  type LumenMessageFeedback,
  type LumenMessageFeedbackDetail,
  type LumenMessageRetryDetail,
  type LumenPromptComposerController,
  type LumenPromptSubmitDetail,
  type LumenPromptSuggestion,
  type LumenPromptSuggestionDetail,
  type LumenResolvedPromptSuggestion,
  type LumenStreamStatus,
  type LumenToolStatus,
  normalizeLumenMessageFeedback,
  normalizeLumenPromptLimit,
  normalizeLumenPromptSuggestions,
  normalizeLumenStreamStatus,
  readLumenApprovalResponseDetail,
  readLumenMessageFeedbackDetail,
  readLumenMessageRetryDetail,
  readLumenPromptSubmitDetail,
  readLumenPromptSuggestionDetail,
  resolveLumenCitationHref,
  resolveLumenReasoningOpen
} from '@santi020k/lumen-core'
import {
  Children,
  type ComponentPropsWithoutRef,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState
} from 'react'

import {
  Button,
  Card,
  Collapsible,
  CopyButton,
  Form,
  Label,
  Link,
  Message,
  Prose,
  Stack,
  Textarea
} from './components.js'

export interface PromptComposerProps extends Omit<ComponentPropsWithoutRef<'form'>, 'defaultValue'> {
  actions?: ReactNode
  defaultValue?: string
  disabled?: boolean
  label?: string
  maxLength?: number
  onPromptSubmit?: (detail: LumenPromptSubmitDetail) => void
  onStop?: () => void
  onValueChange?: (value: string) => void
  pending?: boolean
  sendLabel?: string
  stopLabel?: string
  submitOnEnter?: boolean
  value?: string
}

const promptLabels = (label?: string, sendLabel?: string, stopLabel?: string) => ({
  label: label ?? 'Message',
  sendLabel: sendLabel ?? 'Send',
  stopLabel: stopLabel ?? 'Stop'
})

export const PromptComposer = ({
  actions,
  children,
  className,
  defaultValue = '',
  disabled = false,
  id,
  label,
  maxLength,
  onPromptSubmit,
  onStop,
  onValueChange,
  pending = false,
  sendLabel,
  stopLabel,
  submitOnEnter = false,
  value,
  onReset,
  ...props
}: PromptComposerProps) => {
  const generatedId = useId()
  const inputId = id === undefined ? generatedId : `${id}-input`
  const [draft, setDraft] = useState(defaultValue)
  const text = value ?? draft
  const limit = normalizeLumenPromptLimit(maxLength)
  const formRef = useRef<HTMLFormElement>(null)
  const controllerRef = useRef<LumenPromptComposerController>(null)
  const labels = promptLabels(label, sendLabel, stopLabel)

  useEffect(() => {
    const form = formRef.current

    if (!form) return

    controllerRef.current = createLumenPromptComposerController(form)

    const submit = (event: Event): void => {
      if (!('detail' in event)) return

      const detail = readLumenPromptSubmitDetail(event.detail)

      if (detail && onPromptSubmit) {
        event.preventDefault()

        onPromptSubmit(detail)
      }
    }

    const stop = (): void => {
      onStop?.()
    }

    form.addEventListener('ui:prompt-submit', submit)

    form.addEventListener('ui:prompt-stop', stop)

    return () => {
      controllerRef.current?.destroy()

      controllerRef.current = null

      form.removeEventListener('ui:prompt-submit', submit)

      form.removeEventListener('ui:prompt-stop', stop)
    }
  }, [onPromptSubmit, onStop])

  // biome-ignore lint/correctness/useExhaustiveDependencies: the controller reads the rendered form, so it resyncs after these props change.
  useEffect(() => {
    controllerRef.current?.sync()
  }, [text, limit, disabled, pending])

  return (
    <Form
      {...props}
      id={id}
      ref={formRef}
      className={composeClassName('ui-prompt-composer', className)}
      data-disabled={String(disabled)}
      data-pending={String(pending)}
      data-submit-on-enter={String(submitOnEnter)}
      data-ui-prompt-composer
      enhance={false}
      method="post"
      onReset={event => {
        onReset?.(event)

        if (!event.defaultPrevented && value === undefined) {
          setDraft(defaultValue)

          onValueChange?.(defaultValue)
        }
      }}
      status={pending ? 'submitting' : 'idle'}
    >
      <Label htmlFor={inputId}>{labels.label}</Label>
      <Textarea
        id={inputId}
        data-ui-prompt-input
        disabled={disabled}
        maxLength={limit}
        name="prompt"
        onChange={event => {
          if (value === undefined) setDraft(event.currentTarget.value)

          onValueChange?.(event.currentTarget.value)
        }}
        rows={3}
        required
        value={text}
      />
      <Stack direction="horizontal" gap="related" wrap>
        {actions}
        <Button data-ui-prompt-send disabled={disabled || pending || !canSubmitLumenPrompt(text, limit)} type="submit">
          {labels.sendLabel}
        </Button>
        <Button data-ui-prompt-stop disabled={disabled} hidden={!pending} type="button" variant="secondary">
          {labels.stopLabel}
        </Button>
      </Stack>
      {children}
    </Form>
  )
}

export interface StreamMessageProps extends ComponentPropsWithoutRef<'article'> {
  actions?: ReactNode
  label?: string
  sources?: ReactNode
  status?: LumenStreamStatus
  statusLabel: string
}

export const StreamMessage = ({
  actions,
  children,
  className,
  label = 'Assistant',
  sources,
  status = 'idle',
  statusLabel,
  ...props
}: StreamMessageProps) => (
  <Message
    {...props}
    aria-label={label}
    className={composeClassName('ui-stream-message', className)}
    data-status={status}
    from="assistant"
  >
    <Prose aria-busy={status === 'streaming'} aria-live="off" data-ui-stream-content>
      {children}
    </Prose>
    <Stack direction="horizontal" gap="related" wrap>
      <span aria-live="polite" role="status">
        {statusLabel}
      </span>
      {actions}
    </Stack>
    {sources}
  </Message>
)

export interface SourceCitationProps extends Omit<ComponentPropsWithoutRef<'a'>, 'href'> {
  href: string
  label: string
}

export const SourceCitation = ({ children, className, href, label, ...props }: SourceCitationProps) => {
  const safeHref = resolveLumenCitationHref(href)

  return safeHref ? (
    <Link
      {...props}
      className={composeClassName('ui-source-citation', className)}
      href={safeHref}
      rel="noopener noreferrer"
    >
      {label}
      {children}
    </Link>
  ) : (
    <span className={composeClassName('ui-source-citation', className)}>
      {label}
      {children}
    </span>
  )
}

export interface ToolActivityProps extends ComponentPropsWithoutRef<'details'> {
  label: string
  status?: LumenToolStatus
  statusLabel: string
}

export const ToolActivity = ({
  children,
  className,
  label,
  status = 'queued',
  statusLabel,
  ...props
}: ToolActivityProps) => (
  <Collapsible {...props} className={composeClassName('ui-tool-activity', className)} data-status={status}>
    <summary>{label}</summary>
    <Stack gap="related">
      <span role="status">{statusLabel}</span>
      {children}
    </Stack>
  </Collapsible>
)

export interface ApprovalCardProps extends ComponentPropsWithoutRef<'div'> {
  approveLabel?: string
  disabled?: boolean
  label: string
  onResponse?: (detail: LumenApprovalResponseDetail) => void
  rejectLabel?: string
  requestId: string
  status?: LumenApprovalStatus
  statusLabel: string
}

export const ApprovalCard = ({
  approveLabel = 'Approve',
  children,
  className,
  disabled = false,
  label,
  onResponse,
  rejectLabel = 'Reject',
  requestId,
  status = 'pending',
  statusLabel,
  ...props
}: ApprovalCardProps) => {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = ref.current

    if (!root) return

    const cleanup = bindLumenApprovalCard(root)

    const respond = (event: Event): void => {
      if (!('detail' in event)) return

      const detail = readLumenApprovalResponseDetail(event.detail)

      if (detail) onResponse?.(detail)
    }

    root.addEventListener('ui:approval-response', respond)

    return () => {
      cleanup()

      root.removeEventListener('ui:approval-response', respond)
    }
  }, [onResponse])

  return (
    <Card
      {...props}
      ref={ref}
      aria-label={label}
      className={composeClassName('ui-approval-card', className)}
      data-disabled={String(disabled)}
      data-request-id={requestId}
      data-status={status}
      data-ui-approval-card
    >
      <Stack gap="group">
        <strong>{label}</strong>
        {children}
        <span role="status">{statusLabel}</span>
        <Stack direction="horizontal" gap="related" wrap>
          <Button data-ui-approval-response="approve" disabled={disabled || status !== 'pending'} type="button">
            {approveLabel}
          </Button>
          <Button
            data-ui-approval-response="reject"
            disabled={disabled || status !== 'pending'}
            type="button"
            variant="secondary"
          >
            {rejectLabel}
          </Button>
        </Stack>
      </Stack>
    </Card>
  )
}

export interface ReasoningProps extends Omit<ComponentPropsWithoutRef<'details'>, 'open'> {
  /** Closes once when streaming ends, unless the person already opened or closed it. */
  collapseOnComplete?: boolean
  /** Initial open state. Omit it to start open only while `status` is `streaming`. */
  defaultOpen?: boolean
  /** Summary text, such as "Thinking…" or "Thought for 12 seconds". Localize it in the application. */
  label: string
  /** Opens while `streaming` and closes once when streaming ends. */
  status?: LumenStreamStatus
}

interface ReasoningState {
  open: boolean
  status: LumenStreamStatus
  userToggled: boolean
}

export const Reasoning = ({
  children,
  className,
  collapseOnComplete = true,
  defaultOpen,
  label,
  onToggle,
  status: statusProp = 'complete',
  ...props
}: ReasoningProps) => {
  const ref = useRef<HTMLDetailsElement>(null)
  const status = normalizeLumenStreamStatus(statusProp, 'complete')

  const [state, setState] = useState<ReasoningState>(() => ({
    open: defaultOpen ?? status === 'streaming',
    status,
    userToggled: false
  }))

  // A status change opens or closes the disclosure once; the person's own choice always wins.
  if (state.status !== status) {
    setState({
      open: resolveLumenReasoningOpen({
        collapseOnComplete,
        next: status,
        open: state.open,
        previous: state.status,
        userToggled: state.userToggled
      }),
      status,
      userToggled: state.userToggled
    })
  }

  useEffect(() => {
    const details = ref.current
    const view = details?.ownerDocument.defaultView

    if (!details || !view) return

    // Summary activation, by pointer or keyboard, always arrives as a click on the summary.
    const click = (event: MouseEvent): void => {
      if (!(event.target instanceof view.Element) || event.target.closest('summary')?.parentElement !== details) return

      setState(current => (current.userToggled ? current : { ...current, userToggled: true }))
    }

    details.addEventListener('click', click)

    return () => {
      details.removeEventListener('click', click)
    }
  }, [])

  return (
    <details
      {...props}
      ref={ref}
      className={composeClassName('ui-reasoning', className)}
      data-collapse-on-complete={String(collapseOnComplete)}
      data-status={status}
      data-ui-reasoning
      onToggle={event => {
        const open = event.currentTarget.open

        setState(current => (current.open === open ? current : { ...current, open }))

        onToggle?.(event)
      }}
      open={state.open}
    >
      <summary>
        <span className="ui-reasoning__label">{label}</span>
      </summary>
      <div
        aria-busy={status === 'streaming'}
        aria-live="off"
        className="ui-reasoning__content"
        data-ui-reasoning-content
      >
        {children}
      </div>
    </details>
  )
}

export interface MessageActionsProps extends Omit<ComponentPropsWithoutRef<'div'>, 'role'> {
  copiedLabel?: string
  copyErrorLabel?: string
  copyLabel?: string
  /** Text the copy action writes to the clipboard. Omit it to leave copy out. */
  copyValue?: string
  /** Initial rating when `feedback` is not controlled. */
  defaultFeedback?: LumenMessageFeedback | null
  /** Turns off retry and rating, for example while the answer streams. Copy stays available. */
  disabled?: boolean
  /** Controlled rating; `null` when unrated. Omit it to let the component keep the rating. */
  feedback?: LumenMessageFeedback | null
  /** Accessible name of the action group. */
  label?: string
  /** Identifies the message in retry and feedback details. */
  messageId: string
  negativeLabel?: string
  /** Receives the new rating; `value` is `null` when the person cleared their earlier choice. */
  onFeedback?: (detail: LumenMessageFeedbackDetail) => void
  /** Requests a new response. The application owns regeneration. */
  onRetry?: (detail: LumenMessageRetryDetail) => void
  positiveLabel?: string
  /** Shows a retry action that requests a new response. */
  retry?: boolean
  retryLabel?: string
  /** Shows the good and bad response pair. */
  showFeedback?: boolean
}

export const MessageActions = ({
  children,
  className,
  copiedLabel = 'Copied',
  copyErrorLabel = 'Could not copy',
  copyLabel = 'Copy',
  copyValue,
  defaultFeedback = null,
  disabled = false,
  feedback,
  label = 'Message actions',
  messageId,
  negativeLabel = 'Bad response',
  onFeedback,
  onRetry,
  positiveLabel = 'Good response',
  retry = false,
  retryLabel = 'Retry',
  showFeedback = true,
  ...props
}: MessageActionsProps) => {
  const ref = useRef<HTMLDivElement>(null)
  const [draft, setDraft] = useState(() => normalizeLumenMessageFeedback(defaultFeedback))
  const controlled = feedback !== undefined
  const rating = controlled ? normalizeLumenMessageFeedback(feedback) : draft
  const inactive = disabled || !messageId
  const latestRef = useRef({ controlled, onFeedback, onRetry })

  useLayoutEffect(() => {
    latestRef.current = { controlled, onFeedback, onRetry }
  })

  useEffect(() => {
    const root = ref.current

    if (!root) return

    const cleanup = bindLumenMessageActions(root)

    const requestRetry = (event: Event): void => {
      if (event.target !== root || !('detail' in event)) return

      const detail = readLumenMessageRetryDetail(event.detail)

      if (detail) latestRef.current.onRetry?.(detail)
    }

    // React owns the rating: cancel the binding's DOM write, then keep or report the new value.
    const rate = (event: Event): void => {
      if (event.target !== root || !('detail' in event)) return

      const detail = readLumenMessageFeedbackDetail(event.detail)

      if (!detail) return

      event.preventDefault()

      if (!latestRef.current.controlled) setDraft(detail.value)

      latestRef.current.onFeedback?.(detail)
    }

    root.addEventListener('ui:message-retry', requestRetry)

    root.addEventListener('ui:message-feedback', rate)

    return () => {
      cleanup()

      root.removeEventListener('ui:message-retry', requestRetry)

      root.removeEventListener('ui:message-feedback', rate)
    }
  }, [])

  return (
    // biome-ignore lint/a11y/useSemanticElements: a labelled group of message buttons, not a form fieldset; the div matches the Astro and Elements markup.
    <div
      {...props}
      ref={ref}
      aria-label={label}
      className={composeClassName('ui-message-actions', className)}
      data-disabled={String(disabled)}
      data-feedback={rating ?? ''}
      data-message-id={messageId}
      data-ui-message-actions
      role="group"
    >
      {copyValue !== undefined && (
        <CopyButton
          copiedLabel={copiedLabel}
          errorLabel={copyErrorLabel}
          label={copyLabel}
          size="icon"
          value={copyValue}
          variant="ghost"
        >
          {copyLabel}
        </CopyButton>
      )}
      {retry && (
        <Button data-ui-message-action="retry" disabled={inactive} size="icon" type="button" variant="ghost">
          {retryLabel}
        </Button>
      )}
      {showFeedback && (
        <>
          <Button
            aria-pressed={rating === 'positive'}
            data-ui-message-action="positive"
            disabled={inactive}
            size="icon"
            type="button"
            variant="ghost"
          >
            {positiveLabel}
          </Button>
          <Button
            aria-pressed={rating === 'negative'}
            data-ui-message-action="negative"
            disabled={inactive}
            size="icon"
            type="button"
            variant="ghost"
          >
            {negativeLabel}
          </Button>
        </>
      )}
      {children}
    </div>
  )
}

export interface PromptSuggestionsProps extends Omit<ComponentPropsWithoutRef<'div'>, 'role'> {
  disabled?: boolean
  /** Accessible name of the suggestion group. */
  label?: string
  /** Receives the chosen prompt before the target composer is filled. */
  onSuggestionSelect?: (detail: LumenPromptSuggestionDetail) => void
  /** Submits the target composer after filling it. */
  submitOnSelect?: boolean
  suggestions: readonly LumenPromptSuggestion[]
  /** The id of a PromptComposer form or textarea. Choosing a suggestion fills it. */
  target?: string
}

/** Repeated suggestions keep distinct, order-stable keys without relying on the list index. */
const keyPromptSuggestions = (items: readonly LumenResolvedPromptSuggestion[]) => {
  const seen = new Map<string, number>()

  return items.map(item => {
    const base = JSON.stringify([item.label, item.value])
    const count = seen.get(base) ?? 0

    seen.set(base, count + 1)

    return { ...item, key: count === 0 ? base : `${base}#${count}` }
  })
}

export const PromptSuggestions = ({
  children,
  className,
  disabled = false,
  label = 'Suggested prompts',
  onSuggestionSelect,
  submitOnSelect = false,
  suggestions,
  target,
  ...props
}: PromptSuggestionsProps) => {
  const ref = useRef<HTMLDivElement>(null)
  const onSelectRef = useRef(onSuggestionSelect)
  const items = keyPromptSuggestions(normalizeLumenPromptSuggestions(suggestions))
  const visible = items.length > 0 || Children.toArray(children).length > 0

  useLayoutEffect(() => {
    onSelectRef.current = onSuggestionSelect
  })

  useEffect(() => {
    const root = ref.current

    if (!visible || !root) return

    const cleanup = bindLumenPromptSuggestions(root)

    const select = (event: Event): void => {
      if (event.target !== root || !('detail' in event)) return

      const detail = readLumenPromptSuggestionDetail(event.detail)

      if (detail) onSelectRef.current?.(detail)
    }

    root.addEventListener('ui:prompt-suggestion', select)

    return () => {
      cleanup()

      root.removeEventListener('ui:prompt-suggestion', select)
    }
  }, [visible])

  if (!visible) return null

  return (
    // biome-ignore lint/a11y/useSemanticElements: a labelled group of prompt buttons, not a form fieldset; the div matches the Astro and Elements markup.
    <div
      {...props}
      ref={ref}
      aria-label={label}
      className={composeClassName('ui-prompt-suggestions', className)}
      data-disabled={String(disabled)}
      data-submit-on-select={String(submitOnSelect)}
      data-target={target}
      data-ui-prompt-suggestions
      role="group"
    >
      {items.map(item => (
        <Button
          key={item.key}
          data-ui-prompt-suggestion
          data-value={item.value}
          disabled={disabled}
          size="sm"
          type="button"
          variant="outline"
        >
          {item.label}
        </Button>
      ))}
      {children}
    </div>
  )
}
