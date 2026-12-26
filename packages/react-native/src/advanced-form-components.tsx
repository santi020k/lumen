import {
  isLumenDecimalInBounds,
  type LumenDecimalDraft,
  type LumenDecimalOptions,
  normalizeLumenNumericOTP,
  parseLumenDecimalDraft,
  stepLumenDecimalDraft
} from '@santi020k/lumen-core/native-input'
import { Fragment, type ReactElement, useState } from 'react'
import { Platform, ScrollView, Text, type TextInputProps, type TextStyle, View } from 'react-native'

import { LumenFieldGroup } from './additional-components.js'
import { LumenUnframedField } from './field-layout.js'
import { useLumenFieldAppearance, useLumenFieldCell, useLumenInsideLabels } from './form-appearance-context.js'
import { LumenAccessoryTextField, LumenButton, LumenTextField } from './foundation-primitives.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import { LumenStaticIconButton } from './icon-primitives.js'
import { LumenListBoxOptionRow, LumenListBoxPanel, LumenListBoxStatus } from './list-box.js'
import type { LumenTextInputRef } from './native-ref-types.js'
import {
  lumenOTPMetrics,
  resolveLumenOTPActiveIndex,
  resolveLumenOTPCellAppearance,
  resolveLumenOTPCellLook,
  resolveLumenOTPGroups
} from './otp-recipes.js'
import { resolveLumenControlBorderWidth, resolveLumenFontFamilyStyle, withLumenAlpha } from './recipes.js'
import { LumenEyeIconGraphic } from './static-icons/eye.generated.js'
import { LumenEyeOffIconGraphic } from './static-icons/eye-off.generated.js'
import { LumenMinusIconGraphic } from './static-icons/minus.generated.js'
import { LumenPlusIconGraphic } from './static-icons/plus.generated.js'
import { LumenSearchIconGraphic } from './static-icons/search.generated.js'
import { useLumenTheme } from './theme-context.js'

interface ControlledFieldProps extends Omit<TextInputProps, 'editable' | 'onChangeText' | 'value'> {
  description?: string
  enabled?: boolean
  errorMessage?: string
  label: string
  onValueChange: (value: string) => void
  readOnly?: boolean
  ref?: LumenTextInputRef
  value: string
}

const isEditable = (enabled?: boolean, readOnly?: boolean): boolean => (enabled ?? true) && !(readOnly ?? false)

// Disabled and read-only fields look different, so the native field receives each state separately.
const fieldEditableProps = (enabled?: boolean, readOnly?: boolean) => ({
  editable: enabled ?? true,
  readOnly: readOnly ?? false
})

const fieldGroupProps = (label: string, description?: string, errorMessage?: string) => ({
  ...(description === undefined ? {} : { description }),
  ...(errorMessage === undefined ? {} : { errorMessage }),
  label
})

export interface LumenPasswordFieldProps
  extends Omit<ControlledFieldProps, 'secureTextEntry' | 'textContentType' | 'autoComplete'> {
  hideLabel?: string
  newPassword?: boolean
  showLabel?: string
}

const LumenPasswordFieldControl = ({
  description,
  enabled,
  errorMessage,
  hideLabel = 'Hide password',
  label,
  newPassword = false,
  onBlur,
  onValueChange,
  readOnly,
  ref,
  showLabel = 'Show password',
  value,
  ...props
}: LumenPasswordFieldProps): ReactElement => {
  const [revealed, setRevealed] = useState(false)
  const editable = isEditable(enabled, readOnly)
  const visible = editable && revealed

  return (
    <LumenFieldGroup {...fieldGroupProps(label, description, errorMessage)}>
      <LumenAccessoryTextField
        {...(ref ? { ref } : {})}
        {...props}
        {...fieldEditableProps(enabled, readOnly)}
        autoCapitalize="none"
        autoComplete={newPassword ? 'new-password' : 'current-password'}
        autoCorrect={false}
        onBlur={event => {
          setRevealed(false)

          onBlur?.(event)
        }}
        onChangeText={proposal => {
          if (editable) onValueChange(proposal)
        }}
        secureTextEntry={!visible}
        textContentType={newPassword ? 'newPassword' : 'password'}
        trailing={
          <LumenStaticIconButton
            disabled={!editable}
            icon={visible ? LumenEyeOffIconGraphic : LumenEyeIconGraphic}
            label={visible ? hideLabel : showLabel}
            onPress={() => {
              if (editable) setRevealed(current => !current)
            }}
            size="sm"
          />
        }
        value={value}
      />
    </LumenFieldGroup>
  )
}

