import { createContext, type ReactElement, type ReactNode, use } from 'react'
import {
  type ColorValue,
  Image,
  type ImageSourcePropType,
  Platform,
  Pressable,
  type PressableProps,
  Text,
  type TextProps,
  type TextStyle,
  View,
  type ViewProps
} from 'react-native'

import type { LumenTextRef, LumenViewRef } from './native-ref-types.js'
import type { LumenSurfacePadding, LumenSurfaceRadius } from './primitives.js'
import {
  resolveLumenBorderWidth,
  resolveLumenButtonOpacity,
  resolveLumenFontFamilyStyle,
  resolveLumenPressableStyle,
  resolveLumenShadowStyle,
  resolveLumenStackGap
} from './recipes.js'
import {
  type LumenAlertVariant,
  type LumenAvatarSize,
  type LumenCardVariant,
  resolveLumenAlertColors,
  resolveLumenAvatarSize,
  resolveLumenCardColors,
  resolveLumenProgressValue,
  resolveLumenSurfacePadding,
  resolveLumenSurfaceRadius
} from './shared-recipes.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenCardProps extends Omit<PressableProps, 'children'> {
  children: ReactNode
  padding?: LumenSurfacePadding
  radius?: LumenSurfaceRadius
  ref?: LumenViewRef
  variant?: LumenCardVariant
}

export const LumenCard = ({
  accessibilityRole,
  accessibilityState,
  children,
  disabled = false,
  onLongPress,
  onPress,
  padding = 'xl',
  radius = 'lg',
  ref,
  style,
  variant = 'default',
  ...props
}: LumenCardProps): ReactElement => {
  const theme = useLumenTheme()
  const isDisabled = disabled
  const interactive = Boolean(onPress ?? onLongPress)
  const colors = resolveLumenCardColors(theme, variant)

  const cardStyle = {
    backgroundColor: colors.backgroundColor,
    borderColor: colors.borderColor,
    borderRadius: resolveLumenSurfaceRadius(theme, radius),
    borderWidth: resolveLumenBorderWidth(theme),
    gap: resolveLumenStackGap(theme),
    padding: resolveLumenSurfacePadding(theme, padding),
    // Muted cards group content tonally and carry no floating edge or depth.
    ...(variant === 'muted' || theme.appearance?.flatCards ? {} : resolveLumenShadowStyle(theme, 'sm'))
  }

  if (!interactive) {
    return (
      <View
        ref={ref}
        {...props}
        accessibilityRole={accessibilityRole}
        accessibilityState={accessibilityState}
        style={[cardStyle, resolveLumenPressableStyle(style, { pressed: false })]}
      >
        {children}
      </View>
    )
  }

  return (
    <Pressable
      ref={ref}
      {...props}
      accessibilityRole={accessibilityRole ?? 'button'}
      accessibilityState={{
        ...accessibilityState,
        disabled: isDisabled || undefined
      }}
      disabled={isDisabled}
      onLongPress={onLongPress}
      onPress={onPress}
      style={state => [
        {
          ...cardStyle,
          borderColor: state.pressed ? theme.colors.brand : colors.borderColor,
          opacity: resolveLumenButtonOpacity(isDisabled, state.pressed)
        },
        resolveLumenPressableStyle(style, state)
      ]}
    >
      {children}
    </Pressable>
  )
}

export interface LumenAlertProps extends ViewProps {
  children: ReactNode
  ref?: LumenViewRef
  variant?: LumenAlertVariant
}

interface LumenAlertContentColors {
  description: ColorValue
  foreground: ColorValue
}

const LumenAlertColorContext = createContext<LumenAlertContentColors | null>(null)

export const LumenAlert = ({ children, ref, style, variant = 'default', ...props }: LumenAlertProps): ReactElement => {
  const theme = useLumenTheme()
  const colors = resolveLumenAlertColors(theme.colors, variant)

  return (
    <View
      ref={ref}
      {...props}
      style={[
        {
          backgroundColor: colors.backgroundColor,
          borderColor: colors.borderColor,
          borderRadius: theme.radii.md,
          borderWidth: 1,
          gap: theme.spacing.xs,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md
        },
        // Tone alerts sit flat in the page; the neutral alert keeps the small resting shadow, like web.
        variant === 'default' && resolveLumenShadowStyle(theme, 'sm'),
        style
      ]}
    >
      <LumenAlertColorContext value={{ description: theme.colors.inkSoft, foreground: colors.color }}>
        {children}
      </LumenAlertColorContext>
    </View>
  )
}

