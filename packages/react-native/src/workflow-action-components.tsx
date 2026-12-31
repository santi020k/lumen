import {
  formatLumenSelectionCount,
  type LumenSelectionCountLabel,
  lumenSelectionBarAnnounceDelay,
  lumenSelectionBarDefaults,
  normalizeLumenSelectionCount
} from '@santi020k/lumen-core/selection-bar'
import { type ReactElement, type ReactNode, useEffect, useRef, useState } from 'react'
import {
  AccessibilityInfo,
  Animated,
  Easing,
  type HostInstance,
  I18nManager,
  Platform,
  Pressable,
  View,
  type ViewProps
} from 'react-native'

import { LumenAiLiveRegion } from './ai-shared.js'
import { LumenButton, LumenText } from './foundation-primitives.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import type { LumenIconGraphic } from './icon-primitives.js'
import type { LumenViewRef } from './native-ref-types.js'
import { LumenOverlayModal } from './overlay-modal.js'
import { resolveLumenKeyName } from './radio-keyboard.js'
import {
  resolveLumenBorderWidth,
  resolveLumenCardBorderColor,
  resolveLumenShadowStyle,
  withLumenAlpha
} from './recipes.js'
import { useLumenReducedMotion } from './reduced-motion.js'
import { useLumenTheme } from './theme-context.js'
import { lumenControlHeights, lumenEasings } from './tokens.generated.js'
import { useLumenControllableOpen, useLumenSelectionAnnouncement } from './workflow-hooks.js'
import {
  type LumenSpeedDialDirection,
  type LumenSpeedDialRect,
  lumenSpeedDialGap,
  resolveLumenSpeedDialActions,
  resolveLumenSpeedDialMenuPosition,
  resolveLumenSpeedDialNavigationIndex,
  resolveLumenTouchSlop
} from './workflow-recipes.js'

export interface LumenSelectionBarProps extends Omit<ViewProps, 'children'> {
  /** Selected item count, normalized to a whole number. The bar is hidden, and silent, at 0. */
  count: number
  /** Count text with `{count}`, or one template per plural category such as `{ one, other }`. */
  label?: LumenSelectionCountLabel
  locale?: string
  /** Clears the selection. Renders the clear action when set. */
  onClear?: () => void
  clearLabel?: string
  /** Announced when the count returns to 0. */
  clearedLabel?: string
  /** Accessible name of the action group. */
  regionLabel?: string
  /** Bulk actions for the selection, such as archive or delete buttons. */
  actions?: ReactNode
  /** Milliseconds between count announcements; the latest count is announced last. */
  announceDelay?: number
  ref?: LumenViewRef
}

/**
 * Bulk actions for a multiple selection. The host places it, usually pinned above the bottom safe area of the
 * screen, and owns the selection. Count changes are announced politely at most once per `announceDelay`, never
 * on the first render; clearing announces `clearedLabel`.
 */
