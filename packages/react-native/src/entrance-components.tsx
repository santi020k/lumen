import { type ReactElement, type ReactNode, useEffect, useState, useSyncExternalStore } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, type ViewProps } from 'react-native'

import type { LumenViewRef } from './native-ref-types.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenEntranceProps extends Omit<ViewProps, 'children'> {
  children?: ReactNode
  /** Milliseconds to wait before this item starts entering. */
  delay?: number
  /** Vertical rise in points. Defaults to the theme's medium spacing. */
  distance?: number
  /** Animation length in milliseconds. Defaults to the theme's slow duration. */
  duration?: number
  /** Starting scale from 0 to 1. Defaults to 1 for a fade and rise without zoom. */
  fromScale?: number
  /** Position within a staggered group; each step adds `stagger` milliseconds of delay. */
  index?: number
  ref?: LumenViewRef
  /** Milliseconds added per index step. Defaults to 40. */
  stagger?: number
}

const defaultStagger = 40
const subscribe = () => () => undefined
const serverRender = () => true
const clientRender = () => false
// Remember the last platform answer so later entrances can render their final state on the
// first frame instead of waiting for the asynchronous accessibility query.
let knownReducedMotion: boolean | undefined

const nonNegative = (value: number | undefined, fallback: number): number =>
  value !== undefined && Number.isFinite(value) ? Math.max(0, value) : fallback

/** Resolves the start delay for an entrance at a position within a staggered group. */
const resolveEntranceDelay = ({
  delay,
  index,
  stagger
}: {
  delay?: number | undefined
  index?: number | undefined
  stagger?: number | undefined
}): number => nonNegative(delay, 0) + Math.floor(nonNegative(index, 0)) * nonNegative(stagger, defaultStagger)

/**
 * Fades and rises content into place once on mount. Reduced-motion preferences render the final
 * state immediately.
 */
export const LumenEntrance = ({
  children,
  delay,
  distance,
  duration,
  fromScale,
  index,
  stagger,
  style,
  ...props
}: LumenEntranceProps): ReactElement => {
  const theme = useLumenTheme()
  // Freeze the hydration decision for this mount. A static export should never disappear
  // while React attaches listeners, even before the motion preference has resolved.
  const hydrating = useSyncExternalStore(subscribe, clientRender, serverRender)
  const [staticWeb] = useState(() => Platform.OS === 'web' && hydrating)
  const [startsVisible] = useState(() => staticWeb || knownReducedMotion === true)
  const [progress] = useState(() => new Animated.Value(startsVisible ? 1 : 0))
  const startDelay = resolveEntranceDelay({ delay, index, stagger })
  const animationDuration = nonNegative(duration, theme.durations.slow)
  const scale = Math.min(1, nonNegative(fromScale, 1))
  const rise = nonNegative(distance, theme.spacing.md)

  useEffect(() => {
    if (staticWeb) return

    let active = true
    let animation: Animated.CompositeAnimation | undefined

    const settle = (): void => {
      animation?.stop()

      progress.setValue(1)
    }

    const run = (reduced: boolean): void => {
      if (!active) return

      if (reduced) {
        settle()

        return
      }

      animation = Animated.timing(progress, {
        delay: startDelay,
        duration: animationDuration,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        toValue: 1,
        useNativeDriver: Platform.OS !== 'web'
      })

      animation.start()
    }

    // A live change wins over a pending query. Always refresh the cache, even when a previous
    // screen had reduced motion enabled and no entrances were mounted when it was turned off.
    let pending = true
    const apply = (value: boolean): void => {
      if (!active) return

      knownReducedMotion = value
      if (value || (pending && !startsVisible)) run(value)
      pending = false
    }
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', apply)

    AccessibilityInfo.isReduceMotionEnabled()
      .then(value => {
        if (pending) apply(value)

        return value
      })
      .catch(() => {
        if (active && pending) {
          pending = false
          settle()
        }
      })

    return () => {
      active = false

      animation?.stop()

      subscription.remove()
    }
  }, [animationDuration, progress, startDelay, startsVisible, staticWeb])

  return (
    <Animated.View
      {...props}
      style={[
        style,
        {
          opacity: progress,
          transform: [
            { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [rise, 0] }) },
            ...(scale < 1 ? [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [scale, 1] }) }] : [])
          ]
        }
      ]}
    >
      {children}
    </Animated.View>
  )
}
