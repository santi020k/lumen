export interface TauriConversationAttachment {
  id: string
  name: string
}

export interface TauriConversationSource {
  id: string
  label: string
  href: string
}

export type TauriToolStatus = 'queued' | 'running' | 'success' | 'error' | 'canceled'

export interface TauriConversationTool {
  id: string
  label: string
  detail: string
  status: TauriToolStatus
}

export interface TauriConversationApproval {
  id: string
  label: string
  detail: string
}

export interface TauriApprovalResult {
  status: 'approved' | 'rejected' | 'uncertain'
  message: string
}

export type TauriConversationEvent =
  | { type: 'delta'; text: string }
  | { type: 'reasoning'; text: string }
  | { type: 'source'; source: TauriConversationSource }
  | { type: 'tool'; tool: TauriConversationTool }
  | { type: 'approval'; approval: TauriConversationApproval }

export type TauriAiStreamFrame =
  | { event: 'delta'; data: { text: string } }
  | { event: 'reasoning'; data: { text: string } }
  | { event: 'source'; data: TauriConversationSource }
  | { event: 'tool'; data: TauriConversationTool }
  | { event: 'approval'; data: TauriConversationApproval }
  | { event: 'done' }
  | { event: 'error'; data: { message: string } }

export interface TauriConversationRequest {
  prompt: string
  history: readonly {
    role: 'user' | 'assistant'
    content: string
    attachments: readonly TauriConversationAttachment[]
  }[]
  signal: AbortSignal
}

export type TauriConversationTransport = (request: TauriConversationRequest) => AsyncIterable<TauriConversationEvent>

/** Structural match for `Channel<T>` from `@tauri-apps/api/core`. */
export interface TauriChannelLike<T> {
  onmessage: ((message: T) => void) | null
}

/** Structural match for the `Channel` constructor from `@tauri-apps/api/core`. */
export type TauriChannelConstructor = new <T>() => TauriChannelLike<T>

/** Structural match for `invoke` from `@tauri-apps/api/core`. */
export type TauriInvokeFn = (command: string, args?: Record<string, unknown>) => Promise<unknown>

/** Pass `{ Channel, invoke }` imported from `@tauri-apps/api/core`. */
export interface TauriIpcRuntime {
  Channel: TauriChannelConstructor
  invoke: TauriInvokeFn
}

export interface TauriAiTransportOptions {
  runtime: TauriIpcRuntime
  /** Tauri command that streams frames over `onEvent`. Defaults to `lumen_stream_prompt`. */
  streamCommand?: string
  /** Tauri command called when `AbortSignal` fires. Defaults to `lumen_cancel_stream`. */
  cancelCommand?: string
  /** Optional custom request ID factory. Defaults to `crypto.randomUUID`. */
  createRequestId?: () => string
}

