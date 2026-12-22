import { type ReactElement, useCallback, useEffect, useRef, useState } from 'react'
import {
  AccessibilityInfo,
  Animated,
  Easing,
  I18nManager,
  Platform,
  useWindowDimensions,
  View,
  type ViewProps
} from 'react-native'

import { LumenToast } from './additional-components.js'
import { LumenButton } from './foundation-primitives.js'
import type { LumenToastHookController, LumenToastRecord } from './hooks.js'
import { useLumenReducedMotion } from './reduced-motion.js'
import { resolveLumenThemeMotion } from './theme.js'
import { useLumenTheme } from './theme-context.js'
import { lumenEasings, lumenSprings } from './tokens.generated.js'
import { LumenAnnouncerRegion } from './utility-announcer.js'
import { useLumenAnnouncer } from './utility-announcer-hook.js'
import {
  isLumenToastRepeat,
  type LumenToastPlacement,
  type LumenToastViewportEntry,
  type LumenToastViewportInsets,
  lumenToastViewportDefaults,
  lumenToastViewportMetrics,
  mergeLumenToastViewportEntries,
  removeLumenToastViewportEntry,
  resolveLumenToastAnnounce,
  resolveLumenToastOverflow,
  resolveLumenToastTitle,
  resolveLumenToastViewportFrame,
  resolveLumenToastViewportInsets,
  resolveLumenToastViewportMaxCount
} from './utility-recipes.js'

type LumenToastHoldReason = 'focus' | 'hover' | 'reader' | 'touch'

interface ToastViewportItemProps {
  closing: boolean
  controller: Pick<LumenToastHookController, 'dismiss' | 'pause' | 'resume'>
  dismissLabel: string
  /** Toasts with an action stay while a native screen reader runs, so the action can be reached. */
  holdForScreenReader: boolean
  onClosed: (id: string) => void
  reduced: boolean
  record: LumenToastRecord
  top: boolean
}

