import { type ReactElement, type ReactNode, useState } from 'react'
import { Platform, Pressable, type PressableProps, View, type ViewProps, type ViewStyle } from 'react-native'

import { resolveLumenToggleAccessibility } from './ai-recipes.js'
import { assertLumenUniqueValues } from './everyday-recipes.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import type { LumenIconName } from './icons.generated.js'
import type { LumenViewRef } from './native-ref-types.js'
import { LumenIcon, LumenText } from './primitives.js'
import { resolveLumenKeyName, useLumenRadioKeyboard } from './radio-keyboard.js'
import {
  mixLumenColors,
  resolveLumenBorderWidth,
  resolveLumenCardBorderColor,
  resolveLumenIconSize
} from './recipes.js'
import { LumenCheckbox, type LumenSelectionOption } from './selection-components.js'
import { resolveLumenCheckboxBox } from './selection-recipes.js'
import { LumenCheckIconGraphic } from './static-icons/check.generated.js'
import type { LumenTheme } from './theme.js'
import { useLumenTheme } from './theme-context.js'

const touchSize = (): number => (Platform.OS === 'android' ? 48 : 44)
const toggleValue = (values: readonly string[], value: string): string[] =>
  values.includes(value) ? values.filter(item => item !== value) : [...values, value]
// Match web: vertical groups stack full-width options; only horizontal groups wrap.
const resolveSelectionListStyle = (orientation: 'vertical' | 'horizontal'): ViewStyle => ({
  flexDirection: orientation === 'horizontal' ? 'row' : 'column',
  flexWrap: orientation === 'horizontal' ? 'wrap' : 'nowrap',
  gap: 12
})
// Selection cards align to the top like web; centre each leading glyph on the label's first line.
const selectionIndicatorSize = 18
const resolveFirstLineOffset = (theme: LumenTheme, size: number): number =>
  Math.max(0, (theme.fontSizes.md * 1.5 - size) / 2)
// Card marks follow web `accent-color: brand`; standalone checkboxes keep the brand-solid box.
const resolveSelectionCardMark = (theme: LumenTheme, checked: boolean): ViewStyle =>
  checked
    ? { backgroundColor: theme.colors.brand, borderColor: theme.colors.brand }
    : resolveLumenCheckboxBox(theme, false)

export interface LumenToggleButtonProps extends Omit<PressableProps, 'children' | 'disabled' | 'onPress'> {
  label: string
  icon?: LumenIconName
  iconOnly?: boolean
  pressed?: boolean
  defaultPressed?: boolean
  onPressedChange?: (pressed: boolean) => void
  disabled?: boolean
  ref?: LumenViewRef
}

export const LumenToggleButton = ({
  label,
  icon,
  iconOnly = false,
  pressed,
  defaultPressed = false,
  onPressedChange,
  disabled = false,
  ref,
  style,
  ...props
}: LumenToggleButtonProps): ReactElement => {
  const theme = useLumenTheme()
  const [internal, setInternal] = useState(defaultPressed)
  const selected = pressed ?? internal
  const semantics = resolveLumenToggleAccessibility(Platform.OS, selected, disabled)

  return (
    <Pressable
      {...props}
      {...semantics.web}
      ref={ref}
      accessibilityLabel={label}
      accessibilityRole={semantics.accessibilityRole}
      accessibilityState={semantics.accessibilityState}
      disabled={disabled}
      onPress={() => {
        if (disabled) return
        if (pressed === undefined) setInternal(!selected)
        onPressedChange?.(!selected)
      }}
      style={state => [
        {
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: touchSize(),
          minWidth: touchSize(),
          opacity: disabled ? 0.6 : 1
        },
        typeof style === 'function' ? style(state) : style
      ]}
    >
      {({ pressed: down }) => (
        <View
          pointerEvents="none"
          style={{
            minHeight: 36,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            paddingVertical: 7,
            paddingHorizontal: 12,
            borderRadius: theme.radii.sm,
            borderWidth: resolveLumenBorderWidth(theme),
            borderColor:
              selected || down ? mixLumenColors(theme.colors.brand, theme.colors.surface, 0.28) : 'transparent',
            backgroundColor: selected || down ? theme.colors.brandSoft : 'transparent'
          }}
        >
          {icon ? (
            <LumenIcon name={icon} size="sm" color={selected || down ? theme.colors.ink : theme.colors.inkSoft} />
          ) : null}
          {!iconOnly || !icon ? (
            <LumenText
              style={{
                color: selected || down ? theme.colors.ink : theme.colors.inkSoft,
                fontSize: 14,
                fontWeight: '600'
              }}
            >
              {label}
            </LumenText>
          ) : null}
        </View>
      )}
    </Pressable>
  )
}

