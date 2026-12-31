import { type ReactElement, type ReactNode, useState } from 'react'
import {
  type AccessibilityActionEvent,
  I18nManager,
  type LayoutChangeEvent,
  type NativeSyntheticEvent,
  type NativeTouchEvent,
  Text,
  type TextStyle,
  View,
  type ViewProps
} from 'react-native'
import { Circle, Svg } from 'react-native-svg'

import { LumenExpandableContent } from './expandable-content.js'
import { type LumenFieldContextValue, useLumenFieldContext } from './field-context.js'
import { LumenFieldLayout } from './field-layout.js'
import { resolveLumenGaugeArcs } from './gauge-recipes.js'
import { LumenListBoxOptionRow, LumenListBoxPanel } from './list-box.js'
import { lumenListBoxMetrics } from './list-box-recipes.js'
import type { LumenViewRef } from './native-ref-types.js'
import { resolveLumenAriaInvalid, resolveLumenValidationHint } from './recipes.js'
import { resolveLumenProgressValue } from './shared-recipes.js'
import { LumenChevronDownIconGraphic } from './static-icons/chevron-down.generated.js'
import { type LumenMetricTone, resolveLumenMetricColor } from './structured-recipes.js'
import { useLumenTheme } from './theme-context.js'
import { lumenControlMetrics } from './tokens.generated.js'
import { LumenTreeFieldTrigger } from './tree-select-components.js'
import {
  type LumenSliderAppearance,
  resolveLumenRangeValue,
  resolveLumenSliderAppearanceStep,
  resolveLumenSliderPosition,
  resolveLumenSliderTicks,
  resolveLumenSliderValue,
  stepLumenSliderValue
} from './value-recipes.js'

export interface LumenPickerOption<Value extends number | string> {
  disabled?: boolean
  label: string
  value: Value
}

export interface LumenPickerProps<Value extends number | string> extends Omit<ViewProps, 'children'> {
  enabled?: boolean
  label: string
  onValueChange: (value: Value) => void
  options: readonly LumenPickerOption<Value>[]
  ref?: LumenViewRef
  value: Value
}

const resolvePickerFieldValidation = (
  field: LumenFieldContextValue | null
): { hint: string | undefined; invalid: true | undefined } => ({
  hint: resolveLumenValidationHint(field?.errorMessage, field?.description),
  invalid: resolveLumenAriaInvalid(field?.errorMessage)
})

const LumenPickerControl = <Value extends number | string>({
  enabled = true,
  label,
  onValueChange,
  options,
  ref,
  style,
  value,
  ...props
}: LumenPickerProps<Value>): ReactElement => {
  const theme = useLumenTheme()
  // Inside a field group the trigger announces the group's error and description like other fields.
  const validation = resolvePickerFieldValidation(useLumenFieldContext())
  const [expanded, setExpanded] = useState(false)
  const controlEnabled = enabled && options.length > 0
  const selected = options.find(option => option.value === value)
  const selectedLabel = selected?.label ?? String(value)
  const menuVisible = controlEnabled && expanded

  return (
    <LumenFieldLayout
      ref={ref}
      {...props}
      gap={theme.spacing.xs}
      label={caption => (
        <Text
          numberOfLines={caption ? 1 : undefined}
          style={{
            color: theme.colors.ink,
            fontSize: theme.fontSizes.sm,
            fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
            ...caption
          }}
        >
          {label}
        </Text>
      )}
      style={style}
    >
      <View>
        <LumenTreeFieldTrigger
          accessibilityHint={validation.hint}
          accessibilityLabel={label}
          accessibilityRole="combobox"
          accessibilityValue={{ text: selectedLabel }}
          disabled={!controlEnabled}
          expanded={menuVisible}
          icon={LumenChevronDownIconGraphic}
          iconRotation={menuVisible ? 180 : 0}
          invalid={validation.invalid === true}
          onPress={() => {
            setExpanded(current => !current)
          }}
          placeholder={false}
          readOnly={false}
          text={selectedLabel}
        />
        <LumenExpandableContent
          expanded={menuVisible}
          contentContainerStyle={{ paddingTop: lumenListBoxMetrics.offset }}
        >
          {() => (
            <LumenListBoxPanel accessibilityLabel={`${label} options`} accessibilityRole="menu">
              {options.map(option => {
                const optionDisabled = option.disabled ?? false
                const optionSelected = option.value === value

                return (
                  <LumenListBoxOptionRow
                    accessibilityRole="menuitem"
                    accessibilityState={{ disabled: optionDisabled, selected: optionSelected }}
                    disabled={optionDisabled}
                    key={`${typeof option.value}:${String(option.value)}`}
                    label={option.label}
                    onPress={() => {
                      onValueChange(option.value)

                      setExpanded(false)
                    }}
                    selected={optionSelected}
                  />
                )
              })}
            </LumenListBoxPanel>
          )}
        </LumenExpandableContent>
      </View>
    </LumenFieldLayout>
  )
}

