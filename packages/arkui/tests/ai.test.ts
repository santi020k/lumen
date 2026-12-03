import { describe, expect, test as it, test } from 'vitest'

import {
  canSubmitLumenPrompt,
  LumenApprovalStatus,
  LumenMessageCopyState,
  LumenMessageFeedback,
  LumenStreamStatus,
  limitLumenPromptEdit,
  lumenAiShouldAnnounce,
  lumenApprovalDecisionDisabled,
  lumenCitationCandidate,
  lumenCopyLabel,
  lumenMessageActionsDisabled,
  lumenMessageCanCopy,
  lumenPromptComposerState,
  nextLumenMessageFeedback,
  normalizeLumenPromptLimit,
  normalizeLumenPromptSuggestions,
  resolveLumenReasoningOpen
} from '../src/main/ets/components/AI'

describe('ArkUI AI contracts', () => {
  it('allows send only for a nonblank raw value within its normalized limit', () => {
    for (const limit of [0, -1, Number.NaN, Number.POSITIVE_INFINITY])
      expect(normalizeLumenPromptLimit(limit)).toBe(4000)
    expect(normalizeLumenPromptLimit(3.9)).toBe(3)
    expect(normalizeLumenPromptLimit(Number.MAX_VALUE)).toBe(2147483647)
    expect(canSubmitLumenPrompt(' \n ')).toBe(false)
    expect(canSubmitLumenPrompt(' a ', 2)).toBe(false)
    expect(canSubmitLumenPrompt('😀', 1)).toBe(false)
    expect(canSubmitLumenPrompt('😀', 2)).toBe(true)
    expect(lumenPromptComposerState('hello', 20, false, false)).toEqual({
      limit: 20,
      canSend: true,
      stopVisible: false,
      canStop: false
    })
    expect(lumenPromptComposerState('hello', 20, true, false)).toEqual({
      limit: 20,
      canSend: false,
      stopVisible: true,
      canStop: true
    })
    expect(lumenPromptComposerState('hello', 20, true, true).canStop).toBe(false)
  })

  it('preserves trailing text, allows deletions, and does not split emoji at the prompt limit', () => {
    expect(limitLumenPromptEdit('ab', 'aXYZb', 4)).toBe('aXYb')
    expect(limitLumenPromptEdit('abcdef', 'abcde', 3)).toBe('abcde')
    expect(limitLumenPromptEdit('a', 'a😀', 2)).toBe('a')
    expect(limitLumenPromptEdit('', '😀', 2)).toBe('😀')
    expect(limitLumenPromptEdit('same', 'same!', 4)).toBe('same')
  })

  it('follows streaming transitions once while preserving an explicit user choice', () => {
    expect(resolveLumenReasoningOpen(false, LumenStreamStatus.Idle, LumenStreamStatus.Streaming, false)).toBe(true)
    expect(resolveLumenReasoningOpen(true, LumenStreamStatus.Streaming, LumenStreamStatus.Complete, false)).toBe(false)
    expect(resolveLumenReasoningOpen(true, LumenStreamStatus.Streaming, LumenStreamStatus.Error, false)).toBe(false)
    expect(resolveLumenReasoningOpen(false, LumenStreamStatus.Idle, LumenStreamStatus.Streaming, true)).toBe(false)
    expect(resolveLumenReasoningOpen(true, LumenStreamStatus.Streaming, LumenStreamStatus.Complete, true)).toBe(true)
    expect(resolveLumenReasoningOpen(true, LumenStreamStatus.Streaming, LumenStreamStatus.Complete, false, false)).toBe(
      true
    )
    expect(resolveLumenReasoningOpen(false, LumenStreamStatus.Streaming, LumenStreamStatus.Streaming, false)).toBe(
      false
    )
  })

  it('keeps approval and rating decisions controlled by the host', () => {
    expect(lumenApprovalDecisionDisabled('request', LumenApprovalStatus.Pending, false)).toBe(false)
    for (const status of [LumenApprovalStatus.Approved, LumenApprovalStatus.Rejected])
      expect(lumenApprovalDecisionDisabled('request', status, false)).toBe(true)
    expect(lumenApprovalDecisionDisabled(' ', LumenApprovalStatus.Pending, false)).toBe(true)
    expect(lumenApprovalDecisionDisabled('request', LumenApprovalStatus.Pending, true)).toBe(true)
    expect(lumenMessageActionsDisabled('', false)).toBe(true)
    expect(nextLumenMessageFeedback(LumenMessageFeedback.Positive, LumenMessageFeedback.Positive)).toBe(
      LumenMessageFeedback.None
    )
    expect(nextLumenMessageFeedback(LumenMessageFeedback.Positive, LumenMessageFeedback.Negative)).toBe(
      LumenMessageFeedback.Negative
    )
    expect(lumenCopyLabel(LumenMessageCopyState.Error, 'Copy', 'Copied', 'Failed', 'Copying')).toBe('Failed')
  })

  it('normalizes suggestion labels and values while keeping duplicates independently keyed', () => {
    const suggestions = normalizeLumenPromptSuggestions([
      { label: ' ' },
      { label: ' Summarize ', value: '' },
      { label: 'Summarize' },
      { label: 'Explain', value: ' this ' }
    ])
    expect(suggestions.map(item => [item.label, item.value])).toEqual([
      ['Summarize', 'Summarize'],
      ['Summarize', 'Summarize'],
      ['Explain', 'this']
    ])
    expect(new Set(suggestions.map(item => item.key)).size).toBe(3)
  })

  it('rejects executable, relative, credential-bearing, and parser-confusing citation candidates', () => {
    for (const href of [
      'javascript:alert(1)',
      '/local',
      '//example.com',
      'https:///path',
      'https://:80',
      'https://user:pass@example.com',
      'https://example.com\\@evil.com',
      'https://example.com/\n',
      ' https://example.com',
      'https://user%40example.com',
      'http://'
    ]) {
      expect(lumenCitationCandidate(href)).toBeUndefined()
    }
    expect(lumenCitationCandidate('HTTPS://example.com/path?q=a%20b#source')).toBe(
      'https://example.com/path?q=a%20b#source'
    )
    expect(lumenCitationCandidate('http://localhost:8080')).toBe('http://localhost:8080')
    expect(lumenCitationCandidate(`https://example.com/${'a'.repeat(100_000)}\\`)).toBeUndefined()
  })

  it('announces changed nonblank status text once', () => {
    expect(lumenAiShouldAnnounce('Running', 'Done')).toBe(true)
    expect(lumenAiShouldAnnounce('Running', 'Running')).toBe(false)
    expect(lumenAiShouldAnnounce('Running', ' ')).toBe(false)
  })
})

test('blocks copy requests for disabled, unnamed, and already-pending messages', () => {
  expect(lumenMessageCanCopy('message', false, LumenMessageCopyState.Idle)).toBe(true)
  expect(lumenMessageCanCopy('message', true, LumenMessageCopyState.Idle)).toBe(false)
  expect(lumenMessageCanCopy(' ', false, LumenMessageCopyState.Idle)).toBe(false)
  expect(lumenMessageCanCopy('message', false, LumenMessageCopyState.Pending)).toBe(false)
})
