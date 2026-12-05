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

import { LumenBrandGradientFill } from './brand-fill.js'
import { useLumenFieldFocus } from './field-context.js'
import { lumenSwitchMetrics, resolveLumenSearchFieldState, resolveLumenSwitchColors } from './form-recipes.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import { LumenStaticIconButton } from './icon-primitives.js'
import type { LumenSwitchRef, LumenTextInputRef, LumenViewRef } from './native-ref-types.js'
import {
  resolveLumenBorderWidth,
  resolveLumenCardBorderColor,
  resolveLumenControlBorderWidth,
  resolveLumenFieldChrome,
  resolveLumenFontFamilyStyle,
  resolveLumenShadowStyle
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

/**
 * react-native-web draws its switch thumb taller than the track and grays a disabled thumb, so the
 * web renderer draws the Lumen switch itself. The row stays the single interactive switch.
 */
const LumenWebSwitchVisual = ({
  disabled,
  style,
  value
}: {
  disabled: boolean
  style: SwitchProps['style']
  value: boolean
}): ReactElement => {
  const theme = useLumenTheme()
  const colors = resolveLumenSwitchColors(theme, value)
  const borderWidth = resolveLumenControlBorderWidth(theme)
  // The checked track takes the brand gradient under a transparent edge; a disabled track stays solid.
  const gradient = value && !disabled ? theme.appearance?.brandGradient : undefined

  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[
        {
          alignItems: 'center',
          backgroundColor: colors.track,
          borderColor: gradient ? 'transparent' : colors.trackBorder,
          borderRadius: theme.radii.full,
          borderWidth,
          flexDirection: 'row',
          height: lumenSwitchMetrics.trackHeight,
          // Flex alignment mirrors the knob in right-to-left layouts without reading the direction.
          justifyContent: value ? 'flex-end' : 'flex-start',
          opacity: disabled ? lumenControlMetrics.disabledOpacity : 1,
          paddingHorizontal: (lumenSwitchMetrics.trackHeight - 2 * borderWidth - lumenSwitchMetrics.knob) / 2,
          width: lumenSwitchMetrics.trackWidth
        },
        style
      ]}
    >
      {gradient ? (
        <LumenBrandGradientFill borderWidth={borderWidth} coverBorder gradient={gradient} radius={theme.radii.full} />
      ) : null}
      <View
        style={[
          {
            backgroundColor: colors.knob,
            borderRadius: theme.radii.full,
            height: lumenSwitchMetrics.knob,
            width: lumenSwitchMetrics.knob
          },
          colors.knobShadow ? resolveLumenShadowStyle(theme, 'sm') : null
        ]}
      />
    </View>
  )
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
  // Keep the real Switch on web for the existing ref and SwitchProps contract. Its custom visual
  // covers it; the outer Pressable remains the only interactive and accessible control.
  const control = (
    <Switch
      ref={ref}
      {...props}
      accessibilityElementsHidden
      aria-hidden
      disabled={disabled || Platform.OS === 'web'}
      importantForAccessibility="no-hide-descendants"
      ios_backgroundColor={theme.colors.surfaceStrong}
      pointerEvents="none"
      style={
        Platform.OS === 'web'
          ? { height: '100%', left: 0, opacity: 0, position: 'absolute', top: 0, width: '100%' }
          : [{ opacity: disabled ? lumenControlMetrics.disabledOpacity : 1 }, style]
      }
      thumbColor={value ? theme.colors.onBrand : theme.colors.surface}
      trackColor={{ false: theme.colors.surfaceStrong, true: theme.colors.brandSolid }}
      value={value}
    />
  )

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
      {Platform.OS === 'web' ? (
        <View>
          <LumenWebSwitchVisual disabled={disabled} style={style} value={value} />
          {control}
        </View>
      ) : (
        control
      )}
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
