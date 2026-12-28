import { type ComponentType, createElement, type ReactElement } from 'react'
import { type ColorValue, Platform, type PressableProps, View, type ViewProps } from 'react-native'

import { LumenBrandGradientFill } from './brand-fill.js'
import { useLumenControlContentColor } from './control-content-context.js'
import {
  type LumenButtonIntent,
  type LumenButtonTone,
  type LumenControlSize,
  type LumenIconSize,
  LumenSpinner
} from './foundation-primitives.js'
import type { LumenViewRef } from './native-ref-types.js'
import { LumenActionPressable } from './press-motion.js'
import { useLumenPressedContent } from './pressed-content.js'
import {
  resolveLumenActionAppearance,
  resolveLumenControlBorderWidth,
  resolveLumenControlRadius,
  resolveLumenIconButtonSize,
  resolveLumenIconSize,
  resolveLumenPressableStyle
} from './recipes.js'
import { useLumenTheme } from './theme-context.js'
import { lumenToolbarMetrics, resolveLumenToolbarHitSlop, useLumenToolbarScope } from './toolbar-context.js'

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
      // A decorative icon hides its whole subtree, as LumenGlyphIcon does, so the SVG never surfaces.
      aria-hidden={isDecorative ? true : undefined}
      accessible={!isDecorative}
      accessibilityElementsHidden={isDecorative}
      accessibilityLabel={isDecorative ? undefined : label}
      accessibilityRole={isDecorative ? undefined : 'image'}
      importantForAccessibility={isDecorative ? 'no-hide-descendants' : 'yes'}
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
  /** Opt in to theme spring feedback on press and release. */
  pressMotion?: 'none' | 'spring'
  ref?: LumenViewRef
  size?: LumenControlSize
  strokeWidth?: number
  tone?: LumenButtonTone
}

export type LumenStaticIconButtonProps = LumenIconButtonBaseProps & { icon: LumenIconGraphic }

const iconButtonAccessibility = (
  ariaBusy: boolean | undefined,
  state: PressableProps['accessibilityState'],
  disabled: boolean,
  loading: boolean
) => ({
  'aria-busy': loading || (ariaBusy ?? state?.busy),
  accessibilityState: { ...state, ...(loading ? { busy: true } : {}), disabled }
})

const toolbarIconButtonMetrics: { iconSize: LumenIconSize; touchTarget: number } = {
  iconSize: 'sm',
  touchTarget: lumenToolbarMetrics.controlSize
}

export const LumenStaticIconButton = ({
  accessibilityState,
  disabled = false,
  hitSlop,
  icon,
  intent = 'quiet',
  label,
  loading = false,
  onPressIn,
  onPressOut,
  pressMotion,
  ref,
  size,
  strokeWidth = 2,
  style,
  tone,
  ...props
}: LumenStaticIconButtonProps): ReactElement => {
  const theme = useLumenTheme()
  const toolbar = useLumenToolbarScope()
  const isDisabled = disabled || loading
  const action = { disabled, intent, loading, tone }
  // The glyph follows the press so an outline action's icon turns brand with its border.
  const press = useLumenPressedContent(onPressIn, onPressOut, isDisabled)
  const colors = resolveLumenActionAppearance(theme, { ...action, pressed: press.pressed })
  // Inside a toolbar, an icon button without an explicit size is a 32pt square with a 16pt icon.
  const compact = toolbar !== null && size === undefined

  const metrics = compact ? toolbarIconButtonMetrics : resolveLumenIconButtonSize(size ?? 'md')

  const borderWidth = resolveLumenControlBorderWidth(theme)

  return (
    <LumenActionPressable
      ref={ref}
      {...props}
      hitSlop={hitSlop ?? (compact ? resolveLumenToolbarHitSlop(Platform.OS, toolbar.orientation) : undefined)}
      pressed={press.pressed}
      spring={pressMotion === 'spring'}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      {...iconButtonAccessibility(props['aria-busy'], accessibilityState, isDisabled, loading)}
      accessibilityLabel={label}
      accessibilityRole="button"
      disabled={isDisabled}
      style={state => {
        const appearance = resolveLumenActionAppearance(theme, { ...action, pressed: state.pressed })

        return [
          {
            alignItems: 'center',
            backgroundColor: appearance.backgroundColor,
            borderColor: appearance.borderColor,
            borderRadius: resolveLumenControlRadius(theme),
            borderWidth,
            height: metrics.touchTarget,
            justifyContent: 'center',
            opacity: appearance.opacity,
            width: metrics.touchTarget
          },
          appearance.shadow,
          resolveLumenPressableStyle(style, state)
        ]
      }}
    >
      {colors.brandGradient ? (
        <LumenBrandGradientFill
          borderWidth={borderWidth}
          coverBorder={colors.borderColor === 'transparent'}
          gradient={colors.brandGradient}
          radius={resolveLumenControlRadius(theme)}
        />
      ) : null}
      {loading ? (
        <LumenSpinner color={colors.color} decorative size="small" />
      ) : (
        <LumenStaticIcon
          color={colors.color}
          decorative
          icon={icon}
          size={metrics.iconSize}
          strokeWidth={strokeWidth}
        />
      )}
    </LumenActionPressable>
  )
}
