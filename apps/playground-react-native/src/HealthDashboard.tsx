import {
  LumenBadge,
  LumenButton,
  LumenCard,
  LumenIcon,
  type LumenIconGraphic,
  LumenListRow,
  LumenProgress,
  LumenSectionHeader,
  LumenText,
  useLumenTheme
} from '@santi020k/lumen-react-native'
import { LumenBellIconGraphic } from '@santi020k/lumen-react-native/icons/bell'
import { LumenBlocksIconGraphic } from '@santi020k/lumen-react-native/icons/blocks'
import { LumenBotMessageSquareIconGraphic } from '@santi020k/lumen-react-native/icons/bot-message-square'
import { LumenChartColumnIconGraphic } from '@santi020k/lumen-react-native/icons/chart-column'
import { LumenCompassIconGraphic } from '@santi020k/lumen-react-native/icons/compass'
import { LumenMousePointerClickIconGraphic } from '@santi020k/lumen-react-native/icons/mouse-pointer-click'
import { LumenPaletteIconGraphic } from '@santi020k/lumen-react-native/icons/palette'
import { LumenTagsIconGraphic } from '@santi020k/lumen-react-native/icons/tags'
import { LumenTextCursorInputIconGraphic } from '@santi020k/lumen-react-native/icons/text-cursor-input'
import { type ReactElement, useMemo, useState } from 'react'
import { type ColorValue, StyleSheet, useWindowDimensions, View } from 'react-native'

import {
  compareHealthCategory,
  getDefaultHealthCategory,
  getHealthCategoryMetrics,
  type HealthCategoryComparison,
  type HealthCategoryMetric
} from './health-model'
import type { ComponentCategory } from './playground-model'
import { useWideLayout } from './playground-ui.internal'

const categoryIcons: Record<ComponentCategory, LumenIconGraphic> = {
  actions: LumenMousePointerClickIconGraphic,
  ai: LumenBotMessageSquareIconGraphic,
  data: LumenChartColumnIconGraphic,
  feedback: LumenBellIconGraphic,
  forms: LumenTextCursorInputIconGraphic,
  foundations: LumenPaletteIconGraphic,
  navigation: LumenCompassIconGraphic
}

const styles = StyleSheet.create({
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  column: {
    flex: 1,
    gap: 16,
    minWidth: 0
  },
  detailHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8
  },
  section: {
    gap: 12
  },
  split: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 24
  },
  stack: {
    gap: 32
  },
  summaryCell: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8
  },
  summaryItem: { gap: 4 }
})

const formatDifference = (difference: number): string => {
  if (difference === 0) return 'At the average'

  return `${Math.abs(difference)} ${difference > 0 ? 'above' : 'below'} average`
}

interface SummaryItem {
  color: ColorValue
  icon: LumenIconGraphic
  label: string
  value: string
}

/** Total, categories and average in one card: one row normally, stacked at large text sizes. */
const CatalogSummary = ({ items }: { items: readonly SummaryItem[] }): ReactElement => {
  const theme = useLumenTheme()
  const { fontScale, width } = useWindowDimensions()
  const stacked = width < 355 * fontScale || fontScale >= 1.5

  return (
    <LumenCard
      padding="md"
      style={{ flexDirection: stacked ? 'column' : 'row', gap: theme.spacing.md }}
      testID="health-summary"
    >
      {items.map(item => (
        <View
          accessibilityLabel={`${item.label}: ${item.value}`}
          accessible
          key={item.label}
          style={[styles.summaryItem, stacked ? null : { flex: 1, minWidth: 0 }]}
        >
          <View style={styles.summaryCell}>
            <LumenIcon color={item.color} decorative icon={item.icon} size="sm" />
            <LumenText style={{ fontVariant: ['tabular-nums'] }} variant="title">
              {item.value}
            </LumenText>
          </View>
          <LumenText tone="muted" variant="caption">
            {item.label}
          </LumenText>
        </View>
      ))}
    </LumenCard>
  )
}

/**
 * Horizontal bars with full category names, so labels never collide or drop as on a crowded x-axis.
 * The selected category's count and share sit beside the section title and follow every tap.
 */
