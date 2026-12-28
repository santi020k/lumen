import type { LumenSelectionCardVariant } from '@santi020k/lumen-core/form-appearance'
import { createContext, type ReactElement, type ReactNode, use, useState } from 'react'
import { Platform, Pressable, type PressableProps, View, type ViewProps, type ViewStyle } from 'react-native'

import { resolveLumenToggleAccessibility } from './ai-recipes.js'
import {
  assertLumenUniqueValues,
  type LumenToggleGroupAppearance,
  resolveLumenToggleButtonEdge,
  resolveLumenToggleGroupFrame
} from './everyday-recipes.js'
import { LumenChoiceRowContext } from './form-appearance-context.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import type { LumenIconGraphic } from './icon-primitives.js'
import type { LumenViewRef } from './native-ref-types.js'
import { LumenIcon, LumenText } from './primitives.js'
import { resolveLumenKeyName, useLumenRadioKeyboard } from './radio-keyboard.js'
import { mixLumenColors, resolveLumenBorderWidth, resolveLumenIconSize } from './recipes.js'
import {
  type LumenSelectionCardLayout,
  lumenSelectionCardMetrics,
  resolveLumenSelectionCard,
  resolveLumenSelectionCardContentStyle
} from './selection-card-recipes.js'
import { LumenCheckbox, type LumenSelectionOption } from './selection-components.js'
import { LumenSelectionPop } from './selection-motion.js'
import { resolveLumenCheckboxBox } from './selection-recipes.js'
import { LumenCheckIconGraphic } from './static-icons/check.generated.js'
import type { LumenTheme } from './theme.js'
import { useLumenTheme } from './theme-context.js'
import { lumenToolbarMetrics, resolveLumenToolbarHitSlop, useLumenToolbarScope } from './toolbar-context.js'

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
const selectionIndicatorSize = lumenSelectionCardMetrics.indicatorSize
const resolveFirstLineOffset = (theme: LumenTheme, size: number): number =>
  Math.max(0, (theme.fontSizes.md * 1.5 - size) / 2)
// Card marks follow web `accent-color: brand`; standalone checkboxes keep the brand-solid box.
const resolveSelectionCardMark = (theme: LumenTheme, checked: boolean): ViewStyle =>
  checked
    ? { backgroundColor: theme.colors.brand, borderColor: theme.colors.brand }
    : resolveLumenCheckboxBox(theme, false)

// Buttons outside a group, and inside a toolbar, keep the connected look.
const LumenToggleGroupAppearanceContext = createContext<LumenToggleGroupAppearance>('connected')

export interface LumenToggleButtonProps extends Omit<PressableProps, 'children' | 'disabled' | 'onPress'> {
  label: string
  /** A graphic such as `LumenItalicIconGraphic` from `@santi020k/lumen-react-native/icons/italic`. */
  icon?: LumenIconGraphic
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
  hitSlop,
  onHoverIn,
  onHoverOut,
  ref,
  style,
  ...props
}: LumenToggleButtonProps): ReactElement => {
  const theme = useLumenTheme()
  const toolbar = useLumenToolbarScope()
  const [hovered, setHovered] = useState(false)
  const [internal, setInternal] = useState(defaultPressed)
  const selected = pressed ?? internal
  const semantics = resolveLumenToggleAccessibility(Platform.OS, selected, disabled)
  const groupAppearance = use(LumenToggleGroupAppearanceContext)

  return (
    <Pressable
      {...props}
      {...semantics.web}
      ref={ref}
      accessibilityLabel={label}
      accessibilityRole={semantics.accessibilityRole}
      accessibilityState={semantics.accessibilityState}
      disabled={disabled}
      // Inside a toolbar the 32pt control reaches the touch target through its slop.
      hitSlop={
        hitSlop === undefined && toolbar ? resolveLumenToolbarHitSlop(Platform.OS, toolbar.orientation) : hitSlop
      }
      onHoverIn={event => {
        setHovered(true)

        onHoverIn?.(event)
      }}
      onHoverOut={event => {
        setHovered(false)

        onHoverOut?.(event)
      }}
      onPress={() => {
        if (disabled) return
        if (pressed === undefined) setInternal(!selected)
        onPressedChange?.(!selected)
      }}
      style={state => [
        {
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: toolbar ? lumenToolbarMetrics.controlSize : touchSize(),
          minWidth: toolbar ? lumenToolbarMetrics.controlSize : touchSize(),
          opacity: disabled ? 0.6 : 1
        },
        typeof style === 'function' ? style(state) : style
      ]}
    >
      {({ pressed: down }) =>
        toolbar ? (
          <ToolbarToggleContent
            active={down || (hovered && !disabled)}
            icon={icon}
            iconOnly={iconOnly}
            label={label}
            selected={selected}
          />
        ) : (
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
              borderRadius: groupAppearance === 'pill' ? theme.radii.full : theme.radii.sm,
              borderWidth:
                groupAppearance === 'separated'
                  ? Math.max(1, resolveLumenBorderWidth(theme))
                  : resolveLumenBorderWidth(theme),
              borderColor: resolveLumenToggleButtonEdge(theme, groupAppearance, selected || down),
              backgroundColor: selected || down ? theme.colors.brandSoft : 'transparent'
            }}
          >
            {icon ? (
              <LumenIcon icon={icon} size="sm" color={selected || down ? theme.colors.ink : theme.colors.inkSoft} />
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
        )
      }
    </Pressable>
  )
}

