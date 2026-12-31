import {
  getLumenSwipeCardCommitDistance,
  getLumenSwipeCardPhysicalSign,
  type LumenSwipeCardAction,
  type LumenSwipeCardDirection,
  type LumenSwipeCardTone,
  lumenSwipeCardDirections,
  lumenSwipeCardMinDistance,
  resolveLumenSwipeCardAxis,
  resolveLumenSwipeCardRelease,
  resolveLumenSwipeCardTone
} from '@santi020k/lumen-core/swipe-card'
import { type ReactElement, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  type AccessibilityActionEvent,
  AccessibilityInfo,
  Animated,
  I18nManager,
  type LayoutChangeEvent,
  PanResponder,
  type PanResponderGestureState,
  Platform,
  Text,
  View,
  type ViewProps,
  type ViewStyle
} from 'react-native'

import type { LumenButtonIntent } from './foundation-primitives.js'
import { LumenButton, LumenText } from './primitives.js'
import type { LumenColorPalette, LumenTheme } from './theme.js'
import { useLumenTheme } from './theme-context.js'

export type {
  LumenSwipeCardAction,
  LumenSwipeCardDirection,
  LumenSwipeCardTone
} from '@santi020k/lumen-core/swipe-card'

export interface LumenSwipeCardProps extends Pick<ViewProps, 'nativeID' | 'style' | 'testID'> {
  /** Accessible name of the card. Defaults to the content the platform reads from its children. */
  accessibilityLabel?: string | undefined
  /** Card content. */
  children: ReactNode
  /** Blocks gestures, accessibility actions, and buttons. */
  disabled?: boolean | undefined
  /** Action chosen by swiping toward the end edge (right in LTR, left in RTL), for example `Save`. */
  endAction: LumenSwipeCardAction
  /** Called exactly once when an action commits. Remount the card (for example with `key`) for the next item. */
  onSwipe?: ((direction: LumenSwipeCardDirection) => void) | undefined
  /** Action chosen by swiping toward the start edge (left in LTR, right in RTL), for example `Skip`. */
  startAction: LumenSwipeCardAction
}

export interface LumenSwipeCardStackItem {
  /** Accessible name of the card. Defaults to the content the platform reads from it. */
  accessibilityLabel?: string | undefined
  /** Card content. */
  content: ReactNode
  /** Stable identity passed back to `onSwipe`. */
  id: string
}

export interface LumenSwipeCardStackProps extends Pick<ViewProps, 'nativeID' | 'style' | 'testID'> {
  /** Blocks gestures, accessibility actions, and buttons on the top card. */
  disabled?: boolean | undefined
  /** Shown in place of the deck and buttons when `items` is empty. */
  empty?: ReactNode
  /** Action chosen by swiping toward the end edge (right in LTR, left in RTL), for example `Save`. */
  endAction: LumenSwipeCardAction
  /** Cards from top to bottom. Only the first is interactive; the next two show as layers behind it. */
  items: readonly LumenSwipeCardStackItem[]
  /**
   * Called once after the fly-out finishes, immediately with Reduce Motion, or when another card
   * replaces the top during the exit. Clearing the deck cancels a pending choice. Remove the
   * chosen item by ID to deal the next card.
   */
  onSwipe: (id: string, direction: LumenSwipeCardDirection) => void
  /** Action chosen by swiping toward the start edge (left in LTR, right in RTL), for example `Skip`. */
  startAction: LumenSwipeCardAction
}

const accessibilityActionNames = { end: 'swipeEnd', start: 'swipeStart' } as const satisfies Record<
  LumenSwipeCardDirection,
  string
>

const intentByTone = {
  brand: 'primary',
  danger: 'danger',
  neutral: 'secondary',
  success: 'success',
  warning: 'secondary'
} as const satisfies Record<LumenSwipeCardTone, LumenButtonIntent>

const cueColorByTone = {
  brand: 'brand',
  danger: 'danger',
  neutral: 'inkMuted',
  success: 'success',
  warning: 'warning'
} as const satisfies Record<LumenSwipeCardTone, keyof LumenColorPalette>

const maxRotation = 8

