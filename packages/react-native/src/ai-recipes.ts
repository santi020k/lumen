import {
  canSubmitLumenPrompt,
  type LumenResolvedPromptSuggestion,
  type LumenStreamStatus,
  normalizeLumenPromptLimit,
  normalizeLumenPromptSuggestions,
  resolveLumenCitationHref
} from '@santi020k/lumen-core/ai-surfaces'
import type { PlatformOSType, TextStyle } from 'react-native'

import { type LumenTheme, resolveStatusText } from './theme.js'

/** Who wrote a chat message; the web `from` attribute. */
export type LumenMessageSender = 'assistant' | 'user'

/** The decision an approval card requests. */
export type LumenApprovalResponse = 'approve' | 'reject'

/** What a message's copy action hands to the host, which owns the clipboard. */
export interface LumenMessageCopyDetail {
  messageId: string
  /** `copyValue`, or an empty string when the host resolves the text from `messageId`. */
  value: string
}

export type LumenMessageCopyState = 'copied' | 'error' | 'idle'

/**
 * Web metrics from `packages/lumen/styles.css` (`.ui-message`, `.ui-stream-message`, `.ui-prompt-composer`,
 * `.ui-reasoning`, `.ui-message-actions`, `.ui-prompt-suggestions` and `.ui-source-citation`). Colors, radii and
 * spacing steps come from the theme; these are the fixed sizes between token steps.
 */
export const lumenAiMetrics = {
  /** `.ui-message-actions` fades disabled ghost actions further than the shared control token. */
  actionDisabledOpacity: 0.45,
  actionGap: 2,
  actionIconSize: 16,
  actionSize: 32,
  avatarOffset: 4,
  bubblePaddingHorizontal: 14,
  /** The bubble rounds one step past the large radius: `calc(var(--ui-radius-lg) + 0.25rem)`. */
  bubbleRadiusExtra: 4,
  citationFontSize: 13,
  citationGap: 5,
  citationIconOpacity: 0.75,
  citationIconSize: 13,
  citationLineHeight: 20,
  citationPaddingEnd: 8,
  citationPaddingStart: 7,
  citationPaddingVertical: 1,
  composerControlSize: 32,
  composerInset: 8,
  composerMaxHeight: 320,
  composerMinHeight: 120,
  composerStopGlyphRadius: 2,
  composerStopGlyphSize: 10,
  /** The copied or error state holds for two seconds before the action returns to rest. */
  copyFeedbackDuration: 2000,
  inputLineHeightRatio: 1.4,
  labelLineHeightRatio: 1.4,
  messageLineHeightRatio: 1.5,
  proseLineHeightRatio: 1.7,
  reasoningChevronSize: 14,
  reasoningHeaderMinHeight: 32,
  reasoningIconSize: 16,
  reasoningLineHeightRatio: 1.6,
  reasoningShimmerDuration: 2400,
  statusDotSize: 6,
  statusGap: 6,
  statusLineHeightRatio: 1.4,
  streamPulseDimOpacity: 0.55,
  streamPulseDuration: 1200,
  suggestionFontSize: 13,
  suggestionLineHeight: 18,
  suggestionMinHeight: 36,
  suggestionPaddingHorizontal: 12,
  suggestionPaddingVertical: 6,
  suggestionPressedBorderAlpha: 0.48,
  suggestionRestFillAlpha: 0.76,
  /** Every control keeps a 44pt touch target, extended with `hitSlop` when the visual is smaller. */
  touchTarget: 44
} as const

const fontWeightSteps: readonly NonNullable<TextStyle['fontWeight']>[] = [
  '100',
  '200',
  '300',
  '400',
  '500',
  '600',
  '700',
  '800',
  '900'
]

/** A numeric theme weight as a React Native font weight, rounded to the nearest hundred from 100 to 900. */
export const resolveLumenAiFontWeight = (weight: number): NonNullable<TextStyle['fontWeight']> => {
  const step = Number.isFinite(weight) ? Math.round(weight / 100) - 1 : 3

  return fontWeightSteps[Math.min(fontWeightSteps.length - 1, Math.max(0, step))] ?? '400'
}

/** Equal `hitSlop` on every side that grows a smaller visual to the 44pt touch target. */
export const resolveLumenAiHitSlop = (visualSize: number): number =>
  Math.max(0, Math.ceil((lumenAiMetrics.touchTarget - visualSize) / 2))

export interface LumenPromptComposerStateInput {
  disabled: boolean
  maxLength: unknown
  pending: boolean
  text: string
}

export interface LumenPromptComposerState {
  /** Send is available: enabled, idle, with trimmed text and within the limit. */
  canSend: boolean
  /** The normalized character limit the input enforces. */
  limit: number
  stopDisabled: boolean
  /** Stop shows only while a response is pending. */
  stopVisible: boolean
}

/** Send and stop availability, mirroring the web composer controller and core `canSubmitLumenPrompt`. */
export const resolveLumenPromptComposerState = ({
  disabled,
  maxLength,
  pending,
  text
}: LumenPromptComposerStateInput): LumenPromptComposerState => {
  const limit = normalizeLumenPromptLimit(maxLength)

  return {
    canSend: !disabled && !pending && canSubmitLumenPrompt(text, limit),
    limit,
    stopDisabled: disabled,
    stopVisible: pending
  }
}

/** The input never holds more than `limit` UTF-16 code units, matching the native `maxLength` count. */
export const clampLumenPromptText = (text: string, limit: number): string =>
  text.length > limit ? text.slice(0, limit) : text

const keyboardModifiers = ['altKey', 'ctrlKey', 'isComposing', 'metaKey', 'shiftKey'] as const

/** The IME placeholder key code browsers report while a composition is active. */
const compositionKeyCode = 229

