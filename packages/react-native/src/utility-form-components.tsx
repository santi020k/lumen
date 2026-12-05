import {
  createLumenSecretValueMask,
  getLumenSecretValueCopyLabel,
  type LumenSecretValueLabels,
  type LumenSecretValueState,
  resolveLumenSecretValueAutoHide,
  resolveLumenSecretValueLabels
} from '@santi020k/lumen-core/secret-value'
import {
  type ComponentRef,
  type ReactElement,
  type Ref,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react'
import {
  AccessibilityInfo,
  AppState,
  type Insets,
  type KeyDownEvent,
  Platform,
  Pressable,
  ScrollView,
  Text,
  type TextStyle,
  View,
  type ViewProps
} from 'react-native'

import { isLumenCopySuccess, isLumenPromiseLike, type LumenMessageCopyState } from './ai-recipes.js'
import { LumenButton, LumenSpinner } from './foundation-primitives.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import { lumenMaxTimerDelay } from './hook-recipes.js'
import type { LumenIconGraphic } from './icon-primitives.js'
import { LumenListBoxOptionRow, LumenListBoxPanel, LumenListBoxStatus } from './list-box.js'
import type { LumenViewRef } from './native-ref-types.js'
import { resolveLumenFocusRingStyle } from './overlay-recipes.js'
import { isLumenFocusVisible, useLumenPressableInteraction } from './pressable-interaction.js'
import {
  resolveLumenBorderWidth,
  resolveLumenControlRadius,
  resolveLumenFontFamilyStyle,
  resolveLumenShadowStyle
} from './recipes.js'
import { LumenCheckIconGraphic } from './static-icons/check.generated.js'
import { LumenCopyIconGraphic } from './static-icons/copy.generated.js'
import { LumenEyeIconGraphic } from './static-icons/eye.generated.js'
import { LumenEyeOffIconGraphic } from './static-icons/eye-off.generated.js'
import { LumenXIconGraphic } from './static-icons/x.generated.js'
import { useLumenTheme } from './theme-context.js'
import { LumenAnnouncerRegion } from './utility-announcer.js'
import { useLumenAnnouncer } from './utility-announcer-hook.js'
import {
  groupLumenListBoxOptions,
  isLumenAppStateInactive,
  type LumenListBoxOption,
  type LumenSecretValueEvent,
  type LumenSecretValueModel,
  lumenListBoxDefaults,
  lumenListBoxTypeaheadDelay,
  lumenSecretValueInitialModel,
  normalizeLumenListBoxOptions,
  normalizeLumenListBoxValue,
  reduceLumenSecretValue,
  resolveLumenListBoxActiveIndex,
  resolveLumenListBoxKey,
  resolveLumenListBoxSelection,
  resolveLumenListBoxTypeahead,
  resolveLumenSecretValueDisplayLabel,
  resolveLumenSecretValueToggleLabel
} from './utility-recipes.js'
import { resolveLumenInputGroupHint } from './workflow-recipes.js'

type LumenPressableInstance = ComponentRef<typeof Pressable>

const visuallyHidden = {
  height: 1,
  opacity: 0,
  overflow: 'hidden',
  position: 'absolute',
  width: 1
} satisfies TextStyle

const hiddenFromAssistiveTechnology = {
  'aria-hidden': true,
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants'
} as const satisfies ViewProps

const focusLumenTarget = (target: LumenPressableInstance | null): void => {
  if (!target) return

  target.focus()

  if (Platform.OS !== 'web') AccessibilityInfo.sendAccessibilityEvent(target, 'focus')
}

const monoFontFamily =
  Platform.select({
    android: 'monospace',
    ios: 'Menlo',
    web: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace'
  }) ?? 'monospace'

/* -------------------------------------------------------------------------------------------------
 * SecretValue
 * ---------------------------------------------------------------------------------------------- */

// Web `.ui-secret-value`: a 40pt display with 8×12 padding and 32pt in-field actions, 2pt apart, 6pt from the
// frame's end; the label, frame and error row sit 6pt apart.
const secretValueMetrics = { action: 32, actionGap: 2, actionsEnd: 6, gap: 6, icon: 16, minHeight: 40 } as const
const secretValueCopyFeedbackDuration = 2000

/** A 32pt action keeps the full touch target across the field, and stops 1pt into its neighbor along it. */
const resolveSecretValueActionSlop = (before: boolean, after: boolean): Insets => {
  const across = Math.ceil(((Platform.OS === 'android' ? 48 : 44) - secretValueMetrics.action) / 2)

  return { bottom: across, left: before ? 1 : across, right: after ? 1 : across, top: across }
}

interface SecretValueActionProps {
  'aria-expanded'?: boolean
  accessibilityLabel: string
  hitSlop: Insets
  /** `null` draws a spinner in place of the icon. */
  icon: LumenIconGraphic | null
  onBlur?: () => void
  onFocus?: () => void
  onPress: () => void
  ref?: Ref<LumenPressableInstance>
  /** A state color, such as success after a copy, that wins over the rest and hover colors. */
  tint?: string | undefined
}

const SecretValueAction = ({
  accessibilityLabel,
  hitSlop,
  icon,
  onBlur,
  onFocus,
  onPress,
  ref,
  tint,
  ...props
}: SecretValueActionProps): ReactElement => {
  const theme = useLumenTheme()

  const interaction = useLumenPressableInteraction(
    {
      onBlur: () => {
        onBlur?.()
      },
      onFocus: () => {
        onFocus?.()
      }
    },
    false
  )

  return (
    <Pressable
      {...props}
      ref={ref}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      hitSlop={hitSlop}
      onBlur={interaction.onBlur}
      onFocus={interaction.onFocus}
      onHoverIn={interaction.onHoverIn}
      onHoverOut={interaction.onHoverOut}
      onPress={onPress}
      style={({ pressed }) => [
        {
          alignItems: 'center',
          backgroundColor: pressed || interaction.hovered ? theme.colors.surfaceMuted : 'transparent',
          borderRadius: resolveLumenControlRadius(theme),
          height: secretValueMetrics.action,
          justifyContent: 'center',
          width: secretValueMetrics.action
        },
        resolveLumenFocusRingStyle(theme, interaction.focusVisible, 0)
      ]}
    >
      {({ pressed }) => {
        const color = tint ?? (pressed || interaction.hovered ? theme.colors.ink : theme.colors.inkMuted)

        return icon ? (
          <LumenGlyphIcon color={color} icon={icon} size={secretValueMetrics.icon} />
        ) : (
          <LumenSpinner color={color} decorative size="small" />
        )
      }}
    </Pressable>
  )
}

/**
 * Copy feedback: copied or failed for two seconds, then back to idle; every settled copy restarts the two
 * seconds. Each copy and each reset takes a new serial, so only the latest copy settles, and a reset drops a
 * copy still in flight.
 */
const useSecretValueCopyFeedback = (): {
  reset: () => void
  /** Shows the result and reports whether it was the latest copy. */
  settle: (copy: number, copied: boolean) => boolean
  start: () => number
  state: LumenMessageCopyState
} => {
  const [state, setState] = useState<LumenMessageCopyState>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const serial = useRef(0)

  const stop = useCallback(() => {
    serial.current += 1

    if (timer.current !== null) clearTimeout(timer.current)

    timer.current = null
  }, [])

  // A host promise can settle after the field leaves the screen.
  useEffect(() => stop, [stop])

  const reset = useCallback(() => {
    stop()

    setState('idle')
  }, [stop])

  const start = useCallback(() => {
    serial.current += 1

    return serial.current
  }, [])

  const settle = useCallback((copy: number, copied: boolean): boolean => {
    if (copy !== serial.current) return false

    if (timer.current !== null) clearTimeout(timer.current)

    setState(copied ? 'copied' : 'error')

    timer.current = setTimeout(() => {
      timer.current = null

      setState('idle')
    }, secretValueCopyFeedbackDuration)

    return true
  }, [])

  return { reset, settle, start, state }
}

/** Reports an error that a host callback threw inside a load like any uncaught error, instead of dropping it. */
const reportHostError = (error: unknown): void => {
  setTimeout(() => {
    throw error
  }, 0)
}

interface LumenSecretValueBaseProps extends Omit<ViewProps, 'children'> {
  /**
   * Milliseconds a revealed value stays visible, at most 2,147,483,647 (about 24.8 days); 0, negative or non-finite
   * never hides it.
   */
  autoHideAfter?: number
  /** Keep a loaded value after hiding so the next reveal shows it without loading. */
  cacheOnHide?: boolean
  /** Show the copy action while revealed. It also needs `onCopy`. */
  copy?: boolean
  /**
   * Hide a revealed value, silently, whenever the app leaves the foreground, so it never shows in the app
   * switcher. A load keeps running, because it may be a biometric prompt that backgrounds the app; a value it
   * returns meanwhile is shown once the app is active again.
   */
  hidesWhenInactive?: boolean
  /**
   * The visible label and the group's accessible name. It also names the secret's source: a new label hides
   * the field and drops a loaded or cached value. Change the React `key` to switch sources under one label.
   */
  label: string
  labels?: Partial<LumenSecretValueLabels>
  /** A custom mask; it never follows the secret's length. */
  mask?: string
  /** Mask characters when no `mask` is given; defaults to 8, at most 64. */
  maskLength?: number
  /**
   * Writes the value to the clipboard, for example with `expo-clipboard`. Return or resolve `false`, or throw or
   * reject, to show the error state. Without it the copy action is hidden.
   */
  onCopy?: (value: string) => unknown
  /** Receives every rejection of the current load, timeouts and aborts included. Lumen never logs it or the value. */
  onLoadError?: (error: unknown) => void
  onStateChange?: (state: LumenSecretValueState) => void
  ref?: LumenViewRef
}

/** A field with a supplied `value`, or one that loads it on reveal with `loadValue`; never both. */
export type LumenSecretValueProps = LumenSecretValueBaseProps &
  ({ loadValue?: never; value: string } | { loadValue: () => Promise<string>; value?: never })

/**
 * A read-only masked value with Show and Hide, optional loading on reveal, auto-hide and copy (web
 * `.ui-secret-value`). The mask has a fixed length, a load that settles after the field hid is ignored, and
 * hiding drops a loaded value unless `cacheOnHide` keeps it. Unmounting always drops it.
 */
export const LumenSecretValue = ({
  autoHideAfter,
  cacheOnHide = false,
  copy = true,
  hidesWhenInactive = true,
  label,
  labels: labelOverrides,
  loadValue,
  mask,
  maskLength,
  onCopy,
  onLoadError,
  onStateChange,
  ref,
  style,
  value,
  ...props
}: LumenSecretValueProps): ReactElement => {
  const theme = useLumenTheme()
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)
  const labels = resolveLumenSecretValueLabels(labelOverrides)
  const resolvedAutoHide = resolveLumenSecretValueAutoHide(autoHideAfter)
  // A delay past the timer limit would fire at once; the longest one hides after about 24.8 days.
  const autoHide = resolvedAutoHide === undefined ? undefined : Math.min(resolvedAutoHide, lumenMaxTimerDelay)
  const { announce, announcement } = useLumenAnnouncer()
  const copyFeedback = useSecretValueCopyFeedback()
  const [model, setModel] = useState<LumenSecretValueModel>(lumenSecretValueInitialModel)
  const modelRef = useRef<LumenSecretValueModel>(lumenSecretValueInitialModel)
  const toggleRef = useRef<LumenPressableInstance | null>(null)
  const copyFocusedRef = useRef(false)
  const restoreFocusRef = useRef(false)
  const callbacksRef = useRef({ onLoadError, onStateChange })
  // A value a load returned while the app was in the background, held until the app is active again.
  const deferredRef = useRef<{ cacheOnHide: boolean; operation: number; value: unknown } | null>(null)
  const sourceRef = useRef(label)
  const valueRef = useRef(value)
  const errorLabel = labels.error

  useEffect(() => {
    callbacksRef.current = { onLoadError, onStateChange }
  })

  /** Applies an event and reports whether it changed anything; a stale load changes nothing. */
  const apply = useCallback(
    (event: LumenSecretValueEvent): boolean => {
      const previous = modelRef.current
      const next = reduceLumenSecretValue(previous, event)

      if (next === previous) return false

      modelRef.current = next

      setModel(next)

      // A hide, reset or new reveal supersedes the held value; drop it at once instead of at the next resume.
      if (deferredRef.current && deferredRef.current.operation !== next.operation) deferredRef.current = null

      if (previous.state === 'revealed' && next.state !== 'revealed') {
        // Copy feedback ends with the value, and a copy still in flight shows nothing.
        copyFeedback.reset()

        // The copy action leaves with the value; keep keyboard and screen reader focus in the field.
        if (copyFocusedRef.current) {
          copyFocusedRef.current = false

          restoreFocusRef.current = true
        }
      }

      if (event.type !== 'unmount' && next.state !== previous.state) callbacksRef.current.onStateChange?.(next.state)

      return true
    },
    [copyFeedback.reset]
  )

  const fail = useCallback(
    (error: unknown): void => {
      callbacksRef.current.onLoadError?.(error)

      // The web error row is an alert region; native platforms announce it.
      if (Platform.OS !== 'web') announce(errorLabel, 'assertive')
    },
    [announce, errorLabel]
  )

  const settle = useCallback(
    (operation: number, result: unknown, keep: boolean): void => {
      if (apply({ cacheOnHide: keep, operation, type: 'loaded', value: result }) && modelRef.current.state === 'error')
        fail(new TypeError('LumenSecretValue loadValue must resolve to a string.'))
    },
    [apply, fail]
  )

  // Every rejection of the current load is an error; only a load that a hide, a reveal, a new label or an
  // unmount superseded is dropped, because its operation no longer matches.
  const load = async (operation: number, loader: (() => Promise<string>) | undefined): Promise<void> => {
    let result: unknown

    try {
      if (!loader) throw new TypeError('LumenSecretValue needs value or loadValue.')

      result = await loader()
    } catch (error) {
      if (apply({ operation, type: 'failed' })) fail(error)

      return
    }

    // Never show a value while the app is in the background; reveal it once the app is active again.
    if (hidesWhenInactive && isLumenAppStateInactive(AppState.currentState)) {
      if (modelRef.current.operation === operation) deferredRef.current = { cacheOnHide, operation, value: result }

      return
    }

    settle(operation, result, cacheOnHide)
  }

  const reveal = (): void => {
    if (!apply({ supplied: value !== undefined, type: 'reveal' })) return

    const current = modelRef.current

    if (current.state !== 'loading') return

    announce(labels.loading)

    // `load` handles every load failure; a rejection here can only come from `onStateChange` or `onLoadError`.
    load(current.operation, loadValue).catch(reportHostError)
  }

  const hide = (): void => {
    apply({ cacheOnHide, type: 'hide' })
  }

  useEffect(
    () => () => {
      apply({ type: 'unmount' })
    },
    [apply]
  )

  // The label names the source, so a new one hides the field and drops its value before the next paint.
  useLayoutEffect(() => {
    if (sourceRef.current === label) return

    sourceRef.current = label

    apply({ type: 'reset' })
  }, [apply, label])

  useEffect(() => {
    if (model.state === 'revealed' || !restoreFocusRef.current) return

    restoreFocusRef.current = false

    focusLumenTarget(toggleRef.current)
  }, [model.state])

  // Every reveal restarts the timer, because each one starts a new operation.
  useEffect(() => {
    if (model.state !== 'revealed' || autoHide === undefined) return

    const operation = model.operation

    const timer = setTimeout(() => {
      if (modelRef.current.operation === operation && apply({ cacheOnHide, type: 'hide' })) announce(labels.hidden)
    }, autoHide)

    return () => {
      clearTimeout(timer)
    }
  }, [announce, apply, autoHide, cacheOnHide, labels.hidden, model.operation, model.state])

  useEffect(() => {
    if (!hidesWhenInactive) return

    const subscription = AppState.addEventListener('change', next => {
      if (isLumenAppStateInactive(next)) {
        // A load keeps running: it may be a credential prompt that put the app in the background.
        const current = modelRef.current.state

        if (current === 'revealed' || current === 'error') apply({ cacheOnHide, type: 'hide' })

        return
      }

      const deferred = deferredRef.current

      if (next !== 'active' || !deferred) return

      deferredRef.current = null

      settle(deferred.operation, deferred.value, deferred.cacheOnHide)
    })

    return () => {
      subscription.remove()
    }
  }, [apply, cacheOnHide, hidesWhenInactive, settle])

  const state = model.state
  const secret = state === 'revealed' ? (value ?? model.loaded) : undefined
  const canCopy = copy && onCopy !== undefined && secret !== undefined
  const web = Platform.OS === 'web'

  // A new supplied value ends the copy feedback too; a hide ends it in `apply`, and an unmount in the hook.
  useEffect(() => {
    if (valueRef.current === value) return

    valueRef.current = value

    copyFeedback.reset()
  }, [copyFeedback.reset, value])

  const requestCopy = (): void => {
    if (!onCopy || secret === undefined) return

    const operation = copyFeedback.start()
    let result: unknown

    try {
      result = onCopy(secret)
    } catch {
      settleCopy(operation, false)

      return
    }

    if (!isLumenPromiseLike(result)) {
      settleCopy(operation, isLumenCopySuccess(result))

      return
    }

    awaitCopy(operation, result).catch(() => undefined)
  }

  const settleCopy = (operation: number, copied: boolean): void => {
    if (copyFeedback.settle(operation, copied)) announce(copied ? labels.copied : labels.copyError)
  }

  const awaitCopy = async (operation: number, pending: PromiseLike<unknown>): Promise<void> => {
    let copied: boolean

    try {
      copied = isLumenCopySuccess(await pending)
    } catch {
      copied = false
    }

    settleCopy(operation, copied)
  }

  let copyIcon: LumenIconGraphic = LumenCopyIconGraphic
  let copyTint: string | undefined

  if (copyFeedback.state === 'copied') {
    copyIcon = LumenCheckIconGraphic
    copyTint = theme.colors.success
  } else if (copyFeedback.state === 'error') {
    copyIcon = LumenXIconGraphic
    copyTint = theme.colors.danger
  }

  let toggleIcon: LumenIconGraphic | null = LumenEyeIconGraphic

  if (state === 'loading') toggleIcon = null
  else if (state !== 'hidden') toggleIcon = LumenEyeOffIconGraphic

  const valueText: TextStyle = {
    fontFamily: monoFontFamily,
    fontSize: theme.fontSizes.sm,
    fontVariant: ['tabular-nums'],
    lineHeight: theme.fontSizes.sm * 1.4
  }

  return (
    <View
      {...props}
      ref={ref}
      aria-busy={state === 'loading'}
      aria-label={label}
      role="group"
      style={[{ gap: secretValueMetrics.gap, minWidth: 0 }, style]}
    >
      <Text
        {...hiddenFromAssistiveTechnology}
        style={{
          color: theme.colors.ink,
          fontSize: theme.fontSizes.sm,
          fontWeight: '600',
          lineHeight: theme.fontSizes.sm * 1.4,
          ...fontFamily
        }}
      >
        {label}
      </Text>
      <View
        style={{
          alignItems: 'center',
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.line,
          borderRadius: theme.radii.sm,
          borderWidth: resolveLumenBorderWidth(theme),
          flexDirection: 'row'
        }}
      >
        <View
          // The visible label is hidden from assistive technology, so native screen readers hear the field
          // name with the display: "API key, Value hidden". The web group carries the name instead.
          accessible={!web}
          accessibilityLabel={web ? undefined : resolveLumenSecretValueDisplayLabel(label, secret ?? labels.hidden)}
          style={{
            flex: 1,
            justifyContent: 'center',
            minHeight: secretValueMetrics.minHeight,
            minWidth: 0,
            paddingHorizontal: theme.spacing.md,
            paddingVertical: theme.spacing.sm
          }}
        >
          {secret === undefined ? (
            <>
              <Text
                {...hiddenFromAssistiveTechnology}
                numberOfLines={1}
                selectable={false}
                style={[valueText, { color: theme.colors.inkMuted, letterSpacing: theme.fontSizes.sm * 0.12 }]}
              >
                {createLumenSecretValueMask({ mask, maskLength })}
              </Text>
              {web ? <Text style={visuallyHidden}>{labels.hidden}</Text> : null}
            </>
          ) : (
            <Text style={[valueText, { color: theme.colors.ink }]}>{secret}</Text>
          )}
        </View>
        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            gap: secretValueMetrics.actionGap,
            paddingEnd: secretValueMetrics.actionsEnd
          }}
        >
          <SecretValueAction
            ref={toggleRef}
            accessibilityLabel={resolveLumenSecretValueToggleLabel(labels, label, state)}
            aria-expanded={state !== 'hidden'}
            hitSlop={resolveSecretValueActionSlop(false, canCopy)}
            icon={toggleIcon}
            onPress={() => {
              if (modelRef.current.state === 'hidden') reveal()
              else hide()
            }}
          />
          {canCopy ? (
            <SecretValueAction
              accessibilityLabel={getLumenSecretValueCopyLabel(labels, label)}
              hitSlop={resolveSecretValueActionSlop(true, false)}
              icon={copyIcon}
              onBlur={() => {
                copyFocusedRef.current = false
              }}
              onFocus={() => {
                copyFocusedRef.current = true
              }}
              onPress={requestCopy}
              tint={copyTint}
            />
          ) : null}
        </View>
      </View>
      {state === 'error' ? (
        <View
          role="alert"
          style={{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}
        >
          <Text style={{ color: theme.colors.danger, fontSize: theme.fontSizes.sm, flexShrink: 1, ...fontFamily }}>
            {labels.error}
          </Text>
          <LumenButton
            intent="outline"
            onPress={() => {
              focusLumenTarget(toggleRef.current)

              reveal()
            }}
            size="sm"
          >
            {labels.retry}
          </LumenButton>
        </View>
      ) : null}
      <LumenAnnouncerRegion announcement={announcement} />
    </View>
  )
}

