import { type ComponentRef, type ReactElement, type ReactNode, useCallback, useEffect, useId, useRef } from 'react'
import {
  type HostInstance,
  Platform,
  Pressable,
  type PressableProps,
  ScrollView,
  Text,
  type TextStyle,
  View,
  type ViewProps
} from 'react-native'

import { LumenGlyphIcon } from './glyph-icon.js'
import type { LumenIconGraphic } from './icon-primitives.js'
import type { LumenViewRef } from './native-ref-types.js'
import { resolveLumenKeyName, useLumenRadioKeyboard } from './radio-keyboard.js'
import {
  resolveLumenBorderWidth,
  resolveLumenButtonOpacity,
  resolveLumenControlBorderWidth,
  resolveLumenFontFamilyStyle
} from './recipes.js'
import { useLumenReducedMotion } from './reduced-motion.js'
import {
  type LumenCheckboxAppearance,
  type LumenRadioAppearance,
  type LumenSegmentedControlAppearance,
  type LumenTabsAppearance,
  lumenSegmentDisabledOpacity,
  resolveLumenCheckboxBoxAppearance,
  resolveLumenRadioIndicator,
  resolveLumenRadioRowStyle,
  resolveLumenSegmentAppearance,
  resolveLumenSegmentedLayout,
  resolveLumenSegmentedLayoutStyles,
  resolveLumenSegmentMetrics,
  resolveLumenSelectionState,
  resolveLumenTabItemAppearance,
  resolveLumenTabListAppearance
} from './selection-recipes.js'
import { LumenCheckIconGraphic } from './static-icons/check.generated.js'
import { LumenMinusIconGraphic } from './static-icons/minus.generated.js'
import { useLumenTheme } from './theme-context.js'

// Web checkboxes are a 1rem box; native draws an 18pt box (16pt compact) inside the 44pt row target.
const checkboxLabelLineHeight = 20

// Ring, solid and trailing radio indicators share one 22pt ring.
const radioRingSize = 22
const radioDotSize = 10

// Web `.ui-segmented` insets options 3px from the track and from each other.
const segmentTrackInset = 3

// Web `.ui-tabs [role="tablist"]` insets 36px tabs 4px inside a muted track.
const tabTrackInset = 4
const tabMinHeight = 36
const tabHitSlop = { bottom: tabTrackInset, top: tabTrackInset }

export interface LumenSelectionOption {
  /** Visible and announced alongside the label in badge tabs. */
  badge?: string
  description?: string
  disabled?: boolean
  /**
   * Icon drawn before the label. The `icons` segmented-control appearance draws only the icon and keeps the label
   * as the accessible name, so it stays meaningful to screen readers.
   */
  icon?: LumenIconGraphic
  label: string
  value: string
}

export interface LumenCheckboxProps extends Omit<PressableProps, 'children' | 'disabled' | 'onPress'> {
  /** Box shape or row treatment. Supply description for descriptive rows. */
  appearance?: LumenCheckboxAppearance
  checked: boolean
  description?: string
  disabled?: boolean
  /**
   * Shows a mixed state, such as a parent of partly selected rows, with a minus mark. Pressing an
   * indeterminate checkbox requests `true`, like web. Defaults to `false`.
   */
  indeterminate?: boolean
  label: string
  onCheckedChange: (checked: boolean) => void
  ref?: LumenViewRef
}