const ToastViewportItem = ({
  closing,
  controller,
  dismissLabel,
  holdForScreenReader,
  onClosed,
  reduced,
  record,
  top
}: ToastViewportItemProps): ReactElement => {
  const theme = useLumenTheme()
  const moveSpring = resolveLumenThemeMotion(theme).moveSpring
  const { dismiss, pause, resume } = controller
  const { enterDistance, exitDistance, exitDuration, exitScale } = lumenToastViewportMetrics
  const holds = useRef(new Set<LumenToastHoldReason>())
  const id = record.id
  const enterOffset = top ? -enterDistance : enterDistance
  const title = resolveLumenToastTitle(record.title)
  const politeness = resolveLumenToastAnnounce(record.variant, record.announce)
  const { announce, announcement } = useLumenAnnouncer()
  const showing = {
    closing,
    message: [title, record.description].filter(Boolean).join('. '),
    shown: record.shown ?? 1
  }
  const [seen, setSeen] = useState(showing)
  const [repeat, setRepeat] = useState<{ message: string; politeness: 'assertive' | 'polite' } | null>(null)

  // A toast shown again with the same text leaves its live region unchanged, so announce the repeat directly.
  if (seen.closing !== showing.closing || seen.message !== showing.message || seen.shown !== showing.shown) {
    setSeen(showing)

    if (politeness !== 'off' && isLumenToastRepeat(seen, showing)) setRepeat({ message: showing.message, politeness })
  }

  useEffect(() => {
    if (repeat) announce(repeat.message, repeat.politeness)
  }, [announce, repeat])

  const [motion] = useState(() => ({
    offset: new Animated.Value(reduced ? 0 : enterOffset),
    opacity: new Animated.Value(reduced ? 1 : 0),
    scale: new Animated.Value(1)
  }))

  // The timer pauses while anything holds the toast and resumes with the time left once nothing does.
  const hold = useCallback(
    (reason: LumenToastHoldReason, held: boolean) => {
      const reasons = holds.current
      const before = reasons.size

      if (held) reasons.add(reason)
      else reasons.delete(reason)

      if (before === 0 && reasons.size > 0) pause(id)
      else if (before > 0 && reasons.size === 0) resume(id)
    },
    [id, pause, resume]
  )

  // Holds outlive the closing phase, because the pointer or focus can stay on a closing toast. When it's shown
  // again under them, its new timer waits for them too.
  useEffect(() => {
    if (!closing && holds.current.size > 0) pause(id)
  }, [closing, id, pause])

  useEffect(() => {
    if (!holdForScreenReader) return

    hold('reader', true)

    return () => {
      hold('reader', false)
    }
  }, [hold, holdForScreenReader])

  useEffect(() => {
    const useNativeDriver = Platform.OS !== 'web'

    if (reduced) {
      motion.offset.setValue(0)
      motion.scale.setValue(1)
      motion.opacity.setValue(closing ? 0 : 1)

      if (closing) onClosed(id)

      return
    }

    const timing = (value: Animated.Value, toValue: number, duration: number): Animated.CompositeAnimation =>
      Animated.timing(value, {
        duration,
        easing: Easing.bezier(...lumenEasings.standard),
        toValue,
        useNativeDriver
      })

    const animation = closing
      ? Animated.parallel([
          timing(motion.opacity, 0, exitDuration),
          timing(motion.offset, top ? -exitDistance : exitDistance, exitDuration),
          timing(motion.scale, exitScale, exitDuration)
        ])
      : Animated.parallel([
          timing(motion.opacity, 1, theme.durations.standard),
          Animated.spring(motion.offset, {
            damping: lumenSprings[moveSpring].damping,
            mass: lumenSprings[moveSpring].mass,
            stiffness: lumenSprings[moveSpring].stiffness,
            toValue: 0,
            useNativeDriver
          }),
          timing(motion.scale, 1, theme.durations.standard)
        ])

    animation.start(({ finished }) => {
      if (finished && closing) onClosed(id)
    })

    return () => {
      animation.stop()
    }
  }, [closing, id, motion, moveSpring, onClosed, reduced, theme.durations.standard, top])

  const close = (): void => {
    dismiss(id)
  }

  const action = record.action

  return (
    <Animated.View
      onAccessibilityEscape={close}
      onBlur={() => {
        hold('focus', false)
      }}
      onFocus={() => {
        hold('focus', true)
      }}
      onKeyDown={event => {
        if (event.defaultPrevented || event.nativeEvent.key !== 'Escape') return

        event.preventDefault()

        close()
      }}
      onMouseEnter={() => {
        hold('hover', true)
      }}
      onMouseLeave={() => {
        hold('hover', false)
      }}
      onTouchCancel={() => {
        hold('touch', false)
      }}
      onTouchEnd={() => {
        hold('touch', false)
      }}
      onTouchStart={() => {
        hold('touch', true)
      }}
      pointerEvents={closing ? 'none' : 'auto'}
      style={{
        // The stack is laid out left to right so placements stay physical; each toast keeps the app direction.
        direction: Platform.OS !== 'web' && I18nManager.isRTL ? 'rtl' : undefined,
        opacity: motion.opacity,
        transform: [{ translateY: motion.offset }, { scale: motion.scale }]
      }}
    >
      <LumenToast
        action={
          action ? (
            <LumenButton
              intent="secondary"
              onPress={() => {
                action.onPress()

                close()
              }}
              size="sm"
            >
              {action.label}
            </LumenButton>
          ) : undefined
        }
        announce={politeness}
        dismissLabel={dismissLabel}
        onDismiss={close}
        title={title}
        variant={record.variant ?? 'default'}
        {...(record.description === undefined ? {} : { description: record.description })}
      />
      <LumenAnnouncerRegion announcement={announcement} />
    </Animated.View>
  )
}

/** Whether a native screen reader is running; always false on the web. */
const useLumenScreenReader = (): boolean => {
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    if (Platform.OS === 'web') return

    let active = true

    const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', value => {
      if (active) setEnabled(value)
    })

    AccessibilityInfo.isScreenReaderEnabled()
      .then(value => {
        if (active) setEnabled(value)

        return value
      })
      .catch(() => undefined)

    return () => {
      active = false

      subscription.remove()
    }
  }, [])

  return enabled
}

