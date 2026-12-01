import {
  type ReactElement,
  type ReactNode,
  useId
} from 'react'
import {
  Pressable,
  type PressableProps,
  Text,
  TextInput,
  type TextInputProps,
  type TextStyle,
  useWindowDimensions,
  View,
  type ViewProps } from 'react-native'

import { useLumenAccessibilityAnnouncement } from './accessibility-announcement.js'
import {
  LumenFieldContext,
  type LumenFieldContextValue,
  useLumenFieldContext
} from './field-context.js'
import type { LumenTextInputRef, LumenViewRef } from './native-ref-types.js'
import {
  resolveLumenAriaInvalid,
  resolveLumenButtonOpacity,
  resolveLumenValidationHint
} from './recipes.js'
import { type LumenAlertVariant, resolveLumenAlertColors } from './shared-recipes.js'
import { resolveStatusText } from './theme.js'
import { useLumenTheme } from './theme-context.js'

const resolveOptional = <Value,>(value: Value | undefined, fallback: Value): Value => value ?? fallback

const resolveTextareaBorderColor = (
  invalid: boolean | string | undefined,
  dangerColor: string,
  lineColor: string
): string => invalid ? dangerColor : lineColor

const resolveTextareaDescribedBy = (
  ariaDescribedBy: string | undefined,
  field: LumenFieldContextValue | null
): string | undefined => {
  const inherited = [field?.descriptionId, field?.errorId]
    .filter((entry): entry is string => Boolean(entry))
    .join(' ')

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

const resolveTextareaOpacity = (editable: boolean): number => editable ? 1 : 0.52

const LumenTextareaMessage = ({
  color,
  fontSize,
  message
}: {
  color: string
  fontSize: number
  message: string | undefined
}): ReactElement | null => message ? <Text style={{ color, fontSize }}>{message}</Text> : null

export interface LumenToastProps extends ViewProps {
  action?: ReactNode
  description?: string
  dismissLabel?: string
  onDismiss?: () => void
  ref?: LumenViewRef
  title: string
  variant?: LumenAlertVariant
}

export const LumenToast = ({
  action,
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
  const colors = resolveLumenAlertColors(theme.colors, variant, theme.appearance?.statusText)

  useLumenAccessibilityAnnouncement([title, description].filter(Boolean).join('. '), 'polite')

  return (
    <View
      ref={ref}
      {...props}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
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
        style
      ]}
    >
      <View style={{ flex: 1, gap: theme.spacing.xs }}>
        <Text
          style={{
            color: colors.color,
            fontSize: theme.fontSizes.sm,
            fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight']
          }}
        >
          {title}
        </Text>
        {description ?
          <Text style={{ color: theme.colors.inkSoft, fontSize: theme.fontSizes.xs }}>{description}</Text> :
          null}
      </View>
      {action}
      {onDismiss ?
        (
          <Pressable
            accessibilityLabel={dismissLabel}
            accessibilityRole="button"
            onPress={onDismiss}
            style={({ pressed }) => ({
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: 44,
              minWidth: 44,
              opacity: resolveLumenButtonOpacity(false, pressed),
              padding: theme.spacing.sm
            })}
          >
            <Text style={{ color: colors.color, fontSize: theme.fontSizes.xs }}>×</Text>
          </Pressable>
        ) :
        null}
    </View>
  )
}

export interface LumenTextareaProps extends Omit<
  TextInputProps,
  'multiline' | 'onChangeText' | 'value'
> {
  'aria-describedby'?: string
  'aria-required'?: boolean
  description?: string
  errorMessage?: string
  label: string
  onChangeText: (value: string) => void
  ref?: LumenTextInputRef
  value: string
}