export const LumenSelectionBar = ({
  actions,
  announceDelay = lumenSelectionBarAnnounceDelay,
  clearLabel = lumenSelectionBarDefaults.clearLabel,
  clearedLabel = lumenSelectionBarDefaults.clearedLabel,
  count,
  label = lumenSelectionBarDefaults.countLabel,
  locale,
  onClear,
  regionLabel = lumenSelectionBarDefaults.regionLabel,
  style,
  ...props
}: LumenSelectionBarProps): ReactElement => {
  const theme = useLumenTheme()
  const value = normalizeLumenSelectionCount(count)
  const text = formatLumenSelectionCount(value, label, locale)
  const announcement = useLumenSelectionAnnouncement(value, text, clearedLabel, announceDelay)

  return (
    <>
      {value > 0 ? (
        <View
          {...props}
          accessibilityLabel={regionLabel}
          role="group"
          style={[
            {
              alignItems: 'center',
              alignSelf: 'center',
              backgroundColor: theme.colors.surface,
              borderColor: resolveLumenCardBorderColor(theme),
              borderRadius: theme.radii.lg,
              borderWidth: resolveLumenBorderWidth(theme),
              columnGap: 12,
              flexDirection: 'row',
              flexWrap: 'wrap',
              maxWidth: 768,
              minHeight: 48,
              paddingEnd: 6,
              paddingStart: theme.spacing.lg,
              paddingVertical: 6,
              rowGap: theme.spacing.sm,
              ...resolveLumenShadowStyle(theme, 'lg')
            },
            style
          ]}
        >
          <LumenText
            numberOfLines={1}
            style={{
              color: theme.colors.ink,
              fontSize: theme.fontSizes.sm,
              fontVariant: ['tabular-nums'],
              fontWeight: '600',
              lineHeight: theme.fontSizes.sm * 1.4
            }}
          >
            {text}
          </LumenText>
          {actions === undefined ? null : (
            <View style={{ alignItems: 'center', flexDirection: 'row', flexShrink: 1, flexWrap: 'wrap', gap: 6 }}>
              {actions}
            </View>
          )}
          {onClear ? (
            <LumenButton
              hitSlop={resolveLumenTouchSlop(Platform.OS, lumenControlHeights.sm)}
              intent="quiet"
              onPress={onClear}
              size="sm"
              style={{ marginStart: 'auto' }}
            >
              {clearLabel}
            </LumenButton>
          ) : null}
        </View>
      ) : null}
      <LumenAiLiveRegion message={announcement} />
    </>
  )
}

export interface LumenSpeedDialAction {
  label: string
  /** Passed to `onAction`. Defaults to the label; an action repeating an earlier value is left out. */
  value?: string
  /** A graphic such as `LumenFileTextIconGraphic` from `@santi020k/lumen-react-native/icons/file-text`. */
  icon?: LumenIconGraphic
}

export interface LumenSpeedDialProps extends Omit<ViewProps, 'children'> {
  /** Accessible name of the trigger and the action menu. */
  label?: string
  actions: readonly LumenSpeedDialAction[]
  /** Called with the chosen action's value; the dial closes first. */
  onAction?: (value: string) => void
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Where the actions stack. Left and right mirror in a right-to-left layout. */
  direction?: LumenSpeedDialDirection
  ref?: LumenViewRef
}

// Web `.ui-speed-dial`: a 56pt trigger with a 20pt plus, and 40pt action pills with a 28pt icon disc.
const speedDialMetrics = { actionHeight: 40, iconDisc: 28, iconGlyph: 16, plus: 20, stagger: 35, trigger: 56 } as const

const focusTarget = (target: HostInstance | null | undefined): void => {
  if (!target) return

  target.focus()

  if (Platform.OS !== 'web') AccessibilityInfo.sendAccessibilityEvent(target, 'focus')
}

const usePlusRotation = (open: boolean, reduced: boolean): Animated.AnimatedInterpolation<string> => {
  const theme = useLumenTheme()
  const applied = useRef(open)

  const [rotation] = useState(() => {
    const progress = new Animated.Value(open ? 1 : 0)

    return { progress, rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] }) }
  })

  useEffect(() => {
    const changed = applied.current !== open

    applied.current = open

    const animation =
      changed && !reduced
        ? Animated.timing(rotation.progress, {
            duration: theme.durations.slow,
            easing: Easing.bezier(...lumenEasings.emphasized),
            toValue: open ? 1 : 0,
            useNativeDriver: Platform.OS !== 'web'
          })
        : undefined

    if (animation) animation.start()
    else rotation.progress.setValue(open ? 1 : 0)

    return () => {
      animation?.stop()
    }
  }, [open, reduced, rotation, theme.durations.slow])

  return rotation.rotate
}

