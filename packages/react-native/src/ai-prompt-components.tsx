import type { LumenPromptSuggestion } from '@santi020k/lumen-core/ai-surfaces'
import { Children, type ReactElement, type ReactNode, useState } from 'react'
import { Platform, Pressable, Text, TextInput, View, type ViewProps } from 'react-native'
import { useLumenAiPressed } from './ai-hooks.js'
import {
  clampLumenPromptText,
  isLumenPlainEnterKey,
  keyLumenPromptSuggestions,
  lumenAiMetrics,
  resolveLumenAiFontWeight,
  resolveLumenAiHitSlop,
  resolveLumenPromptComposerState
} from './ai-recipes.js'
import { LumenBrandGradientFill } from './brand-fill.js'
import { useLumenFieldFocus } from './field-context.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import type { LumenViewRef } from './native-ref-types.js'
import {
  resolveLumenActionAppearance,
  resolveLumenBorderWidth,
  resolveLumenControlBorderWidth,
  resolveLumenControlRadius,
  resolveLumenFieldChrome,
  resolveLumenFontFamilyStyle,
  withLumenAlpha
} from './recipes.js'
import { LumenArrowUpIconGraphic } from './static-icons/arrow-up.generated.js'
import { useLumenTheme } from './theme-context.js'

interface LumenComposerActionProps {
  disabled: boolean
  intent: 'primary' | 'secondary'
  label: string
  onPress: () => void
  stop?: boolean
}

/** Send and stop: 32pt icon buttons with the shared action palette and a 44pt touch target. */
const LumenComposerAction = ({
  disabled,
  intent,
  label,
  onPress,
  stop = false
}: LumenComposerActionProps): ReactElement => {
  const theme = useLumenTheme()
  const colors = resolveLumenActionAppearance(theme, { disabled, intent, loading: false, pressed: false })
  const borderWidth = resolveLumenControlBorderWidth(theme)

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      aria-disabled={disabled}
      disabled={disabled}
      hitSlop={resolveLumenAiHitSlop(lumenAiMetrics.composerControlSize)}
      onPress={onPress}
      style={({ pressed }) => {
        const appearance = resolveLumenActionAppearance(theme, { disabled, intent, loading: false, pressed })

        return [
          {
            alignItems: 'center',
            backgroundColor: appearance.backgroundColor,
            borderColor: appearance.borderColor,
            borderRadius: resolveLumenControlRadius(theme),
            borderWidth,
            height: lumenAiMetrics.composerControlSize,
            justifyContent: 'center',
            opacity: appearance.opacity,
            width: lumenAiMetrics.composerControlSize
          },
          appearance.shadow
        ]
      }}
    >
      {colors.brandGradient ? (
        <LumenBrandGradientFill
          borderWidth={borderWidth}
          coverBorder={colors.borderColor === 'transparent'}
          gradient={colors.brandGradient}
          radius={resolveLumenControlRadius(theme)}
        />
      ) : null}
      {stop ? (
        <View
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            backgroundColor: colors.color,
            borderRadius: lumenAiMetrics.composerStopGlyphRadius,
            height: lumenAiMetrics.composerStopGlyphSize,
            width: lumenAiMetrics.composerStopGlyphSize
          }}
        />
      ) : (
        <LumenGlyphIcon color={colors.color} icon={LumenArrowUpIconGraphic} size={lumenAiMetrics.actionIconSize} />
      )}
    </Pressable>
  )
}

export interface LumenPromptComposerProps extends Omit<ViewProps, 'children'> {
  /** Leading controls inside the frame, such as an attachment button. */
  actions?: ReactNode
  disabled?: boolean
  /** Visible label and the input's accessible name. */
  label?: string
  /** Character limit; non-numbers and values below 1 fall back to 4000. */
  maxLength?: number
  /** Receives the trimmed prompt. The host clears `value` after it accepts the prompt. */
  onSubmit: (text: string) => void
  /** Requests that the pending response stop. */
  onStop?: () => void
  onValueChange: (value: string) => void
  /** A response is in progress: send waits and stop shows. */
  pending?: boolean
  placeholder?: string
  ref?: LumenViewRef
  sendLabel?: string
  stopLabel?: string
  /**
   * Return submits instead of inserting a newline. On the web a hardware Enter without modifiers submits and
   * Shift+Enter inserts a newline; iOS and Android use the native multiline submit behavior, so their Return
   * key, on screen or hardware, submits.
   */
  submitOnEnter?: boolean
  value: string
}

