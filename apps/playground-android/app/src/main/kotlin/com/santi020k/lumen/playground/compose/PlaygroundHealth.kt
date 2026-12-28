package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import com.santi020k.lumen.LumenBadge
import com.santi020k.lumen.LumenBadgeTone
import com.santi020k.lumen.LumenBarChart
import com.santi020k.lumen.LumenCard
import com.santi020k.lumen.LumenChartDatum
import com.santi020k.lumen.LumenChartSelection
import com.santi020k.lumen.LumenChartSeries
import com.santi020k.lumen.LumenChartTone
import com.santi020k.lumen.LumenChartX
import com.santi020k.lumen.LumenChip
import com.santi020k.lumen.LumenMetricTone
import com.santi020k.lumen.LumenProgress
import com.santi020k.lumen.LumenSpacing
import com.santi020k.lumen.LumenStat
import com.santi020k.lumen.LumenStatDensity
import com.santi020k.lumen.LumenSurfacePadding
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenTextTone
import com.santi020k.lumen.LumenTextVariant
import java.util.Locale
import kotlin.math.roundToInt

/** Catalog-wide totals for the Health dashboard, computed from the live catalog summaries. */
internal data class CatalogHealthSummary(
    val total: Int,
    val categories: Int,
    val largest: CatalogCategorySummary?,
    val average: Double
)

/** How one category compares with the rest of the catalog. */
internal data class CatalogCategoryComparison(
    val name: String,
    val count: Int,
    val sharePercent: Int,
    val rank: Int,
    val categories: Int,
    val differenceFromAverage: Double,
    val largestCount: Int
)

internal fun catalogHealthSummary(catalog: List<CatalogCategorySummary>): CatalogHealthSummary {
    val total = catalog.sumOf { it.componentCount }
    return CatalogHealthSummary(
        total = total,
        categories = catalog.size,
        largest = catalog.maxByOrNull { it.componentCount },
        average = if (catalog.isEmpty()) 0.0 else total.toDouble() / catalog.size
    )
}

/** Compares [name] with the catalog, or returns null when the category is not in it. */
internal fun compareCatalogCategory(catalog: List<CatalogCategorySummary>, name: String?): CatalogCategoryComparison? {
    val category = catalog.firstOrNull { it.name == name } ?: return null
    val summary = catalogHealthSummary(catalog)
    val ranked = catalog.sortedByDescending { it.componentCount }
    return CatalogCategoryComparison(
        name = category.name,
        count = category.componentCount,
        sharePercent = if (summary.total == 0) 0 else (category.componentCount * 100.0 / summary.total).roundToInt(),
        rank = ranked.indexOfFirst { it.name == category.name } + 1,
        categories = catalog.size,
        differenceFromAverage = category.componentCount - summary.average,
        largestCount = summary.largest?.componentCount ?: 0
    )
}

/** Readable comparison copy, such as "6.4 above average" or "Matches the average". */
internal fun catalogAverageDifferenceLabel(difference: Double): String {
    val rounded = String.format(Locale.US, "%.1f", kotlin.math.abs(difference))
    return when {
        rounded == "0.0" -> "Matches the average"
        difference > 0 -> "$rounded above average"
        else -> "$rounded below average"
    }
}

/**
 * The Health dashboard: one featured metric with compact companions, live catalog categories
 * that select the chart's detail, and a comparison of the selected category with the catalog.
 * Wide windows pair the chart with its detail; phones stack them.
 */
@Composable
internal fun CatalogHealthDashboard(wide: Boolean, catalog: List<CatalogCategorySummary>) {
    val summary = remember(catalog) { catalogHealthSummary(catalog) }
    var selectedName by rememberSaveable { mutableStateOf(summary.largest?.name) }
    val comparison = compareCatalogCategory(catalog, selectedName) ?: compareCatalogCategory(catalog, summary.largest?.name)
    val onSelect: (String) -> Unit = { selectedName = it }

    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xl)) {
        HealthMetrics(wide, summary)
        PlaygroundOpenSection(
            title = "Categories",
            subtitle = "Tap a category to compare it with the catalog",
            count = catalog.size.toString()
        ) {
            FlowRow(
                modifier = Modifier.fillMaxWidth().semantics { contentDescription = "Health categories" },
                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
                verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
            ) {
                catalog.forEach { category ->
                    val isSelected = category.name == comparison?.name
                    LumenChip(
                        label = category.name,
                        modifier = Modifier.semantics { selected = isSelected },
                        selected = isSelected,
                        onClick = { onSelect(category.name) }
                    )
                }
            }
        }
        val chart: @Composable () -> Unit = { HealthDistributionChart(catalog, comparison?.name, onSelect) }
        val detail: @Composable () -> Unit = { if (comparison != null) HealthCategoryDetail(comparison, summary) }
        if (wide) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xl)) {
                Box(Modifier.weight(1.2f)) { chart() }
                Box(Modifier.weight(1f)) { detail() }
            }
        } else {
            chart()
            detail()
        }
    }
}