export interface LumenToastViewportProps extends Omit<ViewProps, 'children'> {
  /** The dismiss button's accessible name on every toast. */
  dismissLabel?: string
  /** Safe-area insets, for example from `react-native-safe-area-context`. Toasts sit 16pt inside them. */
  insets?: Partial<LumenToastViewportInsets>
  /** The accessible name of the notification region. */
  label?: string
  /** Toasts visible at once; when a new one exceeds it, the oldest close first. */
  maxCount?: number
  placement?: LumenToastPlacement
  /** The queue from `useToast`; the viewport reads its toasts and dismisses, pauses and resumes them. */
  toast: Pick<LumenToastHookController, 'dismiss' | 'pause' | 'resume' | 'toasts'>
}

/**
 * Renders a `useToast` queue as a stack of LumenToasts over the app (web `.ui-toast-viewport`). Render it once,
 * last inside the root view, so it covers the screen; it passes touches through outside the toasts. Toasts
 * enter from the placement's edge, pause while touched, hovered or focused, and close with a short exit.
 * Placements are physical, so a right-to-left layout doesn't mirror them.
 */
export const LumenToastViewport = ({
  dismissLabel = lumenToastViewportDefaults.dismissLabel,
  insets,
  label = lumenToastViewportDefaults.label,
  maxCount = lumenToastViewportDefaults.maxCount,
  onLayout,
  placement = lumenToastViewportDefaults.placement,
  style,
  toast,
  ...props
}: LumenToastViewportProps): ReactElement => {
  const window = useWindowDimensions()
  const reduced = useLumenReducedMotion()
  const screenReader = useLumenScreenReader()
  const [width, setWidth] = useState<number | null>(null)
  const { dismiss, pause, resume, toasts } = toast
  const visibleCount = resolveLumenToastViewportMaxCount(maxCount)
  const [entries, setEntries] = useState(() => mergeLumenToastViewportEntries<LumenToastRecord>([], toasts))
  const [merged, setMerged] = useState(toasts)

  // Follow the queue during render, so a new toast and a closing one never miss a frame.
  if (merged !== toasts) {
    setMerged(toasts)

    setEntries(current => mergeLumenToastViewportEntries(current, toasts))
  }

  useEffect(() => {
    for (const id of resolveLumenToastOverflow(
      toasts.map(entry => entry.id),
      visibleCount
    ))
      dismiss(id)
  }, [dismiss, toasts, visibleCount])

  const onClosed = useCallback((id: string) => {
    setEntries(current => removeLumenToastViewportEntry(current, id))
  }, [])

  const frame = resolveLumenToastViewportFrame(
    placement,
    width ?? window.width,
    resolveLumenToastViewportInsets(insets)
  )
  const ordered: LumenToastViewportEntry<LumenToastRecord>[] = frame.newestFirst ? [...entries].reverse() : entries
  const controller = { dismiss, pause, resume }

  return (
    <View
      {...props}
      onLayout={event => {
        setWidth(event.nativeEvent.layout.width)

        onLayout?.(event)
      }}
      pointerEvents="box-none"
      style={[
        {
          bottom: 0,
          direction: Platform.OS === 'web' ? undefined : 'ltr',
          left: 0,
          position: 'absolute',
          right: 0,
          top: 0
        },
        style
      ]}
    >
      <View
        aria-label={label}
        pointerEvents="box-none"
        role="region"
        style={{
          gap: lumenToastViewportMetrics.gap,
          left: frame.left,
          position: 'absolute',
          width: frame.width,
          ...(frame.top === undefined ? {} : { top: frame.top }),
          ...(frame.bottom === undefined ? {} : { bottom: frame.bottom })
        }}
      >
        {ordered.map(entry => (
          <ToastViewportItem
            key={entry.id}
            closing={entry.closing}
            controller={controller}
            dismissLabel={dismissLabel}
            holdForScreenReader={screenReader && entry.toast.action !== undefined}
            onClosed={onClosed}
            reduced={reduced}
            record={entry.toast}
            top={frame.top !== undefined}
          />
        ))}
      </View>
    </View>
  )
}