/**
 * A chat prompt field: one frame holding the multiline input, then a row inside its lower edge with the
 * host's leading actions, send and, while pending, stop. The component never clears the text itself.
 */
export const LumenPromptComposer = ({
  actions,
  disabled = false,
  label = 'Message',
  maxLength,
  onStop,
  onSubmit,
  onValueChange,
  pending = false,
  placeholder,
  ref,
  sendLabel = 'Send',
  stopLabel = 'Stop',
  style,
  submitOnEnter = false,
  value,
  ...props
}: LumenPromptComposerProps): ReactElement => {
  const theme = useLumenTheme()
  const focus = useLumenFieldFocus<unknown, unknown>(undefined, undefined)
  const state = resolveLumenPromptComposerState({ disabled, maxLength, pending, text: value })
  const [contentHeight, setContentHeight] = useState<number | null>(null)
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)
  const web = Platform.OS === 'web'
  const chrome = resolveLumenFieldChrome(theme, { disabled, focused: focus.focused, invalid: false, readOnly: false })
  const border = resolveLumenControlBorderWidth(theme)
  const actionRowHeight = lumenAiMetrics.composerControlSize + lumenAiMetrics.composerInset * 2
  const inputMinHeight = lumenAiMetrics.composerMinHeight - actionRowHeight - border * 2
  const inputMaxHeight = lumenAiMetrics.composerMaxHeight - actionRowHeight - border * 2

  // iOS and Android submit from the Return key only through the multiline submit behavior.
  const nativeSubmitBehavior = submitOnEnter ? 'submit' : 'newline'

  const submit = (): void => {
    if (state.canSend) onSubmit(value.trim())
  }

  // Native multiline inputs grow with their content; the web textarea reports its scroll height instead.
  // An emptied composer returns to its resting height.
  const webHeight =
    web && contentHeight !== null && value !== ''
      ? Math.min(inputMaxHeight, Math.max(inputMinHeight, contentHeight))
      : undefined

  return (
    <View
      ref={ref}
      {...props}
      accessibilityState={{ busy: pending }}
      aria-busy={pending}
      style={[{ gap: theme.spacing.md, minWidth: 0 }, style]}
    >
      <Text
        style={[
          {
            color: theme.colors.ink,
            fontSize: theme.fontSizes.sm,
            fontWeight: resolveLumenAiFontWeight(theme.fontWeights.semibold),
            lineHeight: theme.fontSizes.sm * lumenAiMetrics.labelLineHeightRatio
          },
          fontFamily
        ]}
      >
        {label}
      </Text>
      <View
        style={{
          backgroundColor: chrome.backgroundColor,
          borderColor: chrome.borderColor,
          borderRadius: theme.radii.md,
          borderWidth: border,
          boxShadow: chrome.boxShadow,
          minHeight: lumenAiMetrics.composerMinHeight,
          overflow: 'hidden'
        }}
      >
        <TextInput
          accessibilityLabel={label}
          accessibilityState={{ busy: pending, disabled }}
          aria-busy={pending}
          aria-disabled={disabled}
          editable={!disabled}
          maxLength={state.limit}
          multiline
          onBlur={focus.onBlur}
          onChangeText={next => {
            onValueChange(clampLumenPromptText(next, state.limit))
          }}
          onContentSizeChange={
            web
              ? event => {
                  setContentHeight(event.nativeEvent.contentSize.height)
                }
              : undefined
          }
          onFocus={focus.onFocus}
          onKeyPress={
            web && submitOnEnter
              ? event => {
                  if (!isLumenPlainEnterKey(event.nativeEvent)) return

                  event.preventDefault()

                  submit()
                }
              : undefined
          }
          onSubmitEditing={!web && submitOnEnter ? submit : undefined}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.inkMuted}
          returnKeyType={submitOnEnter ? 'send' : 'default'}
          style={[
            {
              color: chrome.color,
              flexGrow: 1,
              fontSize: theme.fontSizes.md,
              lineHeight: theme.fontSizes.md * lumenAiMetrics.inputLineHeightRatio,
              maxHeight: inputMaxHeight,
              minHeight: inputMinHeight,
              paddingBottom: 0,
              paddingHorizontal: theme.spacing.md,
              paddingTop: theme.spacing.md,
              textAlignVertical: 'top'
            },
            webHeight === undefined ? null : { height: webHeight },
            // The frame draws the field focus ring like the web textarea; a browser outline would double it.
            web ? { outlineStyle: 'solid', outlineWidth: 0 } : null,
            fontFamily
          ]}
          submitBehavior={web ? undefined : nativeSubmitBehavior}
          value={value}
        />
        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            gap: theme.spacing.xs,
            padding: lumenAiMetrics.composerInset
          }}
        >
          {actions}
          <View style={{ flexGrow: 1 }} />
          <LumenComposerAction disabled={!state.canSend} intent="primary" label={sendLabel} onPress={submit} />
          {state.stopVisible ? (
            <LumenComposerAction
              disabled={state.stopDisabled}
              intent="secondary"
              label={stopLabel}
              onPress={() => {
                if (!state.stopDisabled) onStop?.()
              }}
              stop
            />
          ) : null}
        </View>
      </View>
    </View>
  )
}

