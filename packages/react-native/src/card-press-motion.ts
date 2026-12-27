import { type ComponentProps, createElement, type ReactElement, useEffect, useRef, useState } from 'react'
import { Animated, Platform, Pressable, StyleSheet } from 'react-native'

import { useLumenPressedContent } from './pressed-content.js'
import { resolveLumenPressableStyle } from './recipes.js'
import { useLumenReducedMotion } from './reduced-motion.js'
import { resolveLumenThemeMotion } from './theme.js'
import { useLumenTheme } from './theme-context.js'
import { lumenSprings } from './tokens.generated.js'

type AnimatedPressable = ReturnType<typeof Animated.createAnimatedComponent<typeof Pressable>>

let animatedPressable: AnimatedPressable | undefined

// Only interactive cards need an animated host. Reuse it without wrapping the card in another view.
const getAnimatedPressable = (): AnimatedPressable =>
  (animatedPressable ??= Animated.createAnimatedComponent(Pressable))

// React Native Web includes focus and hover in the state passed to a style callback.
const track =
  <T>(handler: ((event: T) => unknown) | undefined, set: (value: boolean) => void, next: boolean) =>
  (event: T): void => {
    set(next)
    handler?.(event)
  }

/** A card travels half the theme's press distance, matching the larger target on web. */
export const LumenPressableCard = ({
  disabled = false,
  onPressIn,
  onPressOut,
  style,
  ...props
}: ComponentProps<typeof Pressable>): ReactElement => {
  const { pressScale, pressSpring } = resolveLumenThemeMotion(useLumenTheme())
  const reduced = useLumenReducedMotion()
  const press = useLumenPressedContent(onPressIn, onPressOut, disabled)
  const [scale] = useState(() => new Animated.Value(1))
  const compressed = useRef(false)
  const web = Platform.OS === 'web'
  const [focused, setFocused] = useState(false)
  const [hovered, setHovered] = useState(false)
  // Animated expects a concrete style. Keep the caller's transforms in order, including a tile's
  // pressed translation, and leave explicit scales, matrices and string transforms entirely alone.
  const resolved = resolveLumenPressableStyle(style, {
    ...(web && { focused, hovered }),
    pressed: press.pressed || props.testOnly_pressed === true
  })
  const transform = StyleSheet.flatten(resolved)?.transform ?? []
  const movable =
    !disabled &&
    !reduced &&
    typeof transform !== 'string' &&
    !transform.some(
      entry =>
        entry?.scale !== undefined ||
        entry?.scaleX !== undefined ||
        entry?.scaleY !== undefined ||
        entry?.matrix !== undefined
    )

  useEffect(() => {
    const wasCompressed = compressed.current

    compressed.current = movable && press.pressed

    if (!movable || (!wasCompressed && !press.pressed)) {
      scale.setValue(1)

      return
    }

    const { damping, mass, stiffness } = lumenSprings[pressSpring]
    const animation = Animated.spring(scale, {
      damping,
      mass,
      stiffness,
      toValue: press.pressed ? (1 + pressScale) / 2 : 1,
      useNativeDriver: Platform.OS !== 'web'
    })

    animation.start()

    return () => {
      animation.stop()
    }
  }, [movable, press.pressed, pressScale, pressSpring, scale])

  return createElement(getAnimatedPressable(), {
    ...props,
    ...(web && {
      onBlur: track(props.onBlur, setFocused, false),
      onFocus: track(props.onFocus, setFocused, true),
      onHoverIn: track(props.onHoverIn, setHovered, true),
      onHoverOut: track(props.onHoverOut, setHovered, false)
    }),
    disabled,
    onPressIn: press.onPressIn,
    onPressOut: press.onPressOut,
    style: movable ? [resolved, { transform: [...transform, { scale }] }] : resolved
  })
}
