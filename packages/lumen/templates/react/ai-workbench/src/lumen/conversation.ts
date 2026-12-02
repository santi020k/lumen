import { useEffect, useRef, useState } from 'react'

type ConversationPhase = 'streaming' | 'complete' | 'error' | 'canceled'

interface ConversationSource {
  id: string
  label: string
  href: string
}

export interface ConversationAttachment {
  id: string
  name: string
}

interface ConversationTool {
  id: string
  label: string
  detail: string
  status: 'queued' | 'running' | 'success' | 'error' | 'canceled'
}

export interface ConversationApproval {
  id: string
  label: string
  detail: string
  status: 'pending' | 'submitting' | 'approved' | 'rejected' | 'uncertain'
  message: string
}
export interface ConversationMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  /** Plain-text model reasoning, streamed before the answer. Empty when the provider sends none. */
  reasoning: string
  phase: ConversationPhase
  sources: ConversationSource[]
  tools: ConversationTool[]
  approvals: ConversationApproval[]
  attachments: ConversationAttachment[]
}

interface ConversationRequest {
  prompt: string
  history: readonly { role: 'user' | 'assistant'; content: string; attachments: readonly ConversationAttachment[] }[]
  signal: AbortSignal
}

/** The host normalizes its provider's stream. This adapter is for read-only generation. */
export type ConversationTransport = (request: ConversationRequest) => AsyncIterable<unknown>
export type ConversationEvent =
  | { type: 'delta'; text: string }
  | { type: 'reasoning'; text: string }
  | { type: 'source'; source: ConversationSource }
  | { type: 'tool'; tool: ConversationTool }
  | { type: 'approval'; approval: Pick<ConversationApproval, 'id' | 'label' | 'detail'> }
export interface ConversationApprovalResult {
  status: 'approved' | 'rejected' | 'uncertain'
  message: string
}

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const text = (value: unknown): value is string => typeof value === 'string'

const identity = (value: unknown): value is Record<string, unknown> & { id: string; label: string } =>
  record(value) && text(value.id) && value.id.trim().length > 0 && text(value.label)

const sourceEvent = (value: unknown): ConversationEvent | undefined =>
  identity(value) && text(value.href)
    ? { type: 'source', source: { id: value.id, label: value.label, href: value.href } }
    : undefined

const approvalEvent = (value: unknown): ConversationEvent | undefined =>
  identity(value) && text(value.detail)
    ? { type: 'approval', approval: { id: value.id, label: value.label, detail: value.detail } }
    : undefined

const toolEvent = (value: unknown): ConversationEvent | undefined => {
  if (!identity(value) || !text(value.detail)) return undefined

  const status = value.status

  if (
    status === 'queued' ||
    status === 'running' ||
    status === 'success' ||
    status === 'error' ||
    status === 'canceled'
  )
    return { type: 'tool', tool: { id: value.id, label: value.label, detail: value.detail, status } }

  return undefined
}

/** Parse untrusted transport events before they enter the view model. Content is plain text. */
export const parseConversationEvent = (value: unknown): ConversationEvent => {
  if (!record(value)) throw new TypeError('Invalid conversation event.')

  let event: ConversationEvent | undefined

  switch (value.type) {
    case 'delta':
      event = text(value.text) ? { type: 'delta', text: value.text } : undefined

      break

    case 'reasoning':
      event = text(value.text) ? { type: 'reasoning', text: value.text } : undefined

      break

    case 'source':
      event = sourceEvent(value.source)

      break

    case 'approval':
      event = approvalEvent(value.approval)

      break

    case 'tool':
      event = toolEvent(value.tool)

      break
  }

  if (!event) throw new TypeError('Invalid conversation event.')

  return event
}

const replace = <T extends { id: string }>(items: T[], item: T): T[] =>
  items.some(current => current.id === item.id)
    ? items.map(current => (current.id === item.id ? item : current))
    : [...items, item]

interface ApprovalDecision {
  status: ConversationApproval['status']
  message: string
}

type ApprovalProposal = Pick<ConversationApproval, 'id' | 'label' | 'detail'>

