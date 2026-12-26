// React Native web is browser code: each flag and the phone engine load on demand, so bundlers that
// split modules, such as Expo web, download them only when a phone field shows them.
import {
  getLoadedLumenPhoneFlagSource,
  hasLumenPhoneFlag,
  loadLumenPhoneFlagSource
} from '@santi020k/lumen-core/phone-flags'
import {
  formatLumenPhoneNumber,
  getLoadedLumenPhoneEngine,
  getLumenPhoneCountries,
  type LumenPhoneCountry,
  type LumenPhoneCountryOptions,
  type LumenPhoneEngine,
  type LumenPhoneNumber,
  loadLumenPhoneEngine
} from '@santi020k/lumen-core/phone-loader'
import {
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore
} from 'react'
import {
  FlatList,
  Image,
  Pressable,
  Text,
  TextInput,
  type TextStyle,
  View,
  type ViewProps,
  type ViewStyle
} from 'react-native'

import { LumenFieldGroup } from './additional-components.js'
import { type LumenFieldFrame, useLumenFieldFrame } from './field-frame-hook.js'
import { LumenFieldFrameLabel } from './field-layout.js'
import { LumenSearchField } from './form-components.js'
import { LumenStaticIcon } from './icon-primitives.js'
import { LumenSheet } from './overlay-components.js'
import {
  createLumenPhoneResolver,
  isLumenPhoneValueAwaitingEngine,
  resolveLumenPhoneControlledValue
} from './phone-recipes.js'
import { resolveLumenAriaInvalid, resolveLumenButtonOpacity, resolveLumenValidationHint } from './recipes.js'
import { LumenCheckIconGraphic } from './static-icons/check.generated.js'
import { LumenChevronDownIconGraphic } from './static-icons/chevron-down.generated.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenPhoneInputProps extends Omit<ViewProps, 'children'> {
  countries?: readonly LumenPhoneCountry[]
  countryPickerTitle?: string
  countrySearchLabel?: string
  countrySelectorLabel?: string
  description?: string
  enabled?: boolean
  errorMessage?: string
  invalidNumberMessage?: string
  label: string
  locale?: LumenPhoneCountryOptions['locale']
  numberLabel?: string
  onValueChange: (value: LumenPhoneNumber) => void
  readOnly?: boolean
  required?: boolean
  showValidationError?: boolean
  value: LumenPhoneNumber
}

export interface LumenCountryFlagProps {
  regionCode: string
  decorative?: boolean
}

const flagFrame = { borderRadius: 2, height: 18, width: 24 } as const
const phoneControlMinHeight = 44

/**
 * Loads a region's flag and returns it once it has arrived. Until then, or if it can't load, the
 * flag slot stays empty rather than showing another country's flag.
 */
const useLumenPhoneFlagSource = (region: string, hasArtwork: boolean): string | null => {
  const subscribe = useCallback(
    (onLoad: () => void) => {
      let current = true

      const load = async (): Promise<void> => {
        await loadLumenPhoneFlagSource(region)

        if (current) onLoad()
      }

      if (hasArtwork && !getLoadedLumenPhoneFlagSource(region)) load().catch(() => undefined)

      return () => {
        current = false
      }
    },
    [hasArtwork, region]
  )

  const getSource = useCallback(() => getLoadedLumenPhoneFlagSource(region), [region])

  return useSyncExternalStore(subscribe, getSource, getSource)
}

export const LumenCountryFlag = ({ regionCode, decorative = false }: LumenCountryFlagProps): ReactElement => {
  const region = regionCode.toUpperCase()
  const hasArtwork = hasLumenPhoneFlag(region)
  const source = useLumenPhoneFlagSource(region, hasArtwork)
  const theme = useLumenTheme()

  if (!hasArtwork) return <Text style={{ color: theme.colors.ink }}>{region.slice(0, 2)}</Text>

  const accessibility = { accessibilityLabel: decorative ? undefined : region, accessible: !decorative }

  // The empty slot keeps the flag's size, so the row doesn't shift when the artwork arrives.
  if (!source) return <View {...accessibility} style={flagFrame} />

  return <Image {...accessibility} source={{ uri: source }} style={flagFrame} />
}