/** Tracks the platform reduce-motion preference, defaulting to no animation until it is known. */
const useReducedMotion = (translateX: Animated.Value): boolean => {
  const [reduced, setReduced] = useState(true)

  useEffect(() => {
    let active = true
    let changed = false

    // Once dismissed without motion, the card must stay hidden when motion resumes.
    const update = (value: boolean): void => {
      if (value || !committedCards.has(translateX)) setReduced(value)
    }

    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      changed = true

      update(value)
    })

    AccessibilityInfo.isReduceMotionEnabled()
      .then(value => {
        if (active && !changed) update(value)

        return value
      })
      .catch(() => {
        /* Keep the conservative no-animation fallback. */
      })

    return () => {
      active = false

      subscription.remove()
    }
  }, [translateX])

  return reduced
}

interface SwipeCardGestureOptions {
  actions: Record<LumenSwipeCardDirection, LumenSwipeCardAction>
  /** Delivers `onSwipe` after the fly-out instead of at commit, so a stack deals the next card once this one is gone. */
  deferSwipe: LumenSwipeCardProps['onSwipe']
  disabled: boolean
  duration: number
  onSwipe: ((direction: LumenSwipeCardDirection) => void) | undefined
  rtl: boolean
  width: number
}

/** Cards that already committed, keyed by their drag value, which lives as long as the card. */
const committedCards = new WeakSet<Animated.Value>()

interface SwipeCardGestureLatest {
  commit: (direction: LumenSwipeCardDirection) => void
  disabled: boolean
  rtl: boolean
  springBack: () => void
  swiped: LumenSwipeCardDirection | undefined
  width: number
}

/** The latest render's gesture inputs, keyed by the card's drag value, read by its long-lived responder. */
const latestGestures = new WeakMap<Animated.Value, SwipeCardGestureLatest>()

const createSwipeCardResponder = (translateX: Animated.Value) =>
  PanResponder.create({
    onMoveShouldSetPanResponder: (_event, gesture: PanResponderGestureState) => {
      const latest = latestGestures.get(translateX)

      return (
        latest?.swiped === undefined &&
        latest?.disabled === false &&
        resolveLumenSwipeCardAxis(gesture.dx, gesture.dy) === 'horizontal'
      )
    },
    onPanResponderMove: (_event, gesture: PanResponderGestureState) => {
      translateX.setValue(gesture.dx)
    },
    onPanResponderRelease: (_event, gesture: PanResponderGestureState) => {
      const latest = latestGestures.get(translateX)

      if (!latest) return

      const direction = resolveLumenSwipeCardRelease({
        deltaX: gesture.dx,
        rtl: latest.rtl,
        velocityX: gesture.vx,
        width: latest.width
      })

      if (direction) latest.commit(direction)
      else latest.springBack()
    },
    onPanResponderTerminate: () => {
      latestGestures.get(translateX)?.springBack()
    },
    onPanResponderTerminationRequest: () => false
  })

