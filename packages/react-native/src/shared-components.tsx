import { createContext, type ReactElement, type ReactNode, use, useId, useLayoutEffect, useRef, useState } from 'react'
import {
  Animated,
  type ColorValue,
  Easing,
  Image,
  type ImageSourcePropType,
  Platform,
  type PressableProps,
  Text,
  type TextProps,
  type TextStyle,
  View,
  type ViewProps
} from 'react-native'
import { Circle, Defs, Pattern, Rect, Svg } from 'react-native-svg'

import { LumenBrandGradientFill } from './brand-fill.js'
import { LumenPressableCard } from './card-press-motion.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import type { LumenIconGraphic } from './icon-primitives.js'
import { useLumenIncreasedContrast } from './increased-contrast.js'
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
import { useLumenReducedMotion } from './reduced-motion.js'
import {
  type LumenAlertVariant,
  type LumenAvatarSize,
  type LumenCardVariant,
  resolveLumenAlertIconColor,
  resolveLumenAvatarSize,
  resolveLumenCardColors,
  resolveLumenCardHalftone,
  resolveLumenInlineAlertColors,
  resolveLumenProgressValue,
  resolveLumenSurfacePadding,
  resolveLumenSurfaceRadius
} from './shared-recipes.js'
import { LumenCircleCheckIconGraphic } from './static-icons/circle-check.generated.js'
import { LumenCircleXIconGraphic } from './static-icons/circle-x.generated.js'
import { LumenInfoIconGraphic } from './static-icons/info.generated.js'
import { LumenTriangleExclamationPointIconGraphic } from './static-icons/triangle-exclamation-point.generated.js'
import { hasLumenDotsTreatments } from './theme.js'
import { useLumenTheme } from './theme-context.js'
import { lumenEasings } from './tokens.generated.js'

/**
 * The Dots halftone edge, drawn behind the card content at its top inside edge. It is absolutely
 * positioned, so the card layout doesn't change, and hidden from assistive technology and touch.
 * Increased contrast drops it.
 */
const LumenCardHalftoneLayer = ({ innerRadius }: { innerRadius: number }): ReactElement | null => {
  const theme = useLumenTheme()
  const increasedContrast = useLumenIncreasedContrast()
  const id = `lumen-card-halftone-${useId().replaceAll(':', '')}`
  const halftone = resolveLumenCardHalftone(theme, 'default', increasedContrast)

  if (!halftone) return null

  const { band, color, diameter, pitch, rows } = halftone

  return (
    <View
      accessibilityElementsHidden
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={{
        borderTopLeftRadius: innerRadius,
        borderTopRightRadius: innerRadius,
        // Tall enough for the corner curve, so dots follow the card's rounded top edge.
        height: Math.max(band, innerRadius),
        left: 0,
        overflow: 'hidden',
        position: 'absolute',
        right: 0,
        top: 0
      }}
    >
      <Svg height={band} pointerEvents="none" width="100%">
        <Defs>
          {rows.map((row, index) => (
            <Pattern height={pitch} id={`${id}-${index}`} key={row.y} patternUnits="userSpaceOnUse" width={pitch}>
              <Circle cx={pitch / 2} cy={pitch / 2} fill={color} fillOpacity={row.opacity} r={diameter / 2} />
            </Pattern>
          ))}
        </Defs>
        {rows.map((row, index) => (
          <Rect fill={`url(#${id}-${index})`} height={pitch} key={row.y} width="100%" y={row.y - pitch / 2} />
        ))}
      </Svg>
    </View>
  )
}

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
  const borderRadius = resolveLumenSurfaceRadius(theme, radius)
  const borderWidth = resolveLumenBorderWidth(theme)
  // Only standard cards in the Dots theme mount the halftone and its contrast listener.
  const halftone =
    variant === 'default' && hasLumenDotsTreatments(theme) ? (
      <LumenCardHalftoneLayer innerRadius={Math.max(0, borderRadius - borderWidth)} />
    ) : null

  const cardStyle = {
    backgroundColor: colors.backgroundColor,
    borderColor: colors.borderColor,
    borderRadius,
    borderWidth,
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
        {halftone}
        {children}
      </View>
    )
  }

  return (
    <LumenPressableCard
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
      {halftone}
      {children}
    </LumenPressableCard>
  )
}

