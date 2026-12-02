import {
  Alert,
  ApprovalCard,
  Attachment,
  Button,
  Card,
  Empty,
  Message,
  MessageActions,
  MessageScroller,
  PromptComposer,
  PromptSuggestions,
  Reasoning,
  SourceCitation,
  Stack,
  StreamMessage,
  ToolActivity
} from '@santi020k/lumen-react'
import { useEffect, useId, useState } from 'react'

import {
  type ConversationApprovalResult,
  type ConversationAttachment,
  type ConversationMessage,
  type ConversationTransport,
  useConversation
} from './conversation.js'
import { ConversationAttachments, type ConversationUploadOptions } from './conversation-attachments.js'

const english = {
  title: 'Conversation workbench',
  empty: 'Start a conversation',
  prompt: 'Message',
  send: 'Send',
  stop: 'Stop',
  retry: 'Retry response',
  messageActions: 'Message actions',
  copy: 'Copy response',
  copied: 'Copied',
  copyError: 'Could not copy',
  positive: 'Good response',
  negative: 'Bad response',
  suggestions: 'Suggested prompts',
  thinking: 'Thinking…',
  thought: 'Reasoning',
  thoughtFor: (seconds: number) => `Thought for ${seconds} ${seconds === 1 ? 'second' : 'seconds'}`,
  user: 'You',
  assistant: 'Assistant',
  streaming: 'Receiving response',
  complete: 'Response complete',
  canceled: 'Response stopped',
  error: 'The response could not be completed. Your conversation is retained.',
  sources: 'Sources',
  queued: 'Queued',
  running: 'Running',
  success: 'Completed',
  toolError: 'Tool failed',
  approve: 'Approve',
  reject: 'Reject',
  pending: 'Waiting for your decision',
  submitting: 'Submitting decision',
  approved: 'Approved',
  rejected: 'Rejected',
  uncertain: 'The action outcome is unknown. Check it in the application before trying again.',
  newThread: 'New conversation',
  thread: 'Conversation',
  versions: 'Previous versions',
  version: 'Version',
  edit: 'Edit message',
  cancelEdit: 'Cancel edit',
  remove: 'Remove attachment'
}

type MessageRating = 'positive' | 'negative'

interface PromptSuggestion {
  label: string
  /** The prompt text; defaults to the label. */
  value?: string
}

export interface AIWorkbenchProps {
  transport: ConversationTransport
  onApproval?: (id: string, decision: 'approve' | 'reject') => Promise<ConversationApprovalResult>
  /** Receives each rating change; null clears it. Store it and ask any follow-up question in the host. */
  onFeedback?: (messageId: string, value: MessageRating | null) => void
  labels?: Partial<typeof english>
  /** Starter prompts shown above the composer while a thread is empty. Choosing one fills the composer. */
  suggestions?: PromptSuggestion[]
  uploads?: ConversationUploadOptions
}

type ConversationPhase = ConversationMessage['phase']

/** Counts whole seconds while a response streams in this view; a restored response has no count. */
const useStreamSeconds = (phase: ConversationPhase): number | undefined => {
  const [seconds, setSeconds] = useState<number | undefined>(undefined)

  useEffect(() => {
    if (phase !== 'streaming') return

    const startedAt = Date.now()

    const timer = window.setInterval(() => {
      setSeconds(Math.max(1, Math.ceil((Date.now() - startedAt) / 1000)))
    }, 250)

    return () => {
      window.clearInterval(timer)
    }
  }, [phase])

  return seconds
}

/** Reasoning streams until the first answer text arrives; after that it is complete. */
const reasoningPhase = (message: ConversationMessage): ConversationPhase =>
  message.phase === 'streaming' && message.content.length > 0 ? 'complete' : message.phase

const reasoningLabel = (labels: typeof english, phase: ConversationPhase, seconds?: number): string => {
  if (phase === 'streaming') return labels.thinking

  return seconds === undefined ? labels.thought : labels.thoughtFor(seconds)
}