export interface TauriApprovalHandlerOptions {
  invoke: TauriInvokeFn
  /** Tauri command that resolves an explicit user approval decision. Defaults to `lumen_resolve_approval`. */
  command?: string
  /** Fallback text when the Rust command throws or returns an unrecognized status. */
  uncertainMessage?: string
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isString = (value: unknown): value is string => typeof value === 'string'

const hasIdentity = (value: unknown): value is Record<string, unknown> & { id: string; label: string } =>
  isRecord(value) && isString(value.id) && value.id.trim().length > 0 && isString(value.label)

const isToolStatus = (value: unknown): value is TauriToolStatus =>
  value === 'queued' || value === 'running' || value === 'success' || value === 'error' || value === 'canceled'

/** Validates untrusted IPC frames emitted by a Tauri Rust channel before they reach UI state. */
export const parseTauriAiStreamFrame = (value: unknown): TauriAiStreamFrame => {
  if (!isRecord(value) || !isString(value.event)) {
    throw new TypeError('Invalid Tauri AI stream frame.')
  }

  switch (value.event) {
    case 'done':
      return { event: 'done' }

    case 'delta':
      if (isRecord(value.data) && isString(value.data.text)) {
        return { event: 'delta', data: { text: value.data.text } }
      }

      break

    case 'reasoning':
      if (isRecord(value.data) && isString(value.data.text)) {
        return { event: 'reasoning', data: { text: value.data.text } }
      }

      break

    case 'source':
      if (hasIdentity(value.data) && isString(value.data.href)) {
        return {
          event: 'source',
          data: { id: value.data.id, label: value.data.label, href: value.data.href }
        }
      }

      break

    case 'tool':
      if (hasIdentity(value.data) && isString(value.data.detail) && isToolStatus(value.data.status)) {
        return {
          event: 'tool',
          data: {
            id: value.data.id,
            label: value.data.label,
            detail: value.data.detail,
            status: value.data.status
          }
        }
      }

      break

    case 'approval':
      if (hasIdentity(value.data) && isString(value.data.detail)) {
        return {
          event: 'approval',
          data: { id: value.data.id, label: value.data.label, detail: value.data.detail }
        }
      }

      break

    case 'error':
      if (isRecord(value.data) && isString(value.data.message)) {
        return { event: 'error', data: { message: value.data.message } }
      }

      break

    default:
      break
  }

  throw new TypeError(`Malformed Tauri AI stream frame for event "${value.event}".`)
}

const frameToEvent = (frame: TauriAiStreamFrame): TauriConversationEvent | undefined => {
  switch (frame.event) {
    case 'delta':
      return { type: 'delta', text: frame.data.text }

    case 'reasoning':
      return { type: 'reasoning', text: frame.data.text }

    case 'source':
      return { type: 'source', source: frame.data }

    case 'tool':
      return { type: 'tool', tool: frame.data }

    case 'approval':
      return { type: 'approval', approval: frame.data }

    case 'done':
    case 'error':
      return undefined
  }
}

const nextId = (): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `req-${Date.now()}-${Math.random().toString(16).slice(2)}`

/**
 * Bridges a Tauri v2 `Channel` streaming command into Lumen's provider-neutral `ConversationTransport`
 * contract. Keeps streaming read-only; side effects go through `createTauriApprovalHandler`.
 */
export const createTauriAiTransport = ({
  runtime,
  streamCommand = 'lumen_stream_prompt',
  cancelCommand = 'lumen_cancel_stream',
  createRequestId = nextId
}: TauriAiTransportOptions): TauriConversationTransport =>
  async function* transport(request) {
    if (request.signal.aborted) return

    const requestId = createRequestId()
    const channel = new runtime.Channel<unknown>()
    const queue: TauriConversationEvent[] = []
    let finished = false
    let failure: Error | undefined
    let wake: (() => void) | undefined

    const notify = () => {
      const resolver = wake

      wake = undefined
      resolver?.()
    }

    const onAbort = () => {
      finished = true
      notify()
      runtime.invoke(cancelCommand, { requestId }).catch(() => undefined)
    }

    request.signal.addEventListener('abort', onAbort, { once: true })

    channel.onmessage = raw => {
      if (finished || request.signal.aborted) return

      try {
        const frame = parseTauriAiStreamFrame(raw)

        if (frame.event === 'done') {
          finished = true
          notify()

          return
        }

        if (frame.event === 'error') {
          failure = new Error(frame.data.message || 'The Rust backend reported a stream failure.')
          finished = true
          notify()

          return
        }

        const event = frameToEvent(frame)

        if (event) {
          queue.push(event)
          notify()
        }
      } catch (error) {
        failure = error instanceof Error ? error : new Error('Invalid stream frame from Tauri backend.')
        finished = true
        notify()
      }
    }

    const invocation = (async () => {
      try {
        await runtime.invoke(streamCommand, {
          requestId,
          prompt: request.prompt,
          history: request.history,
          onEvent: channel
        })
      } catch (error: unknown) {
        if (!request.signal.aborted) {
          failure = error instanceof Error ? error : new Error('Tauri stream command failed.')
        }
      }

      finished = true
      notify()
    })()

    try {
      while (true) {
        while (queue.length > 0) {
          const item = queue.shift()

          if (item && !request.signal.aborted) yield item
        }

        if (failure) throw failure
        if (finished || request.signal.aborted) break

        await new Promise<void>(resolve => {
          wake = resolve
        })
      }
    } finally {
      finished = true
      channel.onmessage = null
      request.signal.removeEventListener('abort', onAbort)
      await invocation
    }
  }

/**
 * Routes explicit user approval decisions to a Rust Tauri command. Any thrown error or unexpected
 * payload returns `uncertain` so the workbench blocks duplicate submission until the host verifies state.
 */
export const createTauriApprovalHandler =
  ({
    invoke,
    command = 'lumen_resolve_approval',
    uncertainMessage = 'The desktop backend did not confirm the action outcome. Verify it before trying again.'
  }: TauriApprovalHandlerOptions) =>
  async (requestId: string, decision: 'approve' | 'reject'): Promise<TauriApprovalResult> => {
    try {
      const response = await invoke(command, { requestId, decision })

      if (
        isRecord(response) &&
        (response.status === 'approved' || response.status === 'rejected' || response.status === 'uncertain') &&
        isString(response.message)
      ) {
        return { status: response.status, message: response.message }
      }

      return { status: 'uncertain', message: uncertainMessage }
    } catch {
      return { status: 'uncertain', message: uncertainMessage }
    }
  }

class DemoTauriChannel<T> implements TauriChannelLike<T> {
  onmessage: ((message: T) => void) | null = null
}

const isChannelLike = (value: unknown): value is TauriChannelLike<TauriAiStreamFrame> =>
  isRecord(value) && 'onmessage' in value

/**
 * In-memory Tauri IPC mock so `TauriAIWorkbenchDemo` runs in a regular browser preview or unit test
 * before a native Tauri shell is launched.
 */
export const demoTauriAiRuntime = (stepDelayMs = 90): TauriIpcRuntime => {
  const canceled = new Set<string>()

  const sleep = (ms: number) =>
    new Promise<void>(resolve => {
      setTimeout(resolve, ms)
    })

  return {
    Channel: DemoTauriChannel,
    invoke: async (command: string, args: Record<string, unknown> = {}): Promise<unknown> => {
      if (command === 'lumen_cancel_stream') {
        if (isString(args.requestId)) canceled.add(args.requestId)

        return undefined
      }

      if (command === 'lumen_resolve_approval') {
        const decision = args.decision === 'approve' ? 'approved' : 'rejected'

        return {
          status: decision,
          message:
            decision === 'approved'
              ? 'Recorded approval in the local preview runtime (no filesystem or network changes).'
              : 'Declined action in the local preview runtime.'
        }
      }

      if (command === 'lumen_stream_prompt') {
        const requestId = isString(args.requestId) ? args.requestId : 'demo'
        const prompt = isString(args.prompt) ? args.prompt : ''
        const channel = isChannelLike(args.onEvent) ? args.onEvent : undefined

        const frames: TauriAiStreamFrame[] = [
          { event: 'reasoning', data: { text: 'Inspecting local workspace index via Rust IPC… ' } },
          { event: 'reasoning', data: { text: 'Preparing a read-only summary before any file action.' } },
          {
            event: 'tool',
            data: {
              id: 'rust-index',
              label: 'Local workspace search',
              detail: 'Scanned local docs index in Rust memory.',
              status: 'running'
            }
          },
          { event: 'delta', data: { text: 'Streaming from the Rust Tauri channel for ' } },
          { event: 'delta', data: { text: `“${prompt}”. ` } },
          {
            event: 'delta',
            data: {
              text: 'Replace `demoTauriAiRuntime()` with `{ Channel, invoke }` from `@tauri-apps/api/core`.'
            }
          },
          {
            event: 'tool',
            data: {
              id: 'rust-index',
              label: 'Local workspace search',
              detail: 'Matched 3 local workspace notes.',
              status: 'success'
            }
          },
          {
            event: 'source',
            data: {
              id: 'tauri-guide',
              label: 'Lumen Tauri v2 guide',
              href: 'https://lumen.santi020k.com/docs/frameworks/tauri'
            }
          },
          {
            event: 'approval',
            data: {
              id: 'apply-patch',
              label: 'Write generated config to workspace?',
              detail: 'Side effects stay gated behind an explicit Tauri command approval.'
            }
          },
          { event: 'done' }
        ]

        for (const frame of frames) {
          if (canceled.has(requestId)) return undefined

          if (stepDelayMs > 0) await sleep(stepDelayMs)

          if (canceled.has(requestId)) return undefined

          channel?.onmessage?.(frame)
        }
      }

      return undefined
    }
  }
}
