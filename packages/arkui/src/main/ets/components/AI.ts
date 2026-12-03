import { LumenTextTone } from './Styles'

export enum LumenMessageSender {
  Assistant = 'assistant',
  User = 'user'
}
export enum LumenStreamStatus {
  Idle = 'idle',
  Streaming = 'streaming',
  Complete = 'complete',
  Error = 'error',
  Canceled = 'canceled'
}
export enum LumenToolStatus {
  Queued = 'queued',
  Running = 'running',
  Success = 'success',
  Error = 'error',
  Canceled = 'canceled'
}
export enum LumenApprovalStatus {
  Pending = 'pending',
  Approved = 'approved',
  Rejected = 'rejected'
}
export enum LumenApprovalResponse {
  Approve = 'approve',
  Reject = 'reject'
}
export enum LumenMessageFeedback {
  None = 'none',
  Positive = 'positive',
  Negative = 'negative'
}
export enum LumenMessageCopyState {
  Idle,
  Pending,
  Copied,
  Error
}

export interface LumenPromptSuggestion {
  readonly label: string
  readonly value?: string
}

export interface LumenResolvedPromptSuggestion {
  readonly key: string
  readonly label: string
  readonly value: string
}

export interface LumenPromptComposerState {
  readonly limit: number
  readonly canSend: boolean
  readonly stopVisible: boolean
  readonly canStop: boolean
}

export interface LumenMessageCopyDetail {
  readonly messageId: string
  readonly value: string
}

export const normalizeLumenPromptLimit = (limit: number): number =>
  Number.isFinite(limit) && limit >= 1 ? Math.min(2147483647, Math.floor(limit)) : 4000

/** The raw value must fit before trimming, matching core's UTF-16 length contract. */
export const canSubmitLumenPrompt = (text: string, limit = 4000): boolean =>
  text.trim().length > 0 && text.length <= normalizeLumenPromptLimit(limit)

export const lumenPromptComposerState = (
  text: string,
  maxLength: number,
  pending: boolean,
  disabled: boolean
): LumenPromptComposerState => ({
  limit: normalizeLumenPromptLimit(maxLength),
  canSend: !disabled && !pending && canSubmitLumenPrompt(text, maxLength),
  stopVisible: pending,
  canStop: pending && !disabled
})

/** Keep existing trailing text during a mid-string edit; never truncate a surrogate pair. */
export const limitLumenPromptEdit = (previous: string, next: string, maxLength: number): string => {
  const limit = normalizeLumenPromptLimit(maxLength)
  if (next.length <= limit || next.length <= previous.length) return next
  let start = 0
  while (start < previous.length && start < next.length && previous[start] === next[start]) start += 1
  let previousEnd = previous.length
  let nextEnd = next.length
  while (previousEnd > start && nextEnd > start && previous[previousEnd - 1] === next[nextEnd - 1]) {
    previousEnd -= 1
    nextEnd -= 1
  }
  let allowed = limit - start - (next.length - nextEnd)
  if (allowed <= 0) return previous
  let inserted = next.slice(start, Math.min(nextEnd, start + allowed))
  const last = inserted.charCodeAt(inserted.length - 1)
  if (last >= 0xd800 && last <= 0xdbff) inserted = inserted.slice(0, -1)
  allowed = inserted.length
  if (allowed === 0) return previous
  return next.slice(0, start) + inserted + next.slice(nextEnd)
}

export const resolveLumenReasoningOpen = (
  open: boolean,
  previous: LumenStreamStatus,
  next: LumenStreamStatus,
  userToggled: boolean,
  collapseOnComplete = true
): boolean => {
  if (userToggled || previous === next) return open
  if (next === LumenStreamStatus.Streaming) return true
  if (previous === LumenStreamStatus.Streaming && collapseOnComplete) return false
  return open
}

export const nextLumenMessageFeedback = (
  current: LumenMessageFeedback,
  pressed: LumenMessageFeedback
): LumenMessageFeedback => (current === pressed ? LumenMessageFeedback.None : pressed)

export const lumenMessageActionsDisabled = (messageId: string, disabled: boolean): boolean =>
  disabled || messageId.trim().length === 0

/** This permits a UI response only; the host must separately authorize and perform the operation. */
export const lumenApprovalDecisionDisabled = (
  requestId: string,
  status: LumenApprovalStatus,
  disabled: boolean
): boolean => disabled || requestId.trim().length === 0 || status !== LumenApprovalStatus.Pending

export const lumenCopyLabel = (
  state: LumenMessageCopyState,
  copyLabel: string,
  copiedLabel: string,
  errorLabel: string,
  pendingLabel: string
): string => {
  if (state === LumenMessageCopyState.Copied) return copiedLabel
  if (state === LumenMessageCopyState.Error) return errorLabel
  if (state === LumenMessageCopyState.Pending) return pendingLabel
  return copyLabel
}

export const normalizeLumenPromptSuggestions = (
  suggestions: LumenPromptSuggestion[]
): LumenResolvedPromptSuggestion[] => {
  const result: LumenResolvedPromptSuggestion[] = []
  const seen = new Map<string, number>()
  for (const suggestion of suggestions) {
    const label = suggestion.label.trim()
    if (label.length === 0) continue
    const value = suggestion.value?.trim() || label
    const base = JSON.stringify([label, value])
    const count = seen.get(base) ?? 0
    seen.set(base, count + 1)
    result.push({ key: `${base}#${count}`, label, value })
  }
  return result
}

/** Candidate preflight. The ArkTS component also parses with the platform URL parser before opening. */
export const lumenCitationCandidate = (value: string): string | undefined => {
  const prefix = value.slice(0, 8).toLowerCase()
  let scheme = ''
  if (prefix.startsWith('https://')) scheme = 'https://'
  else if (prefix.startsWith('http://')) scheme = 'http://'
  if (scheme.length === 0) return undefined
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index)
    if (code <= 32 || code === 127 || code === 92) return undefined
  }
  let end = scheme.length
  while (end < value.length && value[end] !== '/' && value[end] !== '?' && value[end] !== '#') end += 1
  const authority = value.slice(scheme.length, end)
  if (authority.length === 0 || authority.startsWith(':') || authority.includes('@') || authority.includes('%'))
    return undefined
  return scheme + value.slice(scheme.length)
}

/** Status text changes announce; streamed message text never enters this decision. */
export const lumenAiShouldAnnounce = (previous: string, next: string): boolean =>
  next.trim().length > 0 && previous !== next

export const lumenStreamTone = (status: LumenStreamStatus): LumenTextTone => {
  if (status === LumenStreamStatus.Error) return LumenTextTone.Danger
  if (status === LumenStreamStatus.Complete) return LumenTextTone.Success
  return LumenTextTone.Muted
}

export const lumenToolTone = (status: LumenToolStatus): LumenTextTone => {
  if (status === LumenToolStatus.Error) return LumenTextTone.Danger
  if (status === LumenToolStatus.Success) return LumenTextTone.Success
  return LumenTextTone.Muted
}

export const lumenMessageCanCopy = (messageId: string, disabled: boolean, state: LumenMessageCopyState): boolean =>
  !lumenMessageActionsDisabled(messageId, disabled) && state !== LumenMessageCopyState.Pending
