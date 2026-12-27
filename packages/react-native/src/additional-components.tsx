import { type ReactElement, type ReactNode, useId } from 'react'
import {
  Platform,
  Pressable,
  type PressableProps,
  Text,
  TextInput,
  type TextInputProps,
  type TextStyle,
  useWindowDimensions,
  View,
  type ViewProps
} from 'react-native'

import { useLumenAccessibilityAnnouncement } from './accessibility-announcement.js'
import {
  LumenFieldContext,
  type LumenFieldContextValue,
  useLumenFieldContext,
  useLumenFieldFocus
} from './field-context.js'
import { useLumenFieldFrame } from './field-frame-hook.js'
import { LumenFieldFrameLabel, LumenFieldLayout } from './field-layout.js'
import { lumenFieldLabelMetrics, lumenMultilineLabelSpace } from './form-look-recipes.js'
import { LumenStaticIcon, LumenStaticIconButton } from './icon-primitives.js'
import type { LumenTextInputRef, LumenViewRef } from './native-ref-types.js'
import {
  resolveLumenAriaInvalid,
  resolveLumenButtonOpacity,
  resolveLumenFontFamilyStyle,
  resolveLumenShadowStyle,
  resolveLumenValidationHint
} from './recipes.js'
import { type LumenAlertVariant, resolveLumenAlertColors } from './shared-recipes.js'
import { LumenXIconGraphic } from './static-icons/x.generated.js'
import { resolveStatusText } from './theme.js'
import { useLumenTheme } from './theme-context.js'
import { lumenControlMetrics } from './tokens.generated.js'
import { lumenToolbarMetrics, useLumenToolbarScope } from './toolbar-context.js'

const resolveOptional = <Value,>(value: Value | undefined, fallback: Value): Value => value ?? fallback

const resolveTextareaSupportingColor = (
  errorMessage: string | undefined,
  dangerColor: string,
  mutedColor: string
): string => (errorMessage ? dangerColor : mutedColor)

const resolveTextareaDescribedBy = (
  ariaDescribedBy: string | undefined,
  field: LumenFieldContextValue | null
): string | undefined => {
  const inherited = [field?.descriptionId, field?.errorId].filter((entry): entry is string => Boolean(entry)).join(' ')

  return ariaDescribedBy ?? (inherited || undefined)
}

const resolveTextareaValidation = (
  field: LumenFieldContextValue | null,
  errorMessage: string | undefined,
  description: string | undefined,
  hint: string | undefined
) => {
  const error = errorMessage ?? field?.errorMessage

  return {
    hint: resolveLumenValidationHint(error, description ?? field?.description, hint),
    invalid: Boolean(error || field?.error)
  }
}

const LumenTextareaMessage = ({
  color,
  fontSize,
  message
}: {
  color: string
  fontSize: number
  message: string | undefined
}): ReactElement | null => {
  const theme = useLumenTheme()

  return message ? (
    <Text style={[{ color, fontSize }, resolveLumenFontFamilyStyle(theme, Platform.OS)]}>{message}</Text>
  ) : null
}

/** How a toast reaches assistive technology: wait for a pause, interrupt, or stay silent. */
export type LumenToastAnnouncement = 'assertive' | 'off' | 'polite'

type LumenToastRoleProps = Pick<ViewProps, 'accessibilityLiveRegion' | 'accessibilityRole' | 'role'>

/**
 * Without `announce` a toast keeps its alert role and polite live region. With it, the web uses the matching
 * ARIA role (status, alert, or a plain group when silent) and native platforms set the live region.
 */
const resolveLumenToastRole = (announce: LumenToastAnnouncement | undefined): LumenToastRoleProps => {
  if (announce === undefined) return { accessibilityLiveRegion: 'polite', accessibilityRole: 'alert' }

  if (announce === 'off') return { accessibilityLiveRegion: 'none', ...(Platform.OS === 'web' && { role: 'group' }) }

  if (Platform.OS === 'web')
    return { accessibilityLiveRegion: announce, role: announce === 'polite' ? 'status' : 'alert' }

  return { accessibilityLiveRegion: announce, accessibilityRole: 'alert' }
}