export interface LumenToggleGroupItem {
  value: string
  label: string
  icon?: LumenIconName
  disabled?: boolean
}
export interface LumenToggleGroupProps extends Omit<ViewProps, 'children'> {
  label: string
  items: readonly LumenToggleGroupItem[]
  value?: readonly string[]
  defaultValue?: readonly string[]
  onValueChange?: (value: string[]) => void
  disabled?: boolean
}

export const LumenToggleGroup = ({
  label,
  items,
  value,
  defaultValue = [],
  onValueChange,
  disabled = false,
  style,
  ...props
}: LumenToggleGroupProps): ReactElement => {
  const theme = useLumenTheme()
  const [internal, setInternal] = useState<readonly string[]>(defaultValue)
  const selected = value ?? internal
  assertLumenUniqueValues(items, 'LumenToggleGroup')

  return (
    <View
      {...props}
      role="group"
      accessibilityLabel={label}
      style={[
        {
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignSelf: 'flex-start',
          gap: 4,
          padding: 4,
          borderWidth: resolveLumenBorderWidth(theme),
          borderColor: theme.colors.line,
          borderRadius: theme.radii.md,
          backgroundColor: theme.colors.surface
        },
        style
      ]}
    >
      {items.map(item => (
        <LumenToggleButton
          key={item.value}
          label={item.label}
          {...(item.icon ? { icon: item.icon } : {})}
          disabled={disabled || item.disabled === true}
          pressed={selected.includes(item.value)}
          onPressedChange={() => {
            const next = toggleValue(selected, item.value)
            if (value === undefined) setInternal(next)
            onValueChange?.(next)
          }}
        />
      ))}
    </View>
  )
}

interface GroupHeadingProps {
  label: string
  description?: string | undefined
  errorMessage?: string | undefined
  required?: boolean
  requiredLabel?: string
}
const GroupHeading = ({
  label,
  description,
  errorMessage,
  required,
  requiredLabel = 'Required'
}: GroupHeadingProps): ReactElement => {
  const theme = useLumenTheme()
  // Helper and error text stay at the label's 14px so neither outranks the group label.
  const helperText = { fontSize: theme.fontSizes.sm, lineHeight: theme.fontSizes.sm * 1.5 }
  return (
    <View style={{ gap: 4 }}>
      <LumenText
        style={{ color: errorMessage ? theme.colors.danger : theme.colors.ink, fontWeight: '600', fontSize: 14 }}
      >
        {label}
        {required ? ` · ${requiredLabel}` : ''}
      </LumenText>
      {description ? (
        <LumenText tone="soft" style={helperText}>
          {description}
        </LumenText>
      ) : null}
      {errorMessage ? (
        <LumenText accessibilityLiveRegion="polite" style={[helperText, { color: theme.colors.danger }]}>
          {errorMessage}
        </LumenText>
      ) : null}
    </View>
  )
}

export interface LumenCheckboxGroupProps extends Omit<ViewProps, 'children'> {
  label: string
  description?: string
  options: readonly LumenSelectionOption[]
  value: readonly string[]
  onValueChange: (value: string[]) => void
  orientation?: 'vertical' | 'horizontal'
  errorMessage?: string
  disabled?: boolean
  required?: boolean
  requiredLabel?: string
}