/* -------------------------------------------------------------------------------------------------
 * ListBox
 * ---------------------------------------------------------------------------------------------- */

// Web `.ui-list-box`: the label sits 6pt above a 4pt-inset list with the small shadow; section headers are
// 12pt semibold uppercase with 0.04em tracking and 8/10/4 padding.
const listBoxMetrics = { gap: 6, padding: 4, sectionBottom: 4, sectionTop: 8, sectionX: 10, tracking: 0.04 } as const

export interface LumenListBoxProps extends Omit<ViewProps, 'children'> {
  defaultValue?: string | readonly string[]
  disabled?: boolean
  emptyMessage?: string
  /** The visible label and the list's accessible name. */
  label: string
  loading?: boolean
  loadingMessage?: string
  /** The list scrolls inside this height. */
  maxHeight?: number
  multiple?: boolean
  /** Receives every selected value, in selection order. */
  onValueChange?: (values: string[]) => void
  /** Strings, or options with an optional section, description and disabled state. A repeated value is left out. */
  options: readonly (LumenListBoxOption | string)[]
  ref?: LumenViewRef
  /** Exposed to assistive technology; the list draws no required marker. */
  required?: boolean
  /** The localized word iOS and Android screen readers hear after each option of a required list. */
  requiredLabel?: string
  /** Draw the label above the list. When false the label only names the list. */
  showLabel?: boolean
  value?: string | readonly string[]
}