export interface LumenToastProps extends ViewProps {
  action?: ReactNode
  /** Announcement politeness. Omit it for the default polite alert; `off` makes the toast silent. */
  announce?: LumenToastAnnouncement
  description?: string
  dismissLabel?: string
  onDismiss?: () => void
  ref?: LumenViewRef
  title: string
  variant?: LumenAlertVariant
}

export const LumenToast = ({
  action,
  announce,
  description,
  dismissLabel = 'Dismiss',
  onDismiss,
  ref,
  style,
  title,
  variant = 'default',
  ...props
}: LumenToastProps): ReactElement => {
  const theme = useLumenTheme()
  const colors = resolveLumenAlertColors(theme.colors, variant)
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)

  useLumenAccessibilityAnnouncement([title, description].filter(Boolean).join('. '), announce ?? 'polite')

  return (
    <View
      ref={ref}
      {...props}
      {...resolveLumenToastRole(announce)}
      style={[
        {
          alignItems: 'center',
          backgroundColor: colors.backgroundColor,
          borderColor: colors.borderColor,
          borderRadius: theme.radii.md,
          borderWidth: 1,
          flexDirection: 'row',
          gap: theme.spacing.md,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md
        },
        // Toasts float above content on the large resting shadow in every tone.
        resolveLumenShadowStyle(theme, 'lg'),
        style
      ]}
    >
      <View style={{ flex: 1, gap: theme.spacing.xs }}>
        <Text
          style={{
            color: colors.color,
            fontSize: theme.fontSizes.sm,
            fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
            ...fontFamily
          }}
        >
          {title}
        </Text>
        {description ? (
          <Text style={{ color: theme.colors.inkSoft, fontSize: theme.fontSizes.xs, ...fontFamily }}>
            {description}
          </Text>
        ) : null}
      </View>
      {action}
      {onDismiss ? (
        <LumenStaticIconButton icon={LumenXIconGraphic} label={dismissLabel} onPress={onDismiss} size="sm" />
      ) : null}
    </View>
  )
}

export interface LumenTextareaProps extends Omit<TextInputProps, 'multiline' | 'onChangeText' | 'value'> {
  'aria-describedby'?: string
  'aria-required'?: boolean
  description?: string
  errorMessage?: string
  label: string
  onChangeText: (value: string) => void
  ref?: LumenTextInputRef
  value: string
}

const textareaMinHeight = 112

const LumenTextareaControl = ({
  accessibilityHint,
  accessibilityLabel,
  accessibilityState,
  'aria-describedby': ariaDescribedBy,
  'aria-required': ariaRequired,
  description,
  editable = true,
  errorMessage,
  label,
  numberOfLines = 4,
  onBlur,
  onChangeText,
  onFocus,
  placeholder,
  placeholderTextColor,
  readOnly = false,
  ref,
  style,
  value,
  ...props
}: LumenTextareaProps): ReactElement => {
  const theme = useLumenTheme()
  const field = useLumenFieldContext()
  const focus = useLumenFieldFocus(onFocus, onBlur)
  const validation = resolveTextareaValidation(field, errorMessage, description, accessibilityHint)
  const describedBy = resolveTextareaDescribedBy(ariaDescribedBy, field)
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)

  const frame = useLumenFieldFrame(
    { disabled: !editable, focused: focus.focused, invalid: validation.invalid, readOnly },
    textareaMinHeight
  )

  const text = {
    color: frame.color,
    fontSize: theme.fontSizes.md,
    padding: theme.spacing.md,
    ...(frame.inset === theme.spacing.md ? {} : { paddingHorizontal: frame.inset }),
    textAlignVertical: 'top'
  } satisfies TextStyle

  const input = (
    <TextInput
      ref={ref}
      {...props}
      accessibilityHint={validation.hint}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ ...accessibilityState, disabled: !editable }}
      aria-describedby={describedBy}
      aria-invalid={resolveLumenAriaInvalid(validation.invalid)}
      aria-required={ariaRequired ?? field?.required}
      editable={editable}
      multiline
      numberOfLines={numberOfLines}
      onBlur={focus.onBlur}
      onChangeText={onChangeText}
      onFocus={focus.onFocus}
      placeholder={placeholder}
      placeholderTextColor={resolveOptional(placeholderTextColor, theme.colors.inkMuted)}
      // React Native lets a defined `readOnly` override `editable`, so pass it only when set.
      readOnly={readOnly || undefined}
      style={[
        frame.hostsLabel
          ? { ...text, ...lumenMultilineLabelSpace, flexGrow: 1 }
          : { ...frame.container, ...text, minHeight: textareaMinHeight },
        fontFamily,
        style
      ]}
      value={value}
    />
  )

  if (!frame.hostsLabel) return input

  return (
    <View style={{ ...frame.container, minHeight: lumenFieldLabelMetrics.insideMultilineMinHeight }}>
      <LumenFieldFrameLabel end={frame.inset} multiline start={frame.inset}>
        {frame.insideLabel}
      </LumenFieldFrameLabel>
      {input}
    </View>
  )
}