export interface LumenAlertTitleProps extends TextProps {
  ref?: LumenTextRef
}

export const LumenAlertTitle = ({ ref, style, ...props }: LumenAlertTitleProps): ReactElement => {
  const theme = useLumenTheme()
  const colors = use(LumenAlertColorContext)

  return (
    <Text
      ref={ref}
      {...props}
      style={[
        {
          color: colors?.foreground ?? theme.colors.ink,
          fontSize: theme.fontSizes.sm,
          fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight']
        },
        resolveLumenFontFamilyStyle(theme, Platform.OS),
        style
      ]}
    />
  )
}

export interface LumenAlertDescriptionProps extends TextProps {
  ref?: LumenTextRef
}

export const LumenAlertDescription = ({ ref, style, ...props }: LumenAlertDescriptionProps): ReactElement => {
  const theme = useLumenTheme()
  const colors = use(LumenAlertColorContext)

  return (
    <Text
      ref={ref}
      {...props}
      style={[
        {
          color: colors?.description ?? theme.colors.inkSoft,
          fontSize: theme.fontSizes.sm,
          lineHeight: 20
        },
        resolveLumenFontFamilyStyle(theme, Platform.OS),
        style
      ]}
    />
  )
}

export interface LumenProgressProps extends ViewProps {
  color?: ColorValue
  label?: string
  max?: number
  ref?: LumenViewRef
  value?: number
}

export const LumenProgress = ({
  color,
  label,
  max = 100,
  ref,
  style,
  value = 0,
  ...props
}: LumenProgressProps): ReactElement => {
  const theme = useLumenTheme()
  const progress = resolveLumenProgressValue(value, max)

  return (
    <View
      ref={ref}
      {...props}
      accessibilityLabel={label}
      accessibilityRole="progressbar"
      accessibilityValue={{ max: progress.max, min: 0, now: progress.value }}
      aria-valuemax={progress.max}
      aria-valuemin={0}
      aria-valuenow={progress.value}
      style={[
        {
          backgroundColor: theme.colors.surfaceStrong,
          borderRadius: theme.radii.full,
          height: theme.spacing.sm,
          overflow: 'hidden',
          width: '100%'
        },
        style
      ]}
    >
      <View
        importantForAccessibility="no"
        style={{
          backgroundColor: color ?? theme.colors.brandSolid,
          borderRadius: theme.radii.full,
          height: '100%',
          width: `${progress.percentage}%`
        }}
      />
    </View>
  )
}

export interface LumenAvatarProps extends ViewProps {
  fallback?: string
  label?: string
  ref?: LumenViewRef
  size?: LumenAvatarSize
  source?: ImageSourcePropType
}

export const LumenAvatar = ({
  fallback = '?',
  label,
  ref,
  size = 'md',
  source,
  style,
  ...props
}: LumenAvatarProps): ReactElement => {
  const theme = useLumenTheme()
  const dimension = resolveLumenAvatarSize(size)
  const fontSize = size === 'lg' ? theme.fontSizes.lg : theme.fontSizes.sm

  return (
    <View
      ref={ref}
      {...props}
      accessible={Boolean(label)}
      accessibilityLabel={label}
      accessibilityRole={label ? 'image' : undefined}
      style={[
        {
          alignItems: 'center',
          backgroundColor: theme.colors.surfaceMuted,
          borderColor: theme.colors.line,
          borderRadius: theme.radii.full,
          borderWidth: resolveLumenBorderWidth(theme),
          height: dimension,
          justifyContent: 'center',
          overflow: 'hidden',
          width: dimension
        },
        style
      ]}
    >
      {source ? (
        <Image
          accessibilityElementsHidden
          importantForAccessibility="no"
          resizeMode="cover"
          source={source}
          style={{ height: dimension, width: dimension }}
        />
      ) : (
        <Text
          accessibilityElementsHidden
          importantForAccessibility="no"
          style={{
            color: theme.colors.ink,
            fontSize,
            fontWeight: String(theme.fontWeights.bold) as TextStyle['fontWeight'],
            ...resolveLumenFontFamilyStyle(theme, Platform.OS)
          }}
        >
          {fallback}
        </Text>
      )}
    </View>
  )
}
