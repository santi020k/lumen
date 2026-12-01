import {
  type ReactElement,
  type ReactNode
} from 'react'
import {
  ActivityIndicator,
  type ActivityIndicatorProps,
  type ColorValue,
  Platform,
  Pressable,
  type PressableProps,
  Text,
  TextInput,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  View,
  type ViewProps
} from 'react-native'

import { LumenControlContentContext, useLumenControlContentColor } from './control-content-context.js'
import {
  type LumenFieldContextValue,
  useLumenFieldContext
} from './field-context.js'
import type {
  LumenActivityIndicatorRef,
  LumenTextInputRef,
  LumenTextRef,
  LumenViewRef
} from './native-ref-types.js'
import {
  resolveLumenBadgeOutline,
  resolveLumenButtonColors,
  resolveLumenButtonOpacity,
  resolveLumenButtonSize,
  resolveLumenControlBorderWidth,
  resolveLumenControlMinHeight,
  resolveLumenControlPaddingVertical,
  resolveLumenControlRadius,
  resolveLumenFontFamilyStyle,
  resolveLumenPressableStyle,
  resolveLumenShadowStyle,
  resolveLumenSurfaceColor,
  resolveLumenTextColor,
  resolveLumenTextStyle
} from './recipes.js'
import { useLumenTheme } from './theme-context.js'

export type LumenTextTone =
  | 'danger' |
  'default' |
  'muted' |
  'soft' |
  'success' |
  'warning'
export type LumenTextVariant = 'body' | 'caption' | 'label' | 'title'

export interface LumenTextProps extends TextProps {
  ref?: LumenTextRef
  tone?: LumenTextTone
  variant?: LumenTextVariant
}

export const LumenText = ({
  ref,
  style,
  tone = 'default',
  variant = 'body',
  ...props
}: LumenTextProps): ReactElement => {
  const theme = useLumenTheme()
  const contentColor = useLumenControlContentColor()

  const color = tone === 'default' ?
    contentColor ?? theme.colors.ink :
    resolveLumenTextColor(theme.colors, tone, theme.appearance?.statusText)

  return (
    <Text
      ref={ref}
      {...props}
      style={[
        { color },
        resolveLumenTextStyle(theme, variant, Platform.OS),
        variant === 'title' && theme.appearance?.serifHeadings && { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif' },
        style
      ]}
    />
  )
}

export type LumenSurfacePadding = 'lg' | 'md' | 'none' | 'sm' | 'xl'
export type LumenSurfaceRadius = '2xl' | '3xl' | 'lg' | 'md' | 'none' | 'sm' | 'xl'
export type LumenSurfaceTone = 'canvas' | 'muted' | 'strong' | 'surface'

export interface LumenSurfaceProps extends ViewProps {
  padding?: LumenSurfacePadding
  radius?: LumenSurfaceRadius
  ref?: LumenViewRef
  tone?: LumenSurfaceTone
}

export const LumenSurface = ({
  padding = 'md',
  radius = 'md',
  ref,
  style,
  tone = 'surface',
  ...props
}: LumenSurfaceProps): ReactElement => {
  const theme = useLumenTheme()
  const backgroundColor = resolveLumenSurfaceColor(theme, tone)
  const paddingValue = padding === 'none' ? 0 : theme.spacing[padding]
  const radiusValue = radius === 'none' ? 0 : theme.radii[radius]

  return (
    <View
      ref={ref}
      {...props}
      style={[{ backgroundColor, borderRadius: radiusValue, padding: paddingValue }, style]}
    />
  )
}

export type LumenButtonIntent = 'danger' | 'primary' | 'quiet' | 'secondary' | 'success'
export type LumenButtonTone = 'danger' | 'success'
export type LumenControlSize = 'lg' | 'md' | 'sm'
export type LumenIconSize = 'lg' | 'md' | 'sm'

export interface LumenSpinnerProps extends ActivityIndicatorProps {
  decorative?: boolean
  ref?: LumenActivityIndicatorRef
}

const hiddenSpinnerAccessibility = {
  'aria-hidden': true,
  accessibilityElementsHidden: true,
  accessibilityLabel: undefined,
  accessibilityRole: undefined,
  importantForAccessibility: 'no'
} satisfies ActivityIndicatorProps

export const LumenSpinner = ({
  accessibilityLabel = 'Loading',
  accessibilityRole = 'progressbar',
  color,
  decorative = false,
  ref,
  ...props
}: LumenSpinnerProps): ReactElement => {
  const theme = useLumenTheme()
  const contentColor = useLumenControlContentColor()

  return (
    <ActivityIndicator
      ref={ref}
      {...props}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityRole}
      {...(decorative && hiddenSpinnerAccessibility)}
      color={color ?? contentColor ?? theme.colors.brand}
    />
  )
}