export const LumenPasswordField = (props: LumenPasswordFieldProps): ReactElement => (
  <LumenPasswordFieldControl key={`${props.enabled ?? true}-${props.readOnly ?? false}`} {...props} />
)

export interface LumenInputOTPProps
  extends Omit<
    ControlledFieldProps,
    'autoComplete' | 'keyboardType' | 'maxLength' | 'secureTextEntry' | 'textContentType'
  > {
  length?: number
  /** Spoken hint for the expected code length; localize it. Defaults to `"6-digit code"`. */
  lengthLabel?: (length: number) => string
  masked?: boolean
  onComplete?: (value: string) => void
}

const formatOTPLength = (length: number): string => `${length}-digit code`

// iOS skips hit-testing views below 0.01 opacity, so the typing field stays just above it while invisible.
const hiddenOTPInputOpacity = 0.02

const hiddenOTPInputStyle = {
  backgroundColor: 'transparent',
  borderWidth: 0,
  bottom: 0,
  boxShadow: [],
  color: 'transparent',
  left: 0,
  opacity: hiddenOTPInputOpacity,
  position: 'absolute',
  right: 0,
  top: 0
} satisfies TextStyle

interface OTPCellProps {
  active: boolean
  character: string
  disabled: boolean
  invalid: boolean
}

const OTPCell = ({ active, character, disabled, invalid }: OTPCellProps): ReactElement => {
  const theme = useLumenTheme()
  const { fieldVariant } = useLumenFieldAppearance()
  const appearance = resolveLumenOTPCellAppearance(theme, { active, disabled, invalid })

  return (
    <View
      style={{
        alignItems: 'center',
        backgroundColor: appearance.backgroundColor,
        borderColor: appearance.borderColor,
        borderRadius: theme.radii.sm,
        borderWidth: resolveLumenControlBorderWidth(theme),
        boxShadow: appearance.boxShadow,
        flex: 1,
        justifyContent: 'center',
        maxWidth: lumenOTPMetrics.cellMaxWidth,
        minHeight: lumenOTPMetrics.cellMinHeight,
        minWidth: 0,
        opacity: appearance.opacity,
        ...resolveLumenOTPCellLook(theme, { active, disabled, invalid }, fieldVariant)
      }}
    >
      <Text
        style={[
          {
            color: theme.colors.ink,
            fontSize: lumenOTPMetrics.digitSize,
            fontVariant: ['tabular-nums'],
            fontWeight: String(theme.fontWeights.medium) as TextStyle['fontWeight']
          },
          resolveLumenFontFamilyStyle(theme, Platform.OS)
        ]}
      >
        {character}
      </Text>
    </View>
  )
}

interface OTPSegmentsProps {
  disabled: boolean
  focused: boolean
  invalid: boolean
  length: number
  masked: boolean
  value: string
}