interface SpeedDialActionItemProps {
  action: LumenSpeedDialAction
  index: number
  onKeyDown: (index: number, key: string) => boolean
  onPress: () => void
  /** Resolved by the dial before it opens, so the first entrance already knows the preference. */
  reduced: boolean
  setRef: (index: number, instance: HostInstance | null) => void
  /** The stack is placed; the entrance starts only then, so it isn't spent while the stack is hidden. */
  visible: boolean
}

const SpeedDialActionItem = ({
  action,
  index,
  onKeyDown,
  onPress,
  reduced,
  setRef,
  visible
}: SpeedDialActionItemProps): ReactElement => {
  const theme = useLumenTheme()
  const [motion] = useState(() => ({
    fade: new Animated.Value(reduced ? 1 : 0),
    move: new Animated.Value(reduced ? 1 : 0)
  }))

  useEffect(() => {
    if (reduced) {
      motion.fade.setValue(1)

      motion.move.setValue(1)

      return
    }

    if (!visible) return

    const delay = index * speedDialMetrics.stagger
    const useNativeDriver = Platform.OS !== 'web'

    const entrance = Animated.parallel([
      Animated.timing(motion.fade, {
        delay,
        duration: theme.durations.standard,
        easing: Easing.bezier(...lumenEasings.standard),
        toValue: 1,
        useNativeDriver
      }),
      Animated.timing(motion.move, {
        delay,
        duration: theme.durations.slow,
        easing: Easing.bezier(...lumenEasings.emphasized),
        toValue: 1,
        useNativeDriver
      })
    ])

    entrance.start()

    return () => {
      entrance.stop()
    }
  }, [index, motion, reduced, theme.durations.slow, theme.durations.standard, visible])

  return (
    <Animated.View
      style={{
        opacity: motion.fade,
        transform: [
          { translateY: motion.move.interpolate({ inputRange: [0, 1], outputRange: [4, 0] }) },
          { scale: motion.move.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }) }
        ]
      }}
    >
      <Pressable
        ref={instance => {
          setRef(index, instance)
        }}
        accessibilityLabel={action.label}
        accessibilityRole="menuitem"
        // The 40pt pill reaches the platform touch target through its slop.
        hitSlop={resolveLumenTouchSlop(Platform.OS, speedDialMetrics.actionHeight)}
        onKeyDown={event => {
          if (onKeyDown(index, resolveLumenKeyName(event))) event.preventDefault()
        }}
        onPress={onPress}
        style={({ pressed }) => ({
          alignItems: 'center',
          backgroundColor: pressed ? theme.colors.brandSoft : withLumenAlpha(theme.colors.surface, 0.96),
          borderColor: pressed ? withLumenAlpha(theme.colors.brand, 0.38) : theme.colors.line,
          borderRadius: theme.radii.full,
          borderWidth: resolveLumenBorderWidth(theme),
          boxShadow: [
            { blurRadius: 2, color: withLumenAlpha(theme.colors.ink, 0.08), offsetX: 0, offsetY: 1 },
            { blurRadius: 20, color: withLumenAlpha(theme.colors.ink, 0.12), offsetX: 0, offsetY: 8 }
          ],
          // The stack is laid out left to right; each pill keeps the app's own writing direction.
          direction: I18nManager.isRTL ? 'rtl' : 'ltr',
          flexDirection: 'row',
          gap: theme.spacing.sm,
          minHeight: speedDialMetrics.actionHeight,
          paddingBottom: theme.spacing.sm,
          paddingEnd: 14,
          paddingStart: 10,
          paddingTop: theme.spacing.sm
        })}
      >
        {({ pressed }) => (
          <>
            {action.icon ? (
              <View
                style={{
                  alignItems: 'center',
                  backgroundColor: theme.colors.brandSoft,
                  borderRadius: theme.radii.full,
                  height: speedDialMetrics.iconDisc,
                  justifyContent: 'center',
                  width: speedDialMetrics.iconDisc
                }}
              >
                <LumenGlyphIcon color={theme.colors.brand} icon={action.icon} size={speedDialMetrics.iconGlyph} />
              </View>
            ) : null}
            <LumenText
              numberOfLines={1}
              style={{
                color: pressed ? theme.colors.brand : theme.colors.ink,
                fontSize: 13,
                // Web actions use weight 650; native weights step by 100, so actions use semibold.
                fontWeight: '600',
                lineHeight: 13 * 1.2
              }}
            >
              {action.label}
            </LumenText>
          </>
        )}
      </Pressable>
    </Animated.View>
  )
}