export const LumenPicker = <Value extends number | string>(props: LumenPickerProps<Value>): ReactElement => (
  <LumenPickerControl key={String((props.enabled ?? true) && props.options.length > 0)} {...props} />
)

const sliderTrackHeight = 6
const sliderTickSize = 2
// Stepped sliders mark each stop with a dot the track height, so the stops read at a glance.
const sliderSteppedTickSize = 4

export interface LumenSliderProps extends Omit<ViewProps, 'children'> {
  /** Track style: `continuous` (default), `stepped` or `labeled`. */
  appearance?: LumenSliderAppearance
  enabled?: boolean
  label: string
  max?: number
  min?: number
  onValueChange: (value: number) => void
  ref?: LumenViewRef
  step?: number
  value: number
  valueLabel?: string
}

export const LumenSlider = ({
  appearance = 'continuous',
  enabled = true,
  label,
  max = 100,
  min = 0,
  onValueChange,
  ref,
  step: requestedStep,
  style,
  value,
  valueLabel,
  ...props
}: LumenSliderProps): ReactElement => {
  const theme = useLumenTheme()
  const [trackWidth, setTrackWidth] = useState(0)
  const step = resolveLumenSliderAppearanceStep(appearance, min, max, requestedStep)
  const resolved = resolveLumenSliderValue(value, min, max, step)
  const formattedValue = valueLabel ?? String(resolved.value)
  const ticks = resolveLumenSliderTicks(resolved, step !== undefined)
  const stepped = appearance === 'stepped'
  const tickSize = stepped ? sliderSteppedTickSize : sliderTickSize

  const updateFromTouch = (event: NativeSyntheticEvent<NativeTouchEvent>): void => {
    if (!enabled) return

    const location = I18nManager.isRTL ? trackWidth - event.nativeEvent.locationX : event.nativeEvent.locationX

    onValueChange(resolveLumenSliderPosition(location, trackWidth, resolved))
  }

  const handleAccessibilityAction = (event: AccessibilityActionEvent): void => {
    if (!enabled) return

    const action = event.nativeEvent.actionName

    if (action === 'increment' || action === 'decrement') {
      onValueChange(stepLumenSliderValue(resolved, action))
    }
  }

  const handleLayout = (event: LayoutChangeEvent): void => {
    setTrackWidth(event.nativeEvent.layout.width)
  }

  return (
    <View ref={ref} {...props} style={[{ gap: theme.spacing.sm }, style]}>
      <View style={{ alignItems: 'baseline', flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text
          style={{
            color: theme.colors.ink,
            fontSize: theme.fontSizes.sm,
            fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight']
          }}
        >
          {label}
        </Text>
        <Text style={{ color: theme.colors.inkMuted, fontSize: theme.fontSizes.xs }}>{formattedValue}</Text>
      </View>
      <View
        accessible
        accessibilityActions={[{ name: 'decrement' }, { name: 'increment' }]}
        accessibilityLabel={label}
        accessibilityRole="adjustable"
        aria-disabled={!enabled}
        aria-valuemax={resolved.max}
        aria-valuemin={resolved.min}
        aria-valuenow={resolved.value}
        aria-valuetext={formattedValue}
        accessibilityState={{ disabled: !enabled }}
        accessibilityValue={{
          max: resolved.max,
          min: resolved.min,
          now: resolved.value,
          text: formattedValue
        }}
        onAccessibilityAction={handleAccessibilityAction}
        onLayout={handleLayout}
        onMoveShouldSetResponder={() => enabled}
        onResponderGrant={updateFromTouch}
        onResponderMove={updateFromTouch}
        onStartShouldSetResponder={() => enabled}
        style={{
          height: 44,
          justifyContent: 'center',
          opacity: enabled ? 1 : lumenControlMetrics.disabledOpacity
        }}
      >
        <View
          importantForAccessibility="no-hide-descendants"
          style={{
            backgroundColor: theme.colors.surfaceStrong,
            borderRadius: theme.radii.full,
            height: sliderTrackHeight,
            overflow: 'visible'
          }}
        >
          {/* The active range and thumb use the brand, like web `.ui-slider { accent-color: brand }`. */}
          <View
            style={{
              backgroundColor: theme.colors.brand,
              borderRadius: theme.radii.full,
              height: sliderTrackHeight,
              width: `${resolved.percentage}%`
            }}
          />
          {ticks.map(tick => (
            <View
              key={tick}
              style={{
                backgroundColor: tick <= resolved.percentage ? theme.colors.onBrand : theme.colors.inkMuted,
                borderRadius: theme.radii.full,
                height: tickSize,
                marginStart: -tickSize / 2,
                position: 'absolute',
                start: `${tick}%`,
                top: (sliderTrackHeight - tickSize) / 2,
                width: tickSize
              }}
            />
          ))}
          <View
            style={{
              backgroundColor: theme.colors.brand,
              borderColor: theme.colors.surface,
              borderRadius: 10,
              borderWidth: 2,
              height: 20,
              marginStart: -10,
              start: `${resolved.percentage}%`,
              position: 'absolute',
              top: -7,
              width: 20
            }}
          />
        </View>
      </View>
      {appearance === 'labeled' ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: -theme.spacing.xs }}
        >
          <Text style={{ color: theme.colors.inkMuted, fontSize: theme.fontSizes.xs }}>{String(resolved.min)}</Text>
          <Text style={{ color: theme.colors.inkMuted, fontSize: theme.fontSizes.xs }}>{String(resolved.max)}</Text>
        </View>
      ) : null}
    </View>
  )
}

