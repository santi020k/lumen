import type { ReactElement, ReactNode } from 'react'
import {
  ActivityIndicator,
  type ActivityIndicatorProps,
  Platform,
  type PressableProps,
  Text,
  TextInput,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  View,
  type ViewProps,
  type ViewStyle
} from 'react-native'

import { LumenBrandGradientFill } from './brand-fill.js'
import { LumenControlContentContext, useLumenControlContentColor } from './control-content-context.js'
import { type LumenFieldContextValue, useLumenFieldContext, useLumenFieldFocus } from './field-context.js'
import { useLumenFieldFrame } from './field-frame-hook.js'
import { LumenFieldFrameLabel } from './field-layout.js'
import { type LumenTextFieldAppearance, lumenMultilineLabelSpace } from './form-look-recipes.js'
import type { LumenActivityIndicatorRef, LumenTextInputRef, LumenTextRef, LumenViewRef } from './native-ref-types.js'
import { LumenActionPressable } from './press-motion.js'
import { useLumenPressedContent } from './pressed-content.js'
import {
  resolveLumenActionAppearance,
  resolveLumenBadgeBrandGradient,
  resolveLumenBadgeColors,
  resolveLumenBadgeOutline,
  resolveLumenButtonSize,
  resolveLumenControlBorderWidth,
  resolveLumenControlMinHeight,
  resolveLumenControlPaddingVertical,
  resolveLumenControlRadius,
  resolveLumenFontFamilyStyle,
  resolveLumenPressableStyle,
  resolveLumenSurfaceColor,
  resolveLumenTextColor,
  resolveLumenTextStyle
} from './recipes.js'
import { useLumenTheme } from './theme-context.js'
import {
  resolveLumenToolbarButtonContainer,
  resolveLumenToolbarButtonLabel,
  resolveLumenToolbarHitSlop,
  resolveLumenToolbarSeparatorStyle,
  useLumenToolbarScope
} from './toolbar-context.js'

export type LumenTextTone = 'danger' | 'default' | 'muted' | 'soft' | 'success' | 'warning'
export type LumenTextVariant = 'body' | 'caption' | 'label' | 'title' | 'display' | 'headline' | 'titleSm'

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
  const heading = variant === 'display' || variant === 'headline' || variant === 'titleSm'

  const color =
    tone === 'default'
      ? (contentColor ?? theme.colors.ink)
      : resolveLumenTextColor(theme.colors, tone, theme.appearance?.statusText)

  return (
    <Text
      accessibilityRole={heading ? 'header' : undefined}
      ref={ref}
      {...props}
      style={[{ color }, resolveLumenTextStyle(theme, variant, Platform.OS), style]}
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
    <View ref={ref} {...props} style={[{ backgroundColor, borderRadius: radiusValue, padding: paddingValue }, style]} />
  )
}

/**
 * Action hierarchy. `outline` is a bordered surface action, like web `.ui-button--outline`; `quiet`
 * is the borderless ghost action.
 */
export type LumenButtonIntent = 'danger' | 'outline' | 'primary' | 'quiet' | 'secondary' | 'success'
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
  /** Opt in to theme spring feedback on press and release. */
  pressMotion?: 'none' | 'spring'
  ref?: LumenViewRef
  size?: LumenControlSize
  tone?: LumenButtonTone
}

export const LumenButton = ({
  accessibilityState,
  children,
  disabled = false,
  hitSlop,
  intent = 'primary',
  loading = false,
  onPressIn,
  onPressOut,
  pressMotion,
  ref,
  size,
  style,
  tone,
  ...props
}: LumenButtonProps): ReactElement => {
  const theme = useLumenTheme()
  const toolbar = useLumenToolbarScope()
  const action = { disabled, intent, loading, tone }
  // The label follows the press so an outline action's label turns brand with its border.
  const isDisabled = disabled || loading
  const press = useLumenPressedContent(onPressIn, onPressOut, isDisabled)
  const colors = resolveLumenActionAppearance(theme, { ...action, pressed: press.pressed })
  // Inside a toolbar, a button without an explicit size takes the compact toolbar size.
  const compact = toolbar !== null && size === undefined

  const dimensions = compact
    ? { container: resolveLumenToolbarButtonContainer(), label: resolveLumenToolbarButtonLabel(intent === 'quiet') }
    : resolveLumenButtonSize(theme, size ?? 'md')
  const borderWidth = resolveLumenControlBorderWidth(theme)
  // react-native-web reads `aria-busy`, not `accessibilityState`, so a loading action reports both.
  const busy = loading || (props['aria-busy'] ?? accessibilityState?.busy ?? false)

  return (
    <LumenActionPressable
      ref={ref}
      {...props}
      hitSlop={hitSlop ?? (compact ? resolveLumenToolbarHitSlop(Platform.OS, toolbar.orientation) : undefined)}
      pressed={press.pressed}
      spring={pressMotion === 'spring'}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      accessibilityRole="button"
      accessibilityState={{
        ...accessibilityState,
        busy,
        disabled: isDisabled
      }}
      aria-busy={busy || undefined}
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
            flexDirection: 'row',
            gap: theme.spacing.sm,
            justifyContent: 'center',
            opacity: appearance.opacity
          },
          appearance.shadow,
          dimensions.container,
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
    </LumenActionPressable>
  )
}

