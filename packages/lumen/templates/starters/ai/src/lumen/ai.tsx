import {
  lumenButtonPresets as buttons,
  lumenActionGroups as groups,
  type LumenApprovalStatus,
  type LumenStreamStatus,
  type LumenToolStatus
} from '@santi020k/lumen-core'
import {
  Alert,
  ApprovalCard,
  AttachmentList,
  AttachmentPreview,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Empty,
  FileUpload,
  Label,
  Message,
  MessageScroller,
  PageHeader,
  Progress,
  PromptComposer,
  Stack,
  StreamMessage,
  Switch,
  ToolActivity
} from '@santi020k/lumen-react'
import { useEffect, useRef, useState } from 'react'

/** Local fixtures only: replies, tools, uploads and approvals run in memory and call no service. */
export interface UploadItem {
  id: string
  name: string
  size: number
  type: string
  url?: string
  progress: number
  status: 'uploading' | 'ready' | 'error'
  error?: string
}
export interface ToolRun {
  id: string
  label: string
  detail: string
  status: LumenToolStatus
}
export interface ApprovalRequest {
  id: string
  label: string
  detail: string
  status: LumenApprovalStatus
}
export type ChatMessage =
  | { id: string; role: 'user'; text: string; attachments: UploadItem[] }
  | {
      id: string
      role: 'assistant'
      prompt: string
      attachments: UploadItem[]
      text: string
      status: LumenStreamStatus
      tools: ToolRun[]
      approval?: ApprovalRequest
      error?: string
    }
export interface ChatThread {
  id: string
  title: string
  messages: ChatMessage[]
}
type AssistantMessage = Extract<ChatMessage, { role: 'assistant' }>

const maxUploadBytes = 10 * 1024 * 1024
const actionWords = ['save', 'note', 'share', 'send']

const statusLabels: Record<LumenStreamStatus, string> = {
  idle: 'Waiting',
  streaming: 'Writing…',
  complete: 'Response complete',
  error: 'Response failed',
  canceled: 'Response stopped'
}

const toolLabels: Record<LumenToolStatus, string> = {
  queued: 'Queued',
  running: 'Running',
  success: 'Completed',
  error: 'Failed',
  canceled: 'Canceled'
}

const suggestions = [
  'Summarize the attached files',
  'Plan a launch checklist and save it to notes',
  'Draft a status update for the team'
]

const wait = (ms: number) =>
  new Promise<void>(resolve => {
    setTimeout(resolve, ms)
  })

/** Deterministic reply chunks for a prompt; files change the opening so previews are part of the answer. */
const replyChunks = (prompt: string, files: readonly UploadItem[]): string[] => [
  files.length > 0 ? `I read ${files.length} ${files.length === 1 ? 'file' : 'files'}. ` : 'Here is a first pass. ',
  `For “${prompt.trim().slice(0, 80)}”, `,
  'start with the goal, list the open questions, ',
  'then agree on one owner and a date for each step.'
]

const needsApproval = (prompt: string): boolean => {
  const text = prompt.toLowerCase()

  return actionWords.some(word => text.includes(word))
}

/** Streams chunks until done or aborted; a requested failure throws after part of the answer arrives. */
async function* streamReply(chunks: readonly string[], signal: AbortSignal, fail: boolean) {
  for (const [index, chunk] of chunks.entries()) {
    await wait(180)

    if (signal.aborted) return

    if (fail && index === 2) throw new Error('The connection dropped. Your message is kept, so you can try again.')

    yield chunk
  }
}