interface ToolbarToggleContentProps {
  /** Pressed, or hovered on the web. */
  active: boolean
  icon: LumenIconGraphic | undefined
  iconOnly: boolean
  label: string
  selected: boolean
}

/**
 * The toggle at the compact toolbar size (web `.ui-toolbar .ui-toggle`): a 32pt control with 8pt side
 * padding, border included, and 13pt medium text. Rest reads ink-soft on no fill; hover or a press fills it
 * muted with ink, like a ghost button; on fills it brand-soft with brand content, deepening 10% toward the
 * brand while hovered or pressed.
 */
const ToolbarToggleContent = ({ active, icon, iconOnly, label, selected }: ToolbarToggleContentProps): ReactElement => {
  const theme = useLumenTheme()
  let backgroundColor = active ? theme.colors.surfaceMuted : 'transparent'
  let color = active ? theme.colors.ink : theme.colors.inkSoft

  if (selected) {
    backgroundColor = active ? mixLumenColors(theme.colors.brand, theme.colors.brandSoft, 0.1) : theme.colors.brandSoft
    color = theme.colors.brand
  }

  return (
    <View
      pointerEvents="none"
      style={{
        alignItems: 'center',
        alignSelf: 'stretch',
        backgroundColor,
        borderColor: 'transparent',
        borderRadius: theme.radii.sm,
        borderWidth: resolveLumenBorderWidth(theme),
        flexDirection: 'row',
        flexGrow: 1,
        gap: lumenToolbarMetrics.contentGap,
        justifyContent: 'center',
        minHeight: lumenToolbarMetrics.controlSize,
        minWidth: lumenToolbarMetrics.controlSize,
        paddingHorizontal: lumenToolbarMetrics.togglePaddingHorizontal - resolveLumenBorderWidth(theme)
      }}
    >
      {icon ? <LumenIcon color={color} icon={icon} size="sm" /> : null}
      {!iconOnly || !icon ? (
        <LumenText style={{ color, fontSize: lumenToolbarMetrics.fontSize, fontWeight: '500' }}>{label}</LumenText>
      ) : null}
    </View>
  )
}

export interface LumenToggleGroupItem {
  value: string
  label: string
  icon?: LumenIconGraphic
  disabled?: boolean
}
export interface LumenToggleGroupProps extends Omit<ViewProps, 'children'> {
  /** Frame style: `connected` (default), `separated` or `pill`. A group inside a toolbar keeps the toolbar look. */
  appearance?: LumenToggleGroupAppearance
  label: string
  items: readonly LumenToggleGroupItem[]
  value?: readonly string[]
  defaultValue?: readonly string[]
  onValueChange?: (value: string[]) => void
  disabled?: boolean
}