export const LumenCheckbox = ({
  appearance = 'solid',
  checked,
  description,
  disabled = false,
  indeterminate = false,
  label,
  onCheckedChange,
  onKeyDown,
  ref,
  style,
  ...props
}: LumenCheckboxProps): ReactElement => {
  const theme = useLumenTheme()
  const state = resolveLumenSelectionState(checked, disabled)
  const ariaChecked = indeterminate ? 'mixed' : checked
  const nextChecked = indeterminate || !checked
  const marked = indeterminate || checked
  const box = resolveLumenCheckboxBoxAppearance(theme, appearance, marked, disabled)
  const compact = appearance === 'compact'
  const radius = appearance === 'rounded' ? 6 : Math.min(4, theme.radii.sm)

  return (
    <Pressable
      ref={ref}
      {...props}
      accessibilityRole="checkbox"
      // An explicit native label hides the visible description, so it is announced as the hint, like LumenToggle.
      accessibilityHint={props.accessibilityHint ?? description}
      accessibilityLabel={props.accessibilityLabel ?? label}
      aria-checked={ariaChecked}
      aria-disabled={disabled}
      accessibilityState={{ checked: ariaChecked, disabled }}
      disabled={disabled}
      onKeyDown={event => {
        onKeyDown?.(event)

        const key = resolveLumenKeyName(event)

        if (Platform.OS !== 'web' || event.defaultPrevented || (key !== ' ' && key !== 'Spacebar')) return

        event.preventDefault()

        const repeated = 'repeat' in event.nativeEvent && event.nativeEvent.repeat === true

        if (!disabled && !repeated) onCheckedChange(nextChecked)
      }}
      onPress={() => {
        if (!disabled) onCheckedChange(nextChecked)
      }}
      style={pressState => [
        {
          alignItems: 'flex-start',
          flexDirection: 'row',
          gap: compact ? theme.spacing.xs + 2 : theme.spacing.sm,
          minHeight: 44,
          opacity: state.opacity,
          paddingVertical: compact ? theme.spacing.xs : theme.spacing.sm
        },
        appearance === 'card' ? resolveLumenRadioRowStyle(theme, marked) : null,
        appearance === 'descriptive'
          ? {
              paddingHorizontal: theme.spacing.md,
              paddingVertical: theme.spacing.md,
              backgroundColor: theme.colors.surfaceMuted,
              borderRadius: theme.radii.md
            }
          : null,
        typeof style === 'function' ? style(pressState) : style
      ]}
    >
      {({ pressed }) => (
        <>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{
              alignItems: 'center',
              backgroundColor: box.backgroundColor,
              borderColor: box.borderColor,
              borderRadius: appearance === 'circular' ? box.size / 2 : radius,
              borderWidth: resolveLumenControlBorderWidth(theme),
              height: box.size,
              justifyContent: 'center',
              marginTop: (checkboxLabelLineHeight - box.size) / 2,
              // The row already carries the disabled fade; the box only adds press feedback.
              opacity: resolveLumenButtonOpacity(false, pressed),
              width: box.size
            }}
          >
            {marked ? (
              <LumenGlyphIcon
                color={box.markColor}
                icon={indeterminate ? LumenMinusIconGraphic : LumenCheckIconGraphic}
                size={box.markSize}
                strokeWidth={3}
              />
            ) : null}
          </View>
          <View style={{ flex: 1, gap: theme.spacing.xs }}>
            <Text
              style={[
                {
                  color: theme.colors.ink,
                  fontSize: theme.fontSizes.sm,
                  fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
                  lineHeight: checkboxLabelLineHeight
                },
                resolveLumenFontFamilyStyle(theme, Platform.OS)
              ]}
            >
              {label}
            </Text>
            {description ? (
              <Text
                style={[
                  { color: theme.colors.inkMuted, fontSize: theme.fontSizes.xs },
                  resolveLumenFontFamilyStyle(theme, Platform.OS)
                ]}
              >
                {description}
              </Text>
            ) : null}
          </View>
        </>
      )}
    </Pressable>
  )
}

type RadioKeyEvent = Parameters<NonNullable<PressableProps['onKeyDown']>>[0]

type RadioKeyModifiers = Partial<Record<'altKey' | 'ctrlKey' | 'isComposing' | 'metaKey' | 'shiftKey', boolean>>

const useLumenOptionRadioKeyboard = (
  options: readonly LumenSelectionOption[],
  value: string,
  onValueChange: (value: string) => void
) => {
  const keyboard = useLumenRadioKeyboard(
    options.map(option => option.disabled === true),
    index => {
      const option = options[index]

      if (option && !option.disabled) onValueChange(option.value)
    }
  )

  const selectedIndex = options.findIndex(option => !option.disabled && option.value === value)
  const tabStop = selectedIndex < 0 ? options.findIndex(option => !option.disabled) : selectedIndex

  const tabIndex = (index: number): -1 | 0 | undefined => {
    if (Platform.OS !== 'web') return undefined

    return index === tabStop ? 0 : -1
  }

  const onKeyDown = (index: number, event: RadioKeyEvent): void => {
    const native: RadioKeyEvent['nativeEvent'] & RadioKeyModifiers = event.nativeEvent

    if (native.altKey || native.ctrlKey || native.metaKey || native.shiftKey || native.isComposing) return

    if (options[index]?.disabled) return

    keyboard.onKeyDown(index, event)
  }

  return { onKeyDown, setRef: keyboard.setRef, tabIndex }
}