export interface LumenAlertProps extends ViewProps {
  children: ReactNode
  /**
   * The leading status icon. Defaults to the variant's icon (info, circle-check,
   * triangle-exclamation-point or circle-x); pass another static icon graphic, or `false` to omit it.
   */
  icon?: LumenIconGraphic | false
  ref?: LumenViewRef
  variant?: LumenAlertVariant
}

interface LumenAlertContentColors {
  description: ColorValue
  foreground: ColorValue
}

const LumenAlertColorContext = createContext<LumenAlertContentColors | null>(null)

const alertIcons: Record<LumenAlertVariant, LumenIconGraphic> = {
  default: LumenInfoIconGraphic,
  destructive: LumenCircleXIconGraphic,
  success: LumenCircleCheckIconGraphic,
  warning: LumenTriangleExclamationPointIconGraphic
}

// Web alert icons are 16pt and sit 3pt down so they center on the 20pt title line.
const alertIconSize = 16
const alertTitleLineHeight = 20
const alertIconOffset = (alertTitleLineHeight - alertIconSize) / 2

export const LumenAlert = ({
  children,
  icon,
  ref,
  style,
  variant = 'default',
  ...props
}: LumenAlertProps): ReactElement => {
  const theme = useLumenTheme()
  const colors = resolveLumenInlineAlertColors(theme.colors, variant)
  const graphic = icon === false ? null : (icon ?? alertIcons[variant])

  return (
    <View
      ref={ref}
      {...props}
      style={[
        {
          alignItems: 'flex-start',
          backgroundColor: colors.backgroundColor,
          borderColor: colors.borderColor,
          borderRadius: theme.radii.md,
          borderWidth: 1,
          flexDirection: 'row',
          gap: theme.spacing.md,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md
        },
        // Tone alerts sit flat in the page; the neutral alert keeps the small resting shadow, like web.
        variant === 'default' && resolveLumenShadowStyle(theme, 'sm'),
        style
      ]}
    >
      {graphic ? (
        <LumenGlyphIcon
          color={resolveLumenAlertIconColor(theme.colors, variant)}
          icon={graphic}
          size={alertIconSize}
          style={{ marginTop: alertIconOffset }}
        />
      ) : null}
      <View style={{ flex: 1, gap: theme.spacing.xs, minWidth: 0 }}>
        <LumenAlertColorContext value={{ description: theme.colors.inkSoft, foreground: colors.color }}>
          {children}
        </LumenAlertColorContext>
      </View>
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
          fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
          lineHeight: alertTitleLineHeight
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

// Only the fill moves. Assistive technology reads the target as soon as it changes.
const useProgressWidth = (percentage: number, duration: number): Animated.AnimatedInterpolation<string> => {
  const reduced = useLumenReducedMotion()
  const target = useRef(percentage)
  const [fill] = useState(() => {
    const value = new Animated.Value(percentage)

    return { value, width: value.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }) }
  })

  useLayoutEffect(() => {
    const changed = target.current !== percentage

    target.current = percentage

    if (!changed || reduced || duration <= 0) {
      fill.value.setValue(percentage)
      return
    }

    const animation = Animated.timing(fill.value, {
      duration,
      easing: Easing.bezier(...lumenEasings.standard),
      toValue: percentage,
      useNativeDriver: false
    })

    animation.start()

    return () => {
      animation.stop()
    }
  }, [duration, fill, percentage, reduced])

  return fill.width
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
  const width = useProgressWidth(progress.percentage, theme.durations.standard)
  // A custom color replaces the brand fill, so only the default fill takes the theme's gradient.
  const gradient = color === undefined ? theme.appearance?.brandGradient : undefined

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
      <Animated.View
        importantForAccessibility="no"
        style={{
          backgroundColor: color ?? theme.colors.brandSolid,
          borderRadius: theme.radii.full,
          height: '100%',
          width
        }}
      >
        {gradient && progress.percentage > 0 ? (
          <LumenBrandGradientFill gradient={gradient} radius={theme.radii.full} />
        ) : null}
      </Animated.View>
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