const preserveApproval = (event: ConversationEvent, requests: Map<string, ApprovalProposal>): void => {
  if (event.type !== 'approval') return

  const previous = requests.get(event.approval.id)

  if (previous && (previous.label !== event.approval.label || previous.detail !== event.approval.detail))
    throw new TypeError('An approval request ID cannot change its proposal.')

  requests.set(event.approval.id, event.approval)
}

const applyEvent = (
  message: ConversationMessage,
  event: ConversationEvent,
  decisions: ReadonlyMap<string, ApprovalDecision>
): ConversationMessage => {
  if (event.type === 'delta') return { ...message, content: message.content + event.text }

  if (event.type === 'reasoning') return { ...message, reasoning: message.reasoning + event.text }

  if (event.type === 'source') return { ...message, sources: replace(message.sources, event.source) }

  if (event.type === 'tool') return { ...message, tools: replace(message.tools, event.tool) }

  if (message.approvals.some(approval => approval.id === event.approval.id)) return message

  const status = decisions.get(event.approval.id) ?? { status: 'pending', message: '' }

  return { ...message, approvals: [...message.approvals, { ...event.approval, ...status }] }
}

const empty = (
  id: string,
  role: 'user' | 'assistant',
  content = '',
  attachments: ConversationAttachment[] = []
): ConversationMessage => ({
  id,
  role,
  content,
  reasoning: '',
  phase: role === 'user' ? 'complete' : 'streaming',
  sources: [],
  tools: [],
  approvals: [],
  attachments
})