export const LumenToggleGroup = ({
  appearance = 'connected',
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
  const toolbar = useLumenToolbarScope()
  const [internal, setInternal] = useState<readonly string[]>(defaultValue)
  const selected = value ?? internal
  assertLumenUniqueValues(items, 'LumenToggleGroup')

  return (
    <View
      {...props}
      role="group"
      accessibilityLabel={label}
      style={[
        // Inside a toolbar a group is spacing, not a box: it drops its frame and keeps the 2pt control gap.
        toolbar
          ? {
              alignItems: 'center',
              flexDirection: toolbar.orientation === 'horizontal' ? 'row' : 'column',
              gap: lumenToolbarMetrics.controlGap
            }
          : resolveLumenToggleGroupFrame(theme, appearance),
        style
      ]}
    >
      <LumenToggleGroupAppearanceContext value={toolbar ? 'connected' : appearance}>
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
      </LumenToggleGroupAppearanceContext>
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
const GroupError = ({ children }: { children: string }): ReactElement => {
  const theme = useLumenTheme()
  // Helper and error text stay at the label's 14px so neither outranks the group label.
  const helperText = { fontSize: theme.fontSizes.sm, lineHeight: theme.fontSizes.sm * 1.5 }
  return (
    <LumenText accessibilityLiveRegion="polite" style={[helperText, { color: theme.colors.danger }]}>
      {children}
    </LumenText>
  )
}

const GroupHeading = ({
  label,
  description,
  errorMessage,
  required,
  requiredLabel = 'Required'
}: GroupHeadingProps): ReactElement => {
  const theme = useLumenTheme()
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
      {errorMessage ? <GroupError>{errorMessage}</GroupError> : null}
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
  icon?: LumenIconGraphic
  /** Non-interactive supporting content; the entire card is one selection control. */
  addon?: ReactNode
  /**
   * `tile` stacks a larger icon over the text with the mark in the corner. `chip` is a compact pill with only its
   * label and icon: the description becomes its accessibility hint, and `addon` isn't drawn.
   */
  variant?: LumenSelectionCardVariant
  /** Pulse a newly selected tile. Disabled and initially checked tiles stay still. */
  selectionMotion?: 'none' | 'pop'
  invalid?: boolean
  disabled?: boolean
  ref?: LumenViewRef
}
export type LumenCheckboxCardProps = SelectionCardProps

// Tiles pin the mark to their top trailing corner; rows centre it with the text.
const resolveSelectionIndicatorPlacement = (theme: LumenTheme, layout: LumenSelectionCardLayout): ViewStyle => {
  if (layout === 'tile') {
    return { end: lumenSelectionCardMetrics.padding, position: 'absolute', top: lumenSelectionCardMetrics.padding }
  }
  return layout === 'row' ? {} : { marginTop: resolveFirstLineOffset(theme, selectionIndicatorSize) }
}

interface SelectionCardIndicatorProps {
  checked: boolean
  layout: LumenSelectionCardLayout
  radio: boolean
}

const SelectionCardIndicator = ({ checked, layout, radio }: SelectionCardIndicatorProps): ReactElement => {
  const theme = useLumenTheme()
  const mark = radio ? (
    <View style={{ height: 8, width: 8, borderRadius: 4, backgroundColor: theme.colors.onBrand }} />
  ) : (
    <LumenGlyphIcon icon={LumenCheckIconGraphic} size={12} color={theme.colors.onBrand} />
  )
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        width: selectionIndicatorSize,
        height: selectionIndicatorSize,
        borderRadius: radio ? selectionIndicatorSize / 2 : Math.min(4, theme.radii.sm),
        borderWidth: 1,
        ...resolveSelectionIndicatorPlacement(theme, layout),
        ...resolveSelectionCardMark(theme, checked)
      }}
    >
      {checked ? mark : null}
    </View>
  )
}

interface SelectionCardIconProps {
  color: string
  icon: LumenIconGraphic
  layout: LumenSelectionCardLayout
}

const SelectionCardIcon = ({ color, icon, layout }: SelectionCardIconProps): ReactElement => {
  const theme = useLumenTheme()
  if (layout === 'tile' || layout === 'chip') {
    const size = layout === 'tile' ? lumenSelectionCardMetrics.tileIconSize : lumenSelectionCardMetrics.chipIconSize
    return <LumenGlyphIcon icon={icon} color={color} size={size} />
  }
  const offset = layout === 'row' ? 0 : resolveFirstLineOffset(theme, resolveLumenIconSize('md'))
  return <LumenIcon icon={icon} color={color} style={{ marginTop: offset }} />
}

