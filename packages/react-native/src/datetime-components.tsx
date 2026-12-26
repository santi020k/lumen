import { DateTimePickerAndroid, type DateTimePickerChangeEvent } from '@react-native-community/datetimepicker'
import { type ChangeEvent, createElement, type ReactElement, useEffect, useRef, useState } from 'react'
import { Platform, Pressable, Text, type TextStyle, View, type ViewProps } from 'react-native'

import { useLumenFieldFrame } from './field-frame-hook.js'
import { LumenFieldFrameLabel, LumenFieldLayout } from './field-layout.js'
import {
  clampLumenDate,
  formatLumenDateDisplayValue,
  formatLumenDateInputValue,
  isValidLumenDate,
  type LumenDateRangeValue,
  parseLumenDateInputValue,
  resolveLumenDateBounds,
  resolveLumenDatePickerValue,
  resolveLumenDateRangeEndChange,
  resolveLumenDateRangeEndMinimum,
  resolveLumenDateRangeStartChange
} from './form-recipes.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import { NativeDatePicker, type NativeDatePickerProps } from './native-date-picker.js'
import {
  resolveLumenAriaInvalid,
  resolveLumenButtonOpacity,
  resolveLumenFontFamilyStyle,
  resolveLumenValidationHint
} from './recipes.js'
import { LumenCalendarIconGraphic } from './static-icons/calendar.generated.js'
import { resolveStatusText } from './theme.js'
import { useLumenTheme } from './theme-context.js'

const defaultDateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })
// Web `.ui-date-picker__icon`: a trailing muted calendar, 16pt like the other picker field triggers.
const dateTriggerIconSize = 16

interface DateSupportingTextProps {
  description?: string | undefined
  errorMessage?: string | undefined
}

const resolveDateLabelColor = (danger: string, ink: string, errorMessage?: string): string =>
  errorMessage ? danger : ink

const resolveDatePickerExpanded = (enabled: boolean, expanded: boolean): boolean => enabled && expanded

// Android keeps the first listener when open() is called again for an existing dialog.
let activeAndroidDatePicker: symbol | undefined

const releaseAndroidDatePicker = (owner: symbol | undefined): boolean => {
  if (owner === undefined || activeAndroidDatePicker !== owner) return false

  activeAndroidDatePicker = undefined

  return true
}

// The executor dismisses synchronously during cleanup and turns a synchronous failure into a rejection.
const dismissAndroidDatePicker = (owner: symbol): void => {
  new Promise<unknown>(resolve => {
    resolve(DateTimePickerAndroid.dismiss('date'))
  })
    .finally(() => {
      releaseAndroidDatePicker(owner)
    })
    .catch(() => {
      // The native activity can disappear before cleanup; allow a later field to retry.
    })
}

const DateSupportingText = ({ description, errorMessage }: DateSupportingTextProps): ReactElement | null => {
  const theme = useLumenTheme()
  const supportingText = errorMessage ?? description

  if (!supportingText) return null

  return (
    <Text
      accessibilityLiveRegion={errorMessage ? 'polite' : 'none'}
      style={{
        color: errorMessage ? resolveStatusText(theme, 'danger') : theme.colors.inkMuted,
        fontSize: theme.fontSizes.xs,
        ...resolveLumenFontFamilyStyle(theme, Platform.OS)
      }}
    >
      {supportingText}
    </Text>
  )
}

interface NativeDatePickerDisclosureProps extends NativeDatePickerProps {
  expanded: boolean
  label: string
  onDateChange: (date: Date) => void
  webValue: Date | null
}

const NativeDatePickerDisclosure = ({
  expanded,
  label,
  onDateChange,
  webValue,
  ...props
}: NativeDatePickerDisclosureProps): ReactElement | null => {
  if (!expanded || Platform.OS === 'android') return null

  if (Platform.OS === 'web') {
    return createElement('input', {
      'aria-label': label,
      disabled: props.disabled,
      max: props.maximumDate ? formatLumenDateInputValue(props.maximumDate) : undefined,
      min: props.minimumDate ? formatLumenDateInputValue(props.minimumDate) : undefined,
      onChange: (event: ChangeEvent<HTMLInputElement>) => {
        const date = parseLumenDateInputValue(event.currentTarget.value)

        if (date) onDateChange(date)
      },
      style: {
        accentColor: props.accentColor,
        border: '1px solid currentColor',
        borderRadius: 6,
        colorScheme: props.themeVariant,
        font: 'inherit',
        minHeight: 44,
        padding: '0 12px'
      },
      type: 'date',
      value: webValue ? formatLumenDateInputValue(webValue) : ''
    })
  }

  return <NativeDatePicker {...props} />
}

