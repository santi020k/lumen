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

// Reuse one animated host without adding a layout wrapper.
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
  const press = useLumenPressedContent(onPressIn, onPressOut, disabled)

  return createElement(SpringPressable, { ...props, ...press, disabled, style, card: true })
}

type PressHostProps = ComponentProps<typeof Pressable> & { pressed: boolean }

export const LumenActionPressable = ({
  spring,
  pressed,
  ...props
}: PressHostProps & { spring: boolean }): ReactElement =>
  spring ? createElement(SpringPressable, { ...props, pressed }) : createElement(Pressable, props)

const SpringPressable = ({
  card = false,
  disabled,
  pressed,
  style,
  ...props
}: PressHostProps & { card?: boolean }): ReactElement => {
  const { pressScale, pressSpring } = resolveLumenThemeMotion(useLumenTheme())
  const target = card ? (1 + pressScale) / 2 : pressScale
  const reduced = useLumenReducedMotion()
  const [scale] = useState(() => new Animated.Value(1))
  const compressed = useRef(false)
  const web = Platform.OS === 'web'
  const [focused, setFocused] = useState(false)
  const [hovered, setHovered] = useState(false)
  // Animated expects a concrete style. Keep the caller's transforms in order, including a tile's
  // pressed translation, and leave explicit scales, matrices and string transforms entirely alone.
  const resolved = resolveLumenPressableStyle(style, {
    ...(web && { focused, hovered }),
    pressed: pressed || props.testOnly_pressed === true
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

    compressed.current = movable && pressed

    if (!movable || (!wasCompressed && !pressed)) {
      scale.setValue(1)

      return
    }

    const { damping, mass, stiffness } = lumenSprings[pressSpring]
    const animation = Animated.spring(scale, {
      damping,
      mass,
      stiffness,
      toValue: pressed ? target : 1,
      useNativeDriver: Platform.OS !== 'web'
    })

    animation.start()

    return () => {
      animation.stop()
    }
  }, [movable, pressed, pressSpring, scale, target])

  return createElement(getAnimatedPressable(), {
    ...props,
    ...(web && {
      onBlur: track(props.onBlur, setFocused, false),
      onFocus: track(props.onFocus, setFocused, true),
      onHoverIn: track(props.onHoverIn, setHovered, true),
      onHoverOut: track(props.onHoverOut, setHovered, false)
    }),
    disabled,
    style: movable ? [resolved, { transform: [...transform, { scale }] }] : resolved
  })
}
