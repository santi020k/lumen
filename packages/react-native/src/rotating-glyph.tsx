import { type ReactElement, useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform } from 'react-native'

import { LumenGlyphIcon } from './glyph-icon.js'
import type { LumenIconGraphic } from './icon-primitives.js'
import { useLumenTheme } from './theme-context.js'
import { lumenEasings } from './tokens.generated.js'

/** Tracks the platform reduce-motion preference, defaulting to no animation until it is known. */
const useLumenReducedMotion = (): boolean => {
  const [reduced, setReduced] = useState(true)

  useEffect(() => {
    let active = true
    let changed = false

    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      changed = true

      setReduced(value)
    })

    AccessibilityInfo.isReduceMotionEnabled()
      .then(value => {
        if (active && !changed) setReduced(value)

        return value
      })
      .catch(() => {
        /* Keep the conservative no-animation fallback. */
      })

    return () => {
      active = false

      subscription.remove()
    }
  }, [])

  return reduced
}

export interface LumenRotatingGlyphProps {
  color: string
  /** The rotation to settle on, in degrees. */
  degrees: number
  icon: LumenIconGraphic
  size: number
}

/**
 * A decorative glyph that turns to `degrees` with the standard motion token. Reduced motion, and the
 * first render, snap it into place. Internal to the package.
 */
export const LumenRotatingGlyph = ({ color, degrees, icon, size }: LumenRotatingGlyphProps): ReactElement => {
  const theme = useLumenTheme()
  const reducedMotion = useLumenReducedMotion()
  const appliedDegrees = useRef(degrees)

  const [rotation] = useState(() => {
    const value = new Animated.Value(degrees)

    return { rotate: value.interpolate({ inputRange: [0, 360], outputRange: ['0deg', '360deg'] }), value }
  })

  useEffect(() => {
    const turned = appliedDegrees.current !== degrees

    appliedDegrees.current = degrees

    const animation =
      turned && !reducedMotion
        ? Animated.timing(rotation.value, {
            duration: theme.durations.standard,
            easing: Easing.bezier(...lumenEasings.standard),
            toValue: degrees,
            useNativeDriver: Platform.OS !== 'web'
          })
        : undefined

    if (animation) animation.start()
    else rotation.value.setValue(degrees)

    return () => {
      animation?.stop()
    }
  }, [degrees, reducedMotion, rotation, theme.durations.standard])

  return (
    <Animated.View style={{ transform: [{ rotate: rotation.rotate }] }}>
      <LumenGlyphIcon color={color} icon={icon} size={size} />
    </Animated.View>
  )
}