export const LumenPhoneNumberView = ({ value }: { value: LumenPhoneNumber }): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View
      accessibilityLabel={`${value.country.displayName}, ${formatLumenPhoneNumber(value)}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}
    >
      <LumenCountryFlag decorative regionCode={value.country.regionCode} />
      <Text style={{ color: theme.colors.ink }}>{formatLumenPhoneNumber(value) || '—'}</Text>
    </View>
  )
}

interface LumenPhoneInputLabels {
  countryPickerTitle: string
  countrySearchLabel: string
  countrySelectorLabel: string
  invalidNumberMessage: string
  numberLabel: string
}

interface LumenPhoneCountryPickerProps {
  countries: readonly LumenPhoneCountry[]
  dismiss: () => void
  enabled: boolean
  labels: LumenPhoneInputLabels
  onSelect: (country: LumenPhoneCountry) => void
  query: string
  selectedRegion: string
  setQuery: (query: string) => void
  visible: boolean
}

const resolvePhoneInputLabels = (props: LumenPhoneInputProps): LumenPhoneInputLabels => ({
  countryPickerTitle: props.countryPickerTitle ?? 'Select country',
  countrySearchLabel: props.countrySearchLabel ?? 'Search countries',
  countrySelectorLabel: props.countrySelectorLabel ?? 'Country code',
  invalidNumberMessage: props.invalidNumberMessage ?? 'Enter a complete phone number.',
  numberLabel: props.numberLabel ?? 'Phone number'
})

const getPhoneOptions = (locale: LumenPhoneCountryOptions['locale']): LumenPhoneCountryOptions =>
  locale === undefined ? {} : { locale }

const filterPhoneCountries = (countries: readonly LumenPhoneCountry[], query: string): readonly LumenPhoneCountry[] => {
  const normalizedQuery = query.trim().toLocaleLowerCase()

  if (!normalizedQuery) return countries

  return countries.filter(
    country =>
      country.displayName.toLocaleLowerCase().includes(normalizedQuery) ||
      country.regionCode.toLocaleLowerCase().includes(normalizedQuery) ||
      country.callingCode.includes(normalizedQuery)
  )
}

const getPhoneError = (
  errorMessage: string | undefined,
  invalidNumberMessage: string,
  showValidationError: boolean,
  value: LumenPhoneNumber
): string | undefined => {
  if (errorMessage) return errorMessage

  if (!showValidationError || !value.nationalNumber || value.isValid) return undefined

  return invalidNumberMessage
}

const resolvePhoneCountryOpacity = (enabled: boolean, pressed: boolean): number =>
  enabled ? resolveLumenButtonOpacity(false, pressed) : 0.52

const resolvePhonePickerVisible = (enabled: boolean, visible: boolean): boolean => enabled && visible

const LumenPhoneCountryPicker = ({
  countries,
  dismiss,
  enabled,
  labels,
  onSelect,
  query,
  selectedRegion,
  setQuery,
  visible
}: LumenPhoneCountryPickerProps): ReactElement => {
  const theme = useLumenTheme()

  return (
    <LumenSheet onDismiss={dismiss} scrollable={false} title={labels.countryPickerTitle} visible={visible}>
      <View style={{ gap: theme.spacing.md }}>
        <LumenSearchField editable={enabled} onChangeText={setQuery} prompt={labels.countrySearchLabel} value={query} />
        <FlatList
          data={countries}
          keyboardShouldPersistTaps="handled"
          keyExtractor={country => country.regionCode}
          renderItem={({ item: country }) => {
            const selected = country.regionCode === selectedRegion

            return (
              <Pressable
                accessibilityLabel={`${country.displayName}, ${country.callingCode}`}
                accessibilityRole="radio"
                accessibilityState={{ disabled: !enabled, selected }}
                disabled={!enabled}
                onPress={() => {
                  onSelect(country)
                }}
                style={({ pressed }) => ({
                  alignItems: 'center',
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  gap: theme.spacing.sm,
                  minHeight: 48,
                  opacity: resolvePhoneCountryOpacity(enabled, pressed),
                  paddingHorizontal: theme.spacing.sm
                })}
              >
                <LumenCountryFlag decorative regionCode={country.regionCode} />
                <Text
                  style={{
                    color: theme.colors.ink,
                    flex: 1,
                    fontSize: theme.fontSizes.sm,
                    fontWeight: String(theme.fontWeights.medium) as TextStyle['fontWeight']
                  }}
                >
                  {country.displayName} ({country.callingCode})
                </Text>
                {selected ? <LumenStaticIcon decorative icon={LumenCheckIconGraphic} size="sm" /> : null}
              </Pressable>
            )
          }}
          style={{ maxHeight: 440 }}
        />
      </View>
    </LumenSheet>
  )
}

/** A controlled international phone editor with searchable country metadata and E.164 output. */
const isPhoneEditable = (props: LumenPhoneInputProps): boolean => (props.enabled ?? true) && !props.readOnly

const phoneBorderToken = (error: string | undefined, focused: boolean): 'danger' | 'brand' | 'line' => {
  if (error) return 'danger'

  return focused ? 'brand' : 'line'
}

interface PhoneFieldFrameProps {
  children: (frame: LumenFieldFrame) => ReactNode
  enabled: boolean
  error: string | undefined
  focused: boolean
  readOnly: boolean
}

/** The frame around the country and the number. It keeps the phone field's own box until a form look applies. */
const PhoneFieldFrame = ({ children, enabled, error, focused, readOnly }: PhoneFieldFrameProps): ReactElement => {
  const theme = useLumenTheme()

  const frame = useLumenFieldFrame(
    { disabled: !enabled, focused, invalid: Boolean(error), readOnly },
    phoneControlMinHeight
  )

  const container: ViewStyle = frame.outline
    ? {
        backgroundColor: readOnly ? theme.colors.surfaceMuted : theme.colors.surface,
        borderColor: theme.colors[phoneBorderToken(error, focused)],
        borderWidth: 1,
        borderRadius: theme.radii.sm
      }
    : frame.container

  return (
    <View
      style={{
        alignItems: 'stretch',
        flexDirection: 'row',
        gap: 0,
        ...container,
        overflow: 'hidden',
        opacity: enabled ? 1 : 0.52
      }}
    >
      {children(frame)}
    </View>
  )
}

interface PhoneNumberSlotProps {
  children: ReactNode
  frame: LumenFieldFrame
}

/** Holds the inside label above the number, beside the full-height country action. */
const PhoneNumberSlot = ({ children, frame }: PhoneNumberSlotProps): ReactNode => {
  const theme = useLumenTheme()

  if (!frame.hostsLabel) return children

  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <LumenFieldFrameLabel end={theme.spacing.md} start={theme.spacing.md}>
        {frame.insideLabel}
      </LumenFieldFrameLabel>
      {children}
    </View>
  )
}

// Subscribing loads the phone engine, libphonenumber-js with its metadata. Until it arrives, the field
// accepts typing and country choices, keeps the number as typed and reports no validation error.
const subscribePhoneEngine = (onLoad: () => void): (() => void) => {
  let current = true

  const load = async (): Promise<void> => {
    const engine = await loadLumenPhoneEngine()

    if (current && engine) onLoad()
  }

  if (!getLoadedLumenPhoneEngine()) load().catch(() => undefined)

  return () => {
    current = false
  }
}

const useLumenPhoneEngine = (): LumenPhoneEngine | null =>
  useSyncExternalStore(subscribePhoneEngine, getLoadedLumenPhoneEngine, getLoadedLumenPhoneEngine)

const LumenPhoneInputControl = (props: LumenPhoneInputProps): ReactElement => {
  const [numberFocused, setNumberFocused] = useState(false)
  const [countryHovered, setCountryHovered] = useState(false)
  const theme = useLumenTheme()
  const [countryQuery, setCountryQuery] = useState('')
  const [pickerVisible, setPickerVisible] = useState(false)
  const labels = resolvePhoneInputLabels(props)
  const enabled = props.enabled ?? true
  const editable = isPhoneEditable(props)
  const required = props.required ?? false
  const showValidationError = props.showValidationError ?? true
  const phoneOptions = useMemo(() => getPhoneOptions(props.locale), [props.locale])

  const availableCountries = useMemo(
    () => props.countries ?? getLumenPhoneCountries(phoneOptions),
    [phoneOptions, props.countries]
  )

  const countrySelectorDisabled = !editable || availableCountries.length === 0
  const pickerEnabled = !countrySelectorDisabled
  const pickerVisibleForState = resolvePhonePickerVisible(pickerEnabled, pickerVisible)

  const filteredCountries = useMemo(
    () => filterPhoneCountries(availableCountries, countryQuery),
    [availableCountries, countryQuery]
  )

  const engine = useLumenPhoneEngine()

  const resolver = useMemo(
    () => createLumenPhoneResolver(engine, availableCountries, phoneOptions),
    [availableCountries, engine, phoneOptions]
  )

  const [pendingEdit, setPendingEdit] = useState<LumenPhoneNumber>()
  const awaitsEngine = isLumenPhoneValueAwaitingEngine(resolver, props.value, pendingEdit)

  if (resolver.canValidate && pendingEdit && !awaitsEngine) setPendingEdit(undefined)

  const value = useMemo(
    () => resolveLumenPhoneControlledValue(resolver, availableCountries, props.value, awaitsEngine),
    [availableCountries, awaitsEngine, props.value, resolver]
  )

  const sourceValue = pendingEdit ?? props.value
  const { onValueChange } = props
  const reportedValue = useRef<LumenPhoneNumber | null>(null)

  // A number typed before the engine loaded is formatted and validated once it has. Report it once,
  // so the application's state holds the validated number.
  useEffect(() => {
    if (!awaitsEngine || reportedValue.current === sourceValue) return

    reportedValue.current = sourceValue

    onValueChange(value)
  }, [awaitsEngine, onValueChange, sourceValue, value])

  const effectiveError = getPhoneError(
    props.errorMessage,
    labels.invalidNumberMessage,
    showValidationError && resolver.canValidate,
    value
  )

  const dismissPicker = (): void => {
    setPickerVisible(false)

    setCountryQuery('')
  }

  const commitValue = (country: LumenPhoneCountry, input: string): void => {
    const next = resolver.resolveOffered(country, input)

    setPendingEdit(resolver.canValidate ? undefined : next)

    onValueChange(next)
  }

  const selectCountry = (country: LumenPhoneCountry): void => {
    commitValue(country, value.nationalNumber)

    dismissPicker()
  }

  const {
    countries: _countries,
    countryPickerTitle: _countryPickerTitle,
    countrySearchLabel: _countrySearchLabel,
    countrySelectorLabel: _countrySelectorLabel,
    description,
    enabled: _enabled,
    errorMessage: _errorMessage,
    invalidNumberMessage: _invalidNumberMessage,
    label,
    locale: _locale,
    numberLabel: _numberLabel,
    onValueChange: _onValueChange,
    readOnly: _readOnly,
    required: _required,
    showValidationError: _showValidationError,
    style,
    value: _value,
    ...viewProps
  } = props

  return (
    <View {...viewProps} style={style}>
      <LumenFieldGroup
        {...(description === undefined ? {} : { description })}
        {...(effectiveError === undefined ? {} : { errorMessage: effectiveError })}
        label={label}
        required={required}
      >
        <PhoneFieldFrame
          enabled={enabled}
          error={effectiveError}
          focused={numberFocused}
          readOnly={props.readOnly ?? false}
        >
          {frame => (
            <>
              <Pressable
                accessibilityLabel={`${labels.countrySelectorLabel}, ${value.country.displayName}, ${value.country.callingCode}`}
                accessibilityRole="button"
                accessibilityState={{
                  disabled: countrySelectorDisabled,
                  expanded: pickerVisibleForState
                }}
                disabled={countrySelectorDisabled}
                onHoverIn={() => {
                  setCountryHovered(true)
                }}
                onHoverOut={() => {
                  setCountryHovered(false)
                }}
                onPress={() => {
                  setCountryQuery('')

                  setPickerVisible(true)
                }}
                style={({ pressed }) => ({
                  alignItems: 'center',
                  backgroundColor:
                    (pressed || countryHovered) && pickerEnabled ? theme.colors.surfaceMuted : 'transparent',
                  borderColor: theme.colors.line,
                  borderRightWidth: 1,
                  justifyContent: 'center',
                  flexDirection: 'row',
                  gap: theme.spacing.xs,
                  minHeight: 44,
                  opacity: resolveLumenButtonOpacity(false, pressed),
                  paddingHorizontal: theme.spacing.md,
                  // The country starts on the look's own inset, like the text of any other field.
                  ...(frame.outline ? {} : { paddingStart: frame.inset })
                })}
              >
                <LumenCountryFlag decorative regionCode={value.country.regionCode} />
                <Text style={{ color: theme.colors.ink, fontSize: theme.fontSizes.sm }}>
                  {value.country.callingCode}
                </Text>
                <LumenStaticIcon decorative icon={LumenChevronDownIconGraphic} size="sm" />
              </Pressable>
              <PhoneNumberSlot frame={frame}>
                <TextInput
                  accessibilityHint={resolveLumenValidationHint(effectiveError, description)}
                  accessibilityLabel={labels.numberLabel}
                  accessibilityState={{ disabled: !enabled }}
                  aria-invalid={resolveLumenAriaInvalid(effectiveError)}
                  autoComplete="tel"
                  editable={editable}
                  keyboardType="phone-pad"
                  onFocus={() => {
                    setNumberFocused(true)
                  }}
                  onBlur={() => {
                    setNumberFocused(false)
                  }}
                  onChangeText={input => {
                    commitValue(value.country, input)
                  }}
                  placeholder={labels.numberLabel}
                  placeholderTextColor={theme.colors.inkMuted}
                  style={{
                    backgroundColor: 'transparent',
                    color: theme.colors.ink,
                    ...(frame.hostsLabel ? {} : { flex: 1 }),
                    fontSize: theme.fontSizes.sm,
                    minHeight: frame.hostsLabel ? frame.contentMinHeight : phoneControlMinHeight,
                    opacity: 1,
                    paddingHorizontal: theme.spacing.md,
                    ...frame.labelSpace
                  }}
                  textContentType="telephoneNumber"
                  value={value.nationalNumber}
                />
              </PhoneNumberSlot>
            </>
          )}
        </PhoneFieldFrame>
      </LumenFieldGroup>

      <LumenPhoneCountryPicker
        countries={filteredCountries}
        dismiss={dismissPicker}
        enabled={pickerEnabled}
        labels={labels}
        onSelect={selectCountry}
        query={countryQuery}
        selectedRegion={value.country.regionCode}
        setQuery={setCountryQuery}
        visible={pickerVisibleForState}
      />
    </View>
  )
}

export const LumenPhoneInput = (props: LumenPhoneInputProps): ReactElement => {
  const pickerEnabled = (props.enabled ?? true) && !props.readOnly && (props.countries?.length ?? 1) > 0

  return <LumenPhoneInputControl key={String(pickerEnabled)} {...props} />
}
