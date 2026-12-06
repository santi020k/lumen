import './tauri-ai-workbench.css'

import {
  Alert,
  ApprovalCard,
  Badge,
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
import { useEffect, useId, useMemo, useRef, useState } from 'react'

import {
  createTauriAiTransport,
  createTauriApprovalHandler,
  demoTauriAiRuntime,
  type TauriApprovalResult,
  type TauriConversationApproval,
  type TauriConversationEvent,
  type TauriConversationSource,
  type TauriConversationTool,
  type TauriIpcRuntime
} from './tauri-ai-transport.js'

type MessagePhase = 'streaming' | 'complete' | 'error' | 'canceled'
type ApprovalPhase = 'pending' | 'submitting' | 'approved' | 'rejected' | 'uncertain'

interface WorkbenchApproval extends TauriConversationApproval {
  status: ApprovalPhase
  message: string
}

interface WorkbenchMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  reasoning: string
  phase: MessagePhase
  sources: TauriConversationSource[]
  tools: TauriConversationTool[]
  approvals: WorkbenchApproval[]
}

export interface TauriPromptSuggestion {
  label: string
  value?: string
}

export interface TauriAIWorkbenchProps {
  /** Pass `{ Channel, invoke }` from `@tauri-apps/api/core`, or omit to use the local preview runtime. */
  runtime?: TauriIpcRuntime
  /** Workspace title displayed in the desktop header. */
  title?: string
  /** Optional status badge label describing the connected backend (e.g. "Local Ollama" or "Tauri IPC"). */
  runtimeLabel?: string
  /** Initial color scheme inside the workbench container. Defaults to `dark`. */
  defaultScheme?: 'light' | 'dark'
  /** Starter prompts shown while the thread is empty. */
  suggestions?: TauriPromptSuggestion[]
  /** Override the Tauri streaming command name. Defaults to `lumen_stream_prompt`. */
  streamCommand?: string
  /** Override the Tauri cancel command name. Defaults to `lumen_cancel_stream`. */
  cancelCommand?: string
  /** Override the Tauri approval command name. Defaults to `lumen_resolve_approval`. */
  approvalCommand?: string
}

const defaultSuggestions: TauriPromptSuggestion[] = [
  {
    label: 'Summarize local workspace status',
    value: 'Summarize open engineering notes from the local Rust index.'
  },
  {
    label: 'Draft a safe migration checklist',
    value: 'Draft a step-by-step migration checklist and ask approval before writing any file.'
  }
]

const createId = (prefix: string): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? `${prefix}-${crypto.randomUUID()}`
    : `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`

const applyEvent = (message: WorkbenchMessage, event: TauriConversationEvent): WorkbenchMessage => {
  switch (event.type) {
    case 'delta':
      return { ...message, content: message.content + event.text }

    case 'reasoning':
      return { ...message, reasoning: message.reasoning + event.text }

    case 'source':
      return message.sources.some(item => item.id === event.source.id)
        ? message
        : { ...message, sources: [...message.sources, event.source] }

    case 'tool': {
      const exists = message.tools.some(item => item.id === event.tool.id)
      const tools = exists
        ? message.tools.map(item => (item.id === event.tool.id ? event.tool : item))
        : [...message.tools, event.tool]

      return { ...message, tools }
    }

    case 'approval':
      return message.approvals.some(item => item.id === event.approval.id)
        ? message
        : {
            ...message,
            approvals: [...message.approvals, { ...event.approval, status: 'pending', message: '' }]
          }
  }
}

const statusLabelFor = (phase: MessagePhase): string => {
  if (phase === 'streaming') return 'Streaming from Rust backend'
  if (phase === 'complete') return 'Response complete'
  if (phase === 'canceled') return 'Response stopped'

  return 'Stream interrupted'
}

/**
 * Desktop AI workbench styled with Lumen's Studio preset and backed by a Tauri v2 Rust channel.
 * Conversations remain in memory; keep storage, model credentials, and filesystem policies in Rust.
 */