const SelectionCard = ({
  label,
  description,
  checked,
  onCheckedChange,
  icon,
  addon,
  variant = 'outline',
  selectionMotion = 'none',
  invalid = false,
  disabled = false,
  radio = false,
  frameStyle,
  ref,
  style,
  onKeyDown,
  ...props
}: SelectionCardProps & { radio?: boolean; frameStyle?: ViewStyle | null }): ReactElement => {
  const theme = useLumenTheme()
  const layout: LumenSelectionCardLayout = use(LumenChoiceRowContext) ? 'row' : variant
  const chip = layout === 'chip'
  const recipe = resolveLumenSelectionCard(theme, { checked, disabled, invalid }, layout)
  const indicator = <SelectionCardIndicator checked={checked} layout={layout} radio={radio} />
  const pop = selectionMotion === 'pop' && layout === 'tile'
  const card = (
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
        { minHeight: touchSize(), ...recipe.container, ...(pop && { flexGrow: 1 }) },
        typeof style === 'function' ? style(state) : style
      ]}
    >
      {chip || layout === 'row' ? null : indicator}
      {icon ? <SelectionCardIcon color={recipe.iconColor} icon={icon} layout={layout} /> : null}
      <View style={resolveLumenSelectionCardContentStyle(layout, Boolean(icon))}>
        <LumenText
          style={{
            color: recipe.labelColor,
            fontWeight: '600',
            ...(chip ? { fontSize: theme.fontSizes.sm, lineHeight: theme.fontSizes.sm * 1.5 } : {})
          }}
        >
          {label}
        </LumenText>
        {description && !chip ? (
          // Web selection-card description: ink-soft at 14px with a 1.5 line height.
          <LumenText tone="soft" style={{ fontSize: theme.fontSizes.sm, lineHeight: theme.fontSizes.sm * 1.5 }}>
            {description}
          </LumenText>
        ) : null}
      </View>
      {chip ? null : addon}
      {layout === 'row' ? indicator : null}
    </Pressable>
  )
  return pop ? (
    <LumenSelectionPop active={!disabled} checked={checked} style={frameStyle}>
      {card}
    </LumenSelectionPop>
  ) : (
    card
  )
}
export const LumenCheckboxCard = (props: LumenCheckboxCardProps): ReactElement => <SelectionCard {...props} />

export interface LumenRadioCardOption extends LumenSelectionOption {
  icon?: LumenIconGraphic
}
export interface LumenRadioCardGroupProps extends Omit<ViewProps, 'children'> {
  label: string
  options: readonly LumenRadioCardOption[]
  value: string
  onValueChange: (value: string) => void
  variant?: LumenSelectionCardVariant
  /** Pulse a newly selected tile. Disabled and initially checked tiles stay still. */
  selectionMotion?: 'none' | 'pop'
  orientation?: 'vertical' | 'horizontal'
  errorMessage?: string
  disabled?: boolean
}

interface RadioCardListProps {
  children: readonly ReactElement[]
  errorMessage: string | undefined
  label: string
  orientation: 'vertical' | 'horizontal'
}

// Inside a choice list the cards are its rows, so the group's label and error keep the rows' padding.
const RadioCardList = ({ children, errorMessage, label, orientation }: RadioCardListProps): ReactElement => {
  const theme = useLumenTheme()
  const list = use(LumenChoiceRowContext)
  if (!list) {
    return (
      <>
        <GroupHeading label={label} errorMessage={errorMessage} />
        <View style={resolveSelectionListStyle(orientation)}>{children}</View>
      </>
    )
  }
  const divider = { borderTopColor: theme.colors.line, borderTopWidth: resolveLumenBorderWidth(theme) }
  // The list's legend already shows what the choice is about, so only an error still needs its own line.
  let heading: ReactElement | null = <GroupHeading label={label} errorMessage={errorMessage} />
  if (list.legend) heading = errorMessage ? <GroupError>{errorMessage}</GroupError> : null
  return (
    <>
      {heading ? (
        <View style={{ paddingHorizontal: lumenSelectionCardMetrics.padding, paddingVertical: theme.spacing.md }}>
          {heading}
        </View>
      ) : null}
      {children.map((child, index) => (
        <View key={child.key} style={heading !== null || index > 0 ? divider : undefined}>
          {child}
        </View>
      ))}
    </>
  )
}

export const LumenRadioCardGroup = ({
  label,
  options,
  value,
  onValueChange,
  variant = 'outline',
  selectionMotion = 'none',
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
  const joined = use(LumenChoiceRowContext) !== null
  const selectedEnabled = options.findIndex(option => option.value === value && !option.disabled)
  const firstEnabled = options.findIndex(option => !option.disabled)
  // Tiles share a horizontal row evenly instead of hugging their text.
  const tileStyle =
    variant === 'tile' && orientation === 'horizontal' && !joined
      ? { flexBasis: lumenSelectionCardMetrics.tileMinWidth, flexGrow: 1, flexShrink: 1 }
      : null
  return (
    <View
      {...props}
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      accessibilityHint={errorMessage}
      style={[joined ? null : { gap: 12 }, style]}
    >
      <RadioCardList errorMessage={errorMessage} label={label} orientation={orientation}>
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
            selectionMotion={selectionMotion}
            style={selectionMotion === 'pop' ? null : tileStyle}
            frameStyle={tileStyle}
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
      </RadioCardList>
    </View>
  )
}