export interface LumenButtonProps extends Omit<PressableProps, 'children'> {
  children: ReactNode
  intent?: LumenButtonIntent
  loading?: boolean
  ref?: LumenViewRef
  size?: LumenControlSize
  tone?: LumenButtonTone
}

export const LumenButton = ({
  accessibilityState,
  children,
  disabled = false,
  intent = 'primary',
  loading = false,
  ref,
  size = 'md',
  style,
  tone,
  ...props
}: LumenButtonProps): ReactElement => {
  const theme = useLumenTheme()
  const colors = resolveLumenButtonColors(theme.colors, intent, theme.appearance, tone)
  const dimensions = resolveLumenButtonSize(theme, size)
  const isDisabled = disabled || loading
  // Offset themes draw actions as graphic outlines with a hard shadow that settles on press.
  const outlined = theme.appearance?.elevation === 'offset' && intent !== 'quiet'

  return (
    <Pressable
      ref={ref}
      {...props}
      accessibilityRole="button"
      accessibilityState={{
        ...accessibilityState,
        busy: loading,
        disabled: isDisabled
      }}
      disabled={isDisabled}
      style={state => [
        {
          alignItems: 'center',
          backgroundColor: colors.backgroundColor,
          borderColor: outlined ? theme.colors.line : colors.borderColor,
          borderRadius: resolveLumenControlRadius(theme),
          borderWidth: resolveLumenControlBorderWidth(theme),
          flexDirection: 'row',
          gap: theme.spacing.sm,
          justifyContent: 'center',
          opacity: resolveLumenButtonOpacity(isDisabled, state.pressed)
        },
        outlined && !state.pressed && resolveLumenShadowStyle(theme, 'sm'),
        dimensions.container,
        resolveLumenPressableStyle(style, state)
      ]}
    >
      {loading ? <LumenSpinner decorative color={colors.color} size="small" /> : null}
      <Text
        style={[
          {
            color: colors.color,
            fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight']
          },
          resolveLumenFontFamilyStyle(theme, Platform.OS),
          dimensions.label
        ]}
      >
        <LumenControlContentContext value={colors.color}>{children}</LumenControlContentContext>
      </Text>
    </Pressable>
  )
}

export interface LumenTextFieldProps extends TextInputProps {
  'aria-describedby'?: string
  'aria-required'?: boolean
  error?: boolean
  ref?: LumenTextInputRef
  size?: LumenControlSize
}

const hasExplicitLumenTextFieldLabel = (
  props: Pick<LumenTextFieldProps, 'accessibilityLabel' | 'accessibilityLabelledBy' | 'aria-label' | 'aria-labelledby'>
): boolean => [
  props.accessibilityLabel,
  props.accessibilityLabelledBy,
  props['aria-label'],
  props['aria-labelledby']
].some(value => value !== undefined)

const resolveLumenTextFieldDescribedBy = (
  ariaDescribedBy: string | undefined,
  field: LumenFieldContextValue | null
): string | undefined => {
  const inheritedDescription = [field?.descriptionId, field?.errorId]
    .filter((value): value is string => Boolean(value))
    .join(' ')

  return ariaDescribedBy ?? (inheritedDescription || undefined)
}

const resolveLumenTextFieldFontSize = (
  size: LumenControlSize,
  mediumFontSize: number,
  smallFontSize: number
): number => size === 'lg' ? mediumFontSize : smallFontSize

const resolveLumenTextFieldBorderColor = (
  isInvalid: boolean,
  dangerColor: ColorValue,
  lineColor: ColorValue
): ColorValue => isInvalid ? dangerColor : lineColor

const resolveLumenTextFieldOpacity = (editable: boolean): number => editable ? 1 : 0.52

interface LumenTextFieldAccessibility {
  label: string | undefined
  labelledBy: string | undefined
  required: boolean | undefined
}