const AssistantMessage = ({
  message,
  labels,
  pending,
  locked,
  respond,
  canApprove,
  canRetry,
  feedback,
  onFeedback,
  onRetry
}: {
  message: ConversationMessage
  labels: typeof english
  pending: boolean
  locked: boolean
  canApprove: boolean
  canRetry: boolean
  feedback: MessageRating | null
  onFeedback: (value: MessageRating | null) => void
  onRetry: () => void
  respond: (messageId: string, id: string, decision: 'approve' | 'reject') => Promise<void>
}) => {
  const thinking = reasoningPhase(message)
  const seconds = useStreamSeconds(thinking)
  const canRate = message.phase === 'complete'
  const hasActions = message.content.length > 0 || canRetry || canRate

  return (
    <StreamMessage
      data-ui-message-item={message.id}
      label={labels.assistant}
      status={message.phase}
      statusLabel={labels[message.phase]}
      actions={
        hasActions ? (
          <MessageActions
            label={labels.messageActions}
            messageId={message.id}
            {...(message.content ? { copyValue: message.content } : {})}
            copyLabel={labels.copy}
            copiedLabel={labels.copied}
            copyErrorLabel={labels.copyError}
            retry={canRetry}
            retryLabel={labels.retry}
            onRetry={onRetry}
            showFeedback={canRate}
            feedback={feedback}
            onFeedback={({ value }) => {
              onFeedback(value)
            }}
            positiveLabel={labels.positive}
            negativeLabel={labels.negative}
            disabled={locked}
          />
        ) : undefined
      }
      sources={
        message.sources.length ? (
          <Stack aria-label={labels.sources} direction="horizontal" gap="related" wrap>
            {message.sources.map(source => (
              <SourceCitation key={source.id} href={source.href} label={source.label} />
            ))}
          </Stack>
        ) : undefined
      }
    >
      {message.reasoning && (
        <Reasoning label={reasoningLabel(labels, thinking, seconds)} status={thinking}>
          <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{message.reasoning}</p>
        </Reasoning>
      )}
      <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{message.content}</p>
      {message.tools.map(tool => (
        <ToolActivity
          key={tool.id}
          label={tool.label}
          status={tool.status}
          statusLabel={tool.status === 'error' ? labels.toolError : labels[tool.status]}
        >
          <p>{tool.detail}</p>
        </ToolActivity>
      ))}
      {message.approvals.map(approval => (
        <ApprovalCard
          key={approval.id}
          requestId={approval.id}
          label={approval.label}
          status={approval.status === 'approved' || approval.status === 'rejected' ? approval.status : 'pending'}
          statusLabel={approval.message || labels[approval.status]}
          disabled={!canApprove || pending || message.phase !== 'complete' || approval.status !== 'pending'}
          approveLabel={labels.approve}
          rejectLabel={labels.reject}
          onResponse={response => {
            respond(message.id, response.requestId, response.response).catch(reportError)
          }}
        >
          <p>{approval.detail}</p>
        </ApprovalCard>
      ))}
    </StreamMessage>
  )
}

