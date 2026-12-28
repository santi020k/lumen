import {
  LumenBadge,
  LumenBarChart,
  LumenButton,
  LumenCard,
  LumenChip,
  LumenListRow,
  LumenProgress,
  LumenSectionHeader,
  LumenText,
  useLumenTheme
} from '@santi020k/lumen-react-native'
import { type ReactElement, useMemo, useState } from 'react'
import { StyleSheet, View } from 'react-native'

import {
  compareHealthCategory,
  getDefaultHealthCategory,
  getHealthCategoryMetrics,
  type HealthCategoryComparison,
  type HealthCategoryMetric
} from './health-model'
import { type ComponentCategory, isComponentCategory } from './playground-model'
import { StatGroup } from './playground-ui'
import { useWideLayout } from './playground-ui.internal'

const styles = StyleSheet.create({
  chips: {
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
    gap: 8,
    justifyContent: 'space-between'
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
  }
})

const formatDifference = (difference: number): string => {
  if (difference === 0) return 'Matches the average category.'

  return `${Math.abs(difference)} ${difference > 0 ? 'more' : 'fewer'} than the average category.`
}

/** Selectable categories: wrapping chips on phones, a selectable list beside the detail on tablets. */
const CategorySelector = ({
  layout,
  metrics,
  onSelect,
  selected
}: {
  layout: 'chips' | 'list'
  metrics: readonly HealthCategoryMetric[]
  onSelect: (value: ComponentCategory) => void
  selected: ComponentCategory | undefined
}): ReactElement => {
  if (layout === 'chips') {
    return (
      <View accessibilityLabel="Catalog categories" style={styles.chips} testID="health-category-selector">
        {metrics.map(metric => (
          <LumenChip
            accessibilityHint="Shows this category's share and comparison"
            key={metric.value}
            label={`${metric.label} · ${metric.count}`}
            onPress={() => {
              onSelect(metric.value)
            }}
            selected={metric.value === selected}
          />
        ))}
      </View>
    )
  }

  return (
    <LumenCard
      accessibilityLabel="Catalog categories"
      padding="none"
      style={{ gap: 0, overflow: 'hidden' }}
      testID="health-category-selector"
    >
      {metrics.map(metric => (
        <LumenListRow
          accessibilityHint="Shows this category's share and comparison"
          key={metric.value}
          onPress={() => {
            onSelect(metric.value)
          }}
          selected={metric.value === selected}
          trailing={
            <LumenBadge tone={metric.value === selected ? 'accent' : 'neutral'}>{String(metric.count)}</LumenBadge>
          }
        >
          <LumenText variant="label">{metric.label}</LumenText>
          <LumenText tone="muted" variant="caption">
            {`${metric.share}% of the catalog`}
          </LumenText>
        </LumenListRow>
      ))}
    </LumenCard>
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
  const { average, differenceFromAverage, largest, rank, selected } = comparison
  const isLargest = largest.value === selected.value

  return (
    <LumenCard padding="lg" style={{ gap: theme.spacing.lg }} testID="health-category-detail">
      <View style={styles.detailHeader}>
        <LumenText accessibilityRole="header" style={{ flexShrink: 1 }} variant="title">
          {selected.label}
        </LumenText>
        <LumenBadge tone={isLargest ? 'success' : 'neutral'}>{`#${rank} of ${categoryCount}`}</LumenBadge>
      </View>
      <LumenText tone="soft">{selected.description}</LumenText>
      <View style={{ gap: theme.spacing.sm }}>
        <LumenText accessibilityLiveRegion="polite" variant="label">
          {`${selected.count} components · ${selected.share}% of the catalog`}
        </LumenText>
        <LumenProgress label={`${selected.label} share of the catalog`} value={selected.share} />
        <LumenText tone="muted" variant="caption">
          {formatDifference(differenceFromAverage)}
        </LumenText>
      </View>
      <LumenBarChart
        description="Components in the selected category, the mean, and the largest category"
        heading="Compared with the catalog"
        label={`${selected.label} compared with the catalog`}
        series={[
          {
            data: [
              { x: 'selected', xLabel: selected.label, y: selected.count },
              { x: 'average', xLabel: 'Average', y: average },
              ...(isLargest ? [] : [{ x: 'largest', xLabel: largest.label, y: largest.count }])
            ],
            id: 'comparison',
            label: 'Components'
          }
        ]}
        testID="health-category-comparison"
      />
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
  )
}

/**
 * Catalog health: a featured total with compact secondary metrics, then live catalog categories that
 * a touch selects for a share and comparison detail. Tablets place the selector beside the detail.
 */
export const HealthDashboard = ({
  onBrowseCategory
}: {
  onBrowseCategory?: (category: ComponentCategory) => void
}): ReactElement => {
  const wide = useWideLayout()
  const metrics = useMemo(() => getHealthCategoryMetrics(), [])
  const [selected, setSelected] = useState<ComponentCategory | undefined>(() => getDefaultHealthCategory(metrics))
  const comparison = selected ? compareHealthCategory(metrics, selected) : undefined
  const total = metrics.reduce((sum, metric) => sum + metric.count, 0)

  const distribution = (
    <LumenBarChart
      description="Touch a bar to select its category"
      heading="Catalog distribution"
      label="React Native components by category"
      onSelectionChange={(_seriesId, x) => {
        const category = String(x)

        if (isComponentCategory(category)) setSelected(category)
      }}
      selectedSeriesId={selected ? 'catalog' : undefined}
      selectedX={selected}
      testID="health-distribution"
      series={[
        {
          data: metrics.map(metric => ({ x: metric.value, xLabel: metric.label, y: metric.count })),
          id: 'catalog',
          label: 'Components'
        }
      ]}
    />
  )

  const detail = comparison ? (
    <CategoryDetail categoryCount={metrics.length} comparison={comparison} onBrowse={onBrowseCategory} />
  ) : null

  return (
    <View style={styles.stack} testID="health-dashboard">
      <View style={styles.section}>
        <LumenSectionHeader title="Catalog health" />
        <StatGroup
          items={[
            { label: 'Components', value: String(total) },
            { label: 'Categories', value: String(metrics.length) },
            { label: 'Average per category', value: String(comparison?.average ?? 0) }
          ]}
        />
      </View>

      {!wide && distribution}
      <View style={styles.section}>
        <LumenSectionHeader
          subtitle="Select a category to see its share and how it compares with the rest."
          title="Categories"
        />
        {wide ? (
          <View style={styles.split}>
            <View style={styles.column}>
              <CategorySelector layout="list" metrics={metrics} onSelect={setSelected} selected={selected} />
            </View>
            <View style={[styles.column, { flex: 1.4 }]}>
              {detail}
              {distribution}
            </View>
          </View>
        ) : (
          <>
            <CategorySelector layout="chips" metrics={metrics} onSelect={setSelected} selected={selected} />
            {detail}
          </>
        )}
      </View>
    </View>
  )
}
