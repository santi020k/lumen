import {
  type LumenMessageFeedback,
  type LumenStreamStatus,
  nextLumenMessageFeedback,
  normalizeLumenMessageFeedback,
  normalizeLumenStreamStatus
} from '@santi020k/lumen-core/ai-surfaces'
import { type ReactElement, type ReactNode, useEffect, useRef, useState } from 'react'
import {
  Animated,
  Easing,
  Linking,
  Platform,
  Pressable,
  Text,
  View,
  type ViewProps,
  type ViewStyle
} from 'react-native'
import { useLumenAiAnnouncement, useLumenAiChangeAnnouncement, useLumenAiPressed } from './ai-hooks.js'
import {
  isLumenCopySuccess,
  isLumenMessageActionsInactive,
  isLumenPromiseLike,
  type LumenMessageCopyDetail,
  type LumenMessageCopyState,
  type LumenMessageSender,
  lumenAiMetrics,
  resolveLumenAiFontWeight,
  resolveLumenAiHitSlop,
  resolveLumenCopyLabel,
  resolveLumenNativeCitationHref,
  resolveLumenStreamStatusAppearance,
  resolveLumenToggleAccessibility
} from './ai-recipes.js'
import { LumenAiContent, LumenAiLiveRegion } from './ai-shared.js'
import { lumenSkeletonPulse } from './content-recipes.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import type { LumenIconGraphic } from './icon-primitives.js'
import type { LumenViewRef } from './native-ref-types.js'
import { resolveLumenBorderWidth, resolveLumenControlRadius, resolveLumenFontFamilyStyle } from './recipes.js'
import { useLumenReducedMotion } from './reduced-motion.js'
import { LumenCheckIconGraphic } from './static-icons/check.generated.js'
import { LumenCopyIconGraphic } from './static-icons/copy.generated.js'
import { LumenGlobeIconGraphic } from './static-icons/globe.generated.js'
import { LumenRotateCcwIconGraphic } from './static-icons/rotate-ccw.generated.js'
import { LumenThumbsDownIconGraphic } from './static-icons/thumbs-down.generated.js'
import { LumenThumbsUpIconGraphic } from './static-icons/thumbs-up.generated.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenMessageProps extends Omit<ViewProps, 'children'> {
  /** Optional leading avatar, such as `<LumenAvatar size="sm" />`; it sits on the outer side of the bubble. */
  avatar?: ReactNode
  children?: ReactNode
  from?: LumenMessageSender
  ref?: LumenViewRef
}

/**
 * One chat message: the message is the bubble. Assistant messages rest on the muted surface at the leading
 * edge and user messages on the brand-soft fill at the trailing edge, both at most 85% of the row.
 */
export const LumenMessage = ({
  avatar,
  children,
  from = 'assistant',
  ref,
  style,
  ...props
}: LumenMessageProps): ReactElement => {
  const theme = useLumenTheme()
  const user = from === 'user'
  const hasAvatar = avatar !== undefined && avatar !== null && typeof avatar !== 'boolean'

  return (
    <View
      ref={ref}
      {...props}
      style={[
        {
          alignItems: 'flex-start',
          alignSelf: user ? 'flex-end' : 'flex-start',
          flexDirection: user ? 'row-reverse' : 'row',
          gap: theme.spacing.sm,
          maxWidth: '85%'
        },
        style
      ]}
    >
      {hasAvatar ? <View style={{ flexShrink: 0, marginTop: lumenAiMetrics.avatarOffset }}>{avatar}</View> : null}
      <View
        style={{
          backgroundColor: user ? theme.colors.brandSoft : theme.colors.surfaceMuted,
          borderColor: 'transparent',
          borderRadius: theme.radii.lg + lumenAiMetrics.bubbleRadiusExtra,
          borderWidth: resolveLumenBorderWidth(theme),
          flexShrink: 1,
          minWidth: 0,
          paddingHorizontal: lumenAiMetrics.bubblePaddingHorizontal,
          paddingVertical: theme.spacing.sm
        }}
      >
        <LumenAiContent
          color={theme.colors.ink}
          textStyle={[
            {
              color: theme.colors.ink,
              fontSize: theme.fontSizes.sm,
              lineHeight: theme.fontSizes.sm * lumenAiMetrics.messageLineHeightRatio
            },
            resolveLumenFontFamilyStyle(theme, Platform.OS)
          ]}
        >
          {children}
        </LumenAiContent>
      </View>
    </View>
  )
}

