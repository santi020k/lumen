import { Children, type ReactElement, type ReactNode } from 'react'
import { Platform, type StyleProp, Text, type TextStyle } from 'react-native'

import { LumenControlContentContext } from './control-content-context.js'

const isTextContent = (child: ReactNode): child is number | string =>
  typeof child === 'string' || typeof child === 'number'

export interface LumenAiContentProps {
  children?: ReactNode
  /** The foreground nested Lumen text inherits when it keeps its default tone. */
  color: string
  /** Applied to plain string and number children, which render inside one native Text each. */
  textStyle: StyleProp<TextStyle>
}

/**
 * Host content for AI surfaces. Plain text renders in the surface's typography; elements pass through in
 * reading order and inherit the surface color through the control content context. Internal to the package.
 */
export const LumenAiContent = ({ children, color, textStyle }: LumenAiContentProps): ReactNode => {
  const items = Children.toArray(children)

  if (items.length === 0) return null

  const content = items.every(isTextContent) ? (
    <Text style={textStyle}>{children}</Text>
  ) : (
    Children.map(children, child => (isTextContent(child) ? <Text style={textStyle}>{child}</Text> : child))
  )

  return <LumenControlContentContext value={color}>{content}</LumenControlContentContext>
}

const visuallyHidden = {
  height: 1,
  opacity: 0,
  overflow: 'hidden',
  position: 'absolute',
  width: 1
} satisfies TextStyle

/**
 * The web counterpart of `useLumenAiAnnouncement` in `ai-hooks.ts`: a visually hidden polite live region. It renders
 * only on the web, where react-native-web emits `aria-live`; native platforms announce explicitly instead.
 */
export const LumenAiLiveRegion = ({ message }: { message: string }): ReactElement | null =>
  Platform.OS === 'web' ? (
    <Text accessibilityLiveRegion="polite" style={visuallyHidden}>
      {message}
    </Text>
  ) : null