/**
 * True for a hardware Enter with no modifier and no active IME composition, as react-native-web reports
 * a key press. Native key-press events carry no modifiers, so the composer uses this only on the web.
 */
export const isLumenPlainEnterKey = (event: unknown): boolean => {
  if (typeof event !== 'object' || event === null) return false

  if (Reflect.get(event, 'key') !== 'Enter' || Reflect.get(event, 'keyCode') === compositionKeyCode) return false

  return keyboardModifiers.every(modifier => Reflect.get(event, modifier) !== true)
}

export interface LumenStreamStatusAppearance {
  dotColor: string
  labelColor: string
  /** The dot pulses while streaming unless reduced motion is on. */
  pulse: boolean
}

/** Web `.ui-stream-message[data-status]`: a brand pulse while streaming, success when done, danger on error. */
export const resolveLumenStreamStatusAppearance = (
  theme: LumenTheme,
  status: LumenStreamStatus
): LumenStreamStatusAppearance => {
  const muted = theme.colors.inkMuted

  if (status === 'streaming') return { dotColor: theme.colors.brand, labelColor: muted, pulse: true }

  if (status === 'complete') return { dotColor: theme.colors.success, labelColor: muted, pulse: false }

  if (status === 'error') {
    const danger = resolveStatusText(theme, 'danger')

    return { dotColor: danger, labelColor: danger, pulse: false }
  }

  return { dotColor: muted, labelColor: muted, pulse: false }
}

export interface LumenToggleAccessibility {
  accessibilityRole: 'button' | 'togglebutton'
  accessibilityState: { checked?: boolean; disabled: boolean }
  /**
   * react-native-web emits `aria-pressed` from this prop, because the web ignores `accessibilityState` and has no
   * ARIA toggle-button role. React Native's own types do not declare it, so it is spread onto the pressable.
   */
  web: { 'aria-pressed': boolean } | null
}

/**
 * Toggle-button semantics for a rating action. iOS and Android use the documented `togglebutton` role with a
 * `checked` state; the web keeps the button role and reports the toggle as `aria-pressed`. An action without a
 * pressed state stays a plain button.
 */
export const resolveLumenToggleAccessibility = (
  platform: PlatformOSType,
  pressed: boolean | undefined,
  disabled: boolean
): LumenToggleAccessibility => {
  if (pressed === undefined) return { accessibilityRole: 'button', accessibilityState: { disabled }, web: null }

  if (platform === 'web') {
    return { accessibilityRole: 'button', accessibilityState: { disabled }, web: { 'aria-pressed': pressed } }
  }

  return { accessibilityRole: 'togglebutton', accessibilityState: { checked: pressed, disabled }, web: null }
}

/** Retry and the rating pair turn off while disabled or without a message to act on; copy stays available. */
export const isLumenMessageActionsInactive = (disabled: boolean, messageId: string): boolean => disabled || !messageId

/** Both decision buttons turn off once decided, while disabled, or without a request to answer. */
export const isLumenApprovalDecisionDisabled = ({
  disabled,
  requestId,
  status
}: {
  disabled: boolean
  requestId: string
  status: string
}): boolean => disabled || status !== 'pending' || !requestId

/** The accessible name of the copy action for its current state. */
export const resolveLumenCopyLabel = (
  state: LumenMessageCopyState,
  labels: { copiedLabel: string; copyErrorLabel: string; copyLabel: string }
): string => {
  if (state === 'copied') return labels.copiedLabel

  if (state === 'error') return labels.copyErrorLabel

  return labels.copyLabel
}

export const isLumenPromiseLike = (value: unknown): value is PromiseLike<unknown> =>
  typeof value === 'object' && value !== null && typeof Reflect.get(value, 'then') === 'function'

/** A copy succeeded unless the host returned or resolved `false`. */
export const isLumenCopySuccess = (result: unknown): boolean => result !== false

export interface LumenKeyedPromptSuggestion extends LumenResolvedPromptSuggestion {
  key: string
}

/**
 * Normalize suggestions like core `normalizeLumenPromptSuggestions`, then give repeated entries distinct,
 * order-stable keys without relying on the list index.
 */
export const keyLumenPromptSuggestions = (suggestions: unknown): LumenKeyedPromptSuggestion[] => {
  const seen = new Map<string, number>()

  return normalizeLumenPromptSuggestions(suggestions).map(item => {
    const base = JSON.stringify([item.label, item.value])
    const count = seen.get(base) ?? 0

    seen.set(base, count + 1)

    return { ...item, key: count === 0 ? base : `${base}#${count}` }
  })
}

const webSchemes = ['https://', 'http://'] as const

const authorityEnd = (value: string): number => {
  for (let index = 0; index < value.length; index++) {
    const character = value[index]

    if (character === '/' || character === '?' || character === '#') return index
  }

  return value.length
}

/**
 * Native citations open only absolute `http` and `https` URLs without credentials. The scheme is matched without
 * regard to case and lowercased, and the authority is checked with a linear scan, so the result never depends on how
 * the runtime's URL parser reports case or credentials. Core `resolveLumenCitationHref` then rejects unsafe
 * characters, executable schemes and unparsable URLs. Local paths stay inert.
 */
export const resolveLumenNativeCitationHref = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined

  const prefix = value.slice(0, webSchemes[0].length).toLowerCase()
  const scheme = webSchemes.find(candidate => prefix.startsWith(candidate))

  if (!scheme) return undefined

  const rest = value.slice(scheme.length)
  const authority = rest.slice(0, authorityEnd(rest))

  if (!authority || authority.startsWith(':') || authority.includes('@')) return undefined

  return resolveLumenCitationHref(`${scheme}${rest}`)
}