export interface LumenTextFieldProps extends TextInputProps {
  /**
   * Frame style: `outlined`, `filled` or `minimal` (a bottom line only). Unset keeps the surrounding
   * `LumenFormAppearance` look, which is `outlined` by default. A field inside a joined field set keeps the set's
   * cell frame.
   */
  appearance?: LumenTextFieldAppearance
  'aria-describedby'?: string
  'aria-required'?: boolean
  error?: boolean
  ref?: LumenTextInputRef
  size?: LumenControlSize
}

const hasExplicitLumenTextFieldLabel = (
  props: Pick<LumenTextFieldProps, 'accessibilityLabel' | 'accessibilityLabelledBy' | 'aria-label' | 'aria-labelledby'>
): boolean =>
  [props.accessibilityLabel, props.accessibilityLabelledBy, props['aria-label'], props['aria-labelledby']].some(
    value => value !== undefined
  )

const resolveLumenTextFieldDescribedBy = (
  ariaDescribedBy: string | undefined,
  field: LumenFieldContextValue | null
): string | undefined => {
  const inheritedDescription = [field?.descriptionId, field?.errorId]
    .filter((value): value is string => Boolean(value))
    .join(' ')

  return ariaDescribedBy ?? (inheritedDescription || undefined)
}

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

interface LumenTextFieldControlProps extends LumenTextFieldProps {
  /** Decoration drawn inside the field frame before the text, such as a search icon. */
  leading?: ReactNode
  /** A control drawn inside the field frame after the text, such as a visibility toggle. */
  trailing?: ReactNode
}

const LumenTextFieldControl = ({
  appearance,
  'aria-describedby': ariaDescribedBy,
  'aria-required': ariaRequired,
  accessibilityState,
  editable = true,
  error = false,
  leading,
  onBlur,
  onFocus,
  placeholderTextColor,
  readOnly = false,
  ref,
  size = 'md',
  style,
  trailing,
  ...props
}: LumenTextFieldControlProps): ReactElement => {
  const theme = useLumenTheme()
  const field = useLumenFieldContext()
  const focus = useLumenFieldFocus(onFocus, onBlur)
  const accessibility = resolveLumenTextFieldAccessibility(props, field, ariaRequired)
  const describedBy = resolveLumenTextFieldDescribedBy(ariaDescribedBy, field)
  const isInvalid = error || (field?.error ?? false)

  const frame = useLumenFieldFrame(
    { disabled: !editable, focused: focus.focused, invalid: isInvalid, readOnly },
    resolveLumenControlMinHeight(size),
    appearance
  )

  const container = { ...frame.container, minHeight: frame.minHeight } satisfies ViewStyle

  // Field text is 16pt at every size, matching web touch fields and avoiding browser zoom on focus.
  const text = {
    color: frame.color,
    fontSize: theme.fontSizes.md,
    paddingHorizontal: frame.inset,
    paddingVertical: resolveLumenControlPaddingVertical(theme)
  } satisfies TextStyle

  // Accessories and an inside label need a frame around the input.
  const framed = leading !== undefined || trailing !== undefined || frame.hostsLabel
  const paddingEnd = trailing === undefined ? frame.inset : 0
  const paddingStart = leading === undefined ? frame.inset : frame.prefixGap
  const multiline = props.multiline ?? false
  const labelSpace = multiline && frame.insideLabel !== null ? lumenMultilineLabelSpace : frame.labelSpace

  // Inside an accessory frame the text keeps the field inset only on sides without an accessory.
  const framedText = {
    color: frame.color,
    ...(frame.hostsLabel ? {} : { flex: 1 }),
    fontSize: theme.fontSizes.md,
    minHeight: frame.contentMinHeight,
    paddingEnd,
    paddingStart,
    paddingVertical: resolveLumenControlPaddingVertical(theme),
    ...labelSpace
  } satisfies TextStyle

  const input = (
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
      onBlur={focus.onBlur}
      onFocus={focus.onFocus}
      placeholderTextColor={placeholderTextColor ?? theme.colors.inkMuted}
      // React Native lets a defined `readOnly` override `editable`, so pass it only when set.
      readOnly={readOnly || undefined}
      style={[framed ? framedText : { ...container, ...text }, resolveLumenFontFamilyStyle(theme, Platform.OS), style]}
    />
  )

  if (!framed) return input

  return (
    <View style={{ ...container, alignItems: 'center', flexDirection: 'row' }}>
      {leading === undefined ? null : (
        <View style={{ marginStart: frame.inset, ...(frame.labelShift > 0 ? { paddingTop: frame.labelShift } : {}) }}>
          {leading}
        </View>
      )}
      {frame.hostsLabel ? (
        <View style={{ flex: 1, minWidth: 0 }}>
          <LumenFieldFrameLabel end={paddingEnd} multiline={multiline} start={paddingStart}>
            {frame.insideLabel}
          </LumenFieldFrameLabel>
          {input}
        </View>
      ) : (
        input
      )}
      {/* The accessory keeps its full touch target by overlapping the frame's own border. */}
      {trailing === undefined ? null : <View style={{ marginVertical: -frame.container.borderWidth }}>{trailing}</View>}
    </View>
  )
}

