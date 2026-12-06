import { type ReactElement, useRef, useState } from 'react'
import { I18nManager, Platform, Pressable, ScrollView, Text, type TextStyle, View, type ViewProps } from 'react-native'

import { type LumenBreadcrumbLayout, resolveLumenBreadcrumbLayout } from './breadcrumb-recipes.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import { resolveLumenFontFamilyStyle } from './recipes.js'
import { LumenChevronRightIconGraphic } from './static-icons/chevron-right.generated.js'
import { LumenEllipsisIconGraphic } from './static-icons/ellipsis.generated.js'
import { useLumenTheme } from './theme-context.js'

// Web `.ui-breadcrumb li + li::before`: a small chevron in the muted ink at 70% opacity, about 11px from each label.
const separatorSize = 10
const separatorOpacity = 0.7
const separatorMargin = 11
const separatorWidth = separatorSize + separatorMargin * 2
// Ancestors keep a 44pt touch target around their web-sized labels.
const touchTarget = 44
const overflowIconSize = 16
// The "…" item draws a compact 24pt box; its hit slop restores the 44pt touch width.
const overflowPadding = 4
const overflowWidth = overflowIconSize + overflowPadding * 2
const overflowHitSlop = { left: (touchTarget - overflowWidth) / 2, right: (touchTarget - overflowWidth) / 2 }