/** Owns the drag value, the single-commit guard, and the PanResponder for one card. */
const useSwipeCardGesture = (options: SwipeCardGestureOptions) => {
  const { actions, deferSwipe, disabled, duration, onSwipe, rtl, width } = options
  const [translateX] = useState(() => new Animated.Value(0))
  const reducedMotion = useReducedMotion(translateX)
  const [swiped, setSwiped] = useState<LumenSwipeCardDirection | undefined>(undefined)
  const [announcement, setAnnouncement] = useState('')
  // The fly-out or spring-back in flight, so Reduce Motion or an unmount can stop it mid-way.
  const motion = useRef<Animated.CompositeAnimation | undefined>(undefined)
  // A deferred `onSwipe` waiting for the fly-out to finish.
  const pending = useRef<(() => void) | undefined>(undefined)

  const flush = (): void => {
    const deliver = pending.current

    pending.current = undefined

    deliver?.()
  }

  const run = (animation: Animated.CompositeAnimation, done?: () => void): void => {
    const previous = motion.current
    motion.current = animation
    previous?.stop()

    animation.start(() => {
      // A stopped or replaced animation clears `motion` first, so only the current one completes.
      if (motion.current !== animation) return

      motion.current = undefined

      done?.()
    })
  }

  // Turning on Reduce Motion mid-animation settles the card at once instead of letting it travel on.
  useEffect(() => {
    if (!reducedMotion || !motion.current) return

    const running = motion.current

    motion.current = undefined

    running.stop()
    translateX.setValue(0)

    // A stack still deals the next card when its fly-out is cut short.
    const deliver = pending.current

    pending.current = undefined

    deliver?.()
  }, [reducedMotion, translateX])

  useLayoutEffect(
    () => () => {
      // Stop the old surface before the stack handles a replacement.
      pending.current = undefined

      motion.current?.stop()
      motion.current = undefined
    },
    []
  )

  const commit = (direction: LumenSwipeCardDirection): void => {
    // Two activations in one frame must still commit once, before React re-renders.
    if (committedCards.has(translateX) || disabled) return

    committedCards.add(translateX)

    setSwiped(direction)

    const deferred = reducedMotion ? undefined : deferSwipe

    if (reducedMotion) {
      translateX.setValue(0)
    } else {
      const exit = getLumenSwipeCardPhysicalSign(direction, rtl) * Math.max(width, lumenSwipeCardMinDistance) * 1.5

      if (deferred) {
        deferred(direction)
        pending.current = () => {
          onSwipe?.(direction)
        }
      }

      run(Animated.timing(translateX, { duration, toValue: exit, useNativeDriver: Platform.OS !== 'web' }), flush)
    }

    const action = actions[direction]
    const message = action.announcement?.trim() || action.label

    // Native announcements run before the host can unmount the card; web uses a live region.
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibilityWithOptions(message, { queue: true })
    else if (Platform.OS === 'android') AccessibilityInfo.announceForAccessibility(message)
    else setAnnouncement(message)

    if (!deferred) onSwipe?.(direction)
  }

  const springBack = (): void => {
    // A late termination must not pull a committed card back or cancel its fly-out.
    if (committedCards.has(translateX)) return

    if (reducedMotion) translateX.setValue(0)
    else run(Animated.spring(translateX, { toValue: 0, useNativeDriver: Platform.OS !== 'web' }))
  }

  useLayoutEffect(() => {
    latestGestures.set(translateX, { commit, disabled, rtl, springBack, swiped, width })
  })

  // Created once per card so a gesture in progress keeps its responder while props and width change.
  const [responder] = useState(() => createSwipeCardResponder(translateX))

  return { announcement, commit, reducedMotion, responder, swiped, translateX }
}

const childTestID = (testID: string | undefined, part: string): string | undefined =>
  testID === undefined ? undefined : `${testID}-${part}`

const accessibilityActionsFor = (actions: Record<LumenSwipeCardDirection, LumenSwipeCardAction>) =>
  lumenSwipeCardDirections.map(direction => ({
    label: actions[direction].label,
    name: accessibilityActionNames[direction]
  }))

const resolveAccessibilityAction = (actionName: string): LumenSwipeCardDirection | undefined =>
  lumenSwipeCardDirections.find(direction => accessibilityActionNames[direction] === actionName)

interface SwipeCardCueProps {
  action: LumenSwipeCardAction
  direction: LumenSwipeCardDirection
  opacity: Animated.AnimatedInterpolation<number>
  testID: string | undefined
}

const SwipeCardCue = ({ action, direction, opacity, testID }: SwipeCardCueProps): ReactElement => {
  const theme = useLumenTheme()
  const color = theme.colors[cueColorByTone[resolveLumenSwipeCardTone(direction, action.tone)]]
  const edge = direction === 'start' ? { end: 0 } : { start: 0 }

  return (
    <Animated.View
      accessibilityElementsHidden
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={{
        backgroundColor: theme.colors.surface,
        maxWidth: '85%',
        borderColor: color,
        borderRadius: theme.radii.md,
        borderWidth: 2,
        margin: theme.spacing.lg,
        opacity,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.xs,
        position: 'absolute',
        top: 0,
        ...edge
      }}
      testID={childTestID(testID, `cue-${direction}`)}
    >
      <LumenText style={{ color, fontWeight: '700' }} variant="label">
        {action.label}
      </LumenText>
    </Animated.View>
  )
}