const Distribution = ({
  metrics,
  onSelect,
  selected
}: {
  metrics: readonly HealthCategoryMetric[]
  onSelect: (value: ComponentCategory) => void
  selected: HealthCategoryMetric | undefined
}): ReactElement => {
  const theme = useLumenTheme()
  const ordered = useMemo(() => [...metrics].sort((first, second) => second.count - first.count), [metrics])
  const largest = Math.max(1, ordered[0]?.count ?? 0)

  return (
    <View style={styles.section} testID="health-distribution">
      <LumenSectionHeader
        actions={
          selected ? (
            <View
              accessibilityLabel={`${selected.label}: ${selected.count} components, ${selected.share}% of the catalog`}
              accessibilityLiveRegion="polite"
              accessible
              testID="health-selected-summary"
            >
              <LumenBadge tone="accent">{`${selected.label} · ${selected.count} · ${selected.share}%`}</LumenBadge>
            </View>
          ) : null
        }
        subtitle="Tap a category to compare it."
        title="Distribution"
      />
      <LumenCard
        accessibilityLabel="Catalog categories"
        padding="sm"
        style={{ gap: theme.spacing.xs }}
        testID="health-category-selector"
      >
        {ordered.map((metric, index) => {
          const isSelected = metric.value === selected?.value

          return (
            <LumenListRow
              accessibilityHint="Shows this category's comparison"
              accessibilityLabel={`${metric.label}, rank ${index + 1}, ${metric.count}, ${metric.share}% of the catalog`}
              key={metric.value}
              leading={
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs }}>
                  <LumenText variant="caption" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
                    {String(index + 1)}
                  </LumenText>
                  <LumenIcon
                    color={isSelected ? theme.colors.brand : theme.colors.inkSoft}
                    decorative
                    icon={categoryIcons[metric.value]}
                    size="md"
                  />
                </View>
              }
              onPress={() => {
                onSelect(metric.value)
              }}
              selected={isSelected}
              testID={`health-category-${metric.value}`}
              trailing={
                <LumenText
                  style={{ fontVariant: ['tabular-nums'] }}
                  tone={isSelected ? 'default' : 'muted'}
                  variant="label"
                >
                  {String(metric.count)}
                </LumenText>
              }
            >
              <View style={{ gap: theme.spacing.xs }}>
                <LumenText tone={isSelected ? 'default' : 'soft'} variant="label">
                  {metric.label}
                </LumenText>
                <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <LumenProgress
                    max={largest}
                    color={isSelected ? theme.colors.brand : theme.colors.inkMuted}
                    value={metric.count}
                  />
                </View>
              </View>
            </LumenListRow>
          )
        })}
      </LumenCard>
    </View>
  )
}

const CategoryDetail = ({
  comparison,
  categoryCount,
  onBrowse
}: {
  categoryCount: number
  comparison: HealthCategoryComparison
  onBrowse?: (category: ComponentCategory) => void
}): ReactElement => {
  const theme = useLumenTheme()
  const { differenceFromAverage, largest, rank, selected } = comparison
  const gap = largest.count - selected.count

  return (
    <View style={styles.section}>
      <LumenSectionHeader subtitle="The selected category against the catalog." title="Comparison" />
      <LumenCard padding="lg" style={{ gap: theme.spacing.md }} testID="health-category-detail">
        <View style={styles.detailHeader}>
          <LumenIcon color={theme.colors.brand} decorative icon={categoryIcons[selected.value]} size="lg" />
          <LumenText accessibilityRole="header" style={{ flex: 1 }} variant="title">
            {selected.label}
          </LumenText>
          <LumenBadge tone={gap === 0 ? 'success' : 'neutral'}>{`#${rank} of ${categoryCount}`}</LumenBadge>
        </View>
        <LumenText tone="soft">{selected.description}</LumenText>
        <View style={styles.badges} testID="health-category-comparison">
          <LumenBadge tone={differenceFromAverage >= 0 ? 'success' : 'warning'} variant="outline">
            {formatDifference(differenceFromAverage)}
          </LumenBadge>
          <LumenBadge tone="neutral" variant="outline">
            {gap === 0 ? 'Largest category' : `${gap} behind ${largest.label}`}
          </LumenBadge>
        </View>
        {onBrowse ? (
          <LumenButton
            intent="secondary"
            onPress={() => {
              onBrowse(selected.value)
            }}
            style={{ alignSelf: 'flex-start' }}
          >
            {`Browse ${selected.label} components`}
          </LumenButton>
        ) : null}
      </LumenCard>
    </View>
  )
}

/**
 * Catalog health: one adaptive summary, a touch-selectable distribution of horizontal bars, and a
 * comparison of the selected category. Tablets place the distribution beside the comparison.
 */
export const HealthDashboard = ({
  onBrowseCategory
}: {
  onBrowseCategory?: (category: ComponentCategory) => void
}): ReactElement => {
  const theme = useLumenTheme()
  const wide = useWideLayout()
  const metrics = useMemo(() => getHealthCategoryMetrics(), [])
  const [selected, setSelected] = useState<ComponentCategory | undefined>(() => getDefaultHealthCategory(metrics))
  const comparison = selected ? compareHealthCategory(metrics, selected) : undefined
  const total = metrics.reduce((sum, metric) => sum + metric.count, 0)
  const average = metrics.length > 0 ? Math.round((total / metrics.length) * 10) / 10 : 0

  const summary = (
    <CatalogSummary
      items={[
        { color: theme.colors.brand, icon: LumenBlocksIconGraphic, label: 'Components', value: String(total) },
        { color: theme.colors.accent, icon: LumenTagsIconGraphic, label: 'Categories', value: String(metrics.length) },
        {
          color: theme.colors.inkSoft,
          icon: LumenChartColumnIconGraphic,
          label: 'Average',
          value: average.toFixed(1)
        }
      ]}
    />
  )

  const distribution = <Distribution metrics={metrics} onSelect={setSelected} selected={comparison?.selected} />

  const detail = comparison ? (
    <CategoryDetail categoryCount={metrics.length} comparison={comparison} onBrowse={onBrowseCategory} />
  ) : null

  return (
    <View style={styles.stack} testID="health-dashboard">
      <View style={styles.section}>
        <LumenSectionHeader title="Catalog health" />
        {summary}
      </View>
      {wide ? (
        <View style={styles.split}>
          <View style={[styles.column, { flex: 1.2 }]}>{distribution}</View>
          <View style={styles.column}>{detail}</View>
        </View>
      ) : (
        <>
          {distribution}
          {detail}
        </>
      )}
    </View>
  )
}