export const LumenTextField = (props: LumenTextFieldProps): ReactElement => <LumenTextFieldControl {...props} />

/**
 * A text field with accessories inside its frame. Internal to the package: the password field uses
 * it for its visibility toggle and Autocomplete for its search icon; it is not re-exported from the
 * public entry points.
 */
export const LumenAccessoryTextField = (
  props: LumenTextFieldProps & { leading?: ReactNode; trailing?: ReactNode }
): ReactElement => <LumenTextFieldControl {...props} />

/**
 * Badge emphasis. `soft` (the default) tints the surface; `solid` fills with the brand or tone, like
 * web `.ui-badge--default`; `outline` keeps only the edge and label, like web `.ui-badge--outline`.
 */
export type LumenBadgeVariant = 'outline' | 'soft' | 'solid'

export interface LumenBadgeProps extends ViewProps {
  children: ReactNode
  ref?: LumenViewRef
  tone?: 'accent' | 'danger' | 'neutral' | 'success' | 'warning'
  variant?: LumenBadgeVariant
}

export const LumenBadge = ({
  children,
  ref,
  style,
  tone = 'neutral',
  variant = 'soft',
  ...props
}: LumenBadgeProps): ReactElement => {
  const theme = useLumenTheme()
  const colors = resolveLumenBadgeColors(theme, tone, variant)
  const outline = resolveLumenBadgeOutline(theme)
  const gradient = resolveLumenBadgeBrandGradient(theme, tone, variant)
  // Offset themes outline badges with the line; otherwise the gradient runs under a transparent edge.
  const outlined = outline.container.borderColor !== undefined

  return (
    <View
      ref={ref}
      {...props}
      style={[
        {
          alignSelf: 'flex-start',
          backgroundColor: colors.backgroundColor,
          borderColor: gradient ? 'transparent' : colors.borderColor,
          borderRadius: theme.radii.full,
          borderWidth: 1,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.xs
        },
        outline.container,
        style
      ]}
    >
      {gradient ? (
        <LumenBrandGradientFill
          borderWidth={outlined ? resolveLumenControlBorderWidth(theme) : 1}
          coverBorder={!outlined}
          gradient={gradient}
          radius={theme.radii.full}
        />
      ) : null}
      <Text
        style={[
          { color: colors.color, fontSize: theme.fontSizes.xs, fontWeight: outline.fontWeight },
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
  orientation: orientationProp,
  ref,
  style,
  ...props
}: LumenDividerProps): ReactElement => {
  const theme = useLumenTheme()
  const toolbar = useLumenToolbarScope()
  // Inside a toolbar a divider runs across the toolbar's axis by default, between groups of controls.
  const orientation = orientationProp ?? (toolbar?.orientation === 'horizontal' ? 'vertical' : 'horizontal')

  return (
    <View
      ref={ref}
      accessibilityElementsHidden
      importantForAccessibility="no"
      {...props}
      style={[
        { backgroundColor: theme.colors.line },
        orientation === 'vertical' ? { alignSelf: 'stretch', flexShrink: 0, width: 1 } : { height: 1 },
        toolbar ? resolveLumenToolbarSeparatorStyle(toolbar.orientation, orientation) : null,
        style
      ]}
    />
  )
}