export const LumenCheckboxGroup = ({
  label,
  description,
  options,
  value,
  onValueChange,
  orientation = 'vertical',
  errorMessage,
  disabled = false,
  required = false,
  requiredLabel = 'Required',
  style,
  ...props
}: LumenCheckboxGroupProps): ReactElement => {
  assertLumenUniqueValues(options, 'LumenCheckboxGroup')
  return (
    <View
      {...props}
      role="group"
      accessibilityLabel={label}
      accessibilityHint={[description, required ? requiredLabel : '', errorMessage].filter(Boolean).join('. ')}
      style={[{ gap: 12 }, style]}
    >
      <GroupHeading
        label={label}
        description={description}
        errorMessage={errorMessage}
        required={required}
        requiredLabel={requiredLabel}
      />
      <View style={resolveSelectionListStyle(orientation)}>
        {options.map(option => (
          <LumenCheckbox
            key={option.value}
            label={option.label}
            accessibilityHint={[label, option.description, required ? requiredLabel : '', errorMessage]
              .filter(Boolean)
              .join('. ')}
            {...(option.description ? { description: option.description } : {})}
            disabled={disabled || option.disabled === true}
            style={{ minHeight: touchSize() }}
            checked={value.includes(option.value)}
            onCheckedChange={() => {
              onValueChange(toggleValue(value, option.value))
            }}
          />
        ))}
      </View>
    </View>
  )
}

interface SelectionCardProps extends Omit<PressableProps, 'children' | 'disabled' | 'onPress'> {
  label: string
  description?: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  icon?: LumenIconName
  /** Non-interactive supporting content; the entire card is one selection control. */
  addon?: ReactNode
  variant?: 'outline' | 'soft'
  invalid?: boolean
  disabled?: boolean
  ref?: LumenViewRef
}
export type LumenCheckboxCardProps = SelectionCardProps

const SelectionCard = ({
  label,
  description,
  checked,
  onCheckedChange,
  icon,
  addon,
  variant = 'outline',
  invalid = false,
  disabled = false,
  radio = false,
  ref,
  style,
  onKeyDown,
  ...props
}: SelectionCardProps & { radio?: boolean }): ReactElement => {
  const theme = useLumenTheme()
  let borderColor = resolveLumenCardBorderColor(theme)
  if (checked) borderColor = theme.colors.brand
  if (invalid) borderColor = theme.colors.danger
  let backgroundColor = variant === 'soft' ? theme.colors.surfaceMuted : theme.colors.surface
  if (checked) backgroundColor = theme.colors.brandSoft
  if (disabled) backgroundColor = theme.colors.surfaceMuted
  const indicator = radio ? (
    <View style={{ height: 8, width: 8, borderRadius: 4, backgroundColor: theme.colors.onBrand }} />
  ) : (
    <LumenGlyphIcon icon={LumenCheckIconGraphic} size={12} color={theme.colors.onBrand} />
  )
  return (
    <Pressable
      {...props}
      ref={ref}
      accessibilityLabel={label}
      accessibilityHint={description}
      accessibilityRole={radio ? 'radio' : 'checkbox'}
      accessibilityState={{ checked, disabled }}
      aria-checked={checked}
      disabled={disabled}
      onPress={() => {
        if (!disabled) onCheckedChange(radio || !checked)
      }}
      onKeyDown={event => {
        onKeyDown?.(event)
        const key = resolveLumenKeyName(event)
        if (Platform.OS !== 'web' || event.defaultPrevented || (key !== ' ' && key !== 'Spacebar')) return
        event.preventDefault()
        if (!disabled && !('repeat' in event.nativeEvent && event.nativeEvent.repeat === true))
          onCheckedChange(radio || !checked)
      }}
      style={state => [
        {
          minHeight: touchSize(),
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: 8,
          padding: 16,
          borderRadius: theme.radii.lg,
          borderWidth: checked ? Math.max(2, resolveLumenBorderWidth(theme)) : resolveLumenBorderWidth(theme),
          borderColor,
          backgroundColor,
          opacity: disabled ? 0.6 : 1
        },
        typeof style === 'function' ? style(state) : style
      ]}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          width: selectionIndicatorSize,
          height: selectionIndicatorSize,
          marginTop: resolveFirstLineOffset(theme, selectionIndicatorSize),
          borderRadius: radio ? selectionIndicatorSize / 2 : Math.min(4, theme.radii.sm),
          borderWidth: 1,
          ...resolveSelectionCardMark(theme, checked)
        }}
      >
        {checked ? indicator : null}
      </View>
      {icon ? (
        <LumenIcon
          name={icon}
          color={theme.colors.inkSoft}
          style={{ marginTop: resolveFirstLineOffset(theme, resolveLumenIconSize('md')) }}
        />
      ) : null}
      <View style={{ flex: 1, gap: 4 }}>
        <LumenText style={{ color: theme.colors.ink, fontWeight: '600' }}>{label}</LumenText>
        {description ? (
          // Web selection-card description: ink-soft at 14px with a 1.5 line height.
          <LumenText tone="soft" style={{ fontSize: theme.fontSizes.sm, lineHeight: theme.fontSizes.sm * 1.5 }}>
            {description}
          </LumenText>
        ) : null}
      </View>
      {addon}
    </Pressable>
  )
}
export const LumenCheckboxCard = (props: LumenCheckboxCardProps): ReactElement => <SelectionCard {...props} />