/** Decorative cells drawn under the one real input; the input announces the label, value and length. */
const OTPSegments = ({ disabled, focused, invalid, length, masked, value }: OTPSegmentsProps): ReactElement => {
  const theme = useLumenTheme()
  const activeIndex = focused ? resolveLumenOTPActiveIndex(value, length) : -1

  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ alignItems: 'center', flexDirection: 'row', gap: lumenOTPMetrics.cellGap }}
    >
      {resolveLumenOTPGroups(length).map((group, groupIndex) => (
        <Fragment key={group.join('-')}>
          {groupIndex > 0 ? (
            <View
              style={{
                backgroundColor: withLumenAlpha(theme.colors.inkMuted, lumenOTPMetrics.dashOpacity),
                borderRadius: lumenOTPMetrics.dashHeight / 2,
                height: lumenOTPMetrics.dashHeight,
                width: lumenOTPMetrics.dashWidth
              }}
            />
          ) : null}
          {group.map(index => {
            const digit = value[index] ?? ''

            return (
              <OTPCell
                active={index === activeIndex}
                character={masked && digit !== '' ? '•' : digit}
                disabled={disabled}
                invalid={invalid}
                key={index}
              />
            )
          })}
        </Fragment>
      ))}
    </View>
  )
}

export const LumenInputOTP = ({
  accessibilityHint,
  description,
  enabled,
  errorMessage,
  label,
  length = 6,
  lengthLabel = formatOTPLength,
  masked = false,
  onBlur,
  onComplete,
  onFocus,
  onValueChange,
  readOnly,
  ref,
  value,
  ...props
}: LumenInputOTPProps): ReactElement => {
  const [focused, setFocused] = useState(false)

  if (normalizeLumenNumericOTP(value, length) !== value)
    throw new RangeError('OTP value must contain at most length ASCII digits.')

  const editable = isEditable(enabled, readOnly)

  return (
    <LumenFieldGroup {...fieldGroupProps(label, description, errorMessage)}>
      <View>
        <OTPSegments
          disabled={enabled === false}
          focused={focused && editable}
          invalid={Boolean(errorMessage)}
          length={length}
          masked={masked}
          value={value}
        />
        {/* The cells draw the look, so the invisible input keeps none of it and the label stays on top. */}
        <LumenUnframedField>
          <LumenTextField
            {...(ref ? { ref } : {})}
            {...props}
            {...fieldEditableProps(enabled, readOnly)}
            accessibilityHint={accessibilityHint ?? lengthLabel(length)}
            autoComplete="one-time-code"
            autoCorrect={false}
            caretHidden
            keyboardType="number-pad"
            onBlur={event => {
              setFocused(false)

              onBlur?.(event)
            }}
            onChangeText={proposal => {
              if (!editable) return

              const normalized = normalizeLumenNumericOTP(proposal, length)

              if (normalized === null || normalized === value) return

              onValueChange(normalized)

              if (normalized.length === length) onComplete?.(normalized)
            }}
            onFocus={event => {
              setFocused(true)

              onFocus?.(event)
            }}
            secureTextEntry={masked}
            selectionColor="transparent"
            style={hiddenOTPInputStyle}
            textContentType="oneTimeCode"
            value={value}
          />
        </LumenUnframedField>
      </View>
    </LumenFieldGroup>
  )
}

export interface LumenNumberFieldProps extends ControlledFieldProps {
  decrementLabel?: string
  incrementLabel?: string
  invalidNumberLabel?: string
  locale?: string
  max?: string
  min?: string
  outOfRangeLabel?: string
  showStepper?: boolean
  step?: string
}

const numberLabels = (
  decrementLabel?: string,
  incrementLabel?: string,
  invalidNumberLabel?: string,
  outOfRangeLabel?: string
) => ({
  decrement: decrementLabel ?? 'Decrease value',
  increment: incrementLabel ?? 'Increase value',
  invalid: invalidNumberLabel ?? 'Enter a valid number',
  range: outOfRangeLabel ?? 'Enter a number within the allowed range'
})

const numberOptions = (locale?: string, max?: string, min?: string, step?: string): LumenDecimalOptions => ({
  ...(locale === undefined ? {} : { locale }),
  ...(max === undefined ? {} : { max }),
  ...(min === undefined ? {} : { min }),
  ...(step === undefined ? {} : { step })
})

