import {
  type LumenApprovalStatus,
  type LumenStreamStatus,
  type LumenToolStatus,
  normalizeLumenStreamStatus,
  resolveLumenReasoningOpen
} from '@santi020k/lumen-core/ai-surfaces'
import { type ReactElement, type ReactNode, useEffect, useRef, useState } from 'react'
import { Animated, Easing, Platform, Pressable, Text, View, type ViewProps } from 'react-native'
import { useLumenAiChangeAnnouncement, useLumenAiPressed } from './ai-hooks.js'
import {
  isLumenApprovalDecisionDisabled,
  type LumenApprovalResponse,
  lumenAiMetrics,
  resolveLumenAiFontWeight,
  resolveLumenAiHitSlop
} from './ai-recipes.js'
import { LumenAiContent, LumenAiLiveRegion } from './ai-shared.js'
import { lumenDisclosureMetrics, resolveLumenDisclosureIndicatorRotation } from './content-recipes.js'
import { LumenExpandableContent } from './expandable-content.js'
import { LumenButton } from './foundation-primitives.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import type { LumenViewRef } from './native-ref-types.js'
import { resolveLumenBorderWidth, resolveLumenCardBorderColor, resolveLumenFontFamilyStyle } from './recipes.js'
import { useLumenReducedMotion } from './reduced-motion.js'
import { LumenRotatingGlyph } from './rotating-glyph.js'
import { LumenCard } from './shared-components.js'
import { LumenChevronDownIconGraphic } from './static-icons/chevron-down.generated.js'
import { LumenSparkleIconGraphic } from './static-icons/sparkle.generated.js'
import { useLumenTheme } from './theme-context.js'

interface LumenReasoningOpenState {
  /** The open state the component keeps, or last requested from a controlling host. */
  draft: boolean
  /** Counts automatic open changes so each one is reported to `onOpenChange` once. */
  sequence: number
  status: LumenStreamStatus
  userToggled: boolean
}

interface LumenReasoningOpenOptions {
  collapseOnComplete: boolean
  defaultOpen: boolean | undefined
  onOpenChange: ((open: boolean) => void) | undefined
  open: boolean | undefined
  status: LumenStreamStatus
}

/**
 * Reasoning opens while streaming and closes once when streaming ends, through core
 * `resolveLumenReasoningOpen`. After the person toggles it, status changes never move it again.
 */
const useLumenReasoningOpen = ({
  collapseOnComplete,
  defaultOpen,
  onOpenChange,
  open: openProp,
  status
}: LumenReasoningOpenOptions): { open: boolean; toggle: () => void } => {
  const [state, setState] = useState<LumenReasoningOpenState>(() => ({
    draft: defaultOpen ?? status === 'streaming',
    sequence: 0,
    status,
    userToggled: false
  }))

  const open = openProp ?? state.draft
  const notified = useRef(state.sequence)

  if (state.status !== status) {
    const next = resolveLumenReasoningOpen({
      collapseOnComplete,
      next: status,
      open,
      previous: state.status,
      userToggled: state.userToggled
    })

    setState({
      draft: next,
      sequence: next === open ? state.sequence : state.sequence + 1,
      status,
      userToggled: state.userToggled
    })
  }

  // An automatic change reaches the host after the render that made it.
  useEffect(() => {
    if (notified.current === state.sequence) return

    notified.current = state.sequence

    onOpenChange?.(state.draft)
  }, [onOpenChange, state.draft, state.sequence])

  return {
    open,
    toggle: () => {
      const next = !open

      setState(current => ({ ...current, draft: next, userToggled: true }))

      onOpenChange?.(next)
    }
  }
}

interface LumenReasoningLabelProps {
  color: string
  label: string
  shimmer: boolean
}

/**
 * The summary label. While streaming its color sweeps from muted ink to ink and back every 2.4 seconds, the
 * native counterpart of the web text shimmer; reduced motion keeps the resting color.
 */