interface SpeedDialMenuProps {
  direction: LumenSpeedDialDirection
  dismiss: () => void
  entries: readonly { action: LumenSpeedDialAction; value: string }[]
  label: string
  reduced: boolean
  select: (value: string) => void
  triggerRef: { readonly current: HostInstance | null }
}

const SpeedDialMenu = ({
  direction,
  dismiss,
  entries,
  label,
  reduced,
  select,
  triggerRef
}: SpeedDialMenuProps): ReactElement => {
  const containerRef = useRef<HostInstance>(null)
  const actionRefs = useRef(new Map<number, HostInstance>())
  const request = useRef(0)
  const [frame, setFrame] = useState<LumenSpeedDialRect | null>(null)
  const [anchor, setAnchor] = useState<LumenSpeedDialRect | null>(null)
  const [content, setContent] = useState<{ height: number; width: number } | null>(null)

  useEffect(
    () => () => {
      request.current += 1
    },
    []
  )

  const measure = (): void => {
    const generation = ++request.current

    containerRef.current?.measureInWindow((x, y, width, height) => {
      if (request.current !== generation) return

      setFrame({ height, width, x, y })

      triggerRef.current?.measureInWindow((anchorX, anchorY, anchorWidth, anchorHeight) => {
        if (request.current === generation)
          setAnchor({ height: anchorHeight, width: anchorWidth, x: anchorX, y: anchorY })
      })
    })
  }

  const position =
    frame && anchor && content
      ? resolveLumenSpeedDialMenuPosition({
          anchor: { ...anchor, x: anchor.x - frame.x, y: anchor.y - frame.y },
          content,
          direction,
          frame,
          rtl: I18nManager.isRTL
        })
      : null

  const vertical = direction === 'up' || direction === 'down'

  const moveFocus = (index: number, key: string): boolean => {
    const next = resolveLumenSpeedDialNavigationIndex(key, index, entries.length)

    if (next === undefined) return false

    focusTarget(actionRefs.current.get(next))

    return true
  }

  return (
    <LumenOverlayModal
      accessibilityLabel={label}
      animationType="none"
      onRequestClose={dismiss}
      onShow={() => {
        focusTarget(actionRefs.current.get(0))
      }}
      statusBarTranslucent
      transparent
      visible
    >
      <View
        ref={containerRef}
        accessibilityViewIsModal
        onAccessibilityEscape={dismiss}
        onLayout={measure}
        // Positions come from measured window coordinates, so the overlay lays out left to right even in a
        // right-to-left app, where React Native would otherwise read `left` as the start edge.
        style={{ direction: 'ltr', flex: 1 }}
      >
        <Pressable
          accessibilityElementsHidden
          accessible={false}
          aria-hidden
          focusable={false}
          importantForAccessibility="no-hide-descendants"
          onPress={dismiss}
          style={{ bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 }}
          tabIndex={-1}
        />
        <View
          accessibilityLabel={label}
          accessibilityRole="menu"
          onLayout={event => {
            const { height, width } = event.nativeEvent.layout

            setContent(current => (current?.height === height && current.width === width ? current : { height, width }))
          }}
          style={{
            alignItems: position?.alignItems ?? (vertical ? 'flex-end' : 'center'),
            direction: 'ltr',
            flexDirection: position?.flexDirection ?? (vertical ? 'column' : 'row'),
            gap: lumenSpeedDialGap,
            left: position?.left ?? 0,
            // Hidden until measured, so the stack never flashes at the wrong place.
            opacity: position ? 1 : 0,
            position: 'absolute',
            top: position?.top ?? 0
          }}
        >
          {entries.map(({ action, value }, index) => (
            <SpeedDialActionItem
              key={value}
              action={action}
              index={index}
              onKeyDown={moveFocus}
              reduced={reduced}
              visible={position !== null}
              onPress={() => {
                select(value)
              }}
              setRef={(slot, instance) => {
                if (instance) actionRefs.current.set(slot, instance)
                else actionRefs.current.delete(slot)
              }}
            />
          ))}
        </View>
      </View>
    </LumenOverlayModal>
  )
}

