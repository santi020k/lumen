import { Children, createContext, isValidElement, type ReactElement, type ReactNode, use } from 'react'
import {
  I18nManager,
  Platform,
  Pressable,
  type PressableProps,
  StyleSheet,
  Switch,
  type SwitchProps,
  Text,
  TextInput,
  type TextInputProps,
  type TextStyle,
  View,
  type ViewProps,
  type ViewStyle
} from 'react-native'

import { LumenBrandGradientFill } from './brand-fill.js'
import { useLumenFieldFocus } from './field-context.js'
import { useLumenFieldFrame } from './field-frame-hook.js'
import { LumenFieldFrameLabel } from './field-layout.js'
import {
  type LumenToggleAppearance,
  resolveLumenSearchFieldState,
  resolveLumenSwitchColors,
  resolveLumenSwitchGlyphColor,
  resolveLumenSwitchMetrics
} from './form-recipes.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import { LumenStaticIconButton } from './icon-primitives.js'
import type { LumenSwitchRef, LumenTextInputRef, LumenViewRef } from './native-ref-types.js'
import { resolveLumenFocusRingStyle } from './overlay-recipes.js'
import { adaptLumenViewKeyDown, useLumenPressableInteraction } from './pressable-interaction.js'
import {
  resolveLumenBorderWidth,
  resolveLumenCardBorderColor,
  resolveLumenControlBorderWidth,
  resolveLumenFontFamilyStyle,
  resolveLumenShadowStyle
} from './recipes.js'
import { LumenCheckIconGraphic } from './static-icons/check.generated.js'
import { LumenChevronRightIconGraphic } from './static-icons/chevron-right.generated.js'
import { LumenSearchIconGraphic } from './static-icons/search.generated.js'
import { LumenXIconGraphic } from './static-icons/x.generated.js'
import { resolveLumenListRowBackground } from './structured-recipes.js'
import type { LumenTheme } from './theme.js'
import { useLumenTheme } from './theme-context.js'
import { lumenControlMetrics } from './tokens.generated.js'

const resolveSearchValue = <Value,>(value: Value | undefined, fallback: Value): Value => value ?? fallback

const searchIconSize = 16
const searchFieldMinHeight = 44

export interface LumenToggleProps extends Omit<SwitchProps, 'onValueChange' | 'value'> {
  /**
   * Switch style: `standard` (default, the platform switch on iOS and Android), `compact` or `icon`. `compact` and
   * `icon` draw the Lumen switch on every platform; the hidden `Switch` still receives `ref`.
   */
  appearance?: LumenToggleAppearance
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
  appearance,
  disabled,
  style,
  value
}: {
  appearance: LumenToggleAppearance
  disabled: boolean
  style: SwitchProps['style']
  value: boolean
}): ReactElement => {
  const theme = useLumenTheme()
  const colors = resolveLumenSwitchColors(theme, value)
  const metrics = resolveLumenSwitchMetrics(appearance)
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
          height: metrics.trackHeight,
          // Flex alignment mirrors the knob in right-to-left layouts without reading the direction.
          justifyContent: value ? 'flex-end' : 'flex-start',
          opacity: disabled ? lumenControlMetrics.disabledOpacity : 1,
          paddingHorizontal: (metrics.trackHeight - 2 * borderWidth - metrics.knob) / 2,
          width: metrics.trackWidth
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
            alignItems: 'center',
            backgroundColor: colors.knob,
            borderRadius: theme.radii.full,
            height: metrics.knob,
            justifyContent: 'center',
            width: metrics.knob
          },
          colors.knobShadow ? resolveLumenShadowStyle(theme, 'sm') : null
        ]}
      >
        {metrics.glyph > 0 ? (
          <LumenGlyphIcon
            color={resolveLumenSwitchGlyphColor(theme, value)}
            icon={value ? LumenCheckIconGraphic : LumenXIconGraphic}
            size={metrics.glyph}
            strokeWidth={3}
          />
        ) : null}
      </View>
    </View>
  )
}