const numberValidation = (
  draft: LumenDecimalDraft,
  inBounds: boolean,
  labels: ReturnType<typeof numberLabels>
): string | undefined => {
  if (draft.kind === 'empty') return undefined

  if (draft.kind !== 'valid') return labels.invalid

  return inBounds ? undefined : labels.range
}

export const LumenNumberField = ({
  decrementLabel,
  description,
  enabled,
  errorMessage,
  incrementLabel,
  invalidNumberLabel,
  label,
  locale,
  max,
  min,
  onValueChange,
  outOfRangeLabel,
  readOnly,
  ref,
  showStepper = true,
  step,
  value,
  ...props
}: LumenNumberFieldProps): ReactElement => {
  const theme = useLumenTheme()
  const grouped = useLumenFieldCell() !== null
  // The step actions keep their size, so they center on a field made taller by its inside label.
  const alignItems = useLumenInsideLabels() ? 'center' : 'stretch'
  const options = numberOptions(locale, max, min, step)
  const labels = numberLabels(decrementLabel, incrementLabel, invalidNumberLabel, outOfRangeLabel)
  const draft = parseLumenDecimalDraft(value, locale)
  const inBounds = isLumenDecimalInBounds(value, options)
  const validation = numberValidation(draft, inBounds, labels)
  const editable = isEditable(enabled, readOnly)
  const message = errorMessage ?? validation
  const decrease = stepLumenDecimalDraft(value, -1, options)
  const increase = stepLumenDecimalDraft(value, 1, options)

  const canStep = (proposal: string | null): boolean => {
    if (proposal === null) return false

    if (draft.kind !== 'valid') return true

    const next = parseLumenDecimalDraft(proposal, locale)

    return (
      next.kind === 'valid' &&
      next.coefficient * 10n ** BigInt(draft.scale) !== draft.coefficient * 10n ** BigInt(next.scale)
    )
  }

  return (
    <LumenFieldGroup {...fieldGroupProps(label, description, message)}>
      {/* The bordered minus and plus actions sit in the field row at the field height, like the web
          number field; the step labels stay their accessible names. */}
      <View
        style={{
          alignItems,
          flexDirection: 'row',
          gap: theme.spacing.xs,
          ...(grouped && showStepper ? { paddingEnd: theme.spacing.sm } : {})
        }}
      >
        <View style={{ flex: 1, minWidth: 0 }}>
          <LumenTextField
            {...(ref ? { ref } : {})}
            {...props}
            {...fieldEditableProps(enabled, readOnly)}
            keyboardType="decimal-pad"
            onChangeText={proposal => {
              if (editable) onValueChange(proposal)
            }}
            value={value}
          />
        </View>
        {showStepper ? (
          <>
            <LumenStaticIconButton
              disabled={!editable || !canStep(decrease)}
              icon={LumenMinusIconGraphic}
              intent="outline"
              label={labels.decrement}
              onPress={() => {
                if (editable && decrease !== null) onValueChange(decrease)
              }}
            />
            <LumenStaticIconButton
              disabled={!editable || !canStep(increase)}
              icon={LumenPlusIconGraphic}
              intent="outline"
              label={labels.increment}
              onPress={() => {
                if (editable && increase !== null) onValueChange(increase)
              }}
            />
          </>
        ) : null}
      </View>
    </LumenFieldGroup>
  )
}

export interface LumenAutocompleteOption {
  description?: string
  disabled?: boolean
  label: string
  value: string
}

export interface LumenAutocompleteProps extends Omit<ControlledFieldProps, 'onValueChange' | 'value'> {
  dismissLabel?: string
  emptyLabel?: string
  loading?: boolean
  loadingLabel?: string
  onQueryChange: (query: string) => void
  onRetry?: () => void
  onValueChange: (value: string) => void
  options: readonly LumenAutocompleteOption[]
  query: string
  resultsErrorMessage?: string
  retryLabel?: string
  value?: string
}

const defaultCopy = (value: string | undefined, fallback: string): string => value ?? fallback

