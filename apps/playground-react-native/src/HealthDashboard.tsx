// cspell:words Estado catálogo Categorías categoría promedio Promedio Comparación compararla Distribución Toca muestra comparación esta Puesto puesto componentes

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
  formatComponentCount,
  formatHealthDifference,
  formatHealthLeader,
  formatHealthNumber,
  getDefaultHealthCategory,
  getHealthCategoryMetrics,
  type HealthCategoryComparison,
  type HealthCategoryMetric
} from './health-model'
import type { ComponentCategory } from './playground-model'
import { useWideLayout } from './playground-ui.internal'
import type { PlaygroundLocale } from './studio-model'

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
  besideCard: {
    flex: 1,
    minWidth: 0
  },
  detailHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8
  },
  overview: {
    alignItems: 'stretch',
    flexDirection: 'row',
    gap: 16
  },
  section: {
    gap: 12
  },
  stack: {
    gap: 24
  },
  summaryCell: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8
  },
  summaryItem: { gap: 4 }
})

interface SummaryItem {
  color: ColorValue
  icon: LumenIconGraphic
  label: string
  value: string
}

/**
 * Total, categories and average in one card: one row normally, stacked at large text sizes or when
 * the card shares a wide row with the comparison and has too little width for three values.
 */
const CatalogSummary = ({ beside, items }: { beside: boolean; items: readonly SummaryItem[] }): ReactElement => {
  const theme = useLumenTheme()
  const { fontScale, width } = useWindowDimensions()
  const available = beside ? width / 2 : width
  const stacked = available < 355 * fontScale || fontScale >= 1.5

  return (
    <LumenCard
      padding="md"
      style={[{ flexDirection: stacked ? 'column' : 'row', gap: theme.spacing.md }, beside ? styles.besideCard : null]}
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
  locale,
  metrics,
  onSelect,
  selected
}: {
  locale: PlaygroundLocale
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
              accessibilityLabel={`${selected.label}: ${formatComponentCount(selected.count, locale)}, ${selected.share}${locale === 'es' ? ' % del catálogo' : '% of the catalog'}`}
              accessibilityLiveRegion="polite"
              accessible
              testID="health-selected-summary"
            >
              <LumenBadge tone="accent">{`${selected.label} · ${selected.count} · ${selected.share}%`}</LumenBadge>
            </View>
          ) : null
        }
        subtitle={locale === 'es' ? 'Toca una categoría para compararla.' : 'Tap a category to compare it.'}
        title={locale === 'es' ? 'Distribución' : 'Distribution'}
      />
      <LumenCard
        accessibilityLabel={locale === 'es' ? 'Categorías del catálogo' : 'Catalog categories'}
        padding="sm"
        style={{ gap: theme.spacing.xs }}
        testID="health-category-selector"
      >
        {ordered.map((metric, index) => {
          const isSelected = metric.value === selected?.value

          return (
            <LumenListRow
              accessibilityHint={
                locale === 'es' ? 'Muestra la comparación de esta categoría' : "Shows this category's comparison"
              }
              accessibilityLabel={`${metric.label}, ${locale === 'es' ? 'puesto' : 'rank'} ${index + 1}, ${formatComponentCount(metric.count, locale)}, ${metric.share}${locale === 'es' ? ' % del catálogo' : '% of the catalog'}`}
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

/** The selected category against the catalog, compact enough to sit beside the summary. */
const CategoryDetail = ({
  locale,
  beside,
  comparison,
  categoryCount,
  onBrowse
}: {
  locale: PlaygroundLocale
  beside: boolean
  categoryCount: number
  comparison: HealthCategoryComparison
  onBrowse?: (category: ComponentCategory) => void
}): ReactElement => {
  const theme = useLumenTheme()
  const { differenceFromAverage, largest, rank, selected } = comparison
  const leads = largest.value === selected.value

  return (
    <LumenCard
      padding="md"
      style={[{ gap: theme.spacing.sm }, beside ? styles.besideCard : null]}
      testID="health-category-detail"
    >
      <LumenText accessibilityRole="header" tone="muted" variant="caption">
        {locale === 'es' ? 'Comparación' : 'Comparison'}
      </LumenText>
      <View style={styles.detailHeader}>
        <LumenIcon color={theme.colors.brand} decorative icon={categoryIcons[selected.value]} size="md" />
        <LumenText style={{ flex: 1 }} variant="label">
          {selected.label}
        </LumenText>
        <LumenBadge tone={leads ? 'success' : 'neutral'}>
          {locale === 'es' ? `Puesto ${rank} de ${categoryCount}` : `Rank ${rank} of ${categoryCount}`}
        </LumenBadge>
      </View>
      <LumenText style={{ fontVariant: ['tabular-nums'] }} tone="soft" variant="caption">
        {`${formatComponentCount(selected.count, locale)} · ${selected.share}${locale === 'es' ? ' % del catálogo' : '% of the catalog'}`}
      </LumenText>
      <View style={styles.badges} testID="health-category-comparison">
        <LumenBadge tone={differenceFromAverage >= 0 ? 'success' : 'warning'} variant="outline">
          {formatHealthDifference(comparison, locale)}
        </LumenBadge>
        <LumenBadge tone="neutral" variant="outline">
          {formatHealthLeader(comparison, locale)}
        </LumenBadge>
      </View>
      {onBrowse ? (
        <LumenButton
          intent="secondary"
          onPress={() => {
            onBrowse(selected.value)
          }}
          size="sm"
          style={{ alignSelf: 'flex-start' }}
        >
          {locale === 'es' ? `Ver componentes de ${selected.label}` : `Browse ${selected.label} components`}
        </LumenButton>
      ) : null}
    </LumenCard>
  )
}

/**
 * Catalog health: the adaptive summary with the selected category's comparison beside it on wide
 * layouts (below it on phones), above a touch-selectable distribution of horizontal bars.
 */
export const HealthDashboard = ({
  locale,
  onBrowseCategory
}: {
  locale: PlaygroundLocale
  onBrowseCategory?: (category: ComponentCategory) => void
}): ReactElement => {
  const theme = useLumenTheme()
  const wide = useWideLayout()
  const metrics = useMemo(() => getHealthCategoryMetrics(undefined, locale), [locale])
  const [selected, setSelected] = useState<ComponentCategory | undefined>(() => getDefaultHealthCategory(metrics))
  const comparison = selected ? compareHealthCategory(metrics, selected) : undefined
  const total = metrics.reduce((sum, metric) => sum + metric.count, 0)
  const average = metrics.length > 0 ? Math.round((total / metrics.length) * 10) / 10 : 0

  const beside = wide && comparison !== undefined

  const summary = (
    <CatalogSummary
      beside={beside}
      items={[
        {
          color: theme.colors.brand,
          icon: LumenBlocksIconGraphic,
          label: locale === 'es' ? 'Componentes' : 'Components',
          value: String(total)
        },
        {
          color: theme.colors.accent,
          icon: LumenTagsIconGraphic,
          label: locale === 'es' ? 'Categorías' : 'Categories',
          value: String(metrics.length)
        },
        {
          color: theme.colors.inkSoft,
          icon: LumenChartColumnIconGraphic,
          label: locale === 'es' ? 'Promedio por categoría' : 'Average per category',
          value: formatHealthNumber(average, locale)
        }
      ]}
    />
  )

  const detail = comparison ? (
    <CategoryDetail
      locale={locale}
      beside={beside}
      categoryCount={metrics.length}
      comparison={comparison}
      onBrowse={onBrowseCategory}
    />
  ) : null

  return (
    <View style={styles.stack} testID="health-dashboard">
      <View style={styles.section}>
        <LumenSectionHeader title={locale === 'es' ? 'Estado del catálogo' : 'Catalog health'} />
        <View style={beside ? styles.overview : { gap: theme.spacing.sm }} testID="health-overview">
          {summary}
          {detail}
        </View>
      </View>
      <Distribution locale={locale} metrics={metrics} onSelect={setSelected} selected={comparison?.selected} />
    </View>
  )
}