const LumenReasoningLabel = ({ color, label, shimmer }: LumenReasoningLabelProps): ReactElement => {
  const theme = useLumenTheme()
  const reducedMotion = useLumenReducedMotion()
  const animated = shimmer && !reducedMotion
  const [progress] = useState(() => new Animated.Value(0))

  useEffect(() => {
    if (!animated) {
      progress.setValue(0)

      return
    }

    const animation = Animated.loop(
      Animated.timing(progress, {
        duration: lumenAiMetrics.reasoningShimmerDuration,
        easing: value => Easing.linear(value),
        isInteraction: false,
        toValue: 1,
        useNativeDriver: Platform.OS !== 'web'
      })
    )

    animation.start()

    return () => {
      animation.stop()

      progress.setValue(0)
    }
  }, [animated, progress])

  const textColor = animated
    ? progress.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: [theme.colors.inkMuted, theme.colors.ink, theme.colors.inkMuted]
      })
    : color

  return (
    <Animated.Text
      style={[
        {
          color: textColor,
          flexShrink: 1,
          fontSize: theme.fontSizes.sm,
          fontWeight: resolveLumenAiFontWeight(theme.fontWeights.medium),
          lineHeight: theme.fontSizes.sm * lumenAiMetrics.reasoningLineHeightRatio
        },
        resolveLumenFontFamilyStyle(theme, Platform.OS)
      ]}
    >
      {label}
    </Animated.Text>
  )
}

export interface LumenReasoningProps extends Omit<ViewProps, 'children'> {
  children?: ReactNode
  /** Closes once when streaming ends, unless the person already opened or closed it. */
  collapseOnComplete?: boolean
  /** Initial open state when `open` is not controlled. Omit it to start open only while streaming. */
  defaultOpen?: boolean
  /** Summary text, such as "Thinking…" or "Thought for 12 seconds". Localize it in the application. */
  label: string
  /** Receives every open change, from the person or from a status change. */
  onOpenChange?: (open: boolean) => void
  /** Controlled open state. Status changes request a new state through `onOpenChange`. */
  open?: boolean
  ref?: LumenViewRef
  status?: LumenStreamStatus
}

/**
 * A quiet disclosure for model reasoning: a sparkle, the label and a chevron, then the reasoning on a
 * leading rule. The content is never a live region and reports busy while it streams.
 */
export const LumenReasoning = ({
  children,
  collapseOnComplete = true,
  defaultOpen,
  label,
  onOpenChange,
  open: openProp,
  ref,
  status: statusProp = 'complete',
  style,
  ...props
}: LumenReasoningProps): ReactElement => {
  const theme = useLumenTheme()
  const status = normalizeLumenStreamStatus(statusProp, 'complete')
  const streaming = status === 'streaming'
  const press = useLumenAiPressed()
  const headerColor = press.pressed ? theme.colors.ink : theme.colors.inkSoft

  const { open, toggle } = useLumenReasoningOpen({
    collapseOnComplete,
    defaultOpen,
    onOpenChange,
    open: openProp,
    status
  })

  return (
    <View ref={ref} {...props} style={[{ maxWidth: '100%', minWidth: 0 }, style]}>
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        hitSlop={resolveLumenAiHitSlop(lumenAiMetrics.reasoningHeaderMinHeight)}
        onPress={toggle}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={{
          alignItems: 'center',
          alignSelf: 'flex-start',
          borderRadius: theme.radii.sm,
          flexDirection: 'row',
          gap: lumenAiMetrics.statusGap,
          marginHorizontal: -theme.spacing.xs,
          maxWidth: '100%',
          minHeight: lumenAiMetrics.reasoningHeaderMinHeight,
          paddingHorizontal: theme.spacing.xs
        }}
      >
        <LumenGlyphIcon color={headerColor} icon={LumenSparkleIconGraphic} size={lumenAiMetrics.reasoningIconSize} />
        <LumenReasoningLabel color={headerColor} label={label} shimmer={streaming} />
        <LumenRotatingGlyph
          color={headerColor}
          degrees={resolveLumenDisclosureIndicatorRotation(open)}
          icon={LumenChevronDownIconGraphic}
          size={lumenAiMetrics.reasoningChevronSize}
        />
      </Pressable>
      <LumenExpandableContent expanded={open}>
        {() => (
          <View
            accessibilityLiveRegion="none"
            accessibilityState={{ busy: streaming }}
            aria-busy={streaming}
            style={{
              borderColor: resolveLumenCardBorderColor(theme),
              borderStartWidth: resolveLumenBorderWidth(theme),
              gap: theme.spacing.sm,
              marginTop: theme.spacing.sm,
              paddingStart: theme.spacing.md
            }}
          >
            <LumenAiContent
              color={theme.colors.inkMuted}
              textStyle={[
                {
                  color: theme.colors.inkMuted,
                  fontSize: theme.fontSizes.sm,
                  lineHeight: theme.fontSizes.sm * lumenAiMetrics.reasoningLineHeightRatio
                },
                resolveLumenFontFamilyStyle(theme, Platform.OS)
              ]}
            >
              {children}
            </LumenAiContent>
          </View>
        )}
      </LumenExpandableContent>
    </View>
  )
}

