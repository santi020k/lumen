import type { ReactElement, ReactNode } from 'react'
import {
  Platform,
  Pressable,
  Switch,
  type SwitchProps,
  Text,
  TextInput,
  type TextInputProps,
  type TextStyle,
  View,
  type ViewProps
} from 'react-native'

import { useLumenFieldFocus } from './field-context.js'
import { resolveLumenSearchFieldState } from './form-recipes.js'
import type { LumenSwitchRef, LumenTextInputRef, LumenViewRef } from './native-ref-types.js'
import {
  resolveLumenButtonOpacity,
  resolveLumenControlBorderWidth,
  resolveLumenFieldChrome,
  resolveLumenFontFamilyStyle
} from './recipes.js'
import { useLumenTheme } from './theme-context.js'
import { lumenControlMetrics } from './tokens.generated.js'

const resolveSearchValue = <Value,>(value: Value | undefined, fallback: Value): Value => value ?? fallback

export interface LumenToggleProps extends Omit<SwitchProps, 'onValueChange' | 'value'> {
  description?: string
  label: string
  onValueChange: (value: boolean) => void
  ref?: LumenSwitchRef
  showLabel?: boolean
  value: boolean
}

export const LumenToggle = ({
  accessibilityHint,
  description,
  disabled = false,
  label,
  onValueChange,
  ref,
  showLabel = true,
  style,
  value,
  ...props
}: LumenToggleProps): ReactElement => {
  const theme = useLumenTheme()
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)

  return (
    <Pressable
      accessibilityHint={accessibilityHint ?? description}
      accessibilityLabel={label}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      aria-checked={value}
      disabled={disabled}
      onPress={() => {
        if (!disabled) onValueChange(!value)
      }}
      style={{
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.lg,
        minHeight: 44
      }}
    >
      {showLabel ? (
        <View style={{ flex: 1, gap: theme.spacing.xs }}>
          <Text
            style={{
              color: theme.colors.ink,
              fontSize: theme.fontSizes.sm,
              fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
              ...fontFamily
            }}
          >
            {label}
          </Text>
          {description ? (
            <Text style={{ color: theme.colors.inkSoft, fontSize: theme.fontSizes.xs, ...fontFamily }}>
              {description}
            </Text>
          ) : null}
        </View>
      ) : null}
      <Switch
        ref={ref}
        {...props}
        accessibilityElementsHidden
        aria-hidden
        disabled={disabled || Platform.OS === 'web'}
        importantForAccessibility="no-hide-descendants"
        ios_backgroundColor={theme.colors.surfaceStrong}
        pointerEvents="none"
        style={[{ opacity: disabled ? lumenControlMetrics.disabledOpacity : 1 }, style]}
        thumbColor={value ? theme.colors.onBrand : theme.colors.surface}
        trackColor={{ false: theme.colors.surfaceStrong, true: theme.colors.brandSolid }}
        value={value}
      />
    </Pressable>
  )
}

export interface LumenSettingsRowProps extends ViewProps {
  control: ReactNode
  description?: string
  graphic?: ReactNode
  ref?: LumenViewRef
  title: string
}

export const LumenSettingsRow = ({
  control,
  description,
  graphic,
  ref,
  style,
  title,
  ...props
}: LumenSettingsRowProps): ReactElement => {
  const theme = useLumenTheme()
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)

  return (
    <View
      ref={ref}
      {...props}
      style={[
        {
          alignItems: 'center',
          flexDirection: 'row',
          gap: theme.spacing.lg,
          minHeight: 56,
          paddingVertical: theme.spacing.sm
        },
        style
      ]}
    >
      {graphic ? <View>{graphic}</View> : null}
      <View style={{ flex: 1, gap: theme.spacing.xs }}>
        <Text
          style={{
            color: theme.colors.ink,
            fontSize: theme.fontSizes.sm,
            fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
            ...fontFamily
          }}
        >
          {title}
        </Text>
        {description ? (
          <Text style={{ color: theme.colors.inkMuted, fontSize: theme.fontSizes.xs, ...fontFamily }}>
            {description}
          </Text>
        ) : null}
      </View>
      <View>{control}</View>
    </View>
  )
}

export interface LumenSearchFieldProps extends Omit<TextInputProps, 'onChangeText' | 'value'> {
  clearLabel?: string
  graphic?: ReactNode
  onChangeText: (value: string) => void
  prompt?: string
  ref?: LumenTextInputRef
  value: string
}

export const LumenSearchField = ({
  accessibilityState,
  clearLabel = 'Clear search',
  editable = true,
  graphic,
  onBlur,
  onChangeText,
  onFocus,
  placeholder,
  placeholderTextColor,
  prompt = 'Search',
  readOnly = false,
  ref,
  returnKeyType = 'search',
  style,
  value,
  ...props
}: LumenSearchFieldProps): ReactElement => {
  const theme = useLumenTheme()
  const focus = useLumenFieldFocus(onFocus, onBlur)
  const searchState = resolveLumenSearchFieldState(value, editable && !readOnly)
  const chrome = resolveLumenFieldChrome(theme, {
    disabled: !editable,
    focused: focus.focused,
    invalid: false,
    readOnly
  })

  return (
    <View
      style={{
        alignItems: 'center',
        backgroundColor: chrome.backgroundColor,
        borderColor: chrome.borderColor,
        borderRadius: theme.radii.sm,
        borderWidth: resolveLumenControlBorderWidth(theme),
        boxShadow: chrome.boxShadow,
        flexDirection: 'row',
        gap: theme.spacing.sm,
        minHeight: 44,
        paddingLeft: theme.spacing.md,
        paddingRight: theme.spacing.xs
      }}
    >
      {graphic}
      <TextInput
        ref={ref}
        {...props}
        accessibilityLabel={resolveSearchValue(props.accessibilityLabel, prompt)}
        accessibilityState={{ ...accessibilityState, disabled: !editable }}
        editable={editable}
        onBlur={focus.onBlur}
        onChangeText={onChangeText}
        onFocus={focus.onFocus}
        placeholder={resolveSearchValue(placeholder, prompt)}
        placeholderTextColor={resolveSearchValue(placeholderTextColor, theme.colors.inkMuted)}
        // React Native lets a defined `readOnly` override `editable`, so pass it only when set.
        readOnly={readOnly || undefined}
        returnKeyType={returnKeyType}
        style={[
          {
            color: chrome.color,
            flex: 1,
            fontSize: theme.fontSizes.md,
            minHeight: 42,
            paddingVertical: theme.spacing.sm
          },
          resolveLumenFontFamilyStyle(theme, Platform.OS),
          style
        ]}
        value={value}
      />
      {searchState.showClearAction ? (
        <Pressable
          accessibilityLabel={clearLabel}
          accessibilityRole="button"
          hitSlop={4}
          onPress={() => {
            onChangeText('')
          }}
          style={({ pressed }) => ({
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 44,
            minWidth: 44,
            opacity: resolveLumenButtonOpacity(false, pressed),
            paddingHorizontal: theme.spacing.sm
          })}
        >
          <Text
            style={{
              color: theme.colors.inkSoft,
              fontSize: theme.fontSizes.xs,
              fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
              ...resolveLumenFontFamilyStyle(theme, Platform.OS)
            }}
          >
            {clearLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  )
}