const LumenStreamStatusDot = ({ color, pulse }: { color: string; pulse: boolean }): ReactElement => {
  const reducedMotion = useLumenReducedMotion()
  const animated = pulse && !reducedMotion
  const [opacity] = useState(() => new Animated.Value(1))

  useEffect(() => {
    if (!animated) {
      opacity.setValue(1)

      return
    }

    const easing = Easing.bezier(...lumenSkeletonPulse.easing)
    const leg = lumenAiMetrics.streamPulseDuration / 2
    const useNativeDriver = Platform.OS !== 'web'

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          duration: leg,
          easing,
          toValue: lumenAiMetrics.streamPulseDimOpacity,
          useNativeDriver
        }),
        Animated.timing(opacity, { duration: leg, easing, toValue: 1, useNativeDriver })
      ])
    )

    animation.start()

    return () => {
      animation.stop()

      opacity.setValue(1)
    }
  }, [animated, opacity])

  return (
    <Animated.View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        backgroundColor: color,
        borderRadius: lumenAiMetrics.statusDotSize / 2,
        height: lumenAiMetrics.statusDotSize,
        opacity,
        width: lumenAiMetrics.statusDotSize
      }}
    />
  )
}

export interface LumenStreamMessageProps extends Omit<ViewProps, 'children'> {
  /** Actions after the status, such as `LumenMessageActions`. */
  actions?: ReactNode
  children?: ReactNode
  /** Accessible name of the reply. */
  label?: string
  ref?: LumenViewRef
  /** Citations below the reply, such as `LumenSourceCitation` chips. */
  sources?: ReactNode
  status?: LumenStreamStatus
  /** Visible status text, announced politely when it changes. Localize it in the application. */
  statusLabel: string
}

/**
 * An assistant reply without a bubble: the streamed content, a status line whose dot follows `status`, then
 * actions and sources. The content is never a live region and reports busy while it streams.
 */
