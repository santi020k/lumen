import { resolveLumenCitationHref } from '@santi020k/lumen-core/ai-surfaces'
import { describe, expect, test as it, vi } from 'vitest'

import {
  clampLumenPromptText,
  isLumenApprovalDecisionDisabled,
  isLumenCopySuccess,
  isLumenMessageActionsInactive,
  isLumenPlainEnterKey,
  isLumenPromiseLike,
  keyLumenPromptSuggestions,
  lumenAiMetrics,
  resolveLumenAiFontWeight,
  resolveLumenAiHitSlop,
  resolveLumenCopyLabel,
  resolveLumenNativeCitationHref,
  resolveLumenPromptComposerState,
  resolveLumenStreamStatusAppearance,
  resolveLumenToggleAccessibility
} from './ai-recipes.js'
import { createLumenTheme } from './theme.js'

const theme = createLumenTheme('light')

describe('prompt composer state', () => {
  const idle = { disabled: false, maxLength: undefined, pending: false }

  it('sends trimmed, non-empty text within the limit while enabled and idle', () => {
    expect(resolveLumenPromptComposerState({ ...idle, text: '  Plan a trip  ' })).toEqual({
      canSend: true,
      limit: 4000,
      stopDisabled: false,
      stopVisible: false
    })
    expect(resolveLumenPromptComposerState({ ...idle, text: '' }).canSend).toBe(false)
    expect(resolveLumenPromptComposerState({ ...idle, text: ' \n\t ' }).canSend).toBe(false)
  })

  it('turns send off while disabled or pending and shows stop only while pending', () => {
    expect(resolveLumenPromptComposerState({ ...idle, disabled: true, text: 'Hi' })).toMatchObject({
      canSend: false,
      stopDisabled: true,
      stopVisible: false
    })
    expect(resolveLumenPromptComposerState({ ...idle, pending: true, text: 'Hi' })).toMatchObject({
      canSend: false,
      stopDisabled: false,
      stopVisible: true
    })
    expect(resolveLumenPromptComposerState({ disabled: true, maxLength: 10, pending: true, text: 'Hi' })).toMatchObject(
      { canSend: false, stopDisabled: true, stopVisible: true }
    )
  })

  it('enforces the normalized limit, counting untrimmed characters like the web', () => {
    expect(resolveLumenPromptComposerState({ ...idle, maxLength: 5, text: 'Hello' }).canSend).toBe(true)
    expect(resolveLumenPromptComposerState({ ...idle, maxLength: 5, text: 'Hello!' }).canSend).toBe(false)
    expect(resolveLumenPromptComposerState({ ...idle, maxLength: 4.9, text: 'Hey' }).limit).toBe(4)

    for (const invalid of [0, -3, Number.NaN, Number.POSITIVE_INFINITY, '12', null]) {
      expect(resolveLumenPromptComposerState({ ...idle, maxLength: invalid, text: 'Hi' }).limit).toBe(4000)
    }
  })

  it('never lets the input hold more than the limit', () => {
    expect(clampLumenPromptText('abcdef', 4)).toBe('abcd')
    expect(clampLumenPromptText('abc', 4)).toBe('abc')
    expect(clampLumenPromptText('x'.repeat(100_000), 4000)).toHaveLength(4000)
  })
})

describe('hardware Enter detection', () => {
  it('accepts a plain Enter and rejects modifiers, composition and other keys', () => {
    expect(isLumenPlainEnterKey({ key: 'Enter' })).toBe(true)
    expect(isLumenPlainEnterKey({ key: 'Enter', shiftKey: false, isComposing: false })).toBe(true)

    for (const modifier of ['shiftKey', 'altKey', 'ctrlKey', 'metaKey', 'isComposing']) {
      expect(isLumenPlainEnterKey({ key: 'Enter', [modifier]: true })).toBe(false)
    }

    expect(isLumenPlainEnterKey({ key: 'Enter', keyCode: 229 })).toBe(false)
    expect(isLumenPlainEnterKey({ key: 'a' })).toBe(false)
    expect(isLumenPlainEnterKey(null)).toBe(false)
    expect(isLumenPlainEnterKey('Enter')).toBe(false)
  })
})