export const LumenTextarea = ({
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
  onChangeText,
  placeholder,
  placeholderTextColor,
  ref,
  style,
  value,
  ...props
}: LumenTextareaProps): ReactElement => {
  const theme = useLumenTheme()
  const field = useLumenFieldContext()
  const validation = resolveTextareaValidation(field, errorMessage, description, accessibilityHint)
  const describedBy = resolveTextareaDescribedBy(ariaDescribedBy, field)

  const supportingColor = resolveTextareaBorderColor(
    errorMessage,
    resolveStatusText(theme, 'danger'),
    theme.colors.inkMuted
  )

  const supportingMessage = resolveOptional(errorMessage, description)

  return (
    <View style={{ gap: theme.spacing.xs }}>
      <Text
        style={{
          color: theme.colors.ink,
          fontSize: theme.fontSizes.sm,
          fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight']
        }}
      >
        {label}
      </Text>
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
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={resolveOptional(placeholderTextColor, theme.colors.inkMuted)}
        style={[
          {
            backgroundColor: theme.colors.surface,
            borderColor: resolveTextareaBorderColor(
              validation.invalid,
              theme.colors.danger,
              theme.colors.line
            ),
            borderRadius: theme.radii.sm,
            borderWidth: 1,
            color: theme.colors.ink,
            fontSize: theme.fontSizes.sm,
            minHeight: 112,
            opacity: resolveTextareaOpacity(editable),
            padding: theme.spacing.md,
            textAlignVertical: 'top'
          },
          style
        ]}
        value={value}
      />
      <LumenTextareaMessage
        color={supportingColor}
        fontSize={theme.fontSizes.xs}
        message={supportingMessage}
      />
    </View>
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
          fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight']
        }}
      >
        {label}
      </Text>
      {onRemove ?
        (
          <Pressable
            accessibilityLabel={removeLabel}
            accessibilityRole="button"
            accessibilityState={{ disabled: isDisabled }}
            disabled={isDisabled}
            hitSlop={6}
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
            <Text style={{ color: theme.colors.inkMuted, fontSize: theme.fontSizes.xs }}>×</Text>
          </Pressable>
        ) :
        null}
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
    opacity: isDisabled ? 0.52 : 1,
    paddingHorizontal: theme.spacing.md
  }

  if (!onPress) {
    return <View ref={ref} {...props} style={[baseStyle, style as ViewProps['style']]}>{content}</View>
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
  description, errorMessage, fieldId, label, required
}: LumenFieldContextSource): LumenFieldContextValue => ({
  ...(description ? { description, descriptionId: `${fieldId}-description` } : {}),
  error: Boolean(errorMessage),
  ...(errorMessage ? { errorId: `${fieldId}-error`, errorMessage } : {}),
  label,
  labelId: `${fieldId}-label`,
  required
})

const requiredFieldLabel = (label: string, required: boolean, requiredLabel: string): string | undefined => required ? `${label}, ${requiredLabel}` : undefined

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

  return (
    <LumenFieldContext value={createLumenFieldContextValue({ description, errorMessage, fieldId, label, required })}>
      <View ref={ref} {...props} style={[{ gap: theme.spacing.sm }, style]}>
        <Text
          accessibilityLabel={requiredFieldLabel(label, required, requiredLabel)}
          nativeID={labelId}
          style={{
            color: theme.colors.ink,
            fontSize: theme.fontSizes.sm,
            fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight']
          }}
        >
          {label}
          {required ? ' *' : ''}
        </Text>
        {description ?
          (
            <Text nativeID={descriptionId} style={{ color: theme.colors.inkMuted, fontSize: theme.fontSizes.xs }}>
              {description}
            </Text>
          ) :
          null}
        {children}
        {errorMessage ?
          (
            <Text
              accessibilityLiveRegion="polite"
              accessibilityRole="alert"
              nativeID={errorId}
              style={{ color: resolveStatusText(theme, 'danger'), fontSize: theme.fontSizes.xs }}
            >
              {errorMessage}
            </Text>
          ) :
          null}
      </View>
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
          gap: theme.spacing.sm
        },
        style
      ]}
    >
      {children}
    </View>
  )
}