export const useConversation = ({
  transport,
  onApproval,
  errorMessage,
  uncertainMessage
}: {
  transport: ConversationTransport
  onApproval?: (id: string, decision: 'approve' | 'reject') => Promise<ConversationApprovalResult>
  errorMessage: string
  uncertainMessage: string
}) => {
  const [messages, setMessages] = useState<ConversationMessage[]>([])
  const messagesRef = useRef<ConversationMessage[]>([])
  const runRef = useRef<{ token: number; controller: AbortController; messageId: string } | undefined>(undefined)
  const sequenceRef = useRef(0)
  const mountedRef = useRef(false)
  const busyApprovalsRef = useRef(new Set<string>())
  const decisionsRef = useRef(new Map<string, { status: ConversationApproval['status']; message: string }>())
  const approvalRequestsRef = useRef(new Map<string, ApprovalProposal>())
  const [failure, setFailure] = useState('')
  const [versions, setVersions] = useState<{ id: number; messages: ConversationMessage[] }[]>([])
  const versionRef = useRef(0)
  const isMounted = () => mountedRef.current
  const currentRun = () => runRef.current
  const idle = () => !runRef.current && busyApprovalsRef.current.size === 0

  const archive = (history: ConversationMessage[]) => {
    const id = ++versionRef.current

    setVersions(previous => [...previous, { id, messages: history }])
  }

  const commit = (next: ConversationMessage[]) => {
    messagesRef.current = next

    if (mountedRef.current) setMessages(next)
  }

  useEffect(() => {
    mountedRef.current = true

    return () => {
      mountedRef.current = false

      runRef.current?.controller.abort()

      runRef.current = undefined
    }
  }, [])

  const update = (id: string, change: (message: ConversationMessage) => ConversationMessage) => {
    commit(messagesRef.current.map(message => (message.id === id ? change(message) : message)))
  }

  const canStart = (prompt: string) => isMounted() && prompt.trim().length > 0 && idle()

  const endRun = (token: number) => {
    if (currentRun()?.token === token) runRef.current = undefined
  }

  const historyFor = (prompt: string, retry: boolean, token: number, attachments: ConversationAttachment[]) =>
    retry
      ? messagesRef.current.slice(0, -1)
      : [...messagesRef.current, empty(`user-${token}`, 'user', prompt, attachments)]

  const send = async (prompt: string, retry = false, attachments: ConversationAttachment[] = []): Promise<boolean> => {
    if (!canStart(prompt)) return false

    const controller = new AbortController()
    const token = ++sequenceRef.current
    const messageId = `assistant-${token}`
    const history = historyFor(prompt, retry, token, attachments)

    runRef.current = { token, controller, messageId }

    setFailure('')

    commit([...history, empty(messageId, 'assistant')])

    const current = () => mountedRef.current && runRef.current?.token === token && !controller.signal.aborted

    try {
      const context = history.map(({ role, content, attachments: files }) => ({ role, content, attachments: files }))

      for await (const raw of transport({ prompt, history: context, signal: controller.signal })) {
        if (!current()) return false

        const event = parseConversationEvent(raw)

        preserveApproval(event, approvalRequestsRef.current)

        update(messageId, message => applyEvent(message, event, decisionsRef.current))
      }

      if (!current()) return false

      update(messageId, message => ({ ...message, phase: 'complete' }))

      return true
    } catch {
      if (current()) {
        update(messageId, message => ({ ...message, phase: 'error' }))

        setFailure(errorMessage)
      }

      return false
    } finally {
      endRun(token)
    }
  }

  const stop = () => {
    const active = runRef.current

    if (!active) return

    runRef.current = undefined

    active.controller.abort()

    update(active.messageId, message => ({
      ...message,
      phase: 'canceled',
      tools: message.tools.map(tool =>
        tool.status === 'queued' || tool.status === 'running' ? { ...tool, status: 'canceled' } : tool
      )
    }))
  }

  const canRespond = (message: ConversationMessage | undefined, id: string) =>
    isMounted() &&
    idle() &&
    !decisionsRef.current.has(id) &&
    message?.phase === 'complete' &&
    message.approvals.some(approval => approval.id === id && approval.status === 'pending')

  const respond = async (messageId: string, id: string, decision: 'approve' | 'reject') => {
    const message = messagesRef.current.find(item => item.id === messageId)
    const key = `${messageId}:${id}`

    if (!onApproval || !canRespond(message, id)) return

    busyApprovalsRef.current.add(key)

    const setApproval = (status: ConversationApproval['status'], messageText: string) => {
      decisionsRef.current.set(id, { status, message: messageText })

      update(messageId, item => ({
        ...item,
        approvals: item.approvals.map(current =>
          current.id === id ? { ...current, status, message: messageText } : current
        )
      }))
    }

    setApproval('submitting', '')

    try {
      const result = await onApproval(id, decision)

      if (isMounted()) setApproval(result.status, result.message)
    } catch {
      if (isMounted()) setApproval('uncertain', uncertainMessage)
    } finally {
      busyApprovalsRef.current.delete(key)
    }
  }

  const last = messages[messages.length - 1]

  return {
    messages,
    failure,
    versions,
    pending: messages.some(message => message.phase === 'streaming'),
    approvalPending: messages.some(message => message.approvals.some(approval => approval.status === 'submitting')),
    send,
    stop,
    respond,
    revise: (id: string, prompt: string, attachments: ConversationAttachment[]) => {
      if (!idle() || !prompt.trim()) return Promise.resolve(false)

      const current = messagesRef.current
      const index = current.findIndex(message => message.id === id && message.role === 'user')

      if (index < 0) return Promise.resolve(false)

      archive(current)

      commit(current.slice(0, index))

      return send(prompt, false, attachments)
    },
    restoreVersion: (id: number): boolean => {
      const version = versions.find(item => item.id === id)

      if (!version || !idle()) return false

      const current = messagesRef.current

      setVersions(previous => previous.map(item => (item.id === id ? { ...item, messages: current } : item)))

      commit(
        version.messages.map(message => ({
          ...message,
          approvals: message.approvals.map(approval => ({
            ...approval,
            ...(decisionsRef.current.get(approval.id) ?? {})
          }))
        }))
      )

      setFailure('')

      return true
    },
    retry: () => {
      const all = messagesRef.current
      const lastMessage = all[all.length - 1]
      const prompt = all[all.length - 2]

      if (
        lastMessage?.role !== 'assistant' ||
        !['error', 'canceled'].includes(lastMessage.phase) ||
        prompt?.role !== 'user'
      )
        return Promise.resolve(false)

      if (!idle()) return Promise.resolve(false)

      archive(all)

      return send(prompt.content, true)
    },
    canRetry: last?.role === 'assistant' && (last.phase === 'error' || last.phase === 'canceled')
  }
}