describe('stream status appearance', () => {
  it('pulses brand while streaming, marks success, and turns the whole status danger on error', () => {
    const { colors } = theme

    expect(resolveLumenStreamStatusAppearance(theme, 'streaming')).toEqual({
      dotColor: colors.brand,
      labelColor: colors.inkMuted,
      pulse: true
    })
    expect(resolveLumenStreamStatusAppearance(theme, 'complete')).toEqual({
      dotColor: colors.success,
      labelColor: colors.inkMuted,
      pulse: false
    })
    expect(resolveLumenStreamStatusAppearance(theme, 'error')).toEqual({
      dotColor: colors.danger,
      labelColor: colors.danger,
      pulse: false
    })

    for (const status of ['idle', 'canceled'] as const) {
      expect(resolveLumenStreamStatusAppearance(theme, status)).toEqual({
        dotColor: colors.inkMuted,
        labelColor: colors.inkMuted,
        pulse: false
      })
    }
  })
})

describe('message action and approval rules', () => {
  it('turns retry and rating off while disabled or without a message ID', () => {
    expect(isLumenMessageActionsInactive(false, 'message-1')).toBe(false)
    expect(isLumenMessageActionsInactive(true, 'message-1')).toBe(true)
    expect(isLumenMessageActionsInactive(false, '')).toBe(true)
  })

  it('turns both decisions off once decided, while disabled, or without a request ID', () => {
    const pending = { disabled: false, requestId: 'request-1', status: 'pending' }

    expect(isLumenApprovalDecisionDisabled(pending)).toBe(false)
    expect(isLumenApprovalDecisionDisabled({ ...pending, disabled: true })).toBe(true)
    expect(isLumenApprovalDecisionDisabled({ ...pending, requestId: '' })).toBe(true)
    expect(isLumenApprovalDecisionDisabled({ ...pending, status: 'approved' })).toBe(true)
    expect(isLumenApprovalDecisionDisabled({ ...pending, status: 'rejected' })).toBe(true)
    expect(isLumenApprovalDecisionDisabled({ ...pending, status: 'unknown' })).toBe(true)
  })

  it('gives ratings toggle semantics: togglebutton natively, aria-pressed on the web', () => {
    for (const platform of ['ios', 'android'] as const) {
      expect(resolveLumenToggleAccessibility(platform, true, false)).toEqual({
        accessibilityRole: 'togglebutton',
        accessibilityState: { checked: true, disabled: false },
        web: null
      })
      expect(resolveLumenToggleAccessibility(platform, false, true).accessibilityState).toEqual({
        checked: false,
        disabled: true
      })
    }

    expect(resolveLumenToggleAccessibility('web', true, false)).toEqual({
      accessibilityRole: 'button',
      accessibilityState: { disabled: false },
      web: { 'aria-pressed': true }
    })
    expect(resolveLumenToggleAccessibility('web', false, false).web).toEqual({ 'aria-pressed': false })
    expect(resolveLumenToggleAccessibility('ios', undefined, false)).toEqual({
      accessibilityRole: 'button',
      accessibilityState: { disabled: false },
      web: null
    })
    expect(resolveLumenToggleAccessibility('web', undefined, true).web).toBeNull()
  })

  it('names the copy action for each state and reads host results', () => {
    const labels = { copiedLabel: 'Copied', copyErrorLabel: 'Could not copy', copyLabel: 'Copy' }

    expect(resolveLumenCopyLabel('idle', labels)).toBe('Copy')
    expect(resolveLumenCopyLabel('copied', labels)).toBe('Copied')
    expect(resolveLumenCopyLabel('error', labels)).toBe('Could not copy')
    expect(isLumenCopySuccess(undefined)).toBe(true)
    expect(isLumenCopySuccess(true)).toBe(true)
    expect(isLumenCopySuccess(false)).toBe(false)
    expect(isLumenPromiseLike(Promise.resolve(false))).toBe(true)
    expect(isLumenPromiseLike(Promise.all([]))).toBe(true)
    expect(isLumenPromiseLike({ value: true })).toBe(false)
    expect(isLumenPromiseLike(false)).toBe(false)
  })
})