export interface LumenToolActivityProps extends Omit<ViewProps, 'children'> {
  children?: ReactNode
  /** Initial open state when `open` is not controlled. */
  defaultOpen?: boolean
  label: string
  onOpenChange?: (open: boolean) => void
  /** Controlled open state. */
  open?: boolean
  ref?: LumenViewRef
  /** The content reports busy while the tool runs; the summary has no per-status color, as on the web. */
  status?: LumenToolStatus
  /** Status text, shown in the details and announced politely when it changes, even while collapsed. */
  statusLabel: string
}

/**
 * One tool call as a collapsible card: the label and a round chevron indicator, then the status and the
 * host's details. It starts collapsed.
 */
export const LumenToolActivity = ({
  children,
  defaultOpen = false,
  label,
  onOpenChange,
  open: openProp,
  ref,
  status = 'queued',
  statusLabel,
  style,
  ...props
}: LumenToolActivityProps): ReactElement => {
  const theme = useLumenTheme()
  const [draft, setDraft] = useState(defaultOpen)
  const open = openProp ?? draft
  const running = status === 'running'
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)
  const inset = lumenDisclosureMetrics.inset

  const announced = useLumenAiChangeAnnouncement(statusLabel)

  return (
    <View
      ref={ref}
      {...props}
      style={[
        {
          backgroundColor: theme.colors.surface,
          borderColor: resolveLumenCardBorderColor(theme),
          borderRadius: theme.radii.lg,
          borderWidth: resolveLumenBorderWidth(theme),
          overflow: 'hidden'
        },
        style
      ]}
    >
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={() => {
          const next = !open

          if (openProp === undefined) setDraft(next)

          onOpenChange?.(next)
        }}
        style={({ pressed }) => ({
          alignItems: 'center',
          backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent',
          flexDirection: 'row',
          gap: theme.spacing.md,
          minHeight: lumenDisclosureMetrics.headerMinHeight,
          padding: inset
        })}
      >
        <Text
          style={[
            {
              color: theme.colors.ink,
              flex: 1,
              fontSize: theme.fontSizes.md,
              fontWeight: resolveLumenAiFontWeight(theme.fontWeights.semibold),
              lineHeight: theme.fontSizes.md * lumenAiMetrics.messageLineHeightRatio
            },
            fontFamily
          ]}
        >
          {label}
        </Text>
        <View
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            alignItems: 'center',
            backgroundColor: open ? theme.colors.surfaceStrong : theme.colors.surfaceMuted,
            borderRadius: theme.radii.full,
            height: lumenDisclosureMetrics.indicatorSize,
            justifyContent: 'center',
            width: lumenDisclosureMetrics.indicatorSize
          }}
        >
          <LumenRotatingGlyph
            color={open ? theme.colors.ink : theme.colors.inkMuted}
            degrees={resolveLumenDisclosureIndicatorRotation(open)}
            icon={LumenChevronDownIconGraphic}
            size={lumenDisclosureMetrics.indicatorIconSize}
          />
        </View>
      </Pressable>
      <LumenExpandableContent expanded={open}>
        {() => (
          // Web `.ui-collapsible[open] > summary` keeps one large step between the summary and the details.
          <View
            accessibilityState={{ busy: running }}
            aria-busy={running}
            style={{ gap: theme.spacing.sm, paddingBottom: inset, paddingHorizontal: inset, paddingTop: inset }}
          >
            <Text
              style={[
                {
                  color: theme.colors.inkSoft,
                  fontSize: theme.fontSizes.sm,
                  lineHeight: theme.fontSizes.sm * lumenAiMetrics.messageLineHeightRatio
                },
                fontFamily
              ]}
            >
              {statusLabel}
            </Text>
            <LumenAiContent
              color={theme.colors.inkSoft}
              textStyle={[
                {
                  color: theme.colors.inkSoft,
                  fontSize: theme.fontSizes.sm,
                  lineHeight: theme.fontSizes.sm * lumenAiMetrics.messageLineHeightRatio
                },
                fontFamily
              ]}
            >
              {children}
            </LumenAiContent>
          </View>
        )}
      </LumenExpandableContent>
      {/* The status is announced even while the details are collapsed. */}
      <LumenAiLiveRegion message={announced} />
    </View>
  )
}