/**
 * An always-visible inline option list with single or multiple selection (web `.ui-list-box`). Single
 * selection can't be cleared; multiple selection toggles. On the web the list is one tab stop: Up and Down
 * move the highlight, Home and End jump, Space and Enter select, and typing jumps to a matching label. On iOS
 * and Android options are radio or checkbox items in platform focus order.
 */
export const LumenListBox = ({
  defaultValue,
  disabled = false,
  emptyMessage = lumenListBoxDefaults.emptyMessage,
  label,
  loading = false,
  loadingMessage = lumenListBoxDefaults.loadingMessage,
  maxHeight = lumenListBoxDefaults.maxHeight,
  multiple = false,
  onValueChange,
  options,
  ref,
  required = false,
  requiredLabel = 'Required',
  showLabel = true,
  style,
  value,
  ...props
}: LumenListBoxProps): ReactElement => {
  const theme = useLumenTheme()
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)
  const baseId = `lumen-list-box-${useId().replaceAll(':', '')}`
  const items = useMemo(() => normalizeLumenListBoxOptions(options), [options])
  const groups = useMemo(() => groupLumenListBoxOptions(items), [items])
  const [internal, setInternal] = useState(() => normalizeLumenListBoxValue(defaultValue, multiple))
  const selected = value === undefined ? internal : normalizeLumenListBoxValue(value, multiple)
  const selectedSet = new Set(selected)
  const [remembered, setRemembered] = useState(-1)
  const [focused, setFocused] = useState(false)
  const [focusVisible, setFocusVisible] = useState(false)
  const listRef = useRef<ComponentRef<typeof View> | null>(null)
  const typeahead = useRef<{ query: string; timer: ReturnType<typeof setTimeout> | null }>({ query: '', timer: null })
  const { announce, announcement } = useLumenAnnouncer()
  const active = resolveLumenListBoxActiveIndex(items, remembered, selectedSet)
  const web = Platform.OS === 'web'
  // Native screen readers move between options, so each one carries the required state.
  const requiredHint = required ? requiredLabel : undefined
  const focusable = web && !disabled && !loading
  const optionId = (index: number): string => `${baseId}-option-${String(index)}`

  useEffect(() => {
    if (loading) announce(loadingMessage)
  }, [announce, loading, loadingMessage])

  useEffect(() => {
    const state = typeahead.current

    return () => {
      if (state.timer !== null) clearTimeout(state.timer)
    }
  }, [])

  const select = (index: number): void => {
    const item = items[index]

    if (!item || item.disabled || disabled || loading) return

    setRemembered(index)

    const next = resolveLumenListBoxSelection(selected, item.value, multiple)

    if (!multiple && selected[0] === item.value) return

    if (value === undefined) setInternal(next)

    onValueChange?.(next)
  }

  const highlight = (index: number): void => {
    setRemembered(index)

    if (web && typeof document !== 'undefined')
      document.getElementById(optionId(index))?.scrollIntoView({ block: 'nearest' })
  }

  const onKeyDown = (event: KeyDownEvent): void => {
    if (!web || event.defaultPrevented || disabled || loading) return

    const { altKey, ctrlKey, key, metaKey } = event.nativeEvent
    const action = resolveLumenListBoxKey(key, active, items)

    if (action) {
      event.preventDefault()

      if (action.kind === 'select') select(action.index)
      else highlight(action.index)

      return
    }

    if (key.length !== 1 || altKey || ctrlKey || metaKey) return

    const state = typeahead.current

    if (state.timer !== null) clearTimeout(state.timer)

    state.query += key
    state.timer = setTimeout(() => {
      state.query = ''
      state.timer = null
    }, lumenListBoxTypeaheadDelay)

    const match = resolveLumenListBoxTypeahead(items, state.query)

    if (match >= 0) highlight(match)
  }

  let listRole = 'listbox'

  if (!web) listRole = multiple ? 'list' : 'radiogroup'

  const renderOption = (index: number): ReactElement | null => {
    const item = items[index]

    if (!item) return null

    const isSelected = selectedSet.has(item.value)
    const isDisabled = disabled || item.disabled

    const semantics = web
      ? {
          'aria-disabled': isDisabled,
          'aria-selected': isSelected,
          accessibilityRole: 'option',
          focusable: false,
          nativeID: optionId(index)
        }
      : {
          accessibilityHint: resolveLumenInputGroupHint(item.description, requiredHint),
          accessibilityLabel: item.label,
          accessibilityRole: multiple ? 'checkbox' : 'radio',
          accessibilityState: multiple
            ? { checked: isSelected, disabled: isDisabled }
            : { checked: isSelected, disabled: isDisabled, selected: isSelected }
        }

    return (
      <LumenListBoxOptionRow
        {...semantics}
        key={item.value}
        active={web && focused && index === active}
        description={item.description}
        disabled={isDisabled}
        label={item.label}
        onPress={() => {
          select(index)

          // Keep the list as the focus stop after a pointer press.
          if (web) listRef.current?.focus()
        }}
        selected={isSelected}
      />
    )
  }

  let body: ReactElement | ReactElement[]

  if (loading) {
    body = <LumenListBoxStatus>{loadingMessage}</LumenListBoxStatus>
  } else if (items.length === 0) {
    // A listbox holds only options, so on the web the empty message is one that can't be chosen.
    body = (
      <LumenListBoxStatus {...(web ? { 'aria-disabled': true, role: 'option' } : {})}>
        {emptyMessage}
      </LumenListBoxStatus>
    )
  } else {
    body = groups.map(group => (
      <View
        key={group.key}
        aria-label={web ? group.label : undefined}
        role={web && group.label !== undefined ? 'group' : undefined}
      >
        {group.label === undefined ? null : (
          <Text
            {...(web ? hiddenFromAssistiveTechnology : { accessibilityRole: 'header' })}
            style={{
              color: theme.colors.inkMuted,
              fontSize: theme.fontSizes.xs,
              fontWeight: '600',
              letterSpacing: theme.fontSizes.xs * listBoxMetrics.tracking,
              paddingBottom: listBoxMetrics.sectionBottom,
              paddingHorizontal: listBoxMetrics.sectionX,
              paddingTop: listBoxMetrics.sectionTop,
              textTransform: 'uppercase',
              ...fontFamily
            }}
          >
            {group.label}
          </Text>
        )}
        {group.items.map(item => renderOption(item.index))}
      </View>
    ))
  }

  return (
    <View {...props} ref={ref} style={[{ gap: listBoxMetrics.gap }, style]}>
      {showLabel ? (
        <Text
          {...hiddenFromAssistiveTechnology}
          style={{
            color: theme.colors.ink,
            fontSize: theme.fontSizes.sm,
            fontWeight: '600',
            lineHeight: theme.fontSizes.sm * 1.4,
            ...fontFamily
          }}
        >
          {label}
        </Text>
      ) : null}
      <LumenListBoxPanel
        style={[{ padding: 0 }, resolveLumenShadowStyle(theme, 'sm'), resolveLumenFocusRingStyle(theme, focusVisible)]}
      >
        <ScrollView
          contentContainerStyle={{ padding: listBoxMetrics.padding }}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
          style={{ maxHeight }}
        >
          <View
            ref={listRef}
            aria-activedescendant={web && focused && active >= 0 && !loading ? optionId(active) : undefined}
            aria-busy={loading}
            aria-disabled={disabled}
            aria-label={label}
            aria-multiselectable={web ? multiple : undefined}
            aria-required={web ? required : undefined}
            accessibilityHint={web ? undefined : requiredHint}
            accessibilityRole={listRole}
            focusable={focusable}
            onBlur={() => {
              setFocused(false)

              setFocusVisible(false)
            }}
            onFocus={() => {
              setFocused(true)

              setFocusVisible(isLumenFocusVisible())
            }}
            onKeyDown={onKeyDown}
            tabIndex={focusable ? 0 : undefined}
          >
            {body}
          </View>
        </ScrollView>
      </LumenListBoxPanel>
      <LumenAnnouncerRegion announcement={announcement} />
    </View>
  )
}
