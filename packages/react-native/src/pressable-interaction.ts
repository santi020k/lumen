import { useState } from 'react'
import { type KeyDownEvent, Platform, type PressableProps, type ViewProps } from 'react-native'

/**
 * Matches the browser's `:focus-visible` heuristic on react-native-web, so a pointer press does not draw
 * the ring while keyboard and programmatic focus do. Native platforms only focus from a keyboard or
 * assistive technology, so focus there is always visible.
 */
export const isLumenFocusVisible = (): boolean => {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return true

  const active = document.activeElement

  if (!active) return true

  try {
    return active.matches(':focus-visible')
  } catch {
    // Browsers without `:focus-visible` keep the ring for every focus.
    return true
  }
}

type LumenInteractionHandlers = Pick<PressableProps, 'onBlur' | 'onFocus' | 'onHoverIn' | 'onHoverOut'>

export interface LumenPressableInteraction {
  /** Keyboard or programmatic focus that should draw the Lumen focus ring. */
  focusVisible: boolean
  /** A pointer rests on the control; only web and pointer-driven platforms report hover. */
  hovered: boolean
  onBlur: NonNullable<PressableProps['onBlur']>
  onFocus: NonNullable<PressableProps['onFocus']>
  onHoverIn: NonNullable<PressableProps['onHoverIn']>
  onHoverOut: NonNullable<PressableProps['onHoverOut']>
}

/**
 * Mirrors focus-visible and hover for pressable rows and links, whose fill and focus ring follow them,
 * while still calling the consumer's handlers. A disabled control never reports hover.
 */
export const useLumenPressableInteraction = (
  { onBlur, onFocus, onHoverIn, onHoverOut }: LumenInteractionHandlers,
  disabled: boolean
): LumenPressableInteraction => {
  const [focusVisible, setFocusVisible] = useState(false)
  const [hovered, setHovered] = useState(false)

  return {
    focusVisible,
    hovered: hovered && !disabled,
    onBlur: event => {
      setFocusVisible(false)

      onBlur?.(event)
    },
    onFocus: event => {
      setFocusVisible(isLumenFocusVisible())

      onFocus?.(event)
    },
    onHoverIn: event => {
      setHovered(true)

      onHoverIn?.(event)
    },
    onHoverOut: event => {
      setHovered(false)

      onHoverOut?.(event)
    }
  }
}

type LumenPressableKeyDownEvent = Parameters<NonNullable<PressableProps['onKeyDown']>>[0]

const isLumenViewKeyDownEvent = (
  event: LumenPressableKeyDownEvent
): event is LumenPressableKeyDownEvent & KeyDownEvent => {
  const { nativeEvent } = event

  return (
    typeof nativeEvent.key === 'string' &&
    typeof nativeEvent.code === 'string' &&
    'altKey' in nativeEvent &&
    typeof nativeEvent.altKey === 'boolean' &&
    'ctrlKey' in nativeEvent &&
    typeof nativeEvent.ctrlKey === 'boolean' &&
    'metaKey' in nativeEvent &&
    typeof nativeEvent.metaKey === 'boolean' &&
    'shiftKey' in nativeEvent &&
    typeof nativeEvent.shiftKey === 'boolean'
  )
}

/**
 * Forwards a view's `onKeyDown` from a component that renders a Pressable. Lumen types the Pressable event
 * loosely, so the full key event reaches the handler after a runtime check of its shape.
 */
export const adaptLumenViewKeyDown = (onKeyDown: ViewProps['onKeyDown']): Pick<PressableProps, 'onKeyDown'> =>
  onKeyDown
    ? {
        onKeyDown: event => {
          if (isLumenViewKeyDownEvent(event)) onKeyDown(event)
        }
      }
    : {}