export const LumenTextarea = (props: LumenTextareaProps): ReactElement => {
  const theme = useLumenTheme()
  const { description, errorMessage, label } = props
  const message = resolveOptional(errorMessage, description)

  const color = resolveTextareaSupportingColor(errorMessage, resolveStatusText(theme, 'danger'), theme.colors.inkMuted)

  return (
    <LumenFieldLayout
      error={message ? <LumenTextareaMessage color={color} fontSize={theme.fontSizes.xs} message={message} /> : null}
      gap={theme.spacing.xs}
      label={caption => (
        <Text
          numberOfLines={caption ? 1 : undefined}
          style={{
            color: theme.colors.ink,
            fontSize: theme.fontSizes.sm,
            fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
            ...resolveLumenFontFamilyStyle(theme, Platform.OS),
            ...caption
          }}
        >
          {label}
        </Text>
      )}
    >
      <LumenTextareaControl {...props} />
    </LumenFieldLayout>
  )
}

export interface LumenChipProps extends Omit<PressableProps, 'children'> {
  label: string
  onRemove?: () => void
  ref?: LumenViewRef
  removeLabel?: string
  selected?: boolean
}

export const LumenChip = ({
  disabled = false,
  label,
  onPress,
  onRemove,
  ref,
  removeLabel = `Remove ${label}`,
  selected = false,
  style,
  ...props
}: LumenChipProps): ReactElement => {
  const theme = useLumenTheme()
  const isDisabled = disabled

  const content = (
    <>
      <Text
        style={{
          color: selected ? theme.colors.brand : theme.colors.inkSoft,
          fontSize: theme.fontSizes.xs,
          fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
          ...resolveLumenFontFamilyStyle(theme, Platform.OS)
        }}
      >
        {label}
      </Text>
      {onRemove ? (
        <Pressable
          accessibilityLabel={removeLabel}
          accessibilityRole="button"
          accessibilityState={{ disabled: isDisabled }}
          disabled={isDisabled}
          // The 24pt control reaches the 44pt touch target through its slop.
          hitSlop={10}
          onPress={event => {
            event.stopPropagation()

            onRemove()
          }}
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 24,
            minWidth: 24
          }}
        >
          <LumenStaticIcon color={theme.colors.inkMuted} decorative icon={LumenXIconGraphic} size="sm" />
        </Pressable>
      ) : null}
    </>
  )

  const baseStyle = {
    alignItems: 'center' as const,
    alignSelf: 'flex-start' as const,
    backgroundColor: selected ? theme.colors.brandSoft : theme.colors.surfaceMuted,
    borderColor: selected ? theme.colors.brand : theme.colors.line,
    borderRadius: theme.radii.full,
    borderWidth: 1,
    flexDirection: 'row' as const,
    gap: theme.spacing.xs,
    minHeight: 32,
    opacity: isDisabled ? lumenControlMetrics.disabledOpacity : 1,
    paddingHorizontal: theme.spacing.md
  }

  if (!onPress) {
    return (
      <View ref={ref} {...props} style={[baseStyle, style as ViewProps['style']]}>
        {content}
      </View>
    )
  }

  return (
    <Pressable
      ref={ref}
      {...props}
      accessibilityRole="button"
      accessibilityState={{ ...props.accessibilityState, disabled: isDisabled, selected }}
      disabled={isDisabled}
      onPress={onPress}
      style={state => [
        baseStyle,
        { opacity: resolveLumenButtonOpacity(isDisabled, state.pressed) },
        typeof style === 'function' ? style(state) : style
      ]}
    >
      {content}
    </Pressable>
  )
}

