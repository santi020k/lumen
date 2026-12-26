import { type ComponentRef, type ReactElement, type ReactNode, type Ref, useEffect, useState } from 'react'
import {
  Animated,
  Easing,
  type LayoutChangeEvent,
  Platform,
  Pressable,
  type PressableProps,
  RefreshControl,
  type RefreshControlProps,
  type StyleProp,
  Text,
  type TextStyle,
  useWindowDimensions,
  View,
  type ViewProps,
  type ViewStyle
} from 'react-native'

import type { LumenViewRef } from './native-ref-types.js'
import {
  type LumenNavigationBadge,
  type LumenNavigationLayout,
  type LumenRefreshIndicatorTone,
  type LumenResolvedNavigationBadge,
  type LumenResolvedNavigationLayout,
  lumenNavigationMetrics,
  resolveLumenNavigationAction,
  resolveLumenNavigationBadge,
  resolveLumenNavigationItemState,
  resolveLumenNavigationLayout,
  resolveLumenRefreshColors
} from './platform-recipes.js'
import { LumenIcon, type LumenIconGraphic } from './primitives.js'
import { resolveLumenKeyName, useLumenRadioKeyboard } from './radio-keyboard.js'
import { resolveLumenBorderWidth, resolveLumenCardBorderColor, resolveLumenFontFamilyStyle } from './recipes.js'
import { useLumenReducedMotion } from './reduced-motion.js'
import type { LumenTheme } from './theme.js'
import { useLumenTheme } from './theme-context.js'
import { lumenControlMetrics } from './tokens.generated.js'

export interface LumenNavigationItem {
  badge?: LumenNavigationBadge
  disabled?: boolean
  /** A graphic such as `LumenHouseIconGraphic` from `@santi020k/lumen-react-native/icons/house`. */
  icon?: LumenIconGraphic
  label: string
  /** The graphic the selected destination swaps to. Falls back to `icon`. */
  selectedIcon?: LumenIconGraphic
  value: string
}

/** The selected destination prefers its selected icon and falls back to its resting icon. */
const resolveNavigationItemGraphic = (item: LumenNavigationItem, selected: boolean): LumenIconGraphic | undefined =>
  (selected ? item.selectedIcon : undefined) ?? item.icon

const useLumenNavigationLayout = (
  layout: LumenNavigationLayout,
  railMinWidth: number | undefined
): LumenResolvedNavigationLayout => resolveLumenNavigationLayout(layout, useWindowDimensions().width, railMinWidth)

export interface LumenNavigationBarProps extends Omit<ViewProps, 'children'> {
  accessibilityLabel?: string
  items: readonly LumenNavigationItem[]
  /**
   * Horizontal bottom bar by default; rail uses vertical, leading-aligned destination rows. `adaptive` switches
   * from bar to rail at `railMinWidth`, keeping the same destinations mounted so selection and focus survive.
   * The parent still places the result: resolve the same layout with `resolveLumenNavigationLayout` and put
   * the bar below the content in a column, or the rail before it in a row.
   */
  layout?: LumenNavigationLayout
  onReselect?: (value: string) => void
  onValueChange: (value: string) => void
  /** Window width, in density-independent pixels, where `layout="adaptive"` becomes a rail. Defaults to 768. */
  railMinWidth?: number
  ref?: LumenViewRef
  value: string
}

interface LumenNavigationItemIconProps {
  badge: LumenResolvedNavigationBadge | undefined
  color: string
  graphic: LumenIconGraphic | undefined
}

