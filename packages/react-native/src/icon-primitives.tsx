import { type ComponentType, createElement, type ReactElement } from 'react'
import {
  type ColorValue,
  Pressable,
  type PressableProps,
  View,
  type ViewProps
} from 'react-native'

import { useLumenControlContentColor } from './control-content-context.js'
import {
  type LumenButtonIntent,
  type LumenButtonTone,
  type LumenControlSize,
  type LumenIconSize,
  LumenSpinner
} from './foundation-primitives.js'
import type { LumenViewRef } from './native-ref-types.js'
import {
  resolveLumenButtonColors,
  resolveLumenButtonOpacity,
  resolveLumenControlBorderWidth,
  resolveLumenControlRadius,
  resolveLumenIconButtonSize,
  resolveLumenIconSize,
  resolveLumenPressableStyle,
  resolveLumenShadowStyle
} from './recipes.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenIconGraphicProps {
  color?: ColorValue
  size?: number
  strokeWidth?: number
}

export type LumenIconGraphic = ComponentType<LumenIconGraphicProps>

interface LumenIconBaseProps extends Omit<ViewProps, 'children'> {
  color?: ColorValue
  decorative?: boolean
  label?: string
  ref?: LumenViewRef
  size?: LumenIconSize
  strokeWidth?: number
}

export type LumenStaticIconProps = LumenIconBaseProps & { icon: LumenIconGraphic }

export const LumenStaticIcon = ({
  color,
  decorative,
  icon,
  label,
  ref,
  size = 'md',
  strokeWidth = 2,
  style,
  ...props
}: LumenStaticIconProps): ReactElement => {
  const theme = useLumenTheme()
  const contentColor = useLumenControlContentColor()
  const dimension = resolveLumenIconSize(size)
  const isDecorative = decorative ?? !label

  return (
    <View
      ref={ref}
      {...props}
      accessible={!isDecorative}
      accessibilityElementsHidden={isDecorative}
      accessibilityLabel={isDecorative ? undefined : label}
      accessibilityRole={isDecorative ? undefined : 'image'}
      importantForAccessibility={isDecorative ? 'no' : 'yes'}
      style={[
        {
          alignItems: 'center',
          height: dimension,
          justifyContent: 'center',
          width: dimension
        },
        style
      ]}
    >
      {createElement(icon, {
        color: color ?? contentColor ?? theme.colors.ink,
        size: dimension,
        strokeWidth
      })}
    </View>
  )
}

interface LumenIconButtonBaseProps extends Omit<PressableProps, 'children'> {
  intent?: LumenButtonIntent
  label: string
  loading?: boolean
  ref?: LumenViewRef
  size?: LumenControlSize
  strokeWidth?: number
  tone?: LumenButtonTone
}

export type LumenStaticIconButtonProps = LumenIconButtonBaseProps & { icon: LumenIconGraphic }

const iconButtonAccessibility = (
  ariaBusy: boolean | undefined, state: PressableProps['accessibilityState'], disabled: boolean, loading: boolean
) => ({
  'aria-busy': loading || (ariaBusy ?? state?.busy),
  accessibilityState: { ...state, ...(loading ? { busy: true } : {}), disabled }
})

export const LumenStaticIconButton = ({
  accessibilityState,
  disabled = false,
  icon,
  intent = 'quiet',
  label,
  loading = false,
  ref,
  size = 'md',
  strokeWidth = 2,
  style,
  tone,
  ...props
}: LumenStaticIconButtonProps): ReactElement => {
  const theme = useLumenTheme()
  const isDisabled = disabled || loading
  const colors = resolveLumenButtonColors(theme.colors, intent, theme.appearance, tone)
  const metrics = resolveLumenIconButtonSize(size)
  const outlined = theme.appearance?.elevation === 'offset' && intent !== 'quiet'

  return (
    <Pressable
      ref={ref}
      {...props}
      {...iconButtonAccessibility(props['aria-busy'], accessibilityState, isDisabled, loading)}
      accessibilityLabel={label}
      accessibilityRole="button"
      disabled={isDisabled}
      style={state => [
        {
          alignItems: 'center',
          backgroundColor: colors.backgroundColor,
          borderColor: outlined ? theme.colors.line : colors.borderColor,
          borderRadius: resolveLumenControlRadius(theme),
          borderWidth: resolveLumenControlBorderWidth(theme),
          height: metrics.touchTarget,
          justifyContent: 'center',
          opacity: resolveLumenButtonOpacity(isDisabled, state.pressed),
          width: metrics.touchTarget
        },
        outlined && !state.pressed && resolveLumenShadowStyle(theme, 'sm'),
        resolveLumenPressableStyle(style, state)
      ]}
    >
      {loading ?
        (
          <LumenSpinner color={colors.color} decorative size="small" />
        ) :
        (
          <LumenStaticIcon
            color={colors.color}
            decorative
            icon={icon}
            size={metrics.iconSize}
            strokeWidth={strokeWidth}
          />
        )}
    </Pressable>
  )
}