export interface LumenDateFieldProps extends Omit<ViewProps, 'children'> {
  description?: string
  enabled?: boolean
  errorMessage?: string
  formatValue?: (date: Date) => string
  label: string
  maximumDate?: Date
  minimumDate?: Date
  onValueChange: (value: Date) => void
  placeholder?: string
  value: Date | null
}

interface DateFieldTriggerProps {
  accessibilityHint: string | undefined
  /** The formatted date, or the placeholder without one. */
  displayValue: string
  enabled: boolean
  expanded: boolean
  invalid: boolean
  label: string
  onPress: () => void
  placeholder: boolean
}

const DateFieldTrigger = ({
  accessibilityHint,
  displayValue,
  enabled,
  expanded,
  invalid,
  label,
  onPress,
  placeholder
}: DateFieldTriggerProps): ReactElement => {
  const theme = useLumenTheme()

  // An open inline picker reads as the field's focus, so the trigger draws the focus ring.
  const frame = useLumenFieldFrame({ disabled: !enabled, focused: expanded, invalid, readOnly: false }, 44)

  return (
    <Pressable
      accessibilityHint={accessibilityHint}
      accessibilityLabel={`${label}, ${displayValue}`}
      accessibilityRole="button"
      accessibilityState={{ disabled: !enabled, expanded }}
      aria-invalid={invalid || undefined}
      disabled={!enabled}
      onPress={onPress}
      style={({ pressed }) => ({
        ...frame.container,
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.md,
        minHeight: frame.minHeight,
        opacity: resolveLumenButtonOpacity(false, enabled && pressed),
        paddingHorizontal: frame.inset,
        ...frame.labelSpace
      })}
    >
      <LumenFieldFrameLabel end={frame.inset} start={frame.inset}>
        {frame.insideLabel}
      </LumenFieldFrameLabel>
      <Text
        style={{
          color: placeholder ? theme.colors.inkMuted : frame.color,
          flex: 1,
          fontSize: theme.fontSizes.md,
          ...resolveLumenFontFamilyStyle(theme, Platform.OS)
        }}
      >
        {displayValue}
      </Text>
      <LumenGlyphIcon color={theme.colors.inkMuted} icon={LumenCalendarIconGraphic} size={dateTriggerIconSize} />
    </Pressable>
  )
}

const LumenDateFieldControl = ({
  description,
  enabled = true,
  errorMessage,
  formatValue,
  label,
  maximumDate,
  minimumDate,
  onValueChange,
  placeholder = 'Select a date',
  style,
  value,
  ...props
}: LumenDateFieldProps): ReactElement => {
  const theme = useLumenTheme()
  const [expanded, setExpanded] = useState(false)
  const androidPickerRef = useRef<symbol | undefined>(undefined)
  const pickerExpanded = resolveDatePickerExpanded(enabled, expanded)
  const validValue = isValidLumenDate(value) ? value : null
  const pickerValue = resolveLumenDatePickerValue(value, minimumDate, maximumDate)

  const displayValue = formatLumenDateDisplayValue(
    value,
    placeholder,
    formatValue ?? defaultDateFormatter.format.bind(defaultDateFormatter)
  )

  const pickerBounds = resolveLumenDateBounds(minimumDate, maximumDate)
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)

  useEffect(
    () => () => {
      const owner = androidPickerRef.current

      androidPickerRef.current = undefined

      if (owner !== undefined && activeAndroidDatePicker === owner) dismissAndroidDatePicker(owner)
    },
    []
  )

  const commitValue = (_event: DateTimePickerChangeEvent, selectedDate?: Date): void => {
    if (!selectedDate) return

    onValueChange(clampLumenDate(selectedDate, minimumDate, maximumDate))
  }

  const openPicker = (): void => {
    if (!enabled) return

    if (Platform.OS === 'android') {
      if (activeAndroidDatePicker !== undefined) return

      const owner = Symbol('LumenDateField')

      activeAndroidDatePicker = owner

      androidPickerRef.current = owner

      const releasePicker = (): boolean => {
        if (androidPickerRef.current !== owner) return false

        androidPickerRef.current = undefined

        return releaseAndroidDatePicker(owner)
      }

      try {
        DateTimePickerAndroid.open({
          ...pickerBounds,
          mode: 'date',
          onDismiss: () => {
            releasePicker()
          },
          onError: () => {
            releasePicker()
          },
          onValueChange: (event, date) => {
            if (releasePicker()) commitValue(event, date)
          },
          value: pickerValue
        })
      } catch (error) {
        releasePicker()

        throw error
      }

      return
    }

    setExpanded(previous => !previous)
  }

  return (
    <LumenFieldLayout
      {...props}
      error={
        description || errorMessage ? (
          <DateSupportingText {...(description ? { description } : {})} {...(errorMessage ? { errorMessage } : {})} />
        ) : null
      }
      gap={theme.spacing.xs}
      label={caption => (
        <Text
          numberOfLines={caption ? 1 : undefined}
          style={{
            color: errorMessage ? resolveStatusText(theme, 'danger') : theme.colors.ink,
            fontSize: theme.fontSizes.sm,
            fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
            ...fontFamily,
            ...caption
          }}
        >
          {label}
        </Text>
      )}
      style={style}
    >
      <DateFieldTrigger
        accessibilityHint={resolveLumenValidationHint(errorMessage, description)}
        displayValue={displayValue}
        enabled={enabled}
        expanded={pickerExpanded}
        invalid={Boolean(errorMessage)}
        label={label}
        onPress={openPicker}
        placeholder={validValue === null}
      />
      <NativeDatePickerDisclosure
        {...pickerBounds}
        accentColor={theme.colors.brandSolid}
        disabled={!enabled}
        display={Platform.OS === 'ios' ? 'inline' : 'default'}
        expanded={pickerExpanded}
        label={label}
        mode="date"
        onDateChange={selectedDate => {
          onValueChange(clampLumenDate(selectedDate, minimumDate, maximumDate))
        }}
        onChange={commitValue}
        themeVariant={theme.scheme}
        value={pickerValue}
        webValue={validValue}
      />
    </LumenFieldLayout>
  )
}