const LumenNavigationItemIcon = ({
  badge,
  color,
  graphic: Graphic
}: LumenNavigationItemIconProps): ReactElement | null => {
  const theme = useLumenTheme()

  if (!Graphic && !badge) return null

  return (
    <View style={{ minHeight: 24, minWidth: 24 }}>
      {Graphic ? <LumenIcon color={color} decorative icon={Graphic} size="md" /> : null}
      {badge ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            alignItems: 'center',
            backgroundColor: theme.colors.danger,
            borderRadius: 999,
            justifyContent: 'center',
            minHeight: badge.displayValue ? 16 : 8,
            minWidth: badge.displayValue ? 16 : 8,
            maxWidth: badge.displayValue ? 40 : 8,
            paddingHorizontal: badge.displayValue ? 4 : 0,
            position: 'absolute',
            right: -8,
            top: -5
          }}
        >
          {badge.displayValue ? (
            <Text
              numberOfLines={1}
              style={{
                color: theme.colors.onDanger,
                fontSize: 10,
                fontWeight: '700'
              }}
            >
              {badge.displayValue}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}

interface LumenNavigationDestinationProps {
  controlRef: Ref<ComponentRef<typeof Pressable>>
  item: LumenNavigationItem
  layout: LumenResolvedNavigationLayout
  onActivate: () => void
  onKeyDown: NonNullable<PressableProps['onKeyDown']>
  tabIndex: -1 | 0 | undefined
  value: string
}

const navigationIndicatorStyle = (theme: LumenTheme, color: string, paddingHorizontal: number): ViewStyle => ({
  alignItems: 'center',
  backgroundColor: color,
  borderRadius: theme.radii.full,
  justifyContent: 'center',
  maxWidth: '100%',
  minHeight: lumenNavigationMetrics.indicatorHeight,
  paddingHorizontal
})

// The bar's top hairline uses the surface line, like the web chrome dividers.
const navigationEdgeStyle = (theme: LumenTheme): ViewStyle => ({
  backgroundColor: theme.colors.surface,
  borderColor: resolveLumenCardBorderColor(theme),
  borderTopWidth: resolveLumenBorderWidth(theme)
})

const LumenNavigationDestination = ({
  controlRef,
  item,
  layout,
  onActivate,
  onKeyDown,
  tabIndex,
  value
}: LumenNavigationDestinationProps): ReactElement => {
  const theme = useLumenTheme()
  const { fontScale } = useWindowDimensions()
  const [focused, setFocused] = useState(false)
  const rail = layout === 'rail'

  const itemState = resolveLumenNavigationItemState(theme.colors, item.value, value, Boolean(item.disabled), false)

  const selected = itemState.selected
  const badge = resolveLumenNavigationBadge(item.badge)
  const graphic = resolveNavigationItemGraphic(item, selected)
  const hasIcon = Boolean(graphic) || Boolean(badge)

  const label = (
    <Text
      numberOfLines={rail || fontScale >= 2 ? undefined : 1}
      style={{
        color: itemState.labelColor,
        flexShrink: 1,
        maxWidth: '100%',
        textAlign: rail ? 'left' : 'center',
        fontSize: rail ? theme.fontSizes.sm : theme.fontSizes.xs,
        fontWeight: String(theme.fontWeights.medium) as TextStyle['fontWeight'],
        lineHeight: rail ? 20 : lumenNavigationMetrics.labelLineHeight,
        ...resolveLumenFontFamilyStyle(theme, Platform.OS)
      }}
    >
      {item.label}
    </Text>
  )

  return (
    <Pressable
      ref={controlRef}
      aria-disabled={item.disabled}
      aria-selected={selected}
      accessibilityLabel={item.label}
      accessibilityRole="tab"
      accessibilityState={{ disabled: item.disabled, selected }}
      accessibilityValue={badge ? { text: badge.accessibilityLabel } : undefined}
      disabled={item.disabled}
      onBlur={() => {
        setFocused(false)
      }}
      onFocus={() => {
        setFocused(true)
      }}
      onKeyDown={onKeyDown}
      onPress={onActivate}
      tabIndex={tabIndex}
      style={({ pressed }) => ({
        alignItems: 'center',
        backgroundColor: rail ? itemState.indicatorColor : 'transparent',
        borderColor: focused ? theme.colors.brand : 'transparent',
        borderRadius: theme.radii.md,
        borderWidth: lumenControlMetrics.focusRingWidth,
        flex: rail ? undefined : 1,
        flexDirection: rail ? 'row' : 'column',
        gap: rail ? theme.spacing.md : theme.spacing.xs,
        justifyContent: rail ? 'flex-start' : 'center',
        minHeight: rail ? 48 : 64,
        opacity: resolveLumenNavigationItemState(theme.colors, item.value, value, Boolean(item.disabled), pressed)
          .opacity,
        paddingHorizontal: rail ? theme.spacing.md : Math.max(0, theme.spacing.xs - lumenControlMetrics.focusRingWidth),
        paddingVertical: rail ? theme.spacing.sm : 6 - lumenControlMetrics.focusRingWidth
      })}
    >
      {hasIcon ? (
        <View
          style={
            rail
              ? { flexShrink: 0 }
              : navigationIndicatorStyle(
                  theme,
                  itemState.indicatorColor,
                  lumenNavigationMetrics.indicatorPaddingHorizontal
                )
          }
        >
          <LumenNavigationItemIcon badge={badge} color={itemState.iconColor} graphic={graphic} />
        </View>
      ) : null}
      {hasIcon || rail ? (
        label
      ) : (
        <View
          style={navigationIndicatorStyle(
            theme,
            itemState.indicatorColor,
            lumenNavigationMetrics.labelIndicatorPaddingHorizontal
          )}
        >
          {label}
        </View>
      )}
    </Pressable>
  )
}

/**
 * A controlled, token-aware destination bar for app-level navigation.
 * Screen routing and navigation history remain application-owned.
 */
export const LumenNavigationBar = ({
  accessibilityLabel = 'Primary navigation',
  items,
  layout = 'bar',
  onReselect,
  onValueChange,
  railMinWidth,
  ref,
  style,
  value,
  ...props
}: LumenNavigationBarProps): ReactElement => {
  const theme = useLumenTheme()
  const resolvedLayout = useLumenNavigationLayout(layout, railMinWidth)
  const rail = resolvedLayout === 'rail'
  const activate = (index: number): void => {
    const item = items[index]

    if (!item || item.disabled) return

    if (resolveLumenNavigationAction(item.value, value, Boolean(onReselect)) === 'reselect') onReselect?.(item.value)
    else onValueChange(item.value)
  }
  const keyboard = useLumenRadioKeyboard(
    items.map(item => item.disabled === true),
    activate
  )
  const selectedIndex = items.findIndex(item => !item.disabled && item.value === value)
  const tabStop = selectedIndex < 0 ? items.findIndex(item => !item.disabled) : selectedIndex
  const tabIndex = (index: number): -1 | 0 | undefined => {
    if (Platform.OS !== 'web') return undefined

    return index === tabStop ? 0 : -1
  }

  return (
    <View
      ref={ref}
      {...props}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="tablist"
      aria-orientation={rail ? 'vertical' : 'horizontal'}
      style={[
        {
          ...(rail ? { backgroundColor: theme.colors.surface } : navigationEdgeStyle(theme)),
          flexDirection: rail ? 'column' : 'row',
          gap: rail ? theme.spacing.xs : undefined,
          minHeight: rail ? undefined : 64,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: rail ? theme.spacing.sm : undefined
        },
        style
      ]}
    >
      {items.map((item, index) => (
        <LumenNavigationDestination
          controlRef={instance => {
            keyboard.setRef(index, instance)
          }}
          item={item}
          key={item.value}
          layout={resolvedLayout}
          onActivate={() => {
            activate(index)
          }}
          onKeyDown={event => {
            const modifiers: typeof event.nativeEvent & {
              altKey?: boolean
              ctrlKey?: boolean
              metaKey?: boolean
              shiftKey?: boolean
              isComposing?: boolean
            } = event.nativeEvent

            if (
              modifiers.altKey ||
              modifiers.ctrlKey ||
              modifiers.metaKey ||
              modifiers.shiftKey ||
              modifiers.isComposing
            )
              return

            if (item.disabled) return

            const key = resolveLumenKeyName(event)
            const crossAxis = rail ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown']

            if (crossAxis.includes(key)) return

            keyboard.onKeyDown(index, event)
          }}
          tabIndex={tabIndex(index)}
          value={value}
        />
      ))}
    </View>
  )
}

export interface LumenNavigationAccessoryProps extends Omit<ViewProps, 'children'> {
  children: ReactNode
}

/** A compact token-aware status or action surface placed above bottom navigation. */
export const LumenNavigationAccessory = ({
  children,
  style,
  ...props
}: LumenNavigationAccessoryProps): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View
      {...props}
      style={[
        {
          ...navigationEdgeStyle(theme),
          alignItems: 'center',
          flexDirection: 'row',
          minHeight: 48,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.sm
        },
        style
      ]}
    >
      {children}
    </View>
  )
}