interface SwipeCardButtonsProps {
  actions: Record<LumenSwipeCardDirection, LumenSwipeCardAction>
  disabled: boolean
  onChoose: (direction: LumenSwipeCardDirection) => void
  testID: string | undefined
}

const SwipeCardButtons = ({ actions, disabled, onChoose, testID }: SwipeCardButtonsProps): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
      {lumenSwipeCardDirections.map(direction => (
        <LumenButton
          accessibilityLabel={actions[direction].label}
          disabled={disabled}
          intent={intentByTone[resolveLumenSwipeCardTone(direction, actions[direction].tone)]}
          key={direction}
          onPress={() => {
            onChoose(direction)
          }}
          style={{ flex: 1 }}
          testID={childTestID(testID, direction)}
        >
          {actions[direction].label}
        </LumenButton>
      ))}
    </View>
  )
}

const interpolate = <Output extends number | string>(
  value: Animated.Value,
  distance: number,
  outputRange: Output[]
): Animated.AnimatedInterpolation<Output> =>
  value.interpolate<Output>({
    extrapolate: 'clamp',
    inputRange: [-distance, 0, distance],
    outputRange
  })

/** Cue opacity fades in toward the side the card travels; tilt follows the drag. */
const dragVisuals = (translateX: Animated.Value, distance: number, rtl: boolean) => ({
  cueOpacity: {
    end: interpolate(translateX, distance, rtl ? [1, 0, 0] : [0, 0, 1]),
    start: interpolate(translateX, distance, rtl ? [0, 0, 1] : [1, 0, 0])
  },
  rotate: interpolate(translateX, distance, [`-${maxRotation}deg`, '0deg', `${maxRotation}deg`])
})

const cardFrame = (theme: LumenTheme): ViewStyle => ({
  backgroundColor: theme.colors.surface,
  borderColor: theme.colors.line,
  borderRadius: theme.radii.xl,
  borderWidth: 1,
  overflow: 'hidden'
})

interface DeckProps {
  cards: readonly LumenSwipeCardStackItem[]
  children: ReactNode
  distance: number
  testID: string | undefined
  translateX: Animated.Value
}

/** Draw the deepest layer first. Pulling in either direction advances each layer one step. */
const Deck = ({ cards, children, distance, testID, translateX }: DeckProps): ReactElement => {
  const theme = useLumenTheme()
  const offset = theme.spacing.sm
  const paddingBottom = cards.length * offset
  const layers: ReactElement[] = []
  for (const [index, item] of cards.entries()) {
    const depth = index + 1
    const scale = 1 - 0.04 * index
    layers.unshift(
      <Animated.View
        accessibilityElementsHidden
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        key={item.id}
        pointerEvents="none"
        ref={instance => {
          if (Platform.OS === 'web' && typeof HTMLElement !== 'undefined' && instance instanceof HTMLElement) {
            instance.inert = true
          }
        }}
        style={{
          ...cardFrame(theme),
          bottom: paddingBottom,
          left: 0,
          position: 'absolute',
          right: 0,
          top: 0,
          transform: [
            { translateY: interpolate(translateX, distance, [index * offset, depth * offset, index * offset]) },
            { scale: interpolate(translateX, distance, [scale, scale - 0.04, scale]) }
          ]
        }}
        testID={childTestID(testID, `layer-${depth}`)}
      >
        {item.content}
      </Animated.View>
    )
  }
  return (
    <View style={{ paddingBottom }}>
      {layers}
      {children}
    </View>
  )
}

/**
 * A card the user swipes toward the start or end edge to choose one of two actions. Every action is
 * also available through visible buttons below the card and through accessibility actions, and the
 * outcome is announced politely. Uses React Native's built-in PanResponder and Animated.
 */
