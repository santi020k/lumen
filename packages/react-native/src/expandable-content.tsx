import {
  type ComponentRef,
  memo,
  type ReactElement,
  type ReactNode,
  useCallback,
  useLayoutEffect,
  useState
} from 'react'
import { Animated, Easing, type LayoutChangeEvent, Platform, View, type ViewStyle } from 'react-native'

import { useLumenReducedMotion } from './reduced-motion.js'
import { useLumenTheme } from './theme-context.js'
import { lumenEasings } from './tokens.generated.js'

interface LumenExpandableContentProps {
  children: () => ReactNode
  contentContainerStyle?: ViewStyle
  expanded: boolean
}

// Keep the last open body during exit. A closed accordion row may no longer have data to render.
const ExpandableBody = memo(
  function ExpandableBody({ children }: LumenExpandableContentProps): ReactNode {
    return children()
  },
  (previous, next) => !next.expanded || previous.children === next.children
)

interface ExpandableMotion {
  height: Animated.Value
  opacity: Animated.Value
}

/**
 * Disclosure and Accordion measure the padded body inside a clipping frame. At rest the frame
 * returns to natural height, so nested disclosures, text wrapping and other changes flow freely.
 */
export const LumenExpandableContent = ({
  children,
  contentContainerStyle,
  expanded
}: LumenExpandableContentProps): ReactElement | null => {
  const duration = useLumenTheme().durations.standard
  const immediate = useLumenReducedMotion() || duration <= 0
  const target = expanded ? 'open' : 'hidden'
  const [frame, setFrame] = useState<ExpandableMotion | 'hidden' | 'open'>(target)
  // The latest body height, kept at rest so a close starts from the panel's current size.
  const [measuredHeight, setMeasuredHeight] = useState<number | null>(null)
  const motion = typeof frame === 'object' ? frame : null

  // Start in the requested state. Create animated values only when the target changes, and
  // reuse them if a tap reverses a running transition.
  if (frame !== target && (immediate || !motion)) {
    // A fresh open from hidden mounts a new body, so a stale size must not become its target.
    if (frame === 'hidden' && measuredHeight !== null) setMeasuredHeight(null)

    setFrame(
      immediate
        ? target
        : {
            // A closing panel starts from its latest size; an opening one starts collapsed.
            height: new Animated.Value(expanded ? 0 : (measuredHeight ?? 0)),
            opacity: new Animated.Value(expanded ? 0 : 1)
          }
    )
  }

  // Opening waits for the first measurement of the newly mounted body.
  const toHeight = expanded ? measuredHeight : 0

  useLayoutEffect(() => {
    if (!motion || toHeight === null) return

    let active = true
    const config = {
      duration,
      easing: Easing.bezier(...lumenEasings.standard),
      // The native driver cannot animate height. Keep opacity on the same clock.
      useNativeDriver: false
    }
    const height = Animated.timing(motion.height, { ...config, toValue: toHeight })
    const opacity = Animated.timing(motion.opacity, { ...config, toValue: expanded ? 1 : 0 })

    height.start(({ finished }) => {
      if (active && finished) setFrame(target)
    })
    opacity.start()

    return () => {
      active = false
      height.stop()
      opacity.stop()
    }
  }, [duration, expanded, motion, target, toHeight])

  const setBodyNode = useCallback(
    (instance: ComponentRef<typeof View> | null): void => {
      // Hiding the subtree from assistive technology alone does not block web keyboard focus.
      if (Platform.OS === 'web' && typeof HTMLElement !== 'undefined' && instance instanceof HTMLElement)
        instance.inert = !expanded
    },
    [expanded]
  )

  if (frame === 'hidden') return null

  const onLayout = (event: LayoutChangeEvent): void => {
    // A new size re-renders only this frame; the memoized body keeps its last render.
    setMeasuredHeight(event.nativeEvent.layout.height)
  }

  return (
    <Animated.View
      style={
        motion
          ? {
              height: motion.height,
              opacity: motion.opacity,
              overflow: 'hidden',
              pointerEvents: expanded ? 'auto' : 'none'
            }
          : undefined
      }
    >
      <View
        ref={setBodyNode}
        accessibilityElementsHidden={!expanded}
        aria-hidden={!expanded}
        importantForAccessibility={expanded ? 'auto' : 'no-hide-descendants'}
        onLayout={onLayout}
        // Yoga constrains an in-flow child to the collapsing frame. Pin only the top and sides
        // during motion so the body measures its full height even when the frame is zero tall.
        style={
          motion ? [contentContainerStyle, { position: 'absolute', top: 0, left: 0, right: 0 }] : contentContainerStyle
        }
      >
        <ExpandableBody expanded={expanded}>{children}</ExpandableBody>
      </View>
    </Animated.View>
  )
}
