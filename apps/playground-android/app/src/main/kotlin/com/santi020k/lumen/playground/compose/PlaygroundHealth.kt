// cspell:words Categorías promedio sobre bajo salud Toca compararla frente detrás
package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import com.santi020k.lumen.LocalLumenTheme
import com.santi020k.lumen.LumenBadge
import com.santi020k.lumen.LumenBadgeTone
import com.santi020k.lumen.LumenBadgeVariant
import com.santi020k.lumen.LumenCard
import com.santi020k.lumen.LumenIcon
import com.santi020k.lumen.LumenIconResource
import com.santi020k.lumen.LumenIconSize
import com.santi020k.lumen.LumenIcons
import com.santi020k.lumen.LumenListRow
import com.santi020k.lumen.LumenProgress
import com.santi020k.lumen.LumenSpacing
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
internal fun catalogAverageDifferenceLabel(difference: Double, spanish: Boolean = false): String {
    val locale = if (spanish) Locale.forLanguageTag("es") else Locale.US
    val rounded = String.format(locale, "%.1f", kotlin.math.abs(difference))
    return when {
        kotlin.math.abs(difference) < 0.05 -> if (spanish) "En el promedio" else "Matches the average"
        difference > 0 -> if (spanish) "$rounded sobre el promedio" else "$rounded above average"
        else -> if (spanish) "$rounded bajo el promedio" else "$rounded below average"
    }
}

/**
 * The Health dashboard: one adaptive summary of the catalog, a touch-selectable distribution of
 * horizontal bars with full category names, and a comparison of the selected category with the
 * catalog. Wide windows pair the distribution with its comparison; phones stack them.
 */
@Composable
internal fun CatalogHealthDashboard(wide: Boolean, catalog: List<CatalogCategorySummary>) {
    val summary = remember(catalog) { catalogHealthSummary(catalog) }
    var selectedName by rememberSaveable { mutableStateOf(summary.largest?.name) }
    val comparison = compareCatalogCategory(catalog, selectedName) ?: compareCatalogCategory(catalog, summary.largest?.name)
    val onSelect: (String) -> Unit = { selectedName = it }

    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xl)) {
        HealthSummary(summary)
        val distribution: @Composable () -> Unit = { HealthDistribution(catalog, comparison, onSelect) }
        val detail: @Composable () -> Unit = { if (comparison != null) HealthCategoryDetail(comparison) }
        if (wide) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xl)) {
                Box(Modifier.weight(1.2f)) { distribution() }
                Box(Modifier.weight(1f)) { detail() }
            }
        } else {
            distribution()
            detail()
        }
    }
}

/** Total, categories and average in one card: one row normally, stacked at large text sizes. */
@Composable
private fun HealthSummary(summary: CatalogHealthSummary) {
    val colors = LocalLumenTheme.current.colors
    val largeText = LocalDensity.current.fontScale >= 1.2f
    val spanish = LocalPlaygroundLanguage.current == PlaygroundLanguage.Spanish
    val average = String.format(if (spanish) Locale.forLanguageTag("es") else Locale.US, "%.1f", summary.average)
    val items = listOf(
        HealthSummaryItem(LumenIcons.Blocks, summary.total.toString(), tr("Components", "Componentes"), colors.brand),
        HealthSummaryItem(LumenIcons.Tags, summary.categories.toString(), tr("Categories", "Categorías"), colors.accent),
        HealthSummaryItem(LumenIcons.ChartColumn, average, tr("Average", "Promedio"), colors.inkSoft)
    )
    LumenCard(modifier = Modifier.fillMaxWidth(), padding = LumenSurfacePadding.Md) {
        if (largeText) {
            Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
                items.forEach { HealthSummaryCell(it, Modifier.fillMaxWidth()) }
            }
        } else {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
                items.forEach { HealthSummaryCell(it, Modifier.weight(1f)) }
            }
        }
    }
}

private data class HealthSummaryItem(val icon: LumenIconResource, val value: String, val label: String, val tint: Color)

@Composable
private fun HealthSummaryCell(item: HealthSummaryItem, modifier: Modifier) {
    Column(
        modifier = modifier.clearAndSetSemantics { contentDescription = "${item.label}: ${item.value}" },
        verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
            LumenIcon(item.icon, contentDescription = null, size = LumenIconSize.Sm, tint = item.tint)
            LumenText(item.value, variant = LumenTextVariant.Title)
        }
        LumenText(item.label, variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
    }
}

/**
 * Horizontal bars, largest first, so every full category name stays readable instead of
 * colliding on an x-axis. The selected category's count and share sit beside the title.
 */