export interface LumenApprovalCardProps extends Omit<ViewProps, 'children'> {
  approveLabel?: string
  children?: ReactNode
  disabled?: boolean
  /** Title and accessible name of the card. */
  label: string
  /** Requests a decision. The application must still authorize the operation and update `status`. */
  onResponse: (requestId: string, response: LumenApprovalResponse) => void
  ref?: LumenViewRef
  rejectLabel?: string
  requestId: string
  status?: LumenApprovalStatus
  /** Visible status text, announced politely when it changes. Localize it in the application. */
  statusLabel: string
}

/**
 * A card that asks the person to approve or reject an agent action. Both buttons turn off once the request
 * is decided, while disabled, or without a request ID; the host owns `status` and `statusLabel`.
 */
export const LumenApprovalCard = ({
  approveLabel = 'Approve',
  children,
  disabled = false,
  label,
  onResponse,
  ref,
  rejectLabel = 'Reject',
  requestId,
  status = 'pending',
  statusLabel,
  style,
  ...props
}: LumenApprovalCardProps): ReactElement => {
  const theme = useLumenTheme()
  const decisionDisabled = isLumenApprovalDecisionDisabled({ disabled, requestId, status })
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)
  const lineHeight = theme.fontSizes.sm * lumenAiMetrics.messageLineHeightRatio

  const announced = useLumenAiChangeAnnouncement(statusLabel)

  const respond = (response: LumenApprovalResponse): void => {
    if (!decisionDisabled) onResponse(requestId, response)
  }

  return (
    // The named group wraps the card, so host view props never reach the card's pressable contract.
    <View ref={ref} {...props} accessibilityLabel={label} aria-label={label} role="group" style={style}>
      <LumenCard>
        <Text
          style={[
            {
              color: theme.colors.ink,
              fontSize: theme.fontSizes.sm,
              fontWeight: resolveLumenAiFontWeight(theme.fontWeights.semibold),
              lineHeight
            },
            fontFamily
          ]}
        >
          {label}
        </Text>
        <LumenAiContent
          color={theme.colors.ink}
          textStyle={[{ color: theme.colors.ink, fontSize: theme.fontSizes.sm, lineHeight }, fontFamily]}
        >
          {children}
        </LumenAiContent>
        <Text style={[{ color: theme.colors.inkSoft, fontSize: theme.fontSizes.sm, lineHeight }, fontFamily]}>
          {statusLabel}
        </Text>
        <View style={{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
          <LumenButton
            disabled={decisionDisabled}
            onPress={() => {
              respond('approve')
            }}
          >
            {approveLabel}
          </LumenButton>
          <LumenButton
            disabled={decisionDisabled}
            intent="secondary"
            onPress={() => {
              respond('reject')
            }}
          >
            {rejectLabel}
          </LumenButton>
        </View>
      </LumenCard>
      <LumenAiLiveRegion message={announced} />
    </View>
  )
}