describe('prompt suggestions', () => {
  it('trims, drops empty labels, defaults the value to the label, and keys repeats distinctly', () => {
    const items = keyLumenPromptSuggestions([
      { label: '  Summarize this  ', value: '  Summarize the thread  ' },
      { label: '   ' },
      { label: 'Draft a reply', value: '   ' },
      { label: 'Draft a reply' },
      { label: 'Draft a reply' },
      { label: 42 },
      null
    ])

    expect(items.map(({ label, value }) => ({ label, value }))).toEqual([
      { label: 'Summarize this', value: 'Summarize the thread' },
      { label: 'Draft a reply', value: 'Draft a reply' },
      { label: 'Draft a reply', value: 'Draft a reply' },
      { label: 'Draft a reply', value: 'Draft a reply' }
    ])
    expect(new Set(items.map(item => item.key)).size).toBe(items.length)
    expect(keyLumenPromptSuggestions([{ label: 'A' }, { label: 'A' }]).map(item => item.key)).toEqual(
      keyLumenPromptSuggestions([{ label: 'A' }, { label: 'A' }]).map(item => item.key)
    )
  })

  it('returns nothing for missing or malformed lists', () => {
    expect(keyLumenPromptSuggestions(undefined)).toEqual([])
    expect(keyLumenPromptSuggestions('Summarize')).toEqual([])
    expect(keyLumenPromptSuggestions([{ label: '' }])).toEqual([])
  })
})

describe('native citation destinations', () => {
  it('opens absolute http and https URLs', () => {
    expect(resolveLumenNativeCitationHref('https://lumen.santi020k.com/docs')).toBe('https://lumen.santi020k.com/docs')
    expect(resolveLumenNativeCitationHref('http://example.com:8080/a?b=c#d')).toBe('http://example.com:8080/a?b=c#d')
  })

  it('keeps unsafe, relative, credentialed and non-web destinations inert', () => {
    for (const unsafe of [
      undefined,
      '',
      '/docs/local',
      '//example.com/protocol-relative',
      'docs/relative',
      'javascript:alert(1)',
      'data:text/html,hi',
      'mailto:team@example.com',
      'file:///etc/passwd',
      'https://user:secret@example.com/',
      'https://user@example.com/',
      'https://example .com/',
      'https://example.com/\u0000',
      'https:\\\\example.com',
      'https://',
      'https://:443/'
    ]) {
      expect(resolveLumenNativeCitationHref(unsafe)).toBeUndefined()
    }
  })

  it('accepts web schemes in any case', () => {
    expect(resolveLumenNativeCitationHref('HTTPS://Example.com/docs')).toBe('https://example.com/docs')
    expect(resolveLumenNativeCitationHref('HtTp://example.com/a')).toBe('http://example.com/a')
    expect(resolveLumenNativeCitationHref('HTTPS://user@example.com/')).toBeUndefined()
    expect(resolveLumenNativeCitationHref('JAVASCRIPT:alert(1)')).toBeUndefined()
  })

  it('does not depend on how the runtime URL parser reports the scheme case', () => {
    // React Native's URL polyfill keeps the scheme's original case and never throws, unlike WHATWG URL.
    class CasePreservingURL {
      readonly href: string
      readonly password = ''
      readonly protocol: string
      readonly username = ''

      constructor(value: string) {
        this.href = value
        this.protocol = value.slice(0, value.indexOf(':') + 1)
      }
    }

    vi.stubGlobal('URL', CasePreservingURL)

    try {
      expect(resolveLumenCitationHref('HTTPS://Example.com/docs')).toBeUndefined()
      expect(resolveLumenNativeCitationHref('HTTPS://Example.com/docs')).toBe('https://Example.com/docs')
      expect(resolveLumenNativeCitationHref('Http://example.com')).toBe('http://example.com')
      expect(resolveLumenNativeCitationHref('HTTPS://user:secret@example.com')).toBeUndefined()
      expect(resolveLumenNativeCitationHref('HTTPS://')).toBeUndefined()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('checks long adversarial input in linear time', () => {
    const long = `https://example.com/${'a'.repeat(200_000)}`
    const started = performance.now()

    expect(resolveLumenNativeCitationHref(long)).toBe(long)
    expect(resolveLumenNativeCitationHref(`https://${'@'.repeat(200_000)}`)).toBeUndefined()
    expect(performance.now() - started).toBeLessThan(1000)
  })
})

describe('metrics', () => {
  it('rounds theme weights and grows small visuals to the 44pt touch target', () => {
    expect(resolveLumenAiFontWeight(500)).toBe('500')
    expect(resolveLumenAiFontWeight(640)).toBe('600')
    expect(resolveLumenAiFontWeight(1200)).toBe('900')
    expect(resolveLumenAiFontWeight(Number.NaN)).toBe('400')
    expect(resolveLumenAiHitSlop(lumenAiMetrics.actionSize)).toBe(6)
    expect(resolveLumenAiHitSlop(lumenAiMetrics.suggestionMinHeight)).toBe(4)
    expect(resolveLumenAiHitSlop(60)).toBe(0)
  })
})