const formatBytes = (bytes: number): string =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`

const titleFrom = (prompt: string): string => {
  const text = prompt.trim().replace(/\s+/g, ' ')

  return text.length > 40 ? `${text.slice(0, 40)}…` : text || 'New conversation'
}

const newThread = (id: string): ChatThread => ({ id, title: 'New conversation', messages: [] })

const approvalLabel = (status: LumenApprovalStatus) => {
  if (status === 'pending') return 'Waiting for your decision'
  if (status === 'approved') return 'Approved'
  return 'Declined. Nothing was saved.'
}

export const StarterApp = () => {
  const [threads, setThreads] = useState<ChatThread[]>(() => [newThread('thread-1')])
  const [activeId, setActiveId] = useState('thread-1')
  const [draft, setDraft] = useState('')
  const [uploads, setUploads] = useState<UploadItem[]>([])
  const [streamingId, setStreamingId] = useState<string>()
  const [failNext, setFailNext] = useState(false)
  const counter = useRef(1)
  const abortRef = useRef<AbortController | null>(null)
  const timers = useRef(new Map<string, ReturnType<typeof setInterval>>())
  const urls = useRef(new Set<string>())

  useEffect(() => {
    const ownedTimers = timers.current
    const ownedUrls = urls.current

    return () => {
      abortRef.current?.abort()

      for (const timer of ownedTimers.values()) clearInterval(timer)

      for (const url of ownedUrls) URL.revokeObjectURL(url)
    }
  }, [])

  const nextId = (prefix: string) => {
    counter.current += 1

    return `${prefix}-${counter.current}`
  }

  /** Revokes a preview URL for a file that will never be sent; sent files keep theirs for the thread. */
  const releasePreview = (item: UploadItem | undefined) => {
    if (!item?.url || !urls.current.has(item.url)) return

    URL.revokeObjectURL(item.url)

    urls.current.delete(item.url)
  }

  const active = threads.find(thread => thread.id === activeId) ?? threads[0]
  const uploading = uploads.some(item => item.status === 'uploading')

  const updateAssistant = (
    threadId: string,
    messageId: string,
    change: (message: AssistantMessage) => AssistantMessage
  ) => {
    setThreads(current =>
      current.map(thread =>
        thread.id === threadId
          ? {
              ...thread,
              messages: thread.messages.map(message =>
                message.id === messageId && message.role === 'assistant' ? change(message) : message
              )
            }
          : thread
      )
    )
  }

  const respond = async (threadId: string, messageId: string, prompt: string, files: UploadItem[]) => {
    const controller = new AbortController()
    const fail = failNext

    abortRef.current = controller

    setStreamingId(messageId)

    setFailNext(false)

    const tools: ToolRun[] =
      files.length > 0
        ? [
            {
              id: 'read',
              label: 'Read attachments',
              detail: files.map(file => file.name).join(', '),
              status: 'running'
            }
          ]
        : []

    updateAssistant(threadId, messageId, message => {
      // A retry starts clean: the earlier text, error and approval belong to the failed attempt.
      const next: AssistantMessage = { ...message, text: '', status: 'streaming', tools }

      delete next.error

      delete next.approval

      return next
    })

    try {
      for await (const chunk of streamReply(replyChunks(prompt, files), controller.signal, fail)) {
        updateAssistant(threadId, messageId, message => ({
          ...message,
          text: message.text + chunk,
          tools: message.tools.map(tool => (tool.id === 'read' ? { ...tool, status: 'success' } : tool))
        }))
      }

      updateAssistant(threadId, messageId, message => ({
        ...message,
        status: controller.signal.aborted ? 'canceled' : 'complete',
        tools: message.tools.map(tool =>
          tool.status === 'running' ? { ...tool, status: controller.signal.aborted ? 'canceled' : 'success' } : tool
        ),
        ...(!controller.signal.aborted && needsApproval(prompt)
          ? {
              approval: {
                id: `${messageId}-approval`,
                label: 'Save this answer to project notes?',
                detail: 'The demonstration stores the note in memory only. Nothing leaves this page.',
                status: 'pending'
              }
            }
          : {})
      }))
    } catch (error) {
      updateAssistant(threadId, messageId, message => ({
        ...message,
        status: 'error',
        error: error instanceof Error ? error.message : 'Something went wrong. Try again.',
        tools: message.tools.map(tool => (tool.status === 'running' ? { ...tool, status: 'error' } : tool))
      }))
    } finally {
      if (abortRef.current === controller) abortRef.current = null

      setStreamingId(current => (current === messageId ? undefined : current))
    }
  }

  const send = (text: string) => {
    if (!active || streamingId || uploading) return

    const files = uploads.filter(item => item.status === 'ready')
    const assistantId = nextId('assistant')

    setThreads(current =>
      current.map(thread =>
        thread.id === active.id
          ? {
              ...thread,
              title: thread.messages.length === 0 ? titleFrom(text) : thread.title,
              messages: [
                ...thread.messages,
                { id: nextId('user'), role: 'user', text, attachments: files },
                {
                  id: assistantId,
                  role: 'assistant',
                  prompt: text,
                  attachments: files,
                  text: '',
                  status: 'idle',
                  tools: []
                }
              ]
            }
          : thread
      )
    )

    setDraft('')

    // Failed files are cleared without being sent, so their previews are released now.
    for (const item of uploads) if (item.status === 'error') releasePreview(item)

    setUploads(current => current.filter(item => item.status === 'uploading'))

    respond(active.id, assistantId, text, files).catch(() => undefined)
  }

  const decide = (threadId: string, message: AssistantMessage, decision: 'approve' | 'reject') => {
    const approved = decision === 'approve'

    updateAssistant(threadId, message.id, current => ({
      ...current,
      ...(current.approval ? { approval: { ...current.approval, status: approved ? 'approved' : 'rejected' } } : {}),
      tools: approved
        ? [...current.tools, { id: 'save', label: 'Save to notes', detail: 'Writing the note…', status: 'running' }]
        : current.tools
    }))

    if (!approved) return

    setTimeout(() => {
      updateAssistant(threadId, message.id, current => ({
        ...current,
        tools: current.tools.map(tool =>
          tool.id === 'save' ? { ...tool, detail: 'Saved to project notes in memory.', status: 'success' } : tool
        )
      }))
    }, 600)
  }

  const startUpload = (item: UploadItem) => {
    const willFail = item.name.toLowerCase().includes('fail')

    const timer = setInterval(() => {
      setUploads(current =>
        current.map(upload => {
          if (upload.id !== item.id) return upload

          const progress = Math.min(100, upload.progress + 20)

          if (willFail && progress >= 60) {
            clearInterval(timer)

            timers.current.delete(item.id)

            return { ...upload, progress, status: 'error', error: 'Upload interrupted. Retry to send it again.' }
          }

          if (progress === 100) {
            clearInterval(timer)

            timers.current.delete(item.id)

            return { ...upload, progress, status: 'ready' }
          }

          return { ...upload, progress }
        })
      )
    }, 200)

    timers.current.set(item.id, timer)
  }

  const addFiles = (files: FileList | null) => {
    const items = [...(files ?? [])].map((file): UploadItem => {
      const tooLarge = file.size > maxUploadBytes
      const url = !tooLarge && file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined

      if (url) urls.current.add(url)

      return {
        id: nextId('file'),
        name: file.name,
        size: file.size,
        type: file.type,
        progress: 0,
        status: tooLarge ? 'error' : 'uploading',
        ...(url ? { url } : {}),
        ...(tooLarge ? { error: `Larger than ${formatBytes(maxUploadBytes)}. Choose a smaller file.` } : {})
      }
    })

    setUploads(current => [...current, ...items])

    for (const item of items) if (item.status === 'uploading') startUpload(item)
  }

  const removeUpload = (id: string) => {
    const timer = timers.current.get(id)

    if (timer) clearInterval(timer)

    timers.current.delete(id)

    // Removing or canceling discards the file before it is sent.
    releasePreview(uploads.find(item => item.id === id))

    setUploads(current => current.filter(item => item.id !== id))
  }

  const retryUpload = (item: UploadItem) => {
    // A retried name drops the failure marker so the fixture succeeds the second time.
    const retried: UploadItem = { ...item, name: item.name.replace(/fail/gi, 'ok'), progress: 0, status: 'uploading' }

    delete retried.error

    setUploads(current => current.map(upload => (upload.id === item.id ? retried : upload)))

    startUpload(retried)
  }

  const renderPreview = (file: UploadItem) => (
    <li key={file.id}>
      <AttachmentPreview
        alt={file.name}
        contentType={file.type}
        {...(file.url ? { src: file.url } : {})}
        caption={`${file.name} · ${formatBytes(file.size)}`}
      />
    </li>
  )

  return (
    <main className="starter-app">
      <Stack gap="section">
        <PageHeader
          title="AI workspace"
          description="Conversations, tools and files run against a local fixture. Nothing leaves this page."
          actions={
            <Label>
              <Switch
                checked={failNext}
                onChange={event => {
                  setFailNext(event.currentTarget.checked)
                }}
              />{' '}
              Fail the next response
            </Label>
          }
        />
        <Stack direction="horizontal" gap="section" align="start" wrap>
          <Card aria-label="Thread history">
            <CardHeader>
              <CardTitle>Threads</CardTitle>
            </CardHeader>
            <CardContent>
              <Stack gap="related">
                <Button
                  disabled={Boolean(streamingId)}
                  onClick={() => {
                    const id = nextId('thread')

                    setThreads(current => [newThread(id), ...current])

                    setActiveId(id)
                  }}
                >
                  New conversation
                </Button>
                {threads.map(thread => (
                  <Button
                    key={thread.id}
                    variant={thread.id === active?.id ? 'secondary' : 'ghost'}
                    aria-current={thread.id === active?.id ? 'true' : undefined}
                    onClick={() => {
                      setActiveId(thread.id)
                    }}
                  >
                    {thread.title}
                    <Badge variant="outline">{thread.messages.filter(message => message.role === 'user').length}</Badge>
                  </Button>
                ))}
              </Stack>
            </CardContent>
          </Card>
          <Card aria-label="Conversation" style={{ flex: '1 1 32rem' }}>
            <CardHeader>
              <CardTitle>{active?.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <Stack gap="group">
                <MessageScroller autoScroll aria-label="Messages" style={{ maxHeight: '32rem', overflowY: 'auto' }}>
                  <Stack gap="group">
                    {active?.messages.length === 0 && (
                      <Empty>
                        <h3>Start a conversation</h3>
                        <p>Ask a question, attach files, or ask the assistant to save notes to try approvals.</p>
                      </Empty>
                    )}
                    {active?.messages.map(message =>
                      message.role === 'user' ? (
                        <Message key={message.id} from="user" aria-label="You">
                          <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{message.text}</p>
                          {message.attachments.length > 0 && (
                            <AttachmentList aria-label="Attached files">
                              {message.attachments.map(renderPreview)}
                            </AttachmentList>
                          )}
                        </Message>
                      ) : (
                        <StreamMessage
                          key={message.id}
                          label="Assistant"
                          status={message.status}
                          statusLabel={statusLabels[message.status]}
                          actions={
                            (message.status === 'error' || message.status === 'canceled') && (
                              <Button
                                {...buttons.compact}
                                disabled={Boolean(streamingId)}
                                onClick={() => {
                                  if (active)
                                    respond(active.id, message.id, message.prompt, message.attachments).catch(
                                      () => undefined
                                    )
                                }}
                              >
                                Retry response
                              </Button>
                            )
                          }
                        >
                          <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{message.text}</p>
                          {message.error && (
                            <Alert variant="destructive" role="alert">
                              <strong>Response failed</strong>
                              <p>{message.error}</p>
                            </Alert>
                          )}
                          {message.tools.map(tool => (
                            <ToolActivity
                              key={tool.id}
                              label={tool.label}
                              status={tool.status}
                              statusLabel={toolLabels[tool.status]}
                            >
                              <p>{tool.detail}</p>
                            </ToolActivity>
                          ))}
                          {message.approval && (
                            <ApprovalCard
                              requestId={message.approval.id}
                              label={message.approval.label}
                              status={message.approval.status}
                              statusLabel={approvalLabel(message.approval.status)}
                              onResponse={({ response }) => {
                                if (active) decide(active.id, message, response)
                              }}
                            >
                              <p>{message.approval.detail}</p>
                            </ApprovalCard>
                          )}
                        </StreamMessage>
                      )
                    )}
                  </Stack>
                </MessageScroller>
                {active?.messages.length === 0 && (
                  <Stack {...groups.toolbar.layout} aria-label="Suggested prompts">
                    {suggestions.map(suggestion => (
                      <Button
                        key={suggestion}
                        {...groups.toolbar.action}
                        onClick={() => {
                          setDraft(suggestion)
                        }}
                      >
                        {suggestion}
                      </Button>
                    ))}
                  </Stack>
                )}
                <section aria-labelledby="starter-files">
                  <Stack gap="related">
                    <strong id="starter-files">Files</strong>
                    <FileUpload
                      multiple
                      disabled={Boolean(streamingId)}
                      hint={`Images show a preview. Up to ${formatBytes(maxUploadBytes)} each; a name containing “fail” simulates an interrupted upload.`}
                      onChange={event => {
                        addFiles(event.currentTarget.files)

                        event.currentTarget.value = ''
                      }}
                    />
                    {uploads.length > 0 && (
                      <AttachmentList aria-label="Files to send">
                        {uploads.map(item => (
                          <li key={item.id}>
                            <AttachmentPreview
                              alt={item.name}
                              contentType={item.type}
                              {...(item.url ? { src: item.url } : {})}
                              caption={`${item.name} · ${formatBytes(item.size)}`}
                              actions={
                                <Stack {...groups.toolbar.layout} aria-label={item.name}>
                                  {item.status === 'error' && !item.error?.startsWith('Larger') && (
                                    <Button
                                      {...groups.toolbar.action}
                                      onClick={() => {
                                        retryUpload(item)
                                      }}
                                    >
                                      Retry upload
                                    </Button>
                                  )}
                                  <Button
                                    {...groups.toolbar.quiet}
                                    aria-label={`${item.status === 'uploading' ? 'Cancel' : 'Remove'} ${item.name}`}
                                    onClick={() => {
                                      removeUpload(item.id)
                                    }}
                                  >
                                    {item.status === 'uploading' ? 'Cancel' : 'Remove'}
                                  </Button>
                                </Stack>
                              }
                            >
                              <Progress
                                value={item.progress}
                                showValue
                                aria-label={`Upload progress for ${item.name}`}
                                valueLabel={item.status === 'ready' ? 'Ready' : `${item.progress}%`}
                              />
                              {item.error && <p role="alert">{item.error}</p>}
                            </AttachmentPreview>
                          </li>
                        ))}
                      </AttachmentList>
                    )}
                  </Stack>
                </section>
                <PromptComposer
                  label="Message"
                  sendLabel="Send"
                  stopLabel="Stop"
                  value={draft}
                  onValueChange={setDraft}
                  pending={Boolean(streamingId)}
                  disabled={uploading}
                  onStop={() => abortRef.current?.abort()}
                  onPromptSubmit={({ text }) => {
                    send(text)
                  }}
                />
                {uploading && <p role="status">Waiting for uploads to finish before sending.</p>}
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      </Stack>
    </main>
  )
}