export const LumenStreamMessage = ({
  actions,
  children,
  label = 'Assistant',
  ref,
  sources,
  status: statusProp = 'idle',
  statusLabel,
  style,
  ...props
}: LumenStreamMessageProps): ReactElement => {
  const theme = useLumenTheme()
  const status = normalizeLumenStreamStatus(statusProp, 'idle')
  const streaming = status === 'streaming'
  const appearance = resolveLumenStreamStatusAppearance(theme, status)
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)
  const announced = useLumenAiChangeAnnouncement(statusLabel)

  return (
    <View
      ref={ref}
      {...props}
      accessibilityLabel={label}
      aria-label={label}
      role="article"
      style={[{ gap: theme.spacing.md, maxWidth: '100%' }, style]}
    >
      <View accessibilityLiveRegion="none" accessibilityState={{ busy: streaming }} aria-busy={streaming}>
        <LumenAiContent
          color={theme.colors.inkSoft}
          textStyle={[
            {
              color: theme.colors.inkSoft,
              fontSize: theme.fontSizes.sm,
              lineHeight: theme.fontSizes.sm * lumenAiMetrics.proseLineHeightRatio
            },
            fontFamily
          ]}
        >
          {children}
        </LumenAiContent>
      </View>
      <View style={{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        <View style={{ alignItems: 'center', flexDirection: 'row', flexShrink: 1, gap: lumenAiMetrics.statusGap }}>
          <LumenStreamStatusDot color={appearance.dotColor} pulse={appearance.pulse} />
          <Text
            style={[
              {
                color: appearance.labelColor,
                flexShrink: 1,
                fontSize: theme.fontSizes.xs,
                lineHeight: theme.fontSizes.xs * lumenAiMetrics.statusLineHeightRatio
              },
              fontFamily
            ]}
          >
            {statusLabel}
          </Text>
        </View>
        {actions}
      </View>
      {sources}
      <LumenAiLiveRegion message={announced} />
    </View>
  )
}

interface LumenMessageActionButtonProps {
  disabled: boolean
  icon: LumenIconGraphic
  label: string
  onPress: () => void
  /** Rating buttons are toggle buttons; omit it for a plain action. */
  selected?: boolean
  /** Overrides the resting icon color, as the copied and error states do. */
  tint?: string | undefined
}

/** Web `.ui-message-actions` ghost action: a 32pt square with a 16pt icon and a 44pt touch target. */
const LumenMessageActionButton = ({
  disabled,
  icon,
  label,
  onPress,
  selected,
  tint
}: LumenMessageActionButtonProps): ReactElement => {
  const theme = useLumenTheme()
  const press = useLumenAiPressed()
  const active = press.pressed && !disabled
  const pressedState = selected === true

  let iconColor = tint ?? (active ? theme.colors.ink : theme.colors.inkMuted)

  if (pressedState && !disabled) iconColor = theme.colors.brand

  let backgroundColor = active ? theme.colors.surfaceMuted : 'transparent'

  if (pressedState) backgroundColor = theme.colors.brandSoft

  const toggle = resolveLumenToggleAccessibility(Platform.OS, selected, disabled)

  return (
    <Pressable
      {...toggle.web}
      accessibilityLabel={label}
      accessibilityRole={toggle.accessibilityRole}
      accessibilityState={toggle.accessibilityState}
      aria-disabled={disabled}
      disabled={disabled}
      hitSlop={resolveLumenAiHitSlop(lumenAiMetrics.actionSize)}
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      style={{
        alignItems: 'center',
        backgroundColor,
        borderRadius: resolveLumenControlRadius(theme),
        height: lumenAiMetrics.actionSize,
        justifyContent: 'center',
        opacity: disabled ? lumenAiMetrics.actionDisabledOpacity : 1,
        width: lumenAiMetrics.actionSize
      }}
    >
      <LumenGlyphIcon color={iconColor} icon={icon} size={lumenAiMetrics.actionIconSize} />
    </Pressable>
  )
}

export interface LumenMessageActionsProps extends Omit<ViewProps, 'children'> {
  children?: ReactNode
  copiedLabel?: string
  copyErrorLabel?: string
  copyLabel?: string
  /** Text handed to `onCopy`. Omit it when the host resolves the text from `messageId`. */
  copyValue?: string
  /** Initial rating when `feedback` is not controlled. */
  defaultFeedback?: LumenMessageFeedback | null
  /** Turns off retry and rating, for example while the answer streams. Copy stays available. */
  disabled?: boolean
  /** Controlled rating; `null` when unrated. Omit it to let the component keep the rating. */
  feedback?: LumenMessageFeedback | null
  /** Accessible name of the action group. */
  label?: string
  messageId: string
  negativeLabel?: string
  /**
   * Shows the copy action. React Native has no clipboard, so the host writes it, usually with
   * `expo-clipboard`. Return or resolve `false`, or throw or reject, to show the error state.
   */
  onCopy?: (detail: LumenMessageCopyDetail) => unknown
  /** Receives the new rating; `null` when the person cleared their earlier choice. */
  onFeedback?: (messageId: string, value: LumenMessageFeedback | null) => void
  /** Requests a new response. The application owns regeneration. */
  onRetry?: (messageId: string) => void
  positiveLabel?: string
  ref?: LumenViewRef
  /** Shows a retry action. */
  retry?: boolean
  retryLabel?: string
  /** Shows the good and bad response pair. */
  showFeedback?: boolean
}

const useLumenCopyFeedback = (): {
  begin: () => number
  settle: (copied: boolean, request: number) => void
  state: LumenMessageCopyState
} => {
  const [state, setState] = useState<LumenMessageCopyState>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const mounted = useRef(true)
  const latestRequest = useRef(0)

  useEffect(() => {
    mounted.current = true

    return () => {
      mounted.current = false

      if (timer.current !== null) clearTimeout(timer.current)
    }
  }, [])

  return {
    begin: () => {
      latestRequest.current += 1

      return latestRequest.current
    },
    settle: (copied, request) => {
      // A host promise can settle after the message leaves the screen.
      if (!mounted.current) return

      // Overlapping copies: only the most recent request may report its outcome.
      if (request !== latestRequest.current) return

      if (timer.current !== null) clearTimeout(timer.current)

      setState(copied ? 'copied' : 'error')

      timer.current = setTimeout(() => {
        timer.current = null

        setState('idle')
      }, lumenAiMetrics.copyFeedbackDuration)
    },
    state
  }
}

/**
 * A compact row of icon actions under an answer: copy, retry, then the good and bad response pair. Retry
 * and rating only request work; the application owns regeneration, the clipboard and rating storage.
 */
export const LumenMessageActions = ({
  children,
  copiedLabel = 'Copied',
  copyErrorLabel = 'Could not copy',
  copyLabel = 'Copy',
  copyValue,
  defaultFeedback = null,
  disabled = false,
  feedback,
  label = 'Message actions',
  messageId,
  negativeLabel = 'Bad response',
  onCopy,
  onFeedback,
  onRetry,
  positiveLabel = 'Good response',
  ref,
  retry = false,
  retryLabel = 'Retry',
  showFeedback = true,
  style,
  ...props
}: LumenMessageActionsProps): ReactElement => {
  const theme = useLumenTheme()
  const [draft, setDraft] = useState(() => normalizeLumenMessageFeedback(defaultFeedback))
  const rating = feedback === undefined ? draft : normalizeLumenMessageFeedback(feedback)
  const inactive = isLumenMessageActionsInactive(disabled, messageId)
  const copy = useLumenCopyFeedback()
  const copyName = resolveLumenCopyLabel(copy.state, { copiedLabel, copyErrorLabel, copyLabel })
  const copyMessage = copy.state === 'idle' ? '' : copyName

  useLumenAiAnnouncement(copyMessage)

  const requestCopy = (): void => {
    if (!onCopy) return

    const request = copy.begin()
    let result: unknown

    try {
      result = onCopy({ messageId, value: copyValue ?? '' })
    } catch {
      copy.settle(false, request)

      return
    }

    if (!isLumenPromiseLike(result)) {
      copy.settle(isLumenCopySuccess(result), request)

      return
    }

    Promise.resolve(result)
      .then(value => {
        copy.settle(isLumenCopySuccess(value), request)

        return value
      })
      .catch(() => {
        copy.settle(false, request)
      })
  }

  const rate = (pressed: LumenMessageFeedback): void => {
    if (inactive) return

    const next = nextLumenMessageFeedback(rating, pressed)

    if (feedback === undefined) setDraft(next)

    onFeedback?.(messageId, next)
  }

  let copyTint: string | undefined

  if (copy.state === 'copied') copyTint = theme.colors.success
  else if (copy.state === 'error') copyTint = theme.colors.danger

  return (
    <View
      ref={ref}
      {...props}
      accessibilityLabel={label}
      aria-label={label}
      role="group"
      style={[{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: lumenAiMetrics.actionGap }, style]}
    >
      {onCopy ? (
        <LumenMessageActionButton
          disabled={false}
          icon={copy.state === 'copied' ? LumenCheckIconGraphic : LumenCopyIconGraphic}
          label={copyName}
          onPress={requestCopy}
          tint={copyTint}
        />
      ) : null}
      {retry ? (
        <LumenMessageActionButton
          disabled={inactive}
          icon={LumenRotateCcwIconGraphic}
          label={retryLabel}
          onPress={() => {
            if (!inactive) onRetry?.(messageId)
          }}
        />
      ) : null}
      {showFeedback ? (
        <>
          <LumenMessageActionButton
            disabled={inactive}
            icon={LumenThumbsUpIconGraphic}
            label={positiveLabel}
            onPress={() => {
              rate('positive')
            }}
            selected={rating === 'positive'}
          />
          <LumenMessageActionButton
            disabled={inactive}
            icon={LumenThumbsDownIconGraphic}
            label={negativeLabel}
            onPress={() => {
              rate('negative')
            }}
            selected={rating === 'negative'}
          />
        </>
      ) : null}
      {children}
      {onCopy ? <LumenAiLiveRegion message={copyMessage} /> : null}
    </View>
  )
}

export interface LumenSourceCitationProps extends Omit<ViewProps, 'children'> {
  /** Absolute `http` or `https` destination. Anything else renders an inert chip. */
  href?: string
  label: string
  /** Opens the destination in the application, such as an in-app browser, instead of `Linking.openURL`. */
  onOpen?: (href: string) => void
  ref?: LumenViewRef
}

/**
 * A compact source chip: a globe mark and the source name on a muted pill. A safe destination makes it a
 * link with a 44pt touch target; an unsafe or missing one leaves an inert chip with no link role.
 */
export const LumenSourceCitation = ({
  href,
  label,
  onOpen,
  ref,
  style,
  ...props
}: LumenSourceCitationProps): ReactElement => {
  const theme = useLumenTheme()
  const press = useLumenAiPressed()
  const safeHref = resolveLumenNativeCitationHref(href)
  const pressed = safeHref !== undefined && press.pressed
  const color = pressed ? theme.colors.ink : theme.colors.inkSoft

  const pill = {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: pressed ? theme.colors.surfaceStrong : theme.colors.surfaceMuted,
    borderRadius: theme.radii.full,
    flexDirection: 'row',
    gap: lumenAiMetrics.citationGap,
    maxWidth: '100%',
    minWidth: 0,
    paddingBottom: lumenAiMetrics.citationPaddingVertical,
    paddingEnd: lumenAiMetrics.citationPaddingEnd,
    paddingStart: lumenAiMetrics.citationPaddingStart,
    paddingTop: lumenAiMetrics.citationPaddingVertical
  } satisfies ViewStyle

  const content = (
    <>
      <View style={{ opacity: lumenAiMetrics.citationIconOpacity }}>
        <LumenGlyphIcon color={color} icon={LumenGlobeIconGraphic} size={lumenAiMetrics.citationIconSize} />
      </View>
      <Text
        style={[
          {
            color,
            flexShrink: 1,
            fontSize: lumenAiMetrics.citationFontSize,
            fontWeight: resolveLumenAiFontWeight(theme.fontWeights.medium),
            lineHeight: lumenAiMetrics.citationLineHeight
          },
          resolveLumenFontFamilyStyle(theme, Platform.OS)
        ]}
      >
        {label}
      </Text>
    </>
  )

  const pillHeight = lumenAiMetrics.citationLineHeight + lumenAiMetrics.citationPaddingVertical * 2
  const verticalSlop = resolveLumenAiHitSlop(pillHeight)

  // The host's view props stay on a plain wrapper, so the pill itself is either an inert view or a link.
  return (
    <View ref={ref} {...props} style={[{ alignSelf: 'flex-start', maxWidth: '100%', minWidth: 0 }, style]}>
      {safeHref === undefined ? (
        <View style={pill}>{content}</View>
      ) : (
        <Pressable
          accessibilityLabel={label}
          accessibilityRole="link"
          hitSlop={{ bottom: verticalSlop, left: 0, right: 0, top: verticalSlop }}
          onPress={() => {
            if (onOpen) {
              onOpen(safeHref)

              return
            }

            Linking.openURL(safeHref).catch(() => undefined)
          }}
          onPressIn={press.onPressIn}
          onPressOut={press.onPressOut}
          style={pill}
        >
          {content}
        </Pressable>
      )}
    </View>
  )
}
