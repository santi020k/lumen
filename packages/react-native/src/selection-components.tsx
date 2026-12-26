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
  lumenSegmentDisabledOpacity,
  resolveLumenCheckboxBox,
  resolveLumenSegmentAppearance,
  resolveLumenSegmentedLayout,
  resolveLumenSegmentedLayoutStyles,
  resolveLumenSelectionState,
  resolveLumenTabAppearance
} from './selection-recipes.js'
import { LumenCheckIconGraphic } from './static-icons/check.generated.js'
import { LumenMinusIconGraphic } from './static-icons/minus.generated.js'
import { useLumenTheme } from './theme-context.js'

// Web checkboxes are a 1rem box; native draws an 18pt box inside the 44pt row target.
const checkboxBoxSize = 18
const checkboxCheckSize = 12
const checkboxLabelLineHeight = 20

// Web `.ui-segmented` insets options 3px from the track and from each other.
const segmentTrackInset = 3
const segmentHitSlop = { bottom: 6, top: 6 }

// Web `.ui-tabs [role="tablist"]` insets 36px tabs 4px inside a muted track.
const tabTrackInset = 4
const tabMinHeight = 36
const tabHitSlop = { bottom: tabTrackInset, top: tabTrackInset }

export interface LumenSelectionOption {
  description?: string
  disabled?: boolean
  label: string
  value: string
}

export interface LumenCheckboxProps extends Omit<PressableProps, 'children' | 'disabled' | 'onPress'> {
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
          gap: theme.spacing.sm,
          minHeight: 44,
          opacity: state.opacity,
          paddingVertical: theme.spacing.sm
        },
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
              ...resolveLumenCheckboxBox(theme, marked),
              borderRadius: Math.min(4, theme.radii.sm),
              borderWidth: resolveLumenControlBorderWidth(theme),
              height: checkboxBoxSize,
              justifyContent: 'center',
              marginTop: (checkboxLabelLineHeight - checkboxBoxSize) / 2,
              // The row already carries the disabled fade; the box only adds press feedback.
              opacity: resolveLumenButtonOpacity(false, pressed),
              width: checkboxBoxSize
            }}
          >
            {marked ? (
              <LumenGlyphIcon
                color={theme.colors.onBrand}
                icon={indeterminate ? LumenMinusIconGraphic : LumenCheckIconGraphic}
                size={checkboxCheckSize}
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
  label: string
  onValueChange: (value: string) => void
  options: readonly LumenSelectionOption[]
  ref?: LumenViewRef
  value: string
}

export const LumenRadioGroup = ({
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
      {options.map((option, optionIndex) => {
        const descriptionId = option.description ? `${groupId}-description-${optionIndex}` : undefined
        const selected = value === option.value
        const state = resolveLumenSelectionState(selected, option.disabled ?? false)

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
            style={({ pressed }) => ({
              alignItems: 'flex-start',
              flexDirection: 'row',
              gap: theme.spacing.md,
              minHeight: 44,
              opacity: state.opacity * resolveLumenButtonOpacity(state.disabled, pressed),
              paddingVertical: theme.spacing.sm
            })}
          >
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                alignItems: 'center',
                borderColor: selected ? theme.colors.brandSolid : theme.colors.line,
                borderRadius: 11,
                borderWidth: 2,
                height: 22,
                justifyContent: 'center',
                marginTop: 1,
                width: 22
              }}
            >
              {selected ? (
                <View style={{ backgroundColor: theme.colors.brandSolid, borderRadius: 5, height: 10, width: 10 }} />
              ) : null}
            </View>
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
          </Pressable>
        )
      })}
    </View>
  )
}

export interface LumenSegmentedControlProps extends Omit<ViewProps, 'children'> {
  label: string
  onValueChange: (value: string) => void
  options: readonly LumenSelectionOption[]
  ref?: LumenViewRef
  showLabel?: boolean
  value: string
}

export const LumenSegmentedControl = ({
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
  const keyboard = useLumenOptionRadioKeyboard(options, value, onValueChange)
  const layout = resolveLumenSegmentedLayoutStyles(resolveLumenSegmentedLayout(style))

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
          const appearance = resolveLumenSegmentAppearance(theme, selected)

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
              // The visible segment is about 32pt tall; the slop keeps the 44pt touch target.
              hitSlop={segmentHitSlop}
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
                  backgroundColor: appearance.backgroundColor,
                  borderRadius: Math.max(0, theme.radii.sm - 2),
                  justifyContent: 'center',
                  opacity: state.disabled ? lumenSegmentDisabledOpacity : resolveLumenButtonOpacity(false, pressed),
                  paddingHorizontal: 14,
                  paddingVertical: 6
                },
                layout.segment,
                appearance.shadow
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  {
                    color: appearance.color,
                    fontSize: theme.fontSizes.sm,
                    fontWeight: String(theme.fontWeights.medium) as TextStyle['fontWeight'],
                    lineHeight: 20
                  },
                  resolveLumenFontFamilyStyle(theme, Platform.OS)
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

export interface LumenTabsProps extends Omit<ViewProps, 'children'> {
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
        contentContainerStyle={{ gap: tabTrackInset, padding: tabTrackInset }}
        horizontal
        onLayout={event => {
          viewportWidthRef.current = event.nativeEvent.layout.width

          if (selectedIndex >= 0) scrollTabIntoView(selectedIndex, false)
        }}
        ref={tabListRef}
        showsHorizontalScrollIndicator={false}
        // The muted track hugs its tabs and scrolls once they outgrow the available width.
        style={{
          alignSelf: 'flex-start',
          backgroundColor: theme.colors.surfaceMuted,
          borderColor: 'transparent',
          borderRadius: theme.radii.md,
          borderWidth: resolveLumenBorderWidth(theme),
          flexGrow: 0,
          maxWidth: '100%'
        }}
      >
        {options.map((option, optionIndex) => {
          const selected = option.value === value
          const state = resolveLumenSelectionState(selected, option.disabled ?? false)
          const appearance = resolveLumenTabAppearance(theme, selected)
          const tabId = `${tabsId}-tab-${optionIndex}`

          return (
            <Pressable
              aria-disabled={state.disabled}
              aria-selected={selected}
              accessibilityRole="tab"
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
              hitSlop={tabHitSlop}
              style={({ pressed }) => [
                {
                  backgroundColor: appearance.backgroundColor,
                  borderRadius: theme.radii.sm,
                  justifyContent: 'center',
                  minHeight: tabMinHeight,
                  opacity: state.opacity * resolveLumenButtonOpacity(state.disabled, pressed),
                  paddingHorizontal: theme.spacing.md,
                  paddingVertical: 7
                },
                appearance.shadow
              ]}
            >
              <Text
                style={[
                  {
                    color: appearance.color,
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