const resolveLumenTextFieldAccessibility = (
  props: LumenTextFieldProps,
  field: LumenFieldContextValue | null,
  ariaRequired: boolean | undefined
): LumenTextFieldAccessibility => {
  const hasExplicitLabel = hasExplicitLumenTextFieldLabel(props)

  return {
    label: hasExplicitLabel ? props.accessibilityLabel : field?.label,
    labelledBy: hasExplicitLabel ? props['aria-labelledby'] : field?.labelId,
    required: ariaRequired ?? field?.required
  }
}

export const LumenTextField = ({
  'aria-describedby': ariaDescribedBy,
  'aria-required': ariaRequired,
  accessibilityState,
  editable = true,
  error = false,
  placeholderTextColor,
  ref,
  size = 'md',
  style,
  ...props
}: LumenTextFieldProps): ReactElement => {
  const theme = useLumenTheme()
  const field = useLumenFieldContext()
  const minHeight = resolveLumenControlMinHeight(size)
  const fontSize = resolveLumenTextFieldFontSize(size, theme.fontSizes.md, theme.fontSizes.sm)
  const accessibility = resolveLumenTextFieldAccessibility(props, field, ariaRequired)
  const describedBy = resolveLumenTextFieldDescribedBy(ariaDescribedBy, field)
  const isInvalid = error || (field?.error ?? false)

  return (
    <TextInput
      ref={ref}
      {...props}
      accessibilityLabel={accessibility.label}
      accessibilityState={{
        ...accessibilityState,
        disabled: !editable
      }}
      aria-describedby={describedBy}
      aria-invalid={isInvalid || undefined}
      aria-labelledby={accessibility.labelledBy}
      aria-required={accessibility.required}
      editable={editable}
      placeholderTextColor={placeholderTextColor ?? theme.colors.inkMuted}
      style={[
        {
          backgroundColor: theme.colors.surface,
          borderColor: resolveLumenTextFieldBorderColor(
            isInvalid,
            theme.colors.danger,
            theme.colors.line
          ),
          borderRadius: theme.radii.sm,
          borderWidth: resolveLumenControlBorderWidth(theme),
          color: theme.colors.ink,
          fontSize,
          minHeight,
          opacity: resolveLumenTextFieldOpacity(editable),
          paddingHorizontal: theme.spacing.md,
          paddingVertical: resolveLumenControlPaddingVertical(theme)
        },
        resolveLumenFontFamilyStyle(theme, Platform.OS),
        style
      ]}
    />
  )
}

export interface LumenBadgeProps extends ViewProps {
  children: ReactNode
  ref?: LumenViewRef
  tone?: 'accent' | 'danger' | 'neutral' | 'success' | 'warning'
}

export const LumenBadge = ({
  children,
  ref,
  style,
  tone = 'neutral',
  ...props
}: LumenBadgeProps): ReactElement => {
  const theme = useLumenTheme()
  const color = tone === 'neutral' ? theme.colors.inkSoft : theme.colors[tone]
  const textColor = tone === 'neutral' || tone === 'accent' ? color : theme.appearance?.statusText ?? color
  const backgroundColor = tone === 'neutral' ? theme.colors.surfaceMuted : `${color}1F`
  const outline = resolveLumenBadgeOutline(theme)

  return (
    <View
      ref={ref}
      {...props}
      style={[
        {
          alignSelf: 'flex-start',
          backgroundColor,
          borderRadius: theme.radii.full,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.xs
        },
        outline.container,
        style
      ]}
    >
      <Text
        style={[
          { color: textColor, fontSize: theme.fontSizes.xs, fontWeight: outline.fontWeight },
          resolveLumenFontFamilyStyle(theme, Platform.OS)
        ]}
      >
        {children}
      </Text>
    </View>
  )
}

export interface LumenDividerProps extends ViewProps {
  orientation?: 'horizontal' | 'vertical'
  ref?: LumenViewRef
}

export const LumenDivider = ({
  orientation = 'horizontal',
  ref,
  style,
  ...props
}: LumenDividerProps): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View
      ref={ref}
      accessibilityElementsHidden
      importantForAccessibility="no"
      {...props}
      style={[
        { backgroundColor: theme.colors.line },
        orientation === 'vertical' ? { alignSelf: 'stretch', flexShrink: 0, width: 1 } : { height: 1 },
        style
      ]}
    />
  )
}