@Composable
private fun HealthMetrics(wide: Boolean, summary: CatalogHealthSummary) {
    val largeText = LocalDensity.current.fontScale >= 1.5f
    val featured: @Composable (Modifier) -> Unit = { modifier ->
        LumenStat(
            label = "Components",
            value = summary.total.toString(),
            modifier = modifier,
            detail = "Across ${summary.categories} categories in lumen-compose $playgroundLumenVersion",
            tone = LumenMetricTone.Brand
        )
    }
    val compact = listOf(
        PlaygroundMetric("Categories", summary.categories.toString()),
        PlaygroundMetric("Average", String.format(Locale.US, "%.1f", summary.average), detail = "Per category")
    )
    if (wide && !largeText) {
        Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
            featured(Modifier.weight(1f).fillMaxHeight())
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                compact.forEach { metric -> HealthCompactStat(metric, Modifier.fillMaxWidth()) }
            }
        }
    } else {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
            featured(Modifier.fillMaxWidth())
            // Phones pair the compact metrics; accessibility text sizes give each its own row.
            compact.chunked(if (largeText) 1 else 2).forEach { row ->
                Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                    row.forEach { metric -> HealthCompactStat(metric, Modifier.weight(1f).fillMaxHeight()) }
                }
            }
        }
    }
}

@Composable
private fun HealthCompactStat(metric: PlaygroundMetric, modifier: Modifier) {
    LumenStat(metric.label, metric.value, modifier, detail = metric.detail, density = LumenStatDensity.Compact)
}

@Composable
private fun HealthDistributionChart(
    catalog: List<CatalogCategorySummary>,
    selectedName: String?,
    onSelect: (String) -> Unit
) {
    val ordered = remember(catalog) { catalog.sortedByDescending { it.componentCount } }
    val series = remember(ordered) {
        LumenChartSeries(
            id = "catalog",
            label = "Components",
            tone = LumenChartTone.Accent,
            data = ordered.map { LumenChartDatum(it.name, LumenChartX.Category(it.name), it.componentCount.toDouble()) }
        )
    }
    PlaygroundOpenSection(title = "Catalog distribution", subtitle = "Components per category, largest first") {
        LumenCard(modifier = Modifier.fillMaxWidth(), padding = LumenSurfacePadding.Lg) {
            LumenBarChart(
                series = listOf(series),
                label = "Component counts for every Android catalog category",
                showData = false,
                selection = selectedName?.let { LumenChartSelection("catalog", LumenChartX.Category(it)) },
                onSelectionChange = { selection ->
                    (selection.x as? LumenChartX.Category)?.let { onSelect(it.value) }
                }
            )
        }
    }
}

@Composable
private fun HealthCategoryDetail(comparison: CatalogCategoryComparison, summary: CatalogHealthSummary) {
    val description = playgroundSections.firstOrNull { it.title == comparison.name }?.description
    PlaygroundOpenSection(
        title = comparison.name,
        subtitle = description,
        actions = { LumenBadge("#${comparison.rank} of ${comparison.categories}", tone = LumenBadgeTone.Accent) }
    ) {
        LumenCard(modifier = Modifier.fillMaxWidth(), padding = LumenSurfacePadding.Lg) {
            Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
                Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                    HealthCompactStat(
                        PlaygroundMetric("Components", comparison.count.toString()),
                        Modifier.weight(1f).fillMaxHeight()
                    )
                    HealthCompactStat(
                        PlaygroundMetric("Share", "${comparison.sharePercent}%", detail = "of ${summary.total}"),
                        Modifier.weight(1f).fillMaxHeight()
                    )
                }
                Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
                    LumenText("Compared with the largest category", variant = LumenTextVariant.Label)
                    LumenProgress(
                        value = comparison.count.toFloat(),
                        max = comparison.largestCount.coerceAtLeast(1).toFloat(),
                        label = "${comparison.name} compared with the largest category"
                    )
                    LumenText(
                        "${comparison.count} of ${comparison.largestCount} · " +
                            catalogAverageDifferenceLabel(comparison.differenceFromAverage),
                        variant = LumenTextVariant.Caption,
                        tone = LumenTextTone.Muted
                    )
                }
            }
        }
    }
}