export interface LumenFieldGroupProps extends ViewProps {
  children: ReactNode
  description?: string
  errorMessage?: string
  label: string
  ref?: LumenViewRef
  required?: boolean
  /** Localized spoken description of a required field. */
  requiredLabel?: string
}

interface LumenFieldContextSource {
  description: string | undefined
  errorMessage: string | undefined
  fieldId: string
  label: string
  required: boolean
}

const createLumenFieldContextValue = ({
  description,
  errorMessage,
  fieldId,
  label,
  required
}: LumenFieldContextSource): LumenFieldContextValue => ({
  ...(description ? { description, descriptionId: `${fieldId}-description` } : {}),
  error: Boolean(errorMessage),
  ...(errorMessage ? { errorId: `${fieldId}-error`, errorMessage } : {}),
  label,
  labelId: `${fieldId}-label`,
  required
})

const requiredFieldLabel = (label: string, required: boolean, requiredLabel: string): string | undefined =>
  required ? `${label}, ${requiredLabel}` : undefined

export const LumenFieldGroup = ({
  children,
  description,
  errorMessage,
  label,
  ref,
  required = false,
  requiredLabel = 'required',
  style,
  ...props
}: LumenFieldGroupProps): ReactElement => {
  const theme = useLumenTheme()
  const fieldId = useId().replaceAll(':', '')
  const labelId = `${fieldId}-label`
  const descriptionId = description ? `${fieldId}-description` : undefined
  const errorId = errorMessage ? `${fieldId}-error` : undefined
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)

  return (
    <LumenFieldContext value={createLumenFieldContextValue({ description, errorMessage, fieldId, label, required })}>
      <LumenFieldLayout
        ref={ref}
        {...props}
        description={
          description ? (
            <Text
              nativeID={descriptionId}
              style={{ color: theme.colors.inkMuted, fontSize: theme.fontSizes.xs, ...fontFamily }}
            >
              {description}
            </Text>
          ) : null
        }
        error={
          errorMessage ? (
            <Text
              accessibilityLiveRegion="polite"
              accessibilityRole="alert"
              nativeID={errorId}
              style={{ color: resolveStatusText(theme, 'danger'), fontSize: theme.fontSizes.xs, ...fontFamily }}
            >
              {errorMessage}
            </Text>
          ) : null
        }
        gap={theme.spacing.sm}
        label={caption => (
          <Text
            accessibilityLabel={requiredFieldLabel(label, required, requiredLabel)}
            nativeID={labelId}
            numberOfLines={caption ? 1 : undefined}
            style={{
              color: theme.colors.ink,
              fontSize: theme.fontSizes.sm,
              fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
              ...fontFamily,
              ...caption
            }}
          >
            {label}
            {required ? ' *' : ''}
          </Text>
        )}
        style={style}
      >
        {children}
      </LumenFieldLayout>
    </LumenFieldContext>
  )
}

export type LumenButtonGroupOrientation = 'horizontal' | 'vertical'

export interface LumenButtonGroupProps extends ViewProps {
  children: ReactNode
  orientation?: LumenButtonGroupOrientation
  ref?: LumenViewRef
}

export const LumenButtonGroup = ({
  children,
  orientation = 'horizontal',
  ref,
  style,
  ...props
}: LumenButtonGroupProps): ReactElement => {
  const theme = useLumenTheme()
  const toolbar = useLumenToolbarScope()
  const { fontScale } = useWindowDimensions()
  const horizontal = orientation === 'horizontal' && fontScale < 2

  return (
    <View
      ref={ref}
      {...props}
      style={[
        {
          alignItems: horizontal ? 'center' : 'stretch',
          flexDirection: horizontal ? 'row' : 'column',
          flexWrap: horizontal ? 'wrap' : 'nowrap',
          // Inside a toolbar grouped controls sit 2pt apart like the rest of the toolbar.
          gap: toolbar ? lumenToolbarMetrics.controlGap : theme.spacing.sm
        },
        style
      ]}
    >
      {children}
    </View>
  )
}