interface LumenPromptSuggestionPillProps {
  disabled: boolean
  label: string
  onPress: () => void
}

/** Web outline small button as a pill: wraps long prompts and turns brand while pressed. */
const LumenPromptSuggestionPill = ({ disabled, label, onPress }: LumenPromptSuggestionPillProps): ReactElement => {
  const theme = useLumenTheme()
  const press = useLumenAiPressed()
  const pressed = press.pressed && !disabled

  let color = pressed ? theme.colors.brand : theme.colors.ink

  if (disabled) color = theme.colors.inkMuted

  let borderColor = pressed
    ? withLumenAlpha(theme.colors.brand, lumenAiMetrics.suggestionPressedBorderAlpha)
    : theme.colors.line

  if (disabled) borderColor = theme.colors.line

  const backgroundColor = disabled
    ? theme.colors.surfaceMuted
    : withLumenAlpha(theme.colors.surface, lumenAiMetrics.suggestionRestFillAlpha)

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      aria-disabled={disabled}
      disabled={disabled}
      hitSlop={resolveLumenAiHitSlop(lumenAiMetrics.suggestionMinHeight)}
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      style={{
        alignItems: 'center',
        backgroundColor,
        borderColor,
        borderRadius: theme.radii.full,
        borderWidth: resolveLumenBorderWidth(theme),
        flexDirection: 'row',
        maxWidth: '100%',
        minHeight: lumenAiMetrics.suggestionMinHeight,
        paddingHorizontal: lumenAiMetrics.suggestionPaddingHorizontal,
        paddingVertical: lumenAiMetrics.suggestionPaddingVertical
      }}
    >
      <Text
        style={[
          {
            color,
            flexShrink: 1,
            fontSize: lumenAiMetrics.suggestionFontSize,
            fontWeight: resolveLumenAiFontWeight(theme.fontWeights.medium),
            lineHeight: lumenAiMetrics.suggestionLineHeight,
            textAlign: 'auto'
          },
          resolveLumenFontFamilyStyle(theme, Platform.OS)
        ]}
      >
        {label}
      </Text>
    </Pressable>
  )
}

export interface LumenPromptSuggestionsProps extends Omit<ViewProps, 'children'> {
  /** Extra controls after the suggestions. */
  children?: ReactNode
  disabled?: boolean
  /** Accessible name of the suggestion group. */
  label?: string
  /** Receives the chosen prompt; the host fills or submits its composer. */
  onSuggestionSelect: (value: string) => void
  ref?: LumenViewRef
  suggestions: readonly LumenPromptSuggestion[]
}

/**
 * Starter prompts as wrapping pill buttons. Labels are trimmed, empty entries are dropped, and the value
 * defaults to the label. Nothing renders when no suggestion or extra content remains.
 */
export const LumenPromptSuggestions = ({
  children,
  disabled = false,
  label = 'Suggested prompts',
  onSuggestionSelect,
  ref,
  style,
  suggestions,
  ...props
}: LumenPromptSuggestionsProps): ReactElement | null => {
  const theme = useLumenTheme()
  const items = keyLumenPromptSuggestions(suggestions)

  if (items.length === 0 && Children.toArray(children).length === 0) return null

  return (
    <View
      ref={ref}
      {...props}
      accessibilityLabel={label}
      aria-label={label}
      role="group"
      style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, minWidth: 0 }, style]}
    >
      {items.map(item => (
        <LumenPromptSuggestionPill
          key={item.key}
          disabled={disabled}
          label={item.label}
          onPress={() => {
            if (!disabled) onSuggestionSelect(item.value)
          }}
        />
      ))}
      {children}
    </View>
  )
}