export interface LumenGaugeProps extends Omit<ViewProps, 'children'> {
  /** Ring segments, matching web Meter: 2–24; other counts keep a continuous ring. */
  segments?: number
  center?: ReactNode
  label: string
  max?: number
  ref?: LumenViewRef
  tone?: LumenMetricTone
  value: number
  valueLabel: string
}

export const LumenGauge = ({
  segments,
  center,
  label,
  max = 100,
  ref,
  style,
  tone = 'brand',
  value,
  valueLabel,
  ...props
}: LumenGaugeProps): ReactElement => {
  const theme = useLumenTheme()
  const progress = resolveLumenProgressValue(value, max)
  const circumference = 2 * Math.PI * 44
  const arcs = resolveLumenGaugeArcs(progress.percentage / 100, segments)

  return (
    <View
      ref={ref}
      {...props}
      accessibilityLabel={label}
      accessibilityRole="progressbar"
      accessibilityValue={{ max: progress.max, min: 0, now: progress.value, text: valueLabel }}
      style={[{ alignItems: 'center', gap: theme.spacing.sm }, style]}
    >
      <View
        importantForAccessibility="no-hide-descendants"
        style={{ alignItems: 'center', height: 108, justifyContent: 'center', width: 108 }}
      >
        <Svg height={108} style={{ position: 'absolute' }} viewBox="0 0 108 108" width={108}>
          {arcs.map(arc => (
            <Circle
              key={`track:${arc.start}`}
              cx={54}
              cy={54}
              fill="none"
              r={44}
              stroke={theme.colors.surfaceStrong}
              strokeWidth={10}
              strokeDasharray={`${(arc.end - arc.start) * circumference} ${circumference}`}
              strokeDashoffset={-arc.start * circumference}
              transform="rotate(-90 54 54)"
            />
          ))}
          {arcs.map(arc =>
            arc.filledEnd > arc.start ? (
              <Circle
                key={`fill:${arc.start}`}
                cx={54}
                cy={54}
                fill="none"
                r={44}
                stroke={resolveLumenMetricColor(theme.colors, tone)}
                strokeDasharray={`${(arc.filledEnd - arc.start) * circumference} ${circumference}`}
                strokeDashoffset={-arc.start * circumference}
                strokeLinecap={arcs.length === 1 ? 'round' : 'butt'}
                strokeWidth={10}
                transform="rotate(-90 54 54)"
              />
            ) : null
          )}
        </Svg>
        {center ?? (
          <Text
            style={{
              color: theme.colors.ink,
              fontSize: theme.fontSizes.sm,
              fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight']
            }}
          >
            {valueLabel}
          </Text>
        )}
      </View>
      <Text
        style={{
          color: theme.colors.inkSoft,
          fontSize: theme.fontSizes.xs,
          fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight']
        }}
      >
        {label}
      </Text>
    </View>
  )
}

/** Controlled interval with independent, named adjustable endpoints. */
export interface LumenRangeSliderProps extends Omit<ViewProps, 'children'> {
  enabled?: boolean
  endLabel?: string
  formatValue?: (value: number) => string
  label: string
  max?: number
  min?: number
  onValueChange: (value: readonly [number, number]) => void
  readOnly?: boolean
  ref?: LumenViewRef
  startLabel?: string
  step?: number
  value: readonly [number, number]
}

export const LumenRangeSlider = ({
  enabled = true,
  endLabel = 'Maximum',
  formatValue = String,
  label,
  max = 100,
  min = 0,
  onValueChange,
  readOnly = false,
  ref,
  startLabel = 'Minimum',
  step,
  style,
  value,
  ...props
}: LumenRangeSliderProps): ReactElement => {
  const theme = useLumenTheme()
  const [start, end] = resolveLumenRangeValue(value, min, max, step)
  const editable = enabled && !readOnly
  const sliderStep = step === undefined ? {} : { step }

  return (
    <View ref={ref} {...props} style={[{ gap: theme.spacing.sm }, style]}>
      <LumenSlider
        enabled={editable}
        label={`${label} · ${startLabel}`}
        max={max}
        min={min}
        onValueChange={next => {
          if (editable) onValueChange([Math.min(next, end), end])
        }}
        {...sliderStep}
        value={start}
        valueLabel={formatValue(start)}
      />
      <LumenSlider
        enabled={editable}
        label={`${label} · ${endLabel}`}
        max={max}
        min={min}
        onValueChange={next => {
          if (editable) onValueChange([start, Math.max(start, next)])
        }}
        {...sliderStep}
        value={end}
        valueLabel={formatValue(end)}
      />
    </View>
  )
}