export interface LumenRadioCardOption extends LumenSelectionOption {
  icon?: LumenIconName
}
export interface LumenRadioCardGroupProps extends Omit<ViewProps, 'children'> {
  label: string
  options: readonly LumenRadioCardOption[]
  value: string
  onValueChange: (value: string) => void
  variant?: 'outline' | 'soft'
  orientation?: 'vertical' | 'horizontal'
  errorMessage?: string
  disabled?: boolean
}
export const LumenRadioCardGroup = ({
  label,
  options,
  value,
  onValueChange,
  variant = 'outline',
  orientation = 'vertical',
  errorMessage,
  disabled = false,
  style,
  ...props
}: LumenRadioCardGroupProps): ReactElement => {
  const keyboard = useLumenRadioKeyboard(
    options.map(option => disabled || option.disabled === true),
    index => {
      const option = options[index]
      if (option && !disabled && !option.disabled) onValueChange(option.value)
    }
  )
  assertLumenUniqueValues(options, 'LumenRadioCardGroup')
  const selectedEnabled = options.findIndex(option => option.value === value && !option.disabled)
  const firstEnabled = options.findIndex(option => !option.disabled)
  return (
    <View
      {...props}
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      accessibilityHint={errorMessage}
      style={[{ gap: 12 }, style]}
    >
      <GroupHeading label={label} errorMessage={errorMessage} />
      <View style={resolveSelectionListStyle(orientation)}>
        {options.map((option, index) => (
          <SelectionCard
            key={option.value}
            label={option.label}
            {...(option.description ? { description: option.description } : {})}
            {...(option.icon ? { icon: option.icon } : {})}
            radio
            checked={value === option.value}
            disabled={disabled || option.disabled === true}
            variant={variant}
            invalid={Boolean(errorMessage)}
            tabIndex={
              disabled || option.disabled || index !== (selectedEnabled >= 0 ? selectedEnabled : firstEnabled) ? -1 : 0
            }
            ref={instance => {
              keyboard.setRef(index, instance)
            }}
            onKeyDown={event => {
              keyboard.onKeyDown(index, event)
            }}
            onCheckedChange={() => {
              onValueChange(option.value)
            }}
          />
        ))}
      </View>
    </View>
  )
}