export const TauriAIWorkbench = ({
  runtime,
  title = 'Local AI Workbench',
  runtimeLabel,
  defaultScheme = 'dark',
  suggestions = defaultSuggestions,
  streamCommand,
  cancelCommand,
  approvalCommand
}: TauriAIWorkbenchProps) => {
  const composerId = useId()
  const activeRuntime = useMemo(() => runtime ?? demoTauriAiRuntime(), [runtime])
  const badgeText = runtimeLabel ?? (runtime ? 'Tauri v2 IPC' : 'Local preview')

  const transport = useMemo(
    () =>
      createTauriAiTransport({
        runtime: activeRuntime,
        ...(streamCommand ? { streamCommand } : {}),
        ...(cancelCommand ? { cancelCommand } : {})
      }),
    [activeRuntime, cancelCommand, streamCommand]
  )

  const resolveApproval = useMemo(
    () =>
      createTauriApprovalHandler({
        invoke: activeRuntime.invoke,
        ...(approvalCommand ? { command: approvalCommand } : {})
      }),
    [activeRuntime, approvalCommand]
  )

  const [scheme, setScheme] = useState<'light' | 'dark'>(defaultScheme)
  const [messages, setMessages] = useState<WorkbenchMessage[]>([])
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState(false)
  const [approvalPending, setApprovalPending] = useState(false)
  const [failure, setFailure] = useState<string | undefined>(undefined)

  const controllerRef = useRef<AbortController | null>(null)
  const messagesRef = useRef<WorkbenchMessage[]>([])

  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  useEffect(
    () => () => {
      controllerRef.current?.abort()
    },
    []
  )

  const sendPrompt = async (rawPrompt: string) => {
    const prompt = rawPrompt.trim()

    if (!prompt || pending || approvalPending) return

    setFailure(undefined)
    setPending(true)

    const history = messagesRef.current.map(item => ({
      role: item.role,
      content: item.content,
      attachments: []
    }))

    const userMessage: WorkbenchMessage = {
      id: createId('user'),
      role: 'user',
      content: prompt,
      reasoning: '',
      phase: 'complete',
      sources: [],
      tools: [],
      approvals: []
    }

    const assistantId = createId('assistant')
    const assistantMessage: WorkbenchMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      reasoning: '',
      phase: 'streaming',
      sources: [],
      tools: [],
      approvals: []
    }

    setMessages(current => [...current, userMessage, assistantMessage])
    setDraft('')

    const controller = new AbortController()

    controllerRef.current = controller

    try {
      for await (const event of transport({ prompt, history, signal: controller.signal })) {
        if (controller.signal.aborted) break

        setMessages(current => current.map(item => (item.id === assistantId ? applyEvent(item, event) : item)))
      }

      const finalPhase: MessagePhase = controller.signal.aborted ? 'canceled' : 'complete'

      setMessages(current => current.map(item => (item.id === assistantId ? { ...item, phase: finalPhase } : item)))
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The Rust stream failed.'

      setFailure(message)
      setMessages(current => current.map(item => (item.id === assistantId ? { ...item, phase: 'error' } : item)))
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null

      setPending(false)
    }
  }

  const handleStop = () => {
    controllerRef.current?.abort()
  }

  const handleApproval = async (
    messageId: string,
    requestId: string,
    decision: 'approve' | 'reject'
  ): Promise<void> => {
    if (pending || approvalPending) return

    setApprovalPending(true)
    setMessages(current =>
      current.map(item =>
        item.id === messageId
          ? {
              ...item,
              approvals: item.approvals.map(entry =>
                entry.id === requestId ? { ...entry, status: 'submitting', message: 'Sending decision…' } : entry
              )
            }
          : item
      )
    )

    const outcome: TauriApprovalResult = await resolveApproval(requestId, decision)

    setMessages(current =>
      current.map(item =>
        item.id === messageId
          ? {
              ...item,
              approvals: item.approvals.map(entry =>
                entry.id === requestId ? { ...entry, status: outcome.status, message: outcome.message } : entry
              )
            }
          : item
      )
    )
    setApprovalPending(false)
  }

  const locked = pending || approvalPending

  return (
    <section
      aria-label={title}
      className="lumen-tauri-ai-workbench"
      data-lumen-preset="studio"
      data-lumen-scheme={scheme}
      data-theme={`lumen-${scheme}`}
    >
      <Card className="lumen-tauri-ai-workbench__frame">
        <Stack gap="group">
          <header className="lumen-tauri-ai-workbench__header">
            <Stack direction="horizontal" gap="related" wrap>
              <h2 className="lumen-tauri-ai-workbench__title">{title}</h2>
              <Badge variant={runtime ? 'success' : 'secondary'}>{badgeText}</Badge>
            </Stack>
            <Stack direction="horizontal" gap="related" wrap>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setScheme(current => (current === 'dark' ? 'light' : 'dark'))
                }}
              >
                {scheme === 'dark' ? 'Light theme' : 'Dark theme'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={locked || messages.length === 0}
                onClick={() => {
                  setMessages([])
                  setFailure(undefined)
                }}
              >
                New thread
              </Button>
            </Stack>
          </header>

          <MessageScroller autoScroll aria-label={title} className="lumen-tauri-ai-workbench__scroller">
            <Stack gap="group">
              {messages.length === 0 && (
                <Empty>
                  Send a prompt to stream reasoning, tool steps, citations, and explicit approvals over Tauri IPC.
                </Empty>
              )}
              {messages.map(message =>
                message.role === 'user' ? (
                  <Message key={message.id} data-ui-message-item={message.id} from="user" aria-label="You">
                    <p className="lumen-tauri-ai-workbench__text">{message.content}</p>
                  </Message>
                ) : (
                  <StreamMessage
                    key={message.id}
                    data-ui-message-item={message.id}
                    label="Assistant"
                    status={message.phase}
                    statusLabel={statusLabelFor(message.phase)}
                    actions={
                      message.content.length > 0 ? (
                        <MessageActions
                          label="Message actions"
                          messageId={message.id}
                          copyValue={message.content}
                          copyLabel="Copy response"
                          copiedLabel="Copied"
                          copyErrorLabel="Could not copy"
                          disabled={locked}
                        />
                      ) : undefined
                    }
                    sources={
                      message.sources.length > 0 ? (
                        <Stack aria-label="Sources" direction="horizontal" gap="related" wrap>
                          {message.sources.map(source => (
                            <SourceCitation key={source.id} href={source.href} label={source.label} />
                          ))}
                        </Stack>
                      ) : undefined
                    }
                  >
                    {message.reasoning && (
                      <Reasoning
                        label={
                          message.phase === 'streaming' && message.content.length === 0 ? 'Thinking…' : 'Reasoning'
                        }
                        status={
                          message.phase === 'streaming' && message.content.length === 0 ? 'streaming' : 'complete'
                        }
                      >
                        <p className="lumen-tauri-ai-workbench__text">{message.reasoning}</p>
                      </Reasoning>
                    )}
                    <p className="lumen-tauri-ai-workbench__text">{message.content}</p>
                    {message.tools.map(tool => (
                      <ToolActivity
                        key={tool.id}
                        label={tool.label}
                        status={tool.status}
                        statusLabel={tool.status === 'error' ? 'Tool failed' : tool.status}
                      >
                        <p>{tool.detail}</p>
                      </ToolActivity>
                    ))}
                    {message.approvals.map(approval => (
                      <ApprovalCard
                        key={approval.id}
                        requestId={approval.id}
                        label={approval.label}
                        status={
                          approval.status === 'approved' || approval.status === 'rejected' ? approval.status : 'pending'
                        }
                        statusLabel={approval.message || 'Waiting for your decision'}
                        disabled={locked || message.phase !== 'complete' || approval.status !== 'pending'}
                        approveLabel="Approve"
                        rejectLabel="Reject"
                        onResponse={response => {
                          handleApproval(message.id, response.requestId, response.response).catch(reportError)
                        }}
                      >
                        <p>{approval.detail}</p>
                      </ApprovalCard>
                    ))}
                  </StreamMessage>
                )
              )}
            </Stack>
          </MessageScroller>

          {failure && (
            <Alert role="alert" variant="warning">
              {failure}
            </Alert>
          )}

          {messages.length === 0 && suggestions.length > 0 && (
            <PromptSuggestions
              label="Suggested prompts"
              suggestions={suggestions}
              target={composerId}
              disabled={locked}
            />
          )}

          <PromptComposer
            id={composerId}
            label="Message"
            sendLabel="Send"
            stopLabel="Stop"
            value={draft}
            onValueChange={setDraft}
            pending={pending}
            disabled={approvalPending}
            onStop={handleStop}
            onPromptSubmit={({ text }) => {
              sendPrompt(text).catch(reportError)
            }}
          />
        </Stack>
      </Card>
    </section>
  )
}

/** Local preview using the in-memory Tauri IPC mock. Pass `{ Channel, invoke }` in a real Tauri v2 app. */
export const TauriAIWorkbenchDemo = () => <TauriAIWorkbench />