/**
 * A floating action button that expands labeled actions. Choosing an action calls `onAction` and closes the
 * dial; an outside press, Back, Escape or the accessibility escape gesture also close it. Focus moves to the
 * first action on open and back to the trigger on close. Reduced motion turns the transitions off.
 */
export const LumenSpeedDial = ({
  actions,
  defaultOpen = false,
  direction = 'up',
  label = 'Actions',
  onAction,
  onOpenChange,
  open: openProp,
  style,
  ...props
}: LumenSpeedDialProps): ReactElement => {
  const theme = useLumenTheme()
  const entries = resolveLumenSpeedDialActions(actions)
  const { open, setOpen } = useLumenControllableOpen(openProp, defaultOpen, onOpenChange)
  const reduced = useLumenReducedMotion()
  const rotate = usePlusRotation(open, reduced)
  const triggerRef = useRef<HostInstance>(null)
  const wasOpen = useRef(open)

  useEffect(() => {
    const closed = wasOpen.current && !open

    wasOpen.current = open

    if (!closed) return

    const frame = requestAnimationFrame(() => {
      if (!wasOpen.current) focusTarget(triggerRef.current)
    })

    return () => {
      cancelAnimationFrame(frame)
    }
  }, [open])

  const plusBar = { backgroundColor: theme.colors.onBrand, borderRadius: 2, position: 'absolute' } as const

  return (
    <View {...props} style={[{ alignItems: 'flex-start' }, style]}>
      <Pressable
        ref={triggerRef}
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        aria-haspopup="menu"
        onPress={() => {
          setOpen(!open)
        }}
        style={({ pressed }) => ({
          alignItems: 'center',
          backgroundColor: pressed ? theme.colors.brand : theme.colors.brandSolid,
          borderColor: withLumenAlpha(theme.colors.brand, 0.62),
          borderRadius: theme.radii.full,
          borderWidth: 1,
          boxShadow: [
            { blurRadius: 2, color: withLumenAlpha(theme.colors.ink, 0.14), offsetX: 0, offsetY: 1 },
            { blurRadius: 24, color: withLumenAlpha(theme.colors.brand, 0.28), offsetX: 0, offsetY: 10 }
          ],
          height: speedDialMetrics.trigger,
          justifyContent: 'center',
          transform: [{ scale: pressed && !reduced ? 0.97 : 1 }],
          width: speedDialMetrics.trigger
        })}
      >
        <Animated.View
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ height: speedDialMetrics.plus, transform: [{ rotate }], width: speedDialMetrics.plus }}
        >
          <View
            style={[
              plusBar,
              { height: speedDialMetrics.plus, left: (speedDialMetrics.plus - 2) / 2, top: 0, width: 2 }
            ]}
          />
          <View
            style={[
              plusBar,
              { height: 2, left: 0, top: (speedDialMetrics.plus - 2) / 2, width: speedDialMetrics.plus }
            ]}
          />
        </Animated.View>
      </Pressable>
      {open ? (
        <SpeedDialMenu
          direction={direction}
          dismiss={() => {
            setOpen(false)
          }}
          entries={entries}
          label={label}
          reduced={reduced}
          select={value => {
            setOpen(false)

            onAction?.(value)
          }}
          triggerRef={triggerRef}
        />
      ) : null}
    </View>
  )
}
