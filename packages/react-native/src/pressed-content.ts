import { useState } from 'react'
import type { GestureResponderEvent, PressableProps } from 'react-native'

export interface LumenPressedContent {
  onPressIn: (event: GestureResponderEvent) => void
  onPressOut: (event: GestureResponderEvent) => void
  pressed: boolean
}

/**
 * Tracks the pressed state for action content whose color follows the press, such as an outline
 * label that turns brand. The Pressable style callback already sees the state; content does not,
 * so the state is mirrored here while still calling the consumer's press handlers.
 */
export const useLumenPressedContent = (
  onPressIn: PressableProps['onPressIn'],
  onPressOut: PressableProps['onPressOut'],
  disabled: boolean
): LumenPressedContent => {
  const [pressed, setPressed] = useState(false)

  // An action disabled mid-press, such as one that starts loading, may never receive its press out.
  if (disabled && pressed) setPressed(false)

  return {
    onPressIn: event => {
      setPressed(true)

      onPressIn?.(event)
    },
    onPressOut: event => {
      setPressed(false)

      onPressOut?.(event)
    },
    pressed: pressed && !disabled
  }
}