@Composable
private fun HealthDistribution(
    catalog: List<CatalogCategorySummary>,
    selected: CatalogCategoryComparison?,
    onSelect: (String) -> Unit
) {
    val ordered = remember(catalog) { catalog.sortedByDescending { it.componentCount } }
    val largest = (ordered.firstOrNull()?.componentCount ?: 0).coerceAtLeast(1)
    val total = catalog.sumOf { it.componentCount }
    val colors = LocalLumenTheme.current.colors
    val listDescription = tr("Health categories", "Categorías de salud")
    val selectedBadge: (@Composable () -> Unit)? = selected?.let { current ->
        val badge = tr("${current.count} · ${current.sharePercent}%", "${current.count} · ${current.sharePercent} %")
        val spoken = tr(
            "${current.name}: ${current.count} components, ${current.sharePercent}% of the catalog",
            "${current.name}: ${current.count} componentes, ${current.sharePercent} % del catálogo"
        )
        val content: @Composable () -> Unit = {
            LumenBadge(
                badge,
                modifier = Modifier.semantics {
                    contentDescription = spoken
                    liveRegion = LiveRegionMode.Polite
                },
                tone = LumenBadgeTone.Accent
            )
        }
        content
    }
    PlaygroundOpenSection(
        title = tr("Distribution", "Distribución"),
        subtitle = tr("Tap a category to compare it with the catalog", "Toca una categoría para compararla con el catálogo"),
        actions = selectedBadge
    ) {
        LumenCard(
            modifier = Modifier.fillMaxWidth().semantics { contentDescription = listDescription },
            padding = LumenSurfacePadding.Sm
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
                ordered.forEach { category ->
                    val isSelected = category.name == selected?.name
                    val share = if (total == 0) 0 else (category.componentCount * 100.0 / total).roundToInt()
                    val shareText = tr("$share% of the catalog", "$share % del catálogo")
                    LumenListRow(
                        modifier = Modifier.semantics { stateDescription = shareText },
                        leading = {
                            LumenIcon(
                                catalogCategoryIcon(category.name),
                                contentDescription = null,
                                size = LumenIconSize.Md,
                                tint = if (isSelected) colors.brand else colors.inkSoft
                            )
                        },
                        trailing = {
                            LumenText(
                                category.componentCount.toString(),
                                variant = LumenTextVariant.Label,
                                tone = if (isSelected) LumenTextTone.Default else LumenTextTone.Muted
                            )
                        },
                        selected = isSelected,
                        onClick = { onSelect(category.name) }
                    ) {
                        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
                            LumenText(
                                category.name,
                                variant = LumenTextVariant.Label,
                                tone = if (isSelected) LumenTextTone.Default else LumenTextTone.Soft
                            )
                            Box(Modifier.clearAndSetSemantics { }) {
                                LumenProgress(
                                    value = category.componentCount.toFloat(),
                                    max = largest.toFloat()
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun HealthCategoryDetail(comparison: CatalogCategoryComparison) {
    val spanish = LocalPlaygroundLanguage.current == PlaygroundLanguage.Spanish
    val description = playgroundSections.firstOrNull { it.title == comparison.name }?.description
    val gap = comparison.largestCount - comparison.count
    PlaygroundOpenSection(
        title = tr("Comparison", "Comparación"),
        subtitle = tr("The selected category against the catalog", "La categoría elegida frente al catálogo")
    ) {
        LumenCard(modifier = Modifier.fillMaxWidth(), padding = LumenSurfacePadding.Lg) {
            Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    LumenIcon(
                        catalogCategoryIcon(comparison.name),
                        contentDescription = null,
                        size = LumenIconSize.Lg,
                        tint = LocalLumenTheme.current.colors.brand
                    )
                    LumenText(comparison.name, Modifier.weight(1f), variant = LumenTextVariant.Title)
                    LumenBadge(
                        tr("#${comparison.rank} of ${comparison.categories}", "#${comparison.rank} de ${comparison.categories}"),
                        tone = LumenBadgeTone.Accent
                    )
                }
                if (description != null) {
                    LumenText(description, tone = LumenTextTone.Soft)
                }
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
                    verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
                ) {
                    LumenBadge(
                        catalogAverageDifferenceLabel(comparison.differenceFromAverage, spanish),
                        tone = if (comparison.differenceFromAverage >= 0) LumenBadgeTone.Success else LumenBadgeTone.Warning,
                        variant = LumenBadgeVariant.Outline
                    )
                    LumenBadge(
                        if (gap == 0) {
                            tr("Largest category", "Categoría más grande")
                        } else {
                            tr("$gap behind the largest", "$gap detrás de la más grande")
                        },
                        variant = LumenBadgeVariant.Outline
                    )
                }
            }
        }
    }
}