export const LumenToggle = ({
  accessibilityHint,
  appearance = 'standard',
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
  const drawn = Platform.OS === 'web' || appearance !== 'standard'
  // Keep the real Switch on web for the existing ref and SwitchProps contract. Its custom visual
  // covers it; the outer Pressable remains the only interactive and accessible control.
  const control = (
    <Switch
      ref={ref}
      {...props}
      accessibilityElementsHidden
      aria-hidden
      disabled={disabled || drawn}
      importantForAccessibility="no-hide-descendants"
      ios_backgroundColor={theme.colors.surfaceStrong}
      pointerEvents="none"
      style={
        drawn
          ? { height: '100%', left: 0, opacity: 0, position: 'absolute', top: 0, width: '100%' }
          : [{ opacity: disabled ? lumenControlMetrics.disabledOpacity : 1 }, style]
      }
      thumbColor={resolveLumenSwitchColors(theme, value).knob}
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
      {drawn ? (
        <View>
          <LumenWebSwitchVisual appearance={appearance} disabled={disabled} style={style} value={value} />
          {control}
        </View>
      ) : (
        control
      )}
    </Pressable>
  )
}

/** Present while a row renders inside a settings group; `divided` rows draw the hairline above them. */
interface LumenSettingsRowPlacement {
  divided: boolean
}

const LumenSettingsRowPlacementContext = createContext<LumenSettingsRowPlacement | null>(null)

export interface LumenSettingsRowProps extends ViewProps {
  /** A trailing control, or a short value such as the current choice of a navigation row. */
  control?: ReactNode
  description?: string
  graphic?: ReactNode
  /**
   * Makes the row one navigation button, such as one that opens a detail screen, with a trailing chevron,
   * pressed and hover fills, and the Lumen focus ring on web. Its control should then be a value, not
   * another control.
   */
  onPress?: PressableProps['onPress']
  ref?: LumenViewRef
  title: string
}

// Web `.ui-settings-row`: a 15pt semibold label at 1.4 over a 13pt muted description at 1.45, in a
// row at least 56pt tall with 12pt vertical padding.
const settingsLabelSize = 15
const settingsDescriptionSize = 13
const settingsRowMinHeight = 56
const settingsChevronSize = 16

interface LumenSettingsRowContentProps {
  control: ReactNode
  description: string | undefined
  divided: boolean
  graphic: ReactNode
  navigates: boolean
  title: string
}

/**
 * The leading graphic sits beside a body that carries the copy, the control and, between grouped rows, the
 * hairline. Starting the hairline at the body insets it to the text, past the graphic, as native grouped
 * lists do.
 */
const LumenSettingsRowContent = ({
  control,
  description,
  divided,
  graphic,
  navigates,
  title
}: LumenSettingsRowContentProps): ReactElement => {
  const theme = useLumenTheme()
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)

  return (
    <>
      {graphic ? <View style={{ justifyContent: 'center' }}>{graphic}</View> : null}
      <View
        style={[
          {
            alignItems: 'center',
            flex: 1,
            flexDirection: 'row',
            gap: theme.spacing.lg,
            minHeight: settingsRowMinHeight,
            paddingVertical: theme.spacing.md
          },
          divided
            ? { borderTopColor: resolveLumenCardBorderColor(theme), borderTopWidth: StyleSheet.hairlineWidth }
            : null
        ]}
      >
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
        {control ? <View>{control}</View> : null}
        {navigates ? (
          <LumenGlyphIcon
            color={theme.colors.inkMuted}
            icon={LumenChevronRightIconGraphic}
            size={settingsChevronSize}
            style={I18nManager.isRTL ? { transform: [{ scaleX: -1 }] } : undefined}
          />
        ) : null}
      </View>
    </>
  )
}

// Grouped rows pad themselves, so a pressed fill reaches the group's edges; a standalone row keeps the
// surrounding layout's inset and rounds its fill instead.
const resolveSettingsRowFrame = (theme: LumenTheme, grouped: boolean): ViewStyle => ({
  alignItems: 'stretch',
  borderRadius: grouped ? 0 : theme.radii.md,
  flexDirection: 'row',
  gap: theme.spacing.lg,
  paddingHorizontal: grouped ? theme.spacing.lg : 0
})

type LumenPressableSettingsRowProps = Omit<LumenSettingsRowProps, 'onPress' | 'ref'> & {
  onPress: NonNullable<PressableProps['onPress']>
  placement: LumenSettingsRowPlacement | null
  ref: LumenViewRef | undefined
}