export interface LumenBreadcrumbItem {
  id: string
  label: string
  disabled?: boolean
}
export interface LumenBreadcrumbProps extends Omit<ViewProps, 'children'> {
  label: string
  items: readonly LumenBreadcrumbItem[]
  onNavigate: (id: string) => void
  currentLabel?: string
  disabled?: boolean
  /**
   * Localized name of the "…" item that stands in for collapsed ancestors when the trail is too wide for
   * one line. Pressing it shows the full, wrapping trail.
   */
  overflowLabel?: string
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const validBreadcrumbItem = (item: unknown): item is LumenBreadcrumbItem => {
  if (!isRecord(item) || typeof item.id !== 'string' || !item.id.trim() || typeof item.label !== 'string') return false

  return item.disabled === undefined || typeof item.disabled === 'boolean'
}

const validBreadcrumbItems = (value: unknown): value is readonly LumenBreadcrumbItem[] => {
  if (!Array.isArray(value)) return false

  const ids = new Set<string>()

  for (const item of value as readonly unknown[]) {
    if (!validBreadcrumbItem(item) || ids.has(item.id)) return false

    ids.add(item.id)
  }

  return true
}

const sameWidths = (first: readonly number[] | null, second: readonly number[]): boolean =>
  first !== null && first.length === second.length && first.every((width, index) => width === second[index])

const Separator = ({ color }: { color: string }): ReactElement => (
  <LumenGlyphIcon
    color={color}
    icon={LumenChevronRightIconGraphic}
    size={separatorSize}
    strokeWidth={2.5}
    style={{
      marginHorizontal: separatorMargin,
      opacity: separatorOpacity,
      // The trail reads toward the current page, so the chevron mirrors in right-to-left layouts.
      transform: I18nManager.isRTL ? [{ scaleX: -1 }] : []
    }}
  />
)

interface TrailMeasureProps {
  items: readonly LumenBreadcrumbItem[]
  onMeasure: (widths: readonly number[]) => void
  textStyle: (current: boolean) => TextStyle
}

/**
 * Lays every crumb out at its natural width in a zero-height scroller that clips it, so the visible trail
 * can decide what to collapse. It holds plain views only: hidden from assistive technology and never
 * focusable.
 */
const TrailMeasure = ({ items, onMeasure, textStyle }: TrailMeasureProps): ReactElement => {
  const widths = useRef<number[]>([])

  const record = (index: number, width: number): void => {
    widths.current[index] = width

    const measured = Array.from({ length: items.length }, (_, position) => widths.current[position])

    if (measured.every(value => typeof value === 'number')) onMeasure(widths.current.slice(0, items.length))
  }

  return (
    <ScrollView
      aria-hidden
      accessibilityElementsHidden
      horizontal
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      scrollEnabled={false}
      showsHorizontalScrollIndicator={false}
      style={{ height: 0, left: 0, opacity: 0, position: 'absolute', right: 0, top: 0 }}
    >
      <View style={{ alignItems: 'flex-start', flexDirection: 'row' }}>
        {items.map((item, index) => {
          const current = index === items.length - 1

          return (
            <View
              key={item.id}
              onLayout={event => {
                record(index, event.nativeEvent.layout.width)
              }}
              style={current ? undefined : { alignItems: 'center', minWidth: touchTarget }}
            >
              <Text style={textStyle(current)}>{item.label}</Text>
            </View>
          )
        })}
      </View>
    </ScrollView>
  )
}

const visibleIndexes = (count: number, layout: LumenBreadcrumbLayout, expanded: boolean): readonly number[] => {
  const indexes = Array.from({ length: count }, (_, index) => index)

  if (expanded || layout.hidden === null) return indexes

  const [start, end] = layout.hidden

  return indexes.filter(index => index < start || index >= end)
}

export const LumenBreadcrumb = ({
  label,
  items,
  onNavigate,
  currentLabel = 'Current',
  disabled = false,
  overflowLabel = 'Show hidden locations',
  onLayout,
  style,
  ...props
}: LumenBreadcrumbProps): ReactElement => {
  const theme = useLumenTheme()
  const valid = validBreadcrumbItems(items)
  const trail = valid ? items : []
  const font = resolveLumenFontFamilyStyle(theme, Platform.OS)
  const [available, setAvailable] = useState(0)
  const [widths, setWidths] = useState<readonly number[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  // Remeasure whenever a label changes, so localized or edited trails never reuse stale widths.
  const signature = trail.map(item => `${item.id}\u0000${item.label}`).join('\u0001')

  const text = (current: boolean): TextStyle => ({
    color: current ? theme.colors.ink : theme.colors.inkSoft,
    fontSize: theme.fontSizes.sm,
    fontWeight: String(current ? theme.fontWeights.semibold : theme.fontWeights.medium) as TextStyle['fontWeight'],
    ...font
  })

  const layout: LumenBreadcrumbLayout =
    widths !== null && widths.length === trail.length
      ? resolveLumenBreadcrumbLayout({ available, itemWidths: widths, overflowWidth, separatorWidth })
      : // Until the trail is measured, the current crumb tail-truncates rather than overflowing the row.
        { hidden: null, truncateCurrent: true }

  const truncate = !expanded && layout.truncateCurrent
  const shown = visibleIndexes(trail.length, layout, expanded)
  // The "…" item sits just before the first crumb that follows the collapsed range.
  const overflowBefore = !expanded && layout.hidden !== null ? layout.hidden[1] : -1
  // At very narrow widths, put the overflow action on its own line so it cannot consume the current label.
  const stackedOverflow =
    !expanded && layout.hidden?.[0] === 0 && available < overflowWidth + separatorWidth + touchTarget

  return (
    <View
      {...props}
      accessibilityLabel={label}
      onLayout={event => {
        setAvailable(event.nativeEvent.layout.width)
        onLayout?.(event)
      }}
      style={style}
    >
      <View style={{ alignItems: 'center', flexDirection: 'row', flexWrap: expanded ? 'wrap' : 'nowrap' }}>
        {shown.map((index, position) => {
          const item = trail[index]

          if (!item) return null

          const current = index === trail.length - 1
          const locked = disabled || Boolean(item.disabled)

          return (
            <View
              key={item.id}
              style={{
                alignItems: stackedOverflow ? 'flex-start' : 'center',
                flexDirection: stackedOverflow ? 'column' : 'row',
                // Only the current crumb may shrink, and only when even the collapsed trail is too wide.
                flexShrink: current && truncate ? 1 : 0,
                maxWidth: '100%',
                minWidth: 0,
                ...(stackedOverflow ? { width: '100%' } : {})
              }}
            >
              {index === overflowBefore ? (
                <>
                  {position > 0 ? <Separator color={theme.colors.inkMuted} /> : null}
                  <Pressable
                    accessibilityLabel={overflowLabel}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: false }}
                    onPress={() => {
                      setExpanded(true)
                    }}
                    hitSlop={overflowHitSlop}
                    style={{
                      alignItems: 'center',
                      justifyContent: 'center',
                      minHeight: touchTarget,
                      paddingHorizontal: overflowPadding
                    }}
                  >
                    <LumenGlyphIcon
                      color={theme.colors.inkSoft}
                      icon={LumenEllipsisIconGraphic}
                      size={overflowIconSize}
                    />
                  </Pressable>
                </>
              ) : null}
              {!stackedOverflow && (position > 0 || index === overflowBefore) ? (
                <Separator color={theme.colors.inkMuted} />
              ) : null}
              {current ? (
                <Text
                  accessible
                  accessibilityLabel={`${item.label}, ${currentLabel}`}
                  aria-current="page"
                  accessibilityState={{ selected: true }}
                  ellipsizeMode="tail"
                  numberOfLines={truncate ? 1 : undefined}
                  style={{ ...text(true), flexShrink: 1 }}
                >
                  {item.label}
                </Text>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  accessibilityState={{ disabled: locked }}
                  disabled={locked}
                  onPress={() => {
                    if (!locked) onNavigate(item.id)
                  }}
                  // Labels keep their web spacing; the 44pt minimum keeps the touch target.
                  style={{
                    alignItems: 'center',
                    flexShrink: 1,
                    justifyContent: 'center',
                    minHeight: touchTarget,
                    minWidth: touchTarget,
                    opacity: locked ? 0.52 : 1
                  }}
                >
                  <Text style={text(false)}>{item.label}</Text>
                </Pressable>
              )}
            </View>
          )
        })}
      </View>
      {available > 0 && trail.length > 0 ? (
        <TrailMeasure
          key={signature}
          items={trail}
          onMeasure={next => {
            setWidths(previous => (sameWidths(previous, next) ? previous : next))
          }}
          textStyle={text}
        />
      ) : null}
    </View>
  )
}