export interface LumenRadioGroupProps extends Omit<ViewProps, 'children'> {
  /** Option layout. Icon options fall back to their labels. */
  appearance?: LumenRadioAppearance
  label: string
  onValueChange: (value: string) => void
  options: readonly LumenSelectionOption[]
  ref?: LumenViewRef
  value: string
}

export const LumenRadioGroup = ({
  appearance = 'ring',
  label,
  onValueChange,
  options,
  ref,
  style,
  value,
  ...props
}: LumenRadioGroupProps): ReactElement => {
  const theme = useLumenTheme()
  const groupId = useId()
  const keyboard = useLumenOptionRadioKeyboard(options, value, onValueChange)

  return (
    <View
      ref={ref}
      {...props}
      accessibilityLabel={props.accessibilityLabel ?? label}
      accessibilityRole="radiogroup"
      style={[{ gap: theme.spacing.sm }, style]}
    >
      <Text
        style={[
          {
            color: theme.colors.ink,
            fontSize: theme.fontSizes.sm,
            fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight']
          },
          resolveLumenFontFamilyStyle(theme, Platform.OS)
        ]}
      >
        {label}
      </Text>
      <View
        style={{
          gap: theme.spacing.sm,
          flexDirection: appearance === 'horizontal' || appearance === 'tile' ? 'row' : 'column',
          flexWrap: appearance === 'horizontal' || appearance === 'tile' ? 'wrap' : 'nowrap'
        }}
      >
        {options.map((option, optionIndex) => {
          const descriptionId = option.description ? `${groupId}-description-${optionIndex}` : undefined
          const selected = value === option.value
          const state = resolveLumenSelectionState(selected, option.disabled ?? false)
          const indicator = resolveLumenRadioIndicator(theme, appearance, selected)
          const row = appearance === 'row' || appearance === 'tile'

          const ring = row ? (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{ alignItems: 'center', height: radioRingSize, justifyContent: 'center', width: radioRingSize }}
            >
              {selected ? <LumenGlyphIcon color={theme.colors.brand} icon={LumenCheckIconGraphic} size={16} /> : null}
            </View>
          ) : (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                alignItems: 'center',
                backgroundColor: indicator.backgroundColor,
                borderColor: indicator.borderColor,
                borderRadius: radioRingSize / 2,
                borderWidth: 2,
                height: radioRingSize,
                justifyContent: 'center',
                marginTop: 1,
                width: radioRingSize
              }}
            >
              {selected ? (
                <View
                  style={{
                    backgroundColor: indicator.dotColor,
                    borderRadius: radioDotSize / 2,
                    height: radioDotSize,
                    width: radioDotSize
                  }}
                />
              ) : null}
            </View>
          )

          const leading = !row && appearance !== 'trailing' && appearance !== 'icon'

          return (
            <Pressable
              ref={node => {
                keyboard.setRef(optionIndex, node)
              }}
              aria-describedby={Platform.OS === 'web' ? descriptionId : undefined}
              accessibilityHint={option.description}
              accessibilityLabel={option.label}
              aria-checked={selected}
              aria-disabled={state.disabled}
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected, disabled: state.disabled }}
              disabled={state.disabled}
              tabIndex={keyboard.tabIndex(optionIndex)}
              onKeyDown={event => {
                keyboard.onKeyDown(optionIndex, event)
              }}
              onPress={() => {
                if (!state.disabled) onValueChange(option.value)
              }}
              style={({ pressed }) => [
                {
                  alignItems: 'flex-start',
                  flexDirection: 'row',
                  gap: theme.spacing.md,
                  minHeight: 44,
                  opacity: state.opacity * resolveLumenButtonOpacity(state.disabled, pressed),
                  paddingVertical: theme.spacing.sm
                },
                appearance === 'horizontal' || appearance === 'tile'
                  ? { flexGrow: 1, flexBasis: appearance === 'tile' ? 136 : 112, alignItems: 'center' }
                  : null,
                row ? resolveLumenRadioRowStyle(theme, selected) : null
              ]}
            >
              {leading ? ring : null}
              {(appearance === 'icon' || appearance === 'tile') && option.icon ? (
                <LumenGlyphIcon
                  icon={option.icon}
                  color={selected ? theme.colors.brand : theme.colors.inkSoft}
                  size={20}
                />
              ) : null}
              <View style={{ flex: 1, gap: theme.spacing.xs }}>
                <Text
                  style={[
                    { color: theme.colors.ink, fontSize: theme.fontSizes.sm },
                    resolveLumenFontFamilyStyle(theme, Platform.OS)
                  ]}
                >
                  {option.label}
                </Text>
                {option.description ? (
                  <Text
                    nativeID={descriptionId}
                    style={[
                      { color: theme.colors.inkMuted, fontSize: theme.fontSizes.xs },
                      resolveLumenFontFamilyStyle(theme, Platform.OS)
                    ]}
                  >
                    {option.description}
                  </Text>
                ) : null}
              </View>
              {leading ? null : ring}
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

export interface LumenSegmentedControlProps extends Omit<ViewProps, 'children'> {
  /**
   * Segment style. Unset keeps the standard segments, which hug their labels unless `style` stretches the control.
   * `fill` always stretches the track and shares it equally, `compact` draws shorter, tighter segments, and `icons`
   * draws each option's `icon` alone with its label as the accessible name; an option without an icon keeps its
   * visible label.
   */
  appearance?: LumenSegmentedControlAppearance
  label: string
  onValueChange: (value: string) => void
  options: readonly LumenSelectionOption[]
  ref?: LumenViewRef
  showLabel?: boolean
  value: string
}

export const LumenSegmentedControl = ({
  appearance,
  label,
  onValueChange,
  options,
  ref,
  showLabel = true,
  style,
  value,
  ...props
}: LumenSegmentedControlProps): ReactElement => {
  const theme = useLumenTheme()
  const metrics = resolveLumenSegmentMetrics(theme, appearance)
  const keyboard = useLumenOptionRadioKeyboard(options, value, onValueChange)
  const layout = resolveLumenSegmentedLayoutStyles(appearance === 'fill' ? 'fill' : resolveLumenSegmentedLayout(style))

  return (
    <View ref={ref} {...props} style={[{ gap: theme.spacing.sm }, layout.root, style]}>
      {showLabel ? (
        <Text
          style={[
            {
              color: theme.colors.ink,
              fontSize: theme.fontSizes.sm,
              fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight']
            },
            resolveLumenFontFamilyStyle(theme, Platform.OS)
          ]}
        >
          {label}
        </Text>
      ) : null}
      <View
        accessibilityLabel={label}
        accessibilityRole="radiogroup"
        style={[
          {
            backgroundColor: theme.colors.surfaceStrong,
            borderColor: theme.colors.line,
            borderRadius: theme.radii.sm,
            borderWidth: resolveLumenBorderWidth(theme),
            flexDirection: 'row',
            gap: segmentTrackInset,
            padding: segmentTrackInset
          },
          layout.track
        ]}
      >
        {options.map((option, optionIndex) => {
          const selected = value === option.value
          const state = resolveLumenSelectionState(selected, option.disabled ?? false)
          const look = resolveLumenSegmentAppearance(theme, selected)
          const iconOnly = appearance === 'icons' && option.icon !== undefined

          return (
            <Pressable
              ref={node => {
                keyboard.setRef(optionIndex, node)
              }}
              aria-checked={selected}
              aria-disabled={state.disabled}
              key={option.value}
              accessibilityLabel={option.label}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected, disabled: state.disabled }}
              disabled={state.disabled}
              // The visible segment is 24 to 32pt tall; the slop keeps the 44pt touch target.
              hitSlop={metrics.hitSlop}
              tabIndex={keyboard.tabIndex(optionIndex)}
              onKeyDown={event => {
                keyboard.onKeyDown(optionIndex, event)
              }}
              onPress={() => {
                if (!state.disabled) onValueChange(option.value)
              }}
              style={({ pressed }) => [
                {
                  alignItems: 'center',
                  backgroundColor: look.backgroundColor,
                  borderRadius: Math.max(0, theme.radii.sm - 2),
                  flexDirection: 'row',
                  gap: theme.spacing.xs,
                  justifyContent: 'center',
                  opacity: state.disabled ? lumenSegmentDisabledOpacity : resolveLumenButtonOpacity(false, pressed),
                  paddingHorizontal: metrics.paddingHorizontal,
                  paddingVertical: metrics.paddingVertical
                },
                layout.segment,
                look.shadow
              ]}
            >
              {option.icon ? <LumenGlyphIcon color={look.color} icon={option.icon} size={metrics.iconSize} /> : null}
              {iconOnly ? null : (
                <Text
                  numberOfLines={1}
                  style={[
                    {
                      color: look.color,
                      flexShrink: 1,
                      fontSize: metrics.fontSize,
                      fontWeight: String(theme.fontWeights.medium) as TextStyle['fontWeight'],
                      lineHeight: metrics.lineHeight
                    },
                    resolveLumenFontFamilyStyle(theme, Platform.OS)
                  ]}
                >
                  {option.label}
                </Text>
              )}
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

export interface LumenTabsProps extends Omit<ViewProps, 'children'> {
  /** Tab presentation. Icon-only tabs fall back to the label when the icon is absent. */
  appearance?: LumenTabsAppearance
  children: ReactNode
  label: string
  onValueChange: (value: string) => void
  options: readonly LumenSelectionOption[]
  /** Localized panel name; defaults to the selected tab's visible label. */
  panelAccessibilityLabel?: string
  ref?: LumenViewRef
  value: string
}

export const LumenTabs = ({
  appearance = 'track',
  children,
  label,
  onValueChange,
  options,
  panelAccessibilityLabel,
  ref,
  style,
  value,
  ...props
}: LumenTabsProps): ReactElement => {
  const theme = useLumenTheme()
  const selectedOption = options.find(option => option.value === value)
  const selectedIndex = options.findIndex(option => option.value === value)
  const tabsId = useId().replaceAll(':', '')
  const pendingFocusValueRef = useRef<string | undefined>(undefined)
  const tabInstancesRef = useRef<(HostInstance | null)[]>([])
  const tabLayoutsRef = useRef(new Map<number, { width: number; x: number }>())
  const tabListRef = useRef<ComponentRef<typeof ScrollView>>(null)
  const viewportWidthRef = useRef(0)
  const reducedMotion = useLumenReducedMotion()
  const reducedMotionRef = useRef(reducedMotion)
  const list = resolveLumenTabListAppearance(theme, appearance)
  const underline = appearance === 'underline'
  // Underline tabs sit on the list's line, so they drop the track inset and grow to keep the 44pt target.
  const listInset = underline ? 0 : tabTrackInset

  const scrollTabIntoView = useCallback((index: number, animated: boolean): void => {
    const layout = tabLayoutsRef.current.get(index)

    if (!layout) return

    const centeredOffset = layout.x - Math.max(0, (viewportWidthRef.current - layout.width) / 2)

    tabListRef.current?.scrollTo({ animated, x: Math.max(0, centeredOffset) })
  }, [])

  // Read through a ref so a changed preference doesn't scroll back to the selected tab.
  useEffect(() => {
    reducedMotionRef.current = reducedMotion
  }, [reducedMotion])

  useEffect(() => {
    if (selectedIndex < 0) return

    scrollTabIntoView(selectedIndex, !reducedMotionRef.current)

    if (pendingFocusValueRef.current === value) {
      tabInstancesRef.current[selectedIndex]?.focus()

      pendingFocusValueRef.current = undefined
    }
  }, [scrollTabIntoView, selectedIndex, value])

  const selectTab = (optionIndex: number): boolean => {
    const option = options[optionIndex]

    if (!option || option.disabled) return false

    if (option.value === value) {
      tabInstancesRef.current[optionIndex]?.focus()

      return true
    }

    pendingFocusValueRef.current = option.value

    onValueChange(option.value)

    return true
  }

  const moveSelection = (currentIndex: number, direction: -1 | 1): void => {
    for (let offset = 1; offset < options.length; offset += 1) {
      const nextIndex = (currentIndex + direction * offset + options.length) % options.length

      if (selectTab(nextIndex)) return
    }
  }

  return (
    <View ref={ref} {...props} style={[{ gap: theme.spacing.md }, style]}>
      <ScrollView
        accessibilityLabel={label}
        accessibilityRole="tablist"
        contentContainerStyle={{
          gap: underline ? theme.spacing.sm : tabTrackInset,
          padding: listInset,
          flexGrow: appearance === 'fill' ? 1 : 0
        }}
        horizontal
        onLayout={event => {
          viewportWidthRef.current = event.nativeEvent.layout.width

          if (selectedIndex >= 0) scrollTabIntoView(selectedIndex, false)
        }}
        ref={tabListRef}
        showsHorizontalScrollIndicator
        // The muted track hugs its tabs and scrolls once they outgrow the available width.
        style={[
          {
            alignSelf: appearance === 'fill' ? 'stretch' : 'flex-start',
            backgroundColor: list.backgroundColor,
            borderColor: 'transparent',
            borderRadius: list.borderRadius,
            borderWidth: resolveLumenBorderWidth(theme),
            flexGrow: 0,
            maxWidth: '100%'
          },
          underline
            ? {
                alignSelf: 'stretch',
                borderBottomColor: list.borderBottomColor,
                borderBottomWidth: list.borderBottomWidth,
                borderWidth: 0
              }
            : null
        ]}
      >
        {options.map((option, optionIndex) => {
          const selected = option.value === value
          const state = resolveLumenSelectionState(selected, option.disabled ?? false)
          const look = resolveLumenTabItemAppearance(theme, appearance, selected)
          const tabId = `${tabsId}-tab-${optionIndex}`

          return (
            <Pressable
              aria-disabled={state.disabled}
              aria-selected={selected}
              accessibilityRole="tab"
              accessibilityLabel={
                appearance === 'badge' && option.badge ? `${option.label}, ${option.badge}` : option.label
              }
              accessibilityState={{ disabled: state.disabled, selected }}
              disabled={state.disabled}
              key={option.value}
              nativeID={tabId}
              onKeyDown={event => {
                const key = resolveLumenKeyName(event)

                if (key === 'ArrowLeft') {
                  event.preventDefault()

                  moveSelection(optionIndex, -1)
                } else if (key === 'ArrowRight') {
                  event.preventDefault()

                  moveSelection(optionIndex, 1)
                }
              }}
              onLayout={event => {
                tabLayoutsRef.current.set(optionIndex, event.nativeEvent.layout)

                if (selected) scrollTabIntoView(optionIndex, false)
              }}
              onPress={() => {
                onValueChange(option.value)
              }}
              ref={instance => {
                tabInstancesRef.current[optionIndex] = instance
              }}
              // A 36pt tab plus the 4pt track inset keeps the 44pt touch target.
              hitSlop={underline ? undefined : tabHitSlop}
              style={({ pressed }) => [
                {
                  backgroundColor: look.backgroundColor,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: theme.spacing.xs,
                  flexGrow: appearance === 'fill' ? 1 : 0,
                  borderRadius: look.borderRadius,
                  justifyContent: 'center',
                  minHeight: underline ? 44 : tabMinHeight,
                  opacity: state.opacity * resolveLumenButtonOpacity(state.disabled, pressed),
                  paddingHorizontal: theme.spacing.md,
                  paddingVertical: 7
                },
                underline ? { borderBottomColor: look.indicatorColor, borderBottomWidth: 2, paddingBottom: 5 } : null,
                look.shadow
              ]}
            >
              {(appearance === 'icons' || appearance === 'iconLabel') && option.icon ? (
                <LumenGlyphIcon icon={option.icon} color={look.color} size={18} />
              ) : null}
              {appearance === 'icons' && option.icon ? null : (
                <Text
                  style={[
                    {
                      color: look.color,
                      fontSize: theme.fontSizes.sm,
                      // Web tabs use weight 650; native font weights step by 100, so tabs use semibold.
                      fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
                      lineHeight: 20
                    },
                    resolveLumenFontFamilyStyle(theme, Platform.OS)
                  ]}
                >
                  {option.label}
                </Text>
              )}
              {appearance === 'badge' && option.badge ? (
                <Text
                  style={{
                    fontSize: theme.fontSizes.xs,
                    color: theme.colors.brand,
                    backgroundColor: theme.colors.brandSoft,
                    borderRadius: theme.radii.full,
                    overflow: 'hidden',
                    paddingHorizontal: theme.spacing.sm
                  }}
                >
                  {option.badge}
                </Text>
              ) : null}
            </Pressable>
          )
        })}
      </ScrollView>
      <View
        aria-labelledby={selectedIndex >= 0 ? `${tabsId}-tab-${selectedIndex}` : undefined}
        accessibilityLabel={panelAccessibilityLabel ?? selectedOption?.label ?? value}
        accessibilityLiveRegion="polite"
        role="tabpanel"
      >
        {children}
      </View>
    </View>
  )
}