const searchIconSize = 16

interface AutocompleteLabels {
  dismiss: string
  empty: string
  loading: string
  retry: string
}

const autocompleteStatus = (
  loading: boolean | undefined,
  error: string | undefined,
  count: number,
  labels: AutocompleteLabels
): string | undefined => {
  if (loading) return labels.loading

  if (error !== undefined) return error

  return count === 0 ? labels.empty : undefined
}

const LumenAutocompleteControl = ({
  description,
  dismissLabel,
  emptyLabel,
  enabled,
  errorMessage,
  label,
  loading,
  loadingLabel,
  onFocus,
  onQueryChange,
  onRetry,
  onValueChange,
  options,
  query,
  readOnly,
  ref,
  resultsErrorMessage,
  retryLabel,
  value,
  ...props
}: LumenAutocompleteProps): ReactElement => {
  const theme = useLumenTheme()
  const [expanded, setExpanded] = useState(false)
  const editable = isEditable(enabled, readOnly)

  if (new Set(options.map(option => option.value)).size !== options.length)
    throw new RangeError('Autocomplete option values must be unique.')

  const labels = {
    dismiss: defaultCopy(dismissLabel, 'Close results'),
    empty: defaultCopy(emptyLabel, 'No results'),
    loading: defaultCopy(loadingLabel, 'Loading results'),
    retry: defaultCopy(retryLabel, 'Retry')
  }

  const status = autocompleteStatus(loading, resultsErrorMessage, options.length, labels)

  return (
    <LumenFieldGroup {...fieldGroupProps(label, description, errorMessage)}>
      <LumenAccessoryTextField
        {...(ref ? { ref } : {})}
        {...props}
        accessibilityRole="combobox"
        accessibilityState={{ expanded }}
        {...fieldEditableProps(enabled, readOnly)}
        leading={<LumenGlyphIcon color={theme.colors.inkMuted} icon={LumenSearchIconGraphic} size={searchIconSize} />}
        onChangeText={proposal => {
          if (editable) {
            onQueryChange(proposal)

            setExpanded(true)
          }
        }}
        onFocus={event => {
          if (editable) setExpanded(true)

          onFocus?.(event)
        }}
        value={query}
      />
      {expanded && editable ? (
        <View style={{ gap: theme.spacing.xs }}>
          <LumenListBoxPanel>
            {status ? <LumenListBoxStatus accessibilityLiveRegion="polite">{status}</LumenListBoxStatus> : null}
            {!loading && resultsErrorMessage && onRetry ? (
              <LumenButton
                intent="quiet"
                accessibilityLabel={labels.retry}
                onPress={() => {
                  onRetry()
                }}
              >
                {labels.retry}
              </LumenButton>
            ) : null}
            {status ? null : (
              <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 240 }}>
                {options.map(option => (
                  <LumenListBoxOptionRow
                    accessibilityHint={option.description}
                    accessibilityLabel={option.label}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: option.disabled ?? false, selected: option.value === value }}
                    description={option.description}
                    disabled={option.disabled ?? false}
                    key={option.value}
                    label={option.label}
                    onPress={() => {
                      if (option.disabled) return

                      onQueryChange(option.label)

                      onValueChange(option.value)

                      setExpanded(false)
                    }}
                    selected={option.value === value}
                  />
                ))}
              </ScrollView>
            )}
          </LumenListBoxPanel>
          <LumenButton
            intent="quiet"
            accessibilityLabel={labels.dismiss}
            onPress={() => {
              setExpanded(false)
            }}
            size="sm"
            style={{ alignSelf: 'flex-end' }}
          >
            {labels.dismiss}
          </LumenButton>
        </View>
      ) : null}
    </LumenFieldGroup>
  )
}

export const LumenAutocomplete = (props: LumenAutocompleteProps): ReactElement => (
  <LumenAutocompleteControl key={`${props.enabled ?? true}-${props.readOnly ?? false}`} {...props} />
)
