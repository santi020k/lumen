import type { ReactElement, ReactNode } from 'react'
import { Linking, Platform, Pressable, type PressableProps, Text, type TextStyle } from 'react-native'

import { LumenControlContentContext } from './control-content-context.js'
import { resolveLumenLinkAction, resolveLumenLinkUnderline } from './link-recipes.js'
import type { LumenViewRef } from './native-ref-types.js'
import { resolveLumenFocusRingStyle } from './overlay-recipes.js'
import { useLumenPressableInteraction } from './pressable-interaction.js'
import { resolveLumenFontFamilyStyle, resolveLumenPressableStyle, resolveLumenTextStyle } from './recipes.js'
import { useLumenTheme } from './theme-context.js'
import { lumenControlHeights, lumenControlMetrics } from './tokens.generated.js'

export interface LumenLinkProps extends Omit<PressableProps, 'children'> {
  /** The visible label. Text and Lumen icons inside take the theme link color. */
  children: ReactNode
  /**
   * An absolute `http` or `https` URL that `Linking` opens when there is no `onPress`. Relative paths,
   * credentials and other schemes, such as `javascript:` or `mailto:`, never open.
   */
  href?: string
  /** Handles the press instead of opening `href`, such as in-app navigation or an in-app browser. */
  onPress?: PressableProps['onPress']
  ref?: LumenViewRef
}

/**
 * A text link in the theme link color (web `.ui-link`: brand at 600 weight) with the link role, a 44pt
 * touch target and the Lumen focus ring on web.
 */
export const LumenLink = ({
  accessibilityState,
  children,
  disabled,
  href,
  onBlur,
  onFocus,
  onHoverIn,
  onHoverOut,
  onPress,
  ref,
  style,
  ...props
}: LumenLinkProps): ReactElement => {
  const theme = useLumenTheme()
  const action = resolveLumenLinkAction(href, onPress != null, disabled === true)
  const interaction = useLumenPressableInteraction({ onBlur, onFocus, onHoverIn, onHoverOut }, !action.enabled)
  const color = theme.colors.brand

  return (
    <Pressable
      ref={ref}
      {...props}
      accessibilityRole="link"
      accessibilityState={{ ...accessibilityState, disabled: !action.enabled }}
      disabled={!action.enabled}
      onBlur={interaction.onBlur}
      onFocus={interaction.onFocus}
      onHoverIn={interaction.onHoverIn}
      onHoverOut={interaction.onHoverOut}
      onPress={event => {
        if (!action.enabled) return

        if (onPress) {
          onPress(event)

          return
        }

        if (action.destination !== undefined) Linking.openURL(action.destination).catch(() => undefined)
      }}
      style={state => [
        {
          alignSelf: 'flex-start',
          borderRadius: theme.radii.sm,
          justifyContent: 'center',
          minHeight: lumenControlHeights.md,
          opacity: action.enabled ? 1 : lumenControlMetrics.disabledOpacity
        },
        resolveLumenFocusRingStyle(theme, interaction.focusVisible),
        resolveLumenPressableStyle(style, state)
      ]}
    >
      {({ pressed }) => (
        <Text
          style={[
            // Plain text takes body metrics; nested Lumen text keeps its own size and line height.
            typeof children === 'string' || typeof children === 'number'
              ? resolveLumenTextStyle(theme, 'body', Platform.OS)
              : resolveLumenFontFamilyStyle(theme, Platform.OS),
            {
              color,
              fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
              textDecorationColor: color,
              textDecorationLine: resolveLumenLinkUnderline(Platform.OS, pressed && action.enabled)
            }
          ]}
        >
          <LumenControlContentContext value={color}>{children}</LumenControlContentContext>
        </Text>
      )}
    </Pressable>
  )
}
