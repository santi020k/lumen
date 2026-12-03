import { Children, type ReactElement, type ReactNode } from 'react'
import {
  Platform,
  Pressable,
  StyleSheet,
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
import { LumenGlyphIcon } from './glyph-icon.js'
import { LumenStaticIconButton } from './icon-primitives.js'
import type { LumenSwitchRef, LumenTextInputRef, LumenViewRef } from './native-ref-types.js'
import {
  resolveLumenBorderWidth,
  resolveLumenCardBorderColor,
  resolveLumenControlBorderWidth,
  resolveLumenFieldChrome,
  resolveLumenFontFamilyStyle
} from './recipes.js'
import { LumenSearchIconGraphic } from './static-icons/search.generated.js'
import { LumenXIconGraphic } from './static-icons/x.generated.js'
import { useLumenTheme } from './theme-context.js'
import { lumenControlMetrics } from './tokens.generated.js'

const resolveSearchValue = <Value,>(value: Value | undefined, fallback: Value): Value => value ?? fallback

const searchIconSize = 16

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

export interface LumenSettingsGroupProps extends ViewProps {
  children: ReactNode
  ref?: LumenViewRef
}

/** Optional frame for settings rows; each control keeps its own accessible label and focus. */
export const LumenSettingsGroup = ({ children, ref, style, ...props }: LumenSettingsGroupProps): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View
      ref={ref}
      {...props}
      style={[
        {
          backgroundColor: theme.colors.surface,
          borderColor: resolveLumenCardBorderColor(theme),
          borderRadius: theme.radii.lg,
          borderWidth: resolveLumenBorderWidth(theme),
          overflow: 'hidden',
          paddingHorizontal: theme.spacing.lg
        },
        style
      ]}
    >
      {Children.map(Children.toArray(children), (child, index) => (
        <View
          style={
            index > 0
              ? { borderTopColor: resolveLumenCardBorderColor(theme), borderTopWidth: StyleSheet.hairlineWidth }
              : undefined
          }
        >
          {child}
        </View>
      ))}
    </View>
  )
}

export interface LumenSettingsRowProps extends ViewProps {
  control: ReactNode
  description?: string
  graphic?: ReactNode
  ref?: LumenViewRef
  title: string
}

// Web `.ui-settings-row`: a 15pt semibold label at 1.4 over a 13pt muted description at 1.45, in a
// row at least 56pt tall with 12pt vertical padding.
const settingsLabelSize = 15
const settingsDescriptionSize = 13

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
          paddingVertical: theme.spacing.md
        },
        style
      ]}
    >
      {graphic ? <View>{graphic}</View> : null}
      <View style={{ flex: 1, gap: theme.spacing.xs }}>
        <Text
          style={{
            color: theme.colors.ink,
            fontSize: settingsLabelSize,
            fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
            lineHeight: Math.round(settingsLabelSize * 1.4),
            ...fontFamily
          }}
        >
          {title}
        </Text>
        {description ? (
          <Text
            style={{
              color: theme.colors.inkMuted,
              fontSize: settingsDescriptionSize,
              lineHeight: Math.round(settingsDescriptionSize * 1.45),
              ...fontFamily
            }}
          >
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
        paddingEnd: theme.spacing.xs,
        paddingStart: theme.spacing.md
      }}
    >
      {graphic === undefined ? (
        <LumenGlyphIcon color={theme.colors.inkMuted} icon={LumenSearchIconGraphic} size={searchIconSize} />
      ) : (
        graphic
      )}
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
        <LumenStaticIconButton
          icon={LumenXIconGraphic}
          label={clearLabel}
          onPress={() => {
            onChangeText('')
          }}
          size="sm"
        />
      ) : null}
    </View>
  )
}