/** Editable provider-neutral UI. Transport and approved side effects remain explicit host callbacks. */
const ConversationThread = ({ transport, onApproval, onFeedback, labels, suggestions, uploads }: AIWorkbenchProps) => {
  const text = { ...english, ...labels }
  const composerId = useId()

  const conversation = useConversation({
    transport,
    ...(onApproval ? { onApproval } : {}),
    errorMessage: text.error,
    uncertainMessage: text.uncertain
  })

  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState<string | undefined>(undefined)
  const [attachments, setAttachments] = useState<ConversationAttachment[]>([])
  const [previousAttachments, setPreviousAttachments] = useState<ConversationAttachment[]>([])
  const [uploadPending, setUploadPending] = useState(false)
  const [uploadRevision, setUploadRevision] = useState(0)
  // Ratings live in memory; the host stores them through onFeedback.
  const [ratings, setRatings] = useState<ReadonlyMap<string, MessageRating>>(() => new Map())
  const locked = conversation.pending || conversation.approvalPending
  const lastMessageId = conversation.messages[conversation.messages.length - 1]?.id

  const rate = (messageId: string, value: MessageRating | null) => {
    setRatings(current => {
      const next = new Map(current)

      if (value) next.set(messageId, value)
      else next.delete(messageId)

      return next
    })

    onFeedback?.(messageId, value)
  }

  const clearDraft = () => {
    setDraft('')

    setEditing(undefined)

    setAttachments([])

    setPreviousAttachments([])

    setUploadPending(false)

    setUploadRevision(current => current + 1)
  }

  return (
    <Card aria-label={text.title}>
      <Stack gap="group">
        {conversation.versions.length > 0 && (
          <Stack direction="horizontal" gap="related" wrap aria-label={text.versions}>
            {conversation.versions.map(version => (
              <Button
                key={version.id}
                type="button"
                variant="outline"
                disabled={locked}
                onClick={() => {
                  if (conversation.restoreVersion(version.id)) clearDraft()
                }}
              >
                {`${text.version} ${version.id}`}
              </Button>
            ))}
          </Stack>
        )}
        <MessageScroller autoScroll aria-label={text.title} style={{ maxHeight: '32rem', overflowY: 'auto' }}>
          <Stack gap="group">
            {conversation.messages.length === 0 && <Empty>{text.empty}</Empty>}
            {conversation.messages.map(message =>
              message.role === 'user' ? (
                <Message data-ui-message-item={message.id} key={message.id} from="user" aria-label={text.user}>
                  <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{message.content}</p>
                  {message.attachments.map(file => (
                    <Attachment key={file.id}>{file.name}</Attachment>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    disabled={locked}
                    onClick={() => {
                      setEditing(message.id)

                      setDraft(message.content)

                      setPreviousAttachments(message.attachments)
                    }}
                  >
                    {text.edit}
                  </Button>
                </Message>
              ) : (
                <AssistantMessage
                  key={message.id}
                  message={message}
                  labels={text}
                  pending={conversation.pending}
                  locked={locked}
                  respond={conversation.respond}
                  canApprove={onApproval !== undefined}
                  canRetry={conversation.canRetry && message.id === lastMessageId}
                  feedback={ratings.get(message.id) ?? null}
                  onFeedback={value => {
                    rate(message.id, value)
                  }}
                  onRetry={() => {
                    conversation.retry().catch(reportError)
                  }}
                />
              )
            )}
          </Stack>
        </MessageScroller>
        {conversation.failure && (
          <Alert role="alert" variant="warning">
            {conversation.failure}
          </Alert>
        )}
        {editing && (
          <Button type="button" variant="outline" disabled={locked} onClick={clearDraft}>
            {text.cancelEdit}
          </Button>
        )}
        {previousAttachments.map(file => (
          <Attachment key={file.id}>
            {file.name}
            <Button
              type="button"
              variant="outline"
              disabled={locked}
              aria-label={`${text.remove}: ${file.name}`}
              onClick={() => {
                setPreviousAttachments(current => current.filter(item => item.id !== file.id))
              }}
            >
              {text.remove}
            </Button>
          </Attachment>
        ))}
        {uploads && (
          <ConversationAttachments
            key={uploadRevision}
            options={uploads}
            disabled={locked}
            onChange={(files, pending) => {
              setAttachments(files)

              setUploadPending(pending)
            }}
          />
        )}
        {conversation.messages.length === 0 && suggestions && (
          <PromptSuggestions
            label={text.suggestions}
            suggestions={suggestions}
            target={composerId}
            disabled={locked || uploadPending}
          />
        )}
        <PromptComposer
          id={composerId}
          label={text.prompt}
          sendLabel={text.send}
          stopLabel={text.stop}
          value={draft}
          onValueChange={setDraft}
          pending={conversation.pending}
          disabled={conversation.approvalPending || uploadPending}
          onStop={conversation.stop}
          onPromptSubmit={({ text: value }) => {
            if (!locked && !uploadPending) {
              const files = [...previousAttachments, ...attachments]

              if (editing) conversation.revise(editing, value, files).catch(reportError)
              else conversation.send(value, false, files).catch(reportError)

              clearDraft()
            }
          }}
        />
      </Stack>
    </Card>
  )
}

/** Threads retain their own history while mounted; no browser storage or analytics are used. */
export const AIWorkbench = (props: AIWorkbenchProps) => {
  const text = { ...english, ...props.labels }
  const [threads, setThreads] = useState([1])
  const [active, setActive] = useState(1)

  return (
    <Stack gap="group">
      <Stack direction="horizontal" gap="related" wrap aria-label={text.title}>
        {threads.map(id => (
          <Button
            key={id}
            type="button"
            variant="outline"
            aria-pressed={active === id}
            onClick={() => {
              setActive(id)
            }}
          >
            {`${text.thread} ${id}`}
          </Button>
        ))}
        <Button
          type="button"
          onClick={() => {
            const id = (threads[threads.length - 1] ?? 0) + 1

            setThreads(current => [...current, id])

            setActive(id)
          }}
        >
          {text.newThread}
        </Button>
      </Stack>
      {threads.map(id => (
        <section key={id} hidden={active !== id} aria-label={`${text.thread} ${id}`}>
          <ConversationThread {...props} />
        </section>
      ))}
    </Stack>
  )
}

/** A deterministic local transport demonstrates streaming, citations, tools and explicit decisions. */
const aborted = (signal: AbortSignal) => signal.aborted

const demoConversationTransport: ConversationTransport = async function* ({ prompt, signal }) {
  for (const thought of [
    'The request asks for a form. ',
    'Check the catalog for form and review examples, ',
    'then keep feedback visible next to each field.'
  ]) {
    if (aborted(signal)) return

    await new Promise<void>(resolve => {
      setTimeout(resolve, 150)
    })

    if (aborted(signal)) return

    yield { type: 'reasoning', text: thought }
  }

  yield {
    type: 'tool',
    tool: {
      id: 'catalog',
      label: 'Search component catalog',
      detail: 'Using the local demonstration catalog.',
      status: 'running'
    }
  }

  for (const chunk of [
    'For your request, ',
    `“${prompt}”, `,
    'start with a clear form, accessible feedback, and a review step.'
  ]) {
    if (aborted(signal)) return

    await new Promise<void>(resolve => {
      setTimeout(resolve, 100)
    })

    if (aborted(signal)) return

    yield { type: 'delta', text: chunk }
  }

  yield {
    type: 'tool',
    tool: {
      id: 'catalog',
      label: 'Search component catalog',
      detail: 'Found form and review workflow examples.',
      status: 'success'
    }
  }

  yield {
    type: 'source',
    source: { id: 'forms', label: 'Lumen forms', href: 'https://lumen.santi020k.com/docs/forms' }
  }

  yield {
    type: 'approval',
    approval: {
      id: 'demo-plan',
      label: 'Use this proposed plan?',
      detail: 'This demonstration records your choice in memory. It does not change a project or call a service.'
    }
  }
}

export const AIWorkbenchDemo = () => (
  <Stack gap="group">
    <p>Conversations and attachments stay in memory in this local demonstration.</p>
    <AIWorkbench
      transport={demoConversationTransport}
      suggestions={[
        { label: 'Plan a signup form', value: 'Plan an accessible signup form with a review step.' },
        { label: 'Review a checkout flow', value: 'Review a checkout flow for keyboard and error states.' }
      ]}
      uploads={{ upload: file => Promise.resolve({ id: crypto.randomUUID(), name: file.name }) }}
      onApproval={(_id, decision) =>
        Promise.resolve({
          status: decision === 'approve' ? 'approved' : 'rejected',
          message: decision === 'approve' ? 'Plan selected for this demonstration.' : 'Plan declined.'
        })
      }
    />
  </Stack>
)