const SwipeSurface = ({
  deferSwipe,
  previews,
  accessibilityLabel,
  children,
  disabled = false,
  endAction,
  nativeID,
  onSwipe,
  startAction,
  style,
  testID
}: LumenSwipeCardProps & {
  deferSwipe?: LumenSwipeCardProps['onSwipe']
  previews?: readonly LumenSwipeCardStackItem[]
}): ReactElement => {
  const theme = useLumenTheme()
  const rtl = I18nManager.isRTL
  const [width, setWidth] = useState(0)
  const actions = { end: endAction, start: startAction }

  const { announcement, commit, reducedMotion, responder, swiped, translateX } = useSwipeCardGesture({
    actions,
    deferSwipe,
    disabled,
    duration: theme.durations.slow,
    onSwipe,
    rtl,
    width
  })

  const active = swiped === undefined
  const { cueOpacity, rotate } = dragVisuals(translateX, getLumenSwipeCardCommitDistance(width), rtl)

  const onAccessibilityAction = (event: AccessibilityActionEvent): void => {
    const direction = resolveAccessibilityAction(event.nativeEvent.actionName)

    if (direction) commit(direction)
  }

  const face = (
    <Animated.View
      {...responder.panHandlers}
      accessibilityActions={active && !disabled ? accessibilityActionsFor(actions) : []}
      accessibilityElementsHidden={!active}
      aria-hidden={!active}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      accessible
      importantForAccessibility={active ? 'yes' : 'no-hide-descendants'}
      onAccessibilityAction={onAccessibilityAction}
      onLayout={(event: LayoutChangeEvent) => {
        setWidth(event.nativeEvent.layout.width)
      }}
      pointerEvents={active ? 'auto' : 'none'}
      style={{
        ...cardFrame(theme),
        // Reduce Motion skips the fly-out, so the card leaves instantly.
        opacity: !active && reducedMotion ? 0 : 1,
        transform: [{ translateX }, { rotate }]
      }}
      testID={childTestID(testID, 'card')}
    >
      {children}
      {lumenSwipeCardDirections.map(direction => (
        <SwipeCardCue
          action={actions[direction]}
          direction={direction}
          key={direction}
          opacity={cueOpacity[direction]}
          testID={testID}
        />
      ))}
    </Animated.View>
  )
  return (
    <View nativeID={nativeID} style={[{ gap: theme.spacing.md }, style]} testID={testID}>
      {previews ? (
        <Deck
          cards={previews}
          distance={getLumenSwipeCardCommitDistance(width)}
          translateX={translateX}
          testID={testID}
        >
          {face}
        </Deck>
      ) : (
        face
      )}
      <SwipeCardButtons actions={actions} disabled={disabled || !active} onChoose={commit} testID={testID} />
      {Platform.OS === 'web' ? (
        <Text
          accessibilityLiveRegion="polite"
          style={{ height: 1, opacity: 0, overflow: 'hidden', position: 'absolute', width: 1 }}
        >
          {announcement}
        </Text>
      ) : null}
    </View>
  )
}

export const LumenSwipeCard = (props: LumenSwipeCardProps): ReactElement => <SwipeSurface {...props} />

/** A controlled stack. Remove the top ID after its exit to deal the next card. */
export const LumenSwipeCardStack = ({ items, empty, onSwipe, ...props }: LumenSwipeCardStackProps): ReactElement => {
  const top = items[0]
  const latestOnSwipe = useRef(onSwipe)
  const pending = useRef<{ id: string; direction: LumenSwipeCardDirection } | undefined>(undefined)

  // A refresh can replace the keyed surface before its animation finishes. The stack
  // still owns the choice, and uses the refreshed callback to update the latest deck.
  useLayoutEffect(() => {
    latestOnSwipe.current = onSwipe
    const choice = pending.current
    if (!choice || choice.id === top?.id) return

    pending.current = undefined
    if (top) onSwipe(choice.id, choice.direction)
  }, [onSwipe, top])

  if (!top)
    return (
      <View nativeID={props.nativeID} style={props.style} testID={props.testID}>
        {empty}
      </View>
    )
  return (
    <SwipeSurface
      {...props}
      key={top.id}
      accessibilityLabel={top.accessibilityLabel}
      deferSwipe={direction => {
        pending.current = { id: top.id, direction }
      }}
      onSwipe={direction => {
        pending.current = undefined
        latestOnSwipe.current(top.id, direction)
      }}
      previews={items.slice(1, 3)}
    >
      {top.content}
    </SwipeSurface>
  )
}