export interface LumenCollapsibleNavigationBarProps extends LumenNavigationBarProps {
  accessory?: ReactNode
  containerStyle?: StyleProp<ViewStyle>
  /**
   * Shows or collapses a bar, animating to its measured natural height. With the adaptive layout the
   * tablet rail stays visible. Explicit rails respect visibility without a height animation.
   */
  visible: boolean
}

// Used only until the first layout pass reports the bar's natural height.
const collapsibleNavigationFallbackHeight = (accessory: boolean): number => (accessory ? 112 : 64)

// The bar lays out outside the animated height, anchored to the bottom edge, so it reports its natural
// height while collapsed. A rail stays in normal flow and fills its parent's height.
const collapsibleNavigationContentStyle = (layout: LumenResolvedNavigationLayout): ViewStyle =>
  layout === 'rail' ? { flexGrow: 1 } : { bottom: 0, left: 0, position: 'absolute', right: 0 }

/** An animated, layout-collapsing wrapper around LumenNavigationBar. */
export const LumenCollapsibleNavigationBar = ({
  accessory,
  containerStyle,
  layout = 'bar',
  railMinWidth,
  style,
  visible,
  ...props
}: LumenCollapsibleNavigationBarProps): ReactElement => {
  const theme = useLumenTheme()
  const reducedMotion = useLumenReducedMotion()
  const resolvedLayout = useLumenNavigationLayout(layout, railMinWidth)
  const rail = resolvedLayout === 'rail'
  const [progress] = useState(() => new Animated.Value(visible ? 1 : 0))
  const [measuredHeight, setMeasuredHeight] = useState<number | null>(null)
  const height = measuredHeight ?? collapsibleNavigationFallbackHeight(Boolean(accessory))

  const measure = (event: LayoutChangeEvent): void => {
    const next = event.nativeEvent.layout.height

    if (Number.isFinite(next) && next >= 0 && next !== measuredHeight) setMeasuredHeight(next)
  }

  const extent = progress.interpolate({ inputRange: [0, 1], outputRange: [0, height] })

  useEffect(() => {
    if (reducedMotion) {
      progress.setValue(visible ? 1 : 0)

      return
    }

    const animation = Animated.timing(progress, {
      duration: theme.durations.standard,
      easing: Easing.bezier(0.32, 0.72, 0, 1),
      toValue: visible ? 1 : 0,
      useNativeDriver: false
    })

    animation.start()

    return () => {
      animation.stop()
    }
  }, [progress, reducedMotion, theme.durations.standard, visible])

  const shown = (rail && layout === 'adaptive') || visible

  // The element tree is the same in both layouts, so crossing the rail width keeps destinations mounted.
  return (
    <Animated.View
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      style={[
        containerStyle,
        rail
          ? { flexDirection: 'column', ...(!shown && { display: 'none' }) }
          : { height: extent, opacity: progress, overflow: 'hidden', pointerEvents: visible ? 'auto' : 'none' }
      ]}
    >
      <View onLayout={rail ? undefined : measure} style={collapsibleNavigationContentStyle(resolvedLayout)}>
        {accessory ? <LumenNavigationAccessory>{accessory}</LumenNavigationAccessory> : null}
        <LumenNavigationBar {...props} layout={resolvedLayout} style={[rail ? { flexGrow: 1 } : null, style]} />
      </View>
    </Animated.View>
  )
}

export interface LumenRefreshControlProps
  extends Omit<
    RefreshControlProps,
    'accessibilityLabel' | 'colors' | 'onRefresh' | 'progressBackgroundColor' | 'tintColor' | 'titleColor'
  > {
  accessibilityLabel: string
  indicatorTone?: LumenRefreshIndicatorTone
  onRefresh: NonNullable<RefreshControlProps['onRefresh']>
  ref?: Ref<ComponentRef<typeof RefreshControl>>
}

/**
 * A token-aware native pull-to-refresh indicator for React Native scroll containers.
 */
export const LumenRefreshControl = ({
  indicatorTone = 'brand',
  ref,
  ...props
}: LumenRefreshControlProps): ReactElement => {
  const theme = useLumenTheme()
  const colors = resolveLumenRefreshColors(theme.colors, indicatorTone)

  return (
    <RefreshControl
      ref={ref}
      {...props}
      colors={[colors.indicator]}
      progressBackgroundColor={colors.surface}
      tintColor={colors.indicator}
      titleColor={colors.title}
    />
  )
}