export const LumenDateField = (props: LumenDateFieldProps): ReactElement => (
  <LumenDateFieldControl key={String(props.enabled ?? true)} {...props} />
)

export interface LumenDateRangeFieldProps extends Omit<ViewProps, 'children'> {
  description?: string
  enabled?: boolean
  endLabel?: string
  errorMessage?: string
  formatValue?: (date: Date) => string
  label: string
  maximumDate?: Date
  minimumDate?: Date
  onValueChange: (value: LumenDateRangeValue) => void
  placeholder?: string
  startLabel?: string
  value: LumenDateRangeValue
}

const resolveSharedDateFieldProps = (
  enabled: boolean,
  formatValue?: (date: Date) => string,
  maximumDate?: Date,
  placeholder?: string
): Pick<LumenDateFieldProps, 'enabled' | 'formatValue' | 'maximumDate' | 'placeholder'> => ({
  enabled,
  ...(formatValue ? { formatValue } : {}),
  ...(maximumDate ? { maximumDate } : {}),
  ...(placeholder ? { placeholder } : {})
})

export const LumenDateRangeField = ({
  description,
  enabled = true,
  endLabel = 'End date',
  errorMessage,
  formatValue,
  label,
  maximumDate,
  minimumDate,
  onValueChange,
  placeholder,
  startLabel = 'Start date',
  style,
  value,
  ...props
}: LumenDateRangeFieldProps): ReactElement => {
  const theme = useLumenTheme()
  const endMinimum = resolveLumenDateRangeEndMinimum(value.start, minimumDate)
  const labelColor = resolveDateLabelColor(resolveStatusText(theme, 'danger'), theme.colors.ink, errorMessage)
  const sharedFieldProps = resolveSharedDateFieldProps(enabled, formatValue, maximumDate, placeholder)

  return (
    <View
      {...props}
      accessibilityHint={resolveLumenValidationHint(errorMessage, description, props.accessibilityHint)}
      accessibilityLabel={props.accessibilityLabel ?? label}
      aria-invalid={resolveLumenAriaInvalid(errorMessage)}
      style={[{ gap: theme.spacing.sm }, style]}
    >
      <Text
        style={{
          color: labelColor,
          fontSize: theme.fontSizes.sm,
          fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight']
        }}
      >
        {label}
      </Text>
      <LumenDateField
        {...sharedFieldProps}
        label={startLabel}
        {...(minimumDate ? { minimumDate } : {})}
        onValueChange={start => {
          onValueChange(resolveLumenDateRangeStartChange(value, start, minimumDate, maximumDate))
        }}
        value={value.start}
      />
      <LumenDateField
        {...sharedFieldProps}
        label={endLabel}
        {...(endMinimum ? { minimumDate: endMinimum } : {})}
        onValueChange={end => {
          onValueChange(resolveLumenDateRangeEndChange(value, end, minimumDate, maximumDate))
        }}
        value={value.end}
      />
      <DateSupportingText {...(description ? { description } : {})} {...(errorMessage ? { errorMessage } : {})} />
    </View>
  )
}