const LumenPressableSettingsRow = ({
  accessibilityRole = 'button',
  control,
  description,
  graphic,
  onBlur,
  onFocus,
  onKeyDown,
  placement,
  ref,
  style,
  title,
  ...props
}: LumenPressableSettingsRowProps): ReactElement => {
  const theme = useLumenTheme()
  const interaction = useLumenPressableInteraction({ onBlur, onFocus }, false)

  return (
    <Pressable
      ref={ref}
      {...props}
      {...adaptLumenViewKeyDown(onKeyDown)}
      accessibilityRole={accessibilityRole}
      onBlur={interaction.onBlur}
      onFocus={interaction.onFocus}
      onHoverIn={interaction.onHoverIn}
      onHoverOut={interaction.onHoverOut}
      style={({ pressed }) => [
        resolveSettingsRowFrame(theme, placement !== null),
        {
          backgroundColor: resolveLumenListRowBackground(theme.colors, {
            active: pressed || interaction.hovered,
            selected: false
          })
        },
        resolveLumenFocusRingStyle(theme, interaction.focusVisible, -lumenControlMetrics.focusRingWidth),
        style
      ]}
    >
      <LumenSettingsRowContent
        control={control}
        description={description}
        divided={placement?.divided ?? false}
        graphic={graphic}
        navigates
        title={title}
      />
    </Pressable>
  )
}

export const LumenSettingsRow = ({
  control,
  description,
  graphic,
  onPress,
  ref,
  style,
  title,
  ...props
}: LumenSettingsRowProps): ReactElement => {
  const theme = useLumenTheme()
  const placement = use(LumenSettingsRowPlacementContext)

  if (onPress) {
    return (
      <LumenPressableSettingsRow
        ref={ref}
        {...props}
        control={control}
        {...(description !== undefined && { description })}
        graphic={graphic}
        onPress={onPress}
        placement={placement}
        style={style}
        title={title}
      />
    )
  }

  return (
    <View ref={ref} {...props} style={[resolveSettingsRowFrame(theme, placement !== null), style]}>
      <LumenSettingsRowContent
        control={control}
        description={description}
        divided={placement?.divided ?? false}
        graphic={graphic}
        navigates={false}
        title={title}
      />
    </View>
  )
}

export interface LumenSettingsGroupProps extends ViewProps {
  children: ReactNode
  ref?: LumenViewRef
}

/**
 * Optional frame for settings rows; each control keeps its own accessible label and focus. Settings rows
 * draw the hairline between them, inset to their text; any other child gets a full-width hairline.
 */
export const LumenSettingsGroup = ({ children, ref, style, ...props }: LumenSettingsGroupProps): ReactElement => {
  const theme = useLumenTheme()
  const line = resolveLumenCardBorderColor(theme)

  return (
    <View
      ref={ref}
      {...props}
      style={[
        {
          backgroundColor: theme.colors.surface,
          borderColor: line,
          borderRadius: theme.radii.lg,
          borderWidth: resolveLumenBorderWidth(theme),
          overflow: 'hidden'
        },
        style
      ]}
    >
      {Children.toArray(children).map((child, index) =>
        isValidElement(child) && child.type === LumenSettingsRow ? (
          <LumenSettingsRowPlacementContext key={child.key ?? index} value={{ divided: index > 0 }}>
            {child}
          </LumenSettingsRowPlacementContext>
        ) : (
          <View
            key={isValidElement(child) ? (child.key ?? index) : index}
            style={[
              { paddingHorizontal: theme.spacing.lg },
              index > 0 ? { borderTopColor: line, borderTopWidth: StyleSheet.hairlineWidth } : null
            ]}
          >
            {child}
          </View>
        )
      )}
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
  const frame = useLumenFieldFrame(
    { disabled: !editable, focused: focus.focused, invalid: false, readOnly },
    searchFieldMinHeight
  )

  const icon =
    graphic === undefined ? (
      <LumenGlyphIcon color={theme.colors.inkMuted} icon={LumenSearchIconGraphic} size={searchIconSize} />
    ) : (
      graphic
    )

  return (
    <View
      style={{
        ...frame.container,
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.sm,
        minHeight: frame.minHeight,
        paddingEnd: theme.spacing.xs,
        paddingStart: frame.inset
      }}
    >
      <LumenFieldFrameLabel end={frame.inset} start={frame.inset}>
        {frame.insideLabel}
      </LumenFieldFrameLabel>
      {frame.labelShift > 0 && icon !== null ? <View style={{ paddingTop: frame.labelShift }}>{icon}</View> : icon}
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
            color: frame.color,
            flex: 1,
            fontSize: theme.fontSizes.md,
            minHeight: frame.minHeight - 2,
            paddingVertical: theme.spacing.sm,
            ...frame.labelSpace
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
