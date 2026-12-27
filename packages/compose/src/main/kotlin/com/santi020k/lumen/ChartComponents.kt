package com.santi020k.lumen

import androidx.compose.ui.res.stringResource
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Fill
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.text.DateFormat
import java.util.Date
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin

sealed interface LumenChartX {
    val label: String

    @Immutable
    data class Category(val value: String) : LumenChartX {
        override val label: String = value
    }

    @Immutable
    data class Number(val value: Double) : LumenChartX {
        /** The value grouped in the current locale with at most two fraction digits, such as "1,200". */
        override val label: String get() = lumenFormatChartValue(value)
    }

    @Immutable
    data class Time(val epochMillis: Long) : LumenChartX {
        override val label: String = DateFormat.getDateTimeInstance(DateFormat.MEDIUM, DateFormat.SHORT)
            .format(Date(epochMillis))
    }
}

enum class LumenChartTone {
    Accent,
    Brand,
    Danger,
    Neutral,
    Series1,
    Series2,
    Series3,
    Series4,
    Series5,
    Series6,
    Series7,
    Series8,
    Success,
    Warning
}

@Immutable
data class LumenChartLabels(
    val chartData: String = "Chart data",
    val viewData: String = "View chart data",
    val invalidData: String = "Chart data is invalid.",
    val start: String = "Start",
    val end: String = "End",
    val value: String = "Value",
    val count: String = "Count",
    val density: String = "Density",
    val empty: String = "No chart data available.",
    val notAvailable: String = "Not available",
    val size: String = "Size",
    val formatX: (LumenChartX) -> String = lumenDefaultChartXFormat,
    val formatValue: (Double) -> String = lumenDefaultChartValueFormat,
    val formatHeatmapSummary: (Int) -> String = { count ->
        if (count == 0) "No chart data available." else "$count heatmap ${if (count == 1) "cell" else "cells"}."
    },
    val formatRangeSummary: (Int) -> String = { count ->
        if (count == 0) "No chart data available." else "$count ${if (count == 1) "range" else "ranges"}."
    },
    val formatSummary: (LumenChartSummary) -> String = LumenChartSummary::spokenDescription
)

enum class LumenComboMark {
    Area,
    Bar,
    Line
}

@Immutable
data class LumenChartDatum(
    val id: String,
    val x: LumenChartX,
    val y: Double?,
    val label: String? = null,
    val size: Double? = null,
    val tone: LumenChartTone? = null,
    val toneLabel: String? = null
)

@Immutable
data class LumenChartReference(
    val label: String,
    val value: Double,
    val tone: LumenChartTone = LumenChartTone.Neutral
)

@Immutable
data class LumenChartSeries(
    val id: String,
    val label: String,
    val data: List<LumenChartDatum>,
    val tone: LumenChartTone? = null,
    val mark: LumenComboMark = LumenComboMark.Line
)

@Immutable
data class LumenChartSelection(val seriesId: String, val x: LumenChartX)

@Immutable
data class LumenRangeDatum(
    val id: String,
    val x: LumenChartX,
    val low: Double?,
    val high: Double?,
    val label: String? = null
)

@Immutable
data class LumenHeatmapDatum(
    val id: String,
    val column: String,
    val row: String,
    val value: Double?,
    val label: String? = null
)

@Immutable
data class LumenChartSummary(
    val availablePointCount: Int,
    val maximum: Double?,
    val minimum: Double?,
    val missingPointCount: Int,
    val seriesCount: Int
) {
    val spokenDescription: String
        get() {
            val minimumValue = minimum ?: return "No chart data available."
            val maximumValue = maximum ?: return "No chart data available."
            val pointLabel = if (availablePointCount == 1) "point" else "points"
            val missing = when (missingPointCount) {
                0 -> ""
                1 -> " 1 missing value."
                else -> " $missingPointCount missing values."
            }

            return "$seriesCount series, $availablePointCount $pointLabel. " +
                "Values range from ${lumenFormatChartValue(minimumValue)} to ${lumenFormatChartValue(maximumValue)}.$missing"
        }

    companion object {
        fun resolve(series: List<LumenChartSeries>): LumenChartSummary {
            val values = series.flatMap { item ->
                item.data.mapNotNull { datum -> datum.y?.takeIf { value -> value.isFinite() } }
            }
            val pointCount = series.sumOf { it.data.size }

            return LumenChartSummary(
                availablePointCount = values.size,
                maximum = values.maxOrNull(),
                minimum = values.minOrNull(),
                missingPointCount = pointCount - values.size,
                seriesCount = series.size
            )
        }
    }
}

internal data class LumenIndexedChartValue(val categoryIndex: Int, val value: Double)

internal data class LumenIndexedRangeValue(
    val categoryIndex: Int,
    val low: Double,
    val high: Double
)

internal fun lumenChartCategories(series: List<LumenChartSeries>): List<LumenChartX> = buildList {
    series.forEach { item ->
        item.data.forEach { datum ->
            if (datum.x !in this) add(datum.x)
        }
    }
}

internal fun lumenChartValue(series: LumenChartSeries, category: LumenChartX): Double? =
    series.data.firstOrNull { datum -> datum.x == category }?.y?.takeIf(Double::isFinite)

internal fun lumenLineValueSegments(
    series: LumenChartSeries,
    categories: List<LumenChartX>
): List<List<LumenIndexedChartValue>> {
    val segments = mutableListOf<List<LumenIndexedChartValue>>()
    var current = mutableListOf<LumenIndexedChartValue>()

    categories.forEachIndexed { categoryIndex, category ->
        val value = lumenChartValue(series, category)

        if (value == null) {
            if (current.isNotEmpty()) segments.add(current)
            current = mutableListOf()
        } else {
            current.add(LumenIndexedChartValue(categoryIndex, value))
        }
    }

    if (current.isNotEmpty()) segments.add(current)

    return segments
}

internal fun lumenRangeValueSegments(data: List<LumenRangeDatum>): List<List<LumenIndexedRangeValue>> {
    val segments = mutableListOf<List<LumenIndexedRangeValue>>()
    var current = mutableListOf<LumenIndexedRangeValue>()

    data.forEachIndexed { categoryIndex, datum ->
        val low = datum.low?.takeIf(Double::isFinite)
        val high = datum.high?.takeIf(Double::isFinite)

        if (low == null || high == null) {
            if (current.isNotEmpty()) segments.add(current)
            current = mutableListOf()
        } else {
            current.add(LumenIndexedRangeValue(categoryIndex, low, high))
        }
    }

    if (current.isNotEmpty()) segments.add(current)

    return segments
}

internal fun lumenRangeDomainValues(data: List<LumenRangeDatum>): List<Double> =
    lumenRangeValueSegments(data).flatten().flatMap { value -> listOf(value.low, value.high) }

internal fun lumenAvailableHeatmapData(data: List<LumenHeatmapDatum>): List<LumenHeatmapDatum> =
    data.filter { datum -> datum.value?.isFinite() == true }

internal fun lumenAvailablePieData(data: List<LumenChartDatum>): List<LumenChartDatum> =
    data.filter { datum -> datum.y?.let { value -> value.isFinite() && value > 0 } == true }

internal fun lumenPieSummary(series: LumenChartSeries): String =
    LumenChartSummary.resolve(listOf(series.copy(data = lumenAvailablePieData(series.data)))).spokenDescription

internal fun lumenRangeSummary(data: List<LumenRangeDatum>): String {
    val count = lumenRangeValueSegments(data).sumOf(List<LumenIndexedRangeValue>::size)

    return if (count == 0) "No chart data available." else "$count ${if (count == 1) "range" else "ranges"}."
}

internal fun lumenHeatmapSummary(data: List<LumenHeatmapDatum>): String {
    val count = lumenAvailableHeatmapData(data).size

    return if (count == 0) {
        "No chart data available."
    } else {
        "$count ${if (count == 1) "heatmap cell" else "heatmap cells"}."
    }
}

internal fun lumenAvailableScatterSeries(series: List<LumenChartSeries>): List<LumenChartSeries> =
    series.map { item ->
        item.copy(
            data = item.data.filter { datum ->
                (datum.x as? LumenChartX.Number)?.value?.isFinite() == true &&
                    datum.y?.isFinite() == true
            }
        )
    }

internal fun lumenScatterSizeValues(series: List<LumenChartSeries>): List<Double> =
    series.flatMap { item ->
        item.data.mapNotNull { datum ->
            datum.size?.takeIf { size -> size.isFinite() && size >= 0 }
        }
    }

internal fun lumenScatterSummary(series: List<LumenChartSeries>): String =
    LumenChartSummary.resolve(lumenAvailableScatterSeries(series)).spokenDescription

internal fun lumenChartCategoryPosition(
    categoryIndex: Int,
    categoryCount: Int,
    centerInBand: Boolean
): Float {
    if (categoryCount <= 0) return 0f
    if (categoryCount == 1) return 0.5f
    if (centerInBand) return (categoryIndex + 0.5f) / categoryCount

    return categoryIndex.toFloat() / max(1, categoryCount - 1).toFloat()
}

/** Continuous line charts sort homogeneous numeric/time coordinates; mixed types stay categorical. */
internal fun lumenLineChartCategories(series: List<LumenChartSeries>): List<LumenChartX> {
    val categories = lumenChartCategories(series)

    return when {
        categories.all { it is LumenChartX.Number } -> categories
            .filterIsInstance<LumenChartX.Number>()
            .filter { it.value.isFinite() }
            .sortedBy { it.value }
        categories.all { it is LumenChartX.Time } -> categories
            .filterIsInstance<LumenChartX.Time>()
            .sortedBy { it.epochMillis }
        else -> categories
    }
}

internal fun lumenChartXPosition(
    categoryIndex: Int,
    categories: List<LumenChartX>,
    centerInBands: Boolean = false
): Float {
    if (centerInBands || categories.size <= 1) {
        return lumenChartCategoryPosition(categoryIndex, categories.size, centerInBands)
    }
    val values = when {
        categories.all { it is LumenChartX.Number } ->
            categories.filterIsInstance<LumenChartX.Number>().map { it.value }
        categories.all { it is LumenChartX.Time } ->
            categories.filterIsInstance<LumenChartX.Time>().map { it.epochMillis.toDouble() }
        else -> return lumenChartCategoryPosition(categoryIndex, categories.size, false)
    }
    val value = values.getOrNull(categoryIndex) ?: return 0.5f
    val minimum = values.min()
    val maximum = values.max()
    if (minimum == maximum) return 0.5f

    // Halving before subtraction keeps opposite finite extremes from overflowing.
    return ((value / 2 - minimum / 2) / (maximum / 2 - minimum / 2)).toFloat()
}

internal fun resolvedLumenChartTone(tone: LumenChartTone?, index: Int): LumenChartTone {
    if (tone != null) return tone

    val tones = listOf(
        LumenChartTone.Series1,
        LumenChartTone.Series2,
        LumenChartTone.Series3,
        LumenChartTone.Series4,
        LumenChartTone.Series5,
        LumenChartTone.Series6,
        LumenChartTone.Series7,
        LumenChartTone.Series8
    )

    return tones[index % tones.size]
}

internal fun LumenThemeValues.chartColor(tone: LumenChartTone): Color = when (tone) {
    LumenChartTone.Accent -> colors.accent
    LumenChartTone.Brand -> colors.brand
    LumenChartTone.Danger -> colors.danger
    LumenChartTone.Neutral -> colors.inkMuted
    LumenChartTone.Series1 -> chartColors.series1
    LumenChartTone.Series2 -> chartColors.series2
    LumenChartTone.Series3 -> chartColors.series3
    LumenChartTone.Series4 -> chartColors.series4
    LumenChartTone.Series5 -> chartColors.series5
    LumenChartTone.Series6 -> chartColors.series6
    LumenChartTone.Series7 -> chartColors.series7
    LumenChartTone.Series8 -> chartColors.series8
    LumenChartTone.Success -> colors.success
    LumenChartTone.Warning -> colors.warning
}

@Composable
internal fun LumenChartFrame(
    label: String,
    summary: String,
    modifier: Modifier,
    heading: String? = null,
    description: String? = null,
    content: @Composable () -> Unit
) {
    val theme = LocalLumenTheme.current

    LumenSurface(
        modifier = modifier,
        padding = LumenSurfacePadding.Lg,
        radius = LumenSurfaceRadius.Lg,
        tone = LumenSurfaceTone.Surface
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
            if (heading != null) {
                Text(
                    text = heading,
                    color = theme.colors.ink,
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold)
                )
            }

            if (description != null) {
                Text(
                    text = description,
                    color = theme.colors.inkMuted,
                    style = MaterialTheme.typography.bodyMedium
                )
            }

            Canvas(
                modifier = Modifier
                    .size(1.dp)
                    .clearAndSetSemantics { contentDescription = "$label. $summary" }
            ) {}

            content()
        }
    }
}

/** One legend entry: a series or slice label and the color that marks it. */
internal data class LumenChartLegendItem(val label: String, val color: Color)

/** A legend only explains marks when more than one series or slice shares the plot. */
internal fun lumenChartShowsLegend(items: List<LumenChartLegendItem>): Boolean = items.size >= 2

/**
 * The web chart legend: a wrapping row of small rounded swatches and 12 sp soft labels, placed
 * below the plot. Charts call it for two or more series or slices; a single series shows none.
 */
@Composable
internal fun LumenChartLegend(items: List<LumenChartLegendItem>, modifier: Modifier = Modifier) {
    if (!lumenChartShowsLegend(items)) return
    val colors = LocalLumenTheme.current.colors
    val style = lumenTextStyle(LumenTypography.XsSize, lineHeight = 16.sp)

    FlowRow(
        modifier = modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Lg),
        verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
    ) {
        items.forEach { item ->
            Row(
                modifier = Modifier.semantics(mergeDescendants = true) {},
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Canvas(Modifier.size(LumenChartLegendSwatchSize)) {
                    drawRoundRect(item.color, cornerRadius = CornerRadius(LumenChartLegendSwatchRadius.toPx()))
                }
                Text(item.label, color = colors.inkSoft, style = style)
            }
        }
    }
}

/** The legend swatch: an 8 dp square with the web's 0.15rem corner. */
internal val LumenChartLegendSwatchSize = 8.dp
internal val LumenChartLegendSwatchRadius = 2.dp

/**
 * The web "View chart data" disclosure: a quiet inline text toggle with a turning chevron under a
 * hairline, not a bordered nested card. The pill fills with surface muted while pressed or open,
 * and the row keeps a 48 dp touch target.
 */
@Composable
internal fun LumenChartDataDisclosure(title: String, content: @Composable () -> Unit) {
    val colors = LocalLumenTheme.current.colors
    var expanded by rememberSaveable { mutableStateOf(false) }
    val expansionState = stringResource(if (expanded) R.string.lumen_expanded else R.string.lumen_collapsed)
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val active = expanded || pressed
    val shape = lumenScopedShape(LumenSurfaceRadius.Sm)
    val rotation by animateFloatAsState(
        lumenDisclosureIndicatorRotation(expanded),
        lumenChevronSpec(lumenReducedMotion(), LumenMotion.StandardDurationMillis),
        label = "chart data indicator"
    )
    val foreground = if (active) colors.ink else colors.inkSoft

    Column(Modifier.fillMaxWidth()) {
        LumenDivider()
        Row(
            modifier = Modifier
                .heightIn(min = LumenChartDataToggleMinHeight)
                .clickable(
                    interactionSource = interaction,
                    indication = null,
                    role = Role.Button,
                    onClick = { expanded = !expanded }
                )
                .semantics(mergeDescendants = true) {
                    contentDescription = title
                    stateDescription = expansionState
                },
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(
                modifier = Modifier
                    .offset(x = -LumenSpacing.Sm)
                    .clip(shape)
                    .background(if (active) colors.surfaceMuted else Color.Transparent, shape)
                    .lumenFocusRing(focused, colors.brand, shape)
                    .padding(horizontal = LumenSpacing.Sm, vertical = LumenSpacing.Xs),
                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    title,
                    color = foreground,
                    style = lumenTextStyle(13.sp, LumenTypography.MediumWeight, 19.5.sp)
                )
                LumenGlyph(LumenChromeIcons.ChevronDown, 14.dp, foreground, rotation = rotation)
            }
        }
        LumenExpandableBody(expanded, durationMillis = LumenMotion.StandardDurationMillis, label = "chart data body", content = content)
    }
}

/** The data toggle row keeps the Android touch target even though its pill is compact. */
internal val LumenChartDataToggleMinHeight = 48.dp

@Composable
private fun LumenChartDataList(
    series: List<LumenChartSeries>,
    selection: LumenChartSelection?,
    onSelectionChange: ((LumenChartSelection) -> Unit)?,
    labels: LumenChartLabels,
    includeSize: Boolean = false
) {
    val colors = LocalLumenTheme.current.colors

    LumenChartDataDisclosure(labels.viewData) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(max = 240.dp)
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)
        ) {

            for (item in series) {
                for (datum in item.data) {
                    val label = lumenChartDataLabel(item, datum, labels, includeSize)
                    val next = LumenChartSelection(item.id, datum.x)

                    if (onSelectionChange == null || datum.y?.isFinite() != true) {
                        Text(label, color = colors.inkSoft, style = MaterialTheme.typography.bodySmall)
                    } else {
                        TextButton(
                            onClick = { onSelectionChange(next) },
                            modifier = Modifier
                                .fillMaxWidth()
                                .heightIn(min = 44.dp)
                                .semantics { selected = selection == next }
                        ) {
                            Text(label, modifier = Modifier.fillMaxWidth(), color = colors.inkSoft)
                        }
                    }
                }
            }
        }
    }
}

internal fun lumenChartDataLabel(
    series: LumenChartSeries,
    datum: LumenChartDatum,
    labels: LumenChartLabels = LumenChartLabels(),
    includeSize: Boolean = false
): String {
    val value = datum.y?.takeIf(Double::isFinite)?.let(labels.formatValue) ?: labels.notAvailable
    val base = "${labels.formatX(datum.x)}, ${series.label}: ${datum.label ?: value}${datum.toneLabel?.let { ", $it" } ?: ""}"
    val size = datum.size?.takeIf { it.isFinite() && it >= 0 }?.let(labels.formatValue) ?: labels.notAvailable

    return if (includeSize) "$base, ${labels.size}: $size" else base
}

internal data class LumenStructuredChartDataRow(val id: String, val label: String)

@Composable
internal fun LumenStructuredChartDataList(
    rows: List<LumenStructuredChartDataRow>,
    labels: LumenChartLabels
) {
    val colors = LocalLumenTheme.current.colors

    LumenChartDataDisclosure(labels.viewData) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(max = 240.dp)
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)
        ) {
            rows.forEach { row ->
                Text(
                    row.label,
                    color = colors.inkSoft,
                    modifier = Modifier.semantics { contentDescription = row.label },
                    style = MaterialTheme.typography.bodySmall
                )
            }
        }
    }
}

/** Measured value-axis labels and the plot they leave, shared by the axis charts below. */
private class LumenChartAxisLayout(
    val labels: List<TextLayoutResult>,
    val plot: LumenChartPlot
)

private fun DrawScope.lumenChartAxisLayout(
    measurer: TextMeasurer,
    style: TextStyle,
    axis: LumenChartValueAxis,
    hasCategoryLabels: Boolean
): LumenChartAxisLayout {
    val labels = axis.labels.map { label -> measurer.measure(label, style) }
    val categoryHeight = if (hasCategoryLabels) lumenChartLabelHeight(measurer, style) else 0f

    return LumenChartAxisLayout(labels, lumenChartPlot(labels, categoryHeight))
}

/** The x coordinate of a line point: categories or elapsed distance inside the inset plot. */
private fun lumenChartPointX(
    categoryIndex: Int,
    categories: List<LumenChartX>,
    plot: LumenChartPlot,
    inset: Float,
    centerInBands: Boolean
): Float {
    val pointInset = if (centerInBands) 0f else min(inset, plot.width / 4)

    return plot.left + pointInset +
        lumenChartXPosition(categoryIndex, categories, centerInBands) * (plot.width - pointInset * 2)
}

/**
 * The web line dash per series tone, in dp: the first series is solid and later series take
 * distinct dashes so overlapping lines stay distinguishable without color.
 */
internal fun lumenChartLineDash(tone: LumenChartTone): List<Float>? = when (tone) {
    LumenChartTone.Series2 -> listOf(8f, 5f)
    LumenChartTone.Series3 -> listOf(3f, 4f)
    LumenChartTone.Series4 -> listOf(10f, 4f, 2f, 4f)
    LumenChartTone.Series5, LumenChartTone.Series6, LumenChartTone.Series7, LumenChartTone.Series8 -> listOf(2f, 5f)
    else -> null
}

/** Line point markers: a surface dot ringed in the series color, as web `.ui-line-chart__point`. */
internal val LumenChartPointRadius = 3.5.dp
internal val LumenChartPointStrokeWidth = 2.dp

/**
 * Draws one line series. Each run of available points is its own path, so a missing value breaks
 * the line cleanly while its category keeps its label. An area fades from the series color at
 * [LumenChartMetrics.AreaOpacity] to transparent at the baseline, and [markers] ring every point.
 */
private fun DrawScope.drawLumenLineSeries(
    series: LumenChartSeries,
    domain: LumenChartDomain,
    color: Color,
    area: Boolean,
    plot: LumenChartPlot,
    inset: Float,
    categories: List<LumenChartX> = lumenLineChartCategories(listOf(series)),
    centerInBands: Boolean = false,
    dash: List<Float>? = null,
    markerFill: Color? = null
) {
    lumenLineValueSegments(series, categories).forEach { segment ->
        val available = segment.map { point ->
            val x = lumenChartPointX(point.categoryIndex, categories, plot, inset, centerInBands)
            val y = lumenChartScale(point.value, domain, plot.bottom, plot.top)

            Offset(x, y)
        }
        val path = Path().apply {
            moveTo(available.first().x, available.first().y)
            available.drop(1).forEach { lineTo(it.x, it.y) }
        }

        if (area && available.size > 1) {
            val areaPath = Path().apply {
                addPath(path)
                lineTo(available.last().x, plot.bottom)
                lineTo(available.first().x, plot.bottom)
                close()
            }
            val top = available.minOf { it.y }

            drawPath(
                areaPath,
                Brush.verticalGradient(
                    listOf(color.copy(alpha = LumenChartMetrics.AreaOpacity), color.copy(alpha = 0f)),
                    startY = top,
                    endY = max(top + 1f, plot.bottom)
                )
            )
        }

        if (available.size > 1) {
            drawPath(
                path,
                color,
                style = Stroke(
                    width = LumenChartMetrics.SeriesStrokeWidth.toPx(),
                    cap = StrokeCap.Round,
                    join = StrokeJoin.Round,
                    pathEffect = dash?.let { intervals ->
                        PathEffect.dashPathEffect(intervals.map { it.dp.toPx() }.toFloatArray())
                    }
                )
            )
        }

        if (markerFill != null || available.size == 1) {
            available.forEach { point -> drawLumenChartPoint(point, color, markerFill) }
        }
    }
}

/** A ringed point marker; without [fill] a lone point is drawn solid so it stays visible. */
private fun DrawScope.drawLumenChartPoint(center: Offset, color: Color, fill: Color?) {
    val radius = LumenChartPointRadius.toPx()

    if (fill == null) {
        drawCircle(color, radius = radius + LumenChartPointStrokeWidth.toPx() / 2, center = center)
    } else {
        drawCircle(fill, radius = radius, center = center)
        drawCircle(color, radius = radius, center = center, style = Stroke(LumenChartPointStrokeWidth.toPx()))
    }
}

@Composable
fun LumenSparkline(
    values: List<Double>,
    label: String,
    modifier: Modifier = Modifier,
    tone: LumenChartTone = LumenChartTone.Series1,
    area: Boolean = false
) {
    val theme = LocalLumenTheme.current
    val series = LumenChartSeries(
        id = "sparkline",
        label = label,
        data = values.mapIndexed { index, value ->
            LumenChartDatum(index.toString(), LumenChartX.Number(index.toDouble()), value)
        },
        tone = tone
    )
    // A sparkline has no axis, so it keeps the raw data extent instead of rounding to ticks.
    val domain = lumenChartDataDomain(values, includeZero = false)
    val color = theme.chartColor(tone)

    // A sparkline fills the width it is given; a width on the modifier still wins.
    Canvas(
        modifier = modifier
            .fillMaxWidth()
            .height(LumenSparklineHeight)
            .clearAndSetSemantics { contentDescription = label }
    ) {
        val padding = LumenSparklineEndpointRadius.toPx() + LumenChartPointStrokeWidth.toPx() / 2
        val plot = LumenChartPlot(padding, padding, size.width - padding, size.height - padding)

        drawLumenLineSeries(series, domain, color, area, plot, 0f, dash = lumenChartLineDash(tone))
        val last = lumenLineValueSegments(series, lumenLineChartCategories(listOf(series))).lastOrNull()?.lastOrNull()
        if (last != null) {
            val categories = lumenLineChartCategories(listOf(series))
            val center = Offset(
                lumenChartPointX(last.categoryIndex, categories, plot, 0f, centerInBands = false),
                lumenChartScale(last.value, domain, plot.bottom, plot.top)
            )
            drawCircle(theme.colors.surface, LumenSparklineEndpointRadius.toPx(), center)
            drawCircle(color, LumenSparklineEndpointRadius.toPx(), center, style = Stroke(LumenChartPointStrokeWidth.toPx()))
        }
    }
}

/** The web sparkline is 2.5rem tall; its endpoint is a 7 px ring. */
internal val LumenSparklineHeight = 40.dp
internal val LumenSparklineEndpointRadius = 3.5.dp

internal fun LumenThemeValues.lineMarkerColor(datum: LumenChartDatum, customColor: Color?): Color? =
    customColor ?: datum.tone?.let { chartColor(it) }

internal fun lumenLineDomain(values: List<Double?>, yRange: ClosedFloatingPointRange<Double>?): LumenChartDomain {
    if (yRange != null && yRange.start.isFinite() && yRange.endInclusive.isFinite() &&
        yRange.start < yRange.endInclusive && values.all { it == null || !it.isFinite() || it in yRange }
    ) {
        return LumenChartDomain(yRange.start, yRange.endInclusive)
    }
    return lumenChartAxisDomain(values, includeZero = false)
}

@Composable
fun LumenLineChart(
    series: List<LumenChartSeries>,
    label: String,
    modifier: Modifier = Modifier,
    heading: String? = null,
    description: String? = null,
    summary: String? = null,
    labels: LumenChartLabels = LumenChartLabels(),
    area: Boolean = false,
    reference: LumenChartReference? = null,
    showData: Boolean = true,
    selection: LumenChartSelection? = null,
    onSelectionChange: ((LumenChartSelection) -> Unit)? = null
) {
    LumenLineChart(
        series, label, null, modifier, heading, description, summary, labels, area, reference,
        showData, selection, onSelectionChange = onSelectionChange
    )
}

/** Use [yRange] when it contains all finite readings and the reference, otherwise scale automatically. */
@Composable
fun LumenLineChart(
    series: List<LumenChartSeries>,
    label: String,
    yRange: ClosedFloatingPointRange<Double>?,
    modifier: Modifier = Modifier,
    heading: String? = null,
    description: String? = null,
    summary: String? = null,
    labels: LumenChartLabels = LumenChartLabels(),
    area: Boolean = false,
    reference: LumenChartReference? = null,
    showData: Boolean = true,
    selection: LumenChartSelection? = null,
    pointColor: (LumenChartDatum) -> Color? = { null },
    onSelectionChange: ((LumenChartSelection) -> Unit)? = null
) {
    val theme = LocalLumenTheme.current
    val axis = lumenChartValueAxis(
        lumenLineDomain(
            series.flatMap { item -> item.data.map { it.y } } + listOf(reference?.value),
            yRange
        ),
        labels
    )
    val categories = lumenLineChartCategories(series)
    val categoryLabels = categories.map(labels.formatX)
    val measurer = rememberTextMeasurer()
    val axisStyle = lumenChartAxisTextStyle()

    val baseSummary = labels.formatSummary(LumenChartSummary.resolve(series))
    val resolvedSummary = summary ?: reference?.let {
        "$baseSummary ${it.label}: ${labels.formatValue(it.value)}."
    } ?: baseSummary

    LumenChartFrame(label, resolvedSummary, modifier, heading, description) {
        if (reference != null) {
            Text(
                "${reference.label}: ${labels.formatValue(reference.value)}",
                color = theme.chartColor(reference.tone),
                style = MaterialTheme.typography.labelSmall
            )
        }
        Canvas(
            Modifier
                .fillMaxWidth()
                .height(240.dp)
                .clearAndSetSemantics { contentDescription = "$label. $resolvedSummary" }
        ) {
            val layout = lumenChartAxisLayout(measurer, axisStyle, axis, categoryLabels.isNotEmpty())
            val plot = layout.plot
            val inset = LumenChartPointInset.toPx()

            drawLumenValueAxis(axis, layout.labels, plot, theme.colors.line)
            if (reference != null) {
                val referenceY = lumenChartScale(reference.value, axis.domain, plot.bottom, plot.top)
                drawLine(
                    color = theme.chartColor(reference.tone),
                    start = Offset(plot.left, referenceY),
                    end = Offset(plot.right, referenceY),
                    strokeWidth = LumenChartMetrics.ReferenceStrokeWidth.toPx()
                )
            }
            series.forEachIndexed { index, item ->
                val tone = resolvedLumenChartTone(item.tone, index)
                drawLumenLineSeries(
                    item,
                    axis.domain,
                    theme.chartColor(tone),
                    area || item.mark == LumenComboMark.Area,
                    plot,
                    inset,
                    categories,
                    dash = lumenChartLineDash(tone),
                    markerFill = theme.colors.surface
                )
                item.data.forEach { datum ->
                    val datumValue = datum.y?.takeIf(Double::isFinite) ?: return@forEach
                    val marker = theme.lineMarkerColor(datum, pointColor(datum)) ?: return@forEach
                    val datumIndex = categories.indexOf(datum.x)
                    if (datumIndex < 0) return@forEach

                    drawLumenChartPoint(
                        Offset(
                            lumenChartPointX(datumIndex, categories, plot, inset, centerInBands = false),
                            lumenChartScale(datumValue, axis.domain, plot.bottom, plot.top)
                        ),
                        marker,
                        fill = null
                    )
                }
            }
            drawLumenCategoryAxis(
                measurer,
                axisStyle,
                categoryLabels,
                categories.indices.map { index -> lumenChartPointX(index, categories, plot, inset, false) },
                plot.bottom + LumenChartAxisGap.toPx()
            )
        }

        LumenChartLegend(lumenSeriesLegendItems(theme, series))
        if (showData) LumenChartDataList(series, selection, onSelectionChange, labels)
    }
}

/** Legend entries for series drawn in order, each in its resolved tone. */
internal fun lumenSeriesLegendItems(
    theme: LumenThemeValues,
    series: List<LumenChartSeries>,
    toneIndex: (Int) -> Int = { it }
): List<LumenChartLegendItem> = series.mapIndexed { index, item ->
    LumenChartLegendItem(item.label, theme.chartColor(resolvedLumenChartTone(item.tone, toneIndex(index))))
}

enum class LumenBarChartLayout {
    Grouped,
    Stacked
}

/** The values a bar axis must enclose: each bar, or each category's positive and negative stacks. */
internal fun lumenBarDomainValues(series: List<LumenChartSeries>, layout: LumenBarChartLayout): List<Double?> {
    if (layout == LumenBarChartLayout.Grouped) return series.flatMap { item -> item.data.map { it.y } }

    return lumenChartCategories(series).flatMap { category ->
        val values = series.mapNotNull { item -> lumenChartValue(item, category) }

        listOf(values.filter { it >= 0 }.sum(), values.filter { it < 0 }.sum())
    }
}

private fun DrawScope.drawLumenBars(
    series: List<LumenChartSeries>,
    domain: LumenChartDomain,
    theme: LumenThemeValues,
    layout: LumenBarChartLayout,
    plot: LumenChartPlot,
    categories: List<LumenChartX> = lumenChartCategories(series)
) {
    val categoryCount = categories.size

    if (categoryCount == 0) return

    val categoryWidth = plot.width / categoryCount
    val barWidth = categoryWidth * 0.72f / if (layout == LumenBarChartLayout.Grouped) max(1, series.size) else 1
    val baseline = lumenChartScale(0.0, domain, plot.bottom, plot.top)

    categories.forEachIndexed { categoryIndex, category ->
        var positive = 0.0
        var negative = 0.0

        series.forEachIndexed { seriesIndex, item ->
            val value = lumenChartValue(item, category) ?: return@forEachIndexed
            val startValue = if (layout == LumenBarChartLayout.Stacked) {
                if (value >= 0) positive else negative
            } else {
                0.0
            }
            val endValue = startValue + value
            val start = if (layout == LumenBarChartLayout.Stacked) {
                lumenChartScale(startValue, domain, plot.bottom, plot.top)
            } else {
                baseline
            }
            val end = lumenChartScale(endValue, domain, plot.bottom, plot.top)
            val categoryCenter = plot.left +
                lumenChartCategoryPosition(categoryIndex, categoryCount, centerInBand = true) * plot.width
            val categoryStart = categoryCenter - categoryWidth / 2
            val x = categoryStart + categoryWidth * 0.14f +
                if (layout == LumenBarChartLayout.Grouped) seriesIndex * barWidth else 0f

            drawRoundRect(
                color = theme.chartColor(resolvedLumenChartTone(item.tone, seriesIndex)),
                topLeft = Offset(x, min(start, end)),
                size = Size(barWidth, abs(end - start)),
                cornerRadius = CornerRadius(minOf(LumenChartBarRadius.toPx(), barWidth / 2, abs(end - start) / 2))
            )

            if (layout == LumenBarChartLayout.Stacked) {
                if (value >= 0) positive += value else negative += value
            }
        }
    }
}

/** Bars round their corners like the web marks' 3 px radius. */
internal val LumenChartBarRadius = 3.dp

private fun lumenBandCenters(count: Int, plot: LumenChartPlot): List<Float> = List(count) { index ->
    plot.left + lumenChartCategoryPosition(index, count, centerInBand = true) * plot.width
}

@Composable
fun LumenBarChart(
    series: List<LumenChartSeries>,
    label: String,
    modifier: Modifier = Modifier,
    layout: LumenBarChartLayout = LumenBarChartLayout.Grouped,
    summary: String? = null,
    labels: LumenChartLabels = LumenChartLabels(),
    showData: Boolean = true,
    selection: LumenChartSelection? = null,
    onSelectionChange: ((LumenChartSelection) -> Unit)? = null,
    heading: String? = null,
    description: String? = null
) {
    val theme = LocalLumenTheme.current
    val axis = lumenChartValueAxis(lumenChartAxisDomain(lumenBarDomainValues(series, layout), includeZero = true), labels)
    val categories = lumenChartCategories(series)
    val categoryLabels = categories.map(labels.formatX)
    val measurer = rememberTextMeasurer()
    val axisStyle = lumenChartAxisTextStyle()

    val resolvedSummary = summary ?: labels.formatSummary(LumenChartSummary.resolve(series))

    LumenChartFrame(label, resolvedSummary, modifier, heading, description) {
        Canvas(
            Modifier
                .fillMaxWidth()
                .height(240.dp)
                .clearAndSetSemantics { contentDescription = "$label. $resolvedSummary" }
        ) {
            val axisLayout = lumenChartAxisLayout(measurer, axisStyle, axis, categoryLabels.isNotEmpty())
            val plot = axisLayout.plot

            drawLumenValueAxis(axis, axisLayout.labels, plot, theme.colors.line)
            drawLumenBars(series, axis.domain, theme, layout, plot, categories)
            drawLumenCategoryAxis(
                measurer,
                axisStyle,
                categoryLabels,
                lumenBandCenters(categories.size, plot),
                plot.bottom + LumenChartAxisGap.toPx()
            )
        }

        LumenChartLegend(lumenSeriesLegendItems(theme, series))
        if (showData) LumenChartDataList(series, selection, onSelectionChange, labels)
    }
}

enum class LumenPieChartVariant {
    Donut,
    Pie
}

@Composable
fun LumenPieChart(
    series: LumenChartSeries,
    label: String,
    modifier: Modifier = Modifier,
    variant: LumenPieChartVariant = LumenPieChartVariant.Donut,
    summary: String? = null,
    labels: LumenChartLabels = LumenChartLabels(),
    showData: Boolean = true,
    selection: LumenChartSelection? = null,
    onSelectionChange: ((LumenChartSelection) -> Unit)? = null,
    heading: String? = null,
    description: String? = null
) {
    val theme = LocalLumenTheme.current
    val availableData = lumenAvailablePieData(series.data)
    val available = availableData.map { datum -> datum to (datum.y ?: 0.0) }
    val total = available.sumOf { it.second }
    val sliceColors = available.indices.map { index -> theme.chartColor(resolvedLumenChartTone(series.tone, index)) }

    val resolvedSummary = summary ?: labels.formatSummary(
        LumenChartSummary.resolve(listOf(series.copy(data = availableData)))
    )

    LumenChartFrame(label, resolvedSummary, modifier, heading, description) {
        if (available.isEmpty()) {
            Text(labels.empty, color = theme.colors.inkMuted)
        } else {
            Canvas(
                Modifier
                    .fillMaxWidth()
                    .height(LumenPieChartHeight)
                    .clearAndSetSemantics { contentDescription = "$label. $resolvedSummary" }
            ) {
                // The pie draws in a centered square so the ring stays circular at any width.
                val side = min(size.width, size.height)
                val square = Rect(Offset((size.width - side) / 2, (size.height - side) / 2), Size(side, side))
                val strokeWidth = side * LumenPieChartRingRatio
                val donut = variant == LumenPieChartVariant.Donut
                val inset = if (donut) strokeWidth / 2 else 0f
                val arcSize = Size(side - inset * 2, side - inset * 2)
                val arcTopLeft = square.topLeft + Offset(inset, inset)
                var startAngle = -90f

                available.forEachIndexed { index, (_, value) ->
                    val sweep = if (total == 0.0) 0f else (value / total * 360).toFloat()

                    drawArc(
                        color = sliceColors[index],
                        startAngle = startAngle,
                        sweepAngle = sweep,
                        useCenter = !donut,
                        topLeft = if (donut) arcTopLeft else square.topLeft,
                        size = if (donut) arcSize else square.size,
                        style = if (donut) Stroke(width = strokeWidth) else Fill
                    )

                    startAngle += sweep
                }

                // Surface separators between slices, as the web's slice stroke draws them.
                if (available.size > 1) {
                    val outer = side / 2
                    val inner = if (donut) outer - strokeWidth else 0f
                    var angle = -90.0
                    available.forEach { (_, value) ->
                        val radians = Math.toRadians(angle)
                        val direction = Offset(cos(radians).toFloat(), sin(radians).toFloat())
                        drawLine(
                            theme.colors.surface,
                            square.center + direction * inner,
                            square.center + direction * outer,
                            LumenPieChartSeparatorWidth.toPx()
                        )
                        angle += if (total == 0.0) 0.0 else value / total * 360
                    }
                }
            }
        }

        LumenChartLegend(available.mapIndexed { index, (datum, _) ->
            LumenChartLegendItem(labels.formatX(datum.x), sliceColors[index])
        })
        if (showData) {
            LumenChartDataList(
                listOf(series.copy(data = availableData)),
                selection,
                onSelectionChange,
                labels
            )
        }
    }
}

/** The pie plot height; the ring draws in a centered square of the smaller side. */
internal val LumenPieChartHeight = 240.dp

/** The donut ring is about a fifth of the plot, as on the web. */
internal const val LumenPieChartRingRatio = 0.21f

/** The surface gap between slices. */
internal val LumenPieChartSeparatorWidth = 2.dp

@Composable
fun LumenScatterChart(
    series: List<LumenChartSeries>,
    label: String,
    modifier: Modifier = Modifier,
    summary: String? = null,
    labels: LumenChartLabels = LumenChartLabels(),
    showData: Boolean = true,
    selection: LumenChartSelection? = null,
    onSelectionChange: ((LumenChartSelection) -> Unit)? = null,
    heading: String? = null,
    description: String? = null
) {
    val theme = LocalLumenTheme.current
    val availableSeries = lumenAvailableScatterSeries(series)
    val points = availableSeries.flatMap { it.data }
    val xDomain = lumenChartAxisDomain(points.map { (it.x as LumenChartX.Number).value }, includeZero = false)
    val xTicks = lumenChartTicks(xDomain)
    val xTickLabels = labels.formatNumericTicks(xTicks)
    val yAxis = lumenChartValueAxis(lumenChartAxisDomain(points.map { it.y }, includeZero = false), labels)
    val sizeDomain = lumenChartDataDomain(lumenScatterSizeValues(availableSeries), includeZero = false)
    val measurer = rememberTextMeasurer()
    val axisStyle = lumenChartAxisTextStyle()

    val resolvedSummary = summary ?: labels.formatSummary(LumenChartSummary.resolve(availableSeries))

    LumenChartFrame(label, resolvedSummary, modifier, heading, description) {
        Canvas(Modifier.fillMaxWidth().height(240.dp)) {
            val layout = lumenChartAxisLayout(measurer, axisStyle, yAxis, hasCategoryLabels = true)
            val plot = layout.plot
            val inset = min(LumenChartPointInset.toPx(), plot.width / 4)

            fun xPosition(value: Double): Float = lumenChartScale(value, xDomain, plot.left + inset, plot.right - inset)

            drawLumenValueAxis(yAxis, layout.labels, plot, theme.colors.line)
            availableSeries.forEachIndexed { index, item ->
                item.data.forEach { datum ->
                    val xValue = (datum.x as LumenChartX.Number).value
                    val yValue = requireNotNull(datum.y)
                    val radius = datum.size?.takeIf { it.isFinite() && it >= 0 }?.let {
                        lumenChartScale(it, sizeDomain, 4.dp.toPx(), 18.dp.toPx())
                    } ?: 4.dp.toPx()

                    val color = theme.chartColor(resolvedLumenChartTone(item.tone, index))
                    val center = Offset(xPosition(xValue), lumenChartScale(yValue, yAxis.domain, plot.bottom, plot.top))
                    // The web mark: the series color at 72% inside a full-color ring.
                    drawCircle(color.copy(alpha = LumenScatterFillOpacity), radius = radius, center = center)
                    drawCircle(color, radius = radius, center = center, style = Stroke(LumenChartPointStrokeWidth.toPx()))
                }
            }
            drawLumenCategoryAxis(
                measurer,
                axisStyle,
                xTickLabels,
                xTicks.map(::xPosition),
                plot.bottom + LumenChartAxisGap.toPx()
            )
        }

        LumenChartLegend(lumenSeriesLegendItems(theme, availableSeries))
        if (showData) {
            LumenChartDataList(availableSeries, selection, onSelectionChange, labels, includeSize = true)
        }
    }
}

/** Scatter marks fill with 72% of the series color, as web `.ui-scatter-chart__marks`. */
internal const val LumenScatterFillOpacity = 0.72f

@Composable
fun LumenRangeChart(
    data: List<LumenRangeDatum>,
    label: String,
    modifier: Modifier = Modifier,
    summary: String? = null,
    labels: LumenChartLabels = LumenChartLabels(),
    tone: LumenChartTone = LumenChartTone.Series1,
    showData: Boolean = true,
    heading: String? = null,
    description: String? = null
) {
    val theme = LocalLumenTheme.current
    val segments = lumenRangeValueSegments(data)
    val axis = lumenChartValueAxis(lumenChartAxisDomain(lumenRangeDomainValues(data), includeZero = false), labels)
    val categoryLabels = data.map { datum -> labels.formatX(datum.x) }
    val measurer = rememberTextMeasurer()
    val axisStyle = lumenChartAxisTextStyle()

    val resolvedSummary = summary ?: labels.formatRangeSummary(segments.sumOf(List<LumenIndexedRangeValue>::size))
    val color = theme.chartColor(tone)

    LumenChartFrame(label, resolvedSummary, modifier, heading, description) {
        if (segments.isEmpty()) {
            Text(labels.empty, color = theme.colors.inkMuted)
        } else Canvas(Modifier.fillMaxWidth().height(240.dp)) {
            val layout = lumenChartAxisLayout(measurer, axisStyle, axis, categoryLabels.isNotEmpty())
            val plot = layout.plot
            val inset = min(LumenChartPointInset.toPx(), plot.width / 4)

            fun xPosition(categoryIndex: Int): Float = plot.left + inset +
                lumenChartCategoryPosition(categoryIndex, data.size, centerInBand = false) * (plot.width - inset * 2)

            drawLumenValueAxis(axis, layout.labels, plot, theme.colors.line)
            segments.forEach { segment ->
                val available = segment.map { point ->
                    Triple(
                        xPosition(point.categoryIndex),
                        lumenChartScale(point.low, axis.domain, plot.bottom, plot.top),
                        lumenChartScale(point.high, axis.domain, plot.bottom, plot.top)
                    )
                }
                val path = Path().apply {
                    moveTo(available.first().first, available.first().third)
                    available.drop(1).forEach { lineTo(it.first, it.third) }
                    available.reversed().forEach { lineTo(it.first, it.second) }
                    close()
                }
                val edge = Stroke(
                    width = LumenChartMetrics.SeriesStrokeWidth.toPx(),
                    cap = StrokeCap.Round,
                    join = StrokeJoin.Round
                )
                val guide = PathEffect.dashPathEffect(floatArrayOf(2.dp.toPx(), 3.dp.toPx()))

                drawPath(path, color.copy(alpha = LumenChartMetrics.AreaOpacity))
                // Each day's interval is a quiet dashed guide inside the band, as on the web.
                available.forEach { (x, low, high) ->
                    drawLine(
                        color.copy(alpha = LumenRangeGuideOpacity),
                        Offset(x, low),
                        Offset(x, high),
                        LumenChartMetrics.GridStrokeWidth.toPx(),
                        pathEffect = guide
                    )
                }
                // The low and high edges are stroked; the band's ends stay open.
                listOf(available.map { Offset(it.first, it.third) }, available.map { Offset(it.first, it.second) })
                    .forEach { points ->
                        if (points.size > 1) {
                            drawPath(
                                Path().apply {
                                    moveTo(points.first().x, points.first().y)
                                    points.drop(1).forEach { lineTo(it.x, it.y) }
                                },
                                color,
                                style = edge
                            )
                        } else {
                            drawLine(color, Offset(points.first().x - 4.dp.toPx(), points.first().y),
                                Offset(points.first().x + 4.dp.toPx(), points.first().y), edge.width, StrokeCap.Round)
                        }
                    }
            }
            drawLumenCategoryAxis(
                measurer,
                axisStyle,
                categoryLabels,
                data.indices.map(::xPosition),
                plot.bottom + LumenChartAxisGap.toPx()
            )
        }

        if (showData) {
            LumenStructuredChartDataList(
                data.map { datum ->
                    val low = datum.low?.takeIf(Double::isFinite)?.let(labels.formatValue) ?: labels.notAvailable
                    val high = datum.high?.takeIf(Double::isFinite)?.let(labels.formatValue) ?: labels.notAvailable

                    LumenStructuredChartDataRow(
                        datum.id,
                        "${datum.label ?: labels.formatX(datum.x)}: $low to $high"
                    )
                },
                labels
            )
        }
    }
}

@Composable
fun LumenHeatmap(
    data: List<LumenHeatmapDatum>,
    label: String,
    modifier: Modifier = Modifier,
    summary: String? = null,
    labels: LumenChartLabels = LumenChartLabels(),
    showData: Boolean = true,
    heading: String? = null,
    description: String? = null,
    colorScale: LumenHeatmapColorScale = LumenHeatmapColorScale.Sequential,
    domain: ClosedFloatingPointRange<Double>? = null,
    midpoint: Double = 0.0
) {
    LumenHeatmapContent(data, label, modifier, summary, labels, showData, heading, description, colorScale, domain, midpoint)
}

@Composable
fun LumenComboChart(
    series: List<LumenChartSeries>,
    label: String,
    modifier: Modifier = Modifier,
    summary: String? = null,
    labels: LumenChartLabels = LumenChartLabels(),
    showData: Boolean = true,
    selection: LumenChartSelection? = null,
    onSelectionChange: ((LumenChartSelection) -> Unit)? = null,
    heading: String? = null,
    description: String? = null
) {
    val lineSeries = series.filter { it.mark != LumenComboMark.Bar }
    val barSeries = series.filter { it.mark == LumenComboMark.Bar }
    val theme = LocalLumenTheme.current
    val axis = lumenChartValueAxis(
        lumenChartAxisDomain(series.flatMap { item -> item.data.map { it.y } }, includeZero = true),
        labels
    )
    val categories = lumenChartCategories(series)
    val categoryLabels = categories.map(labels.formatX)
    val centerInBands = barSeries.isNotEmpty()
    val measurer = rememberTextMeasurer()
    val axisStyle = lumenChartAxisTextStyle()

    val resolvedSummary = summary ?: labels.formatSummary(LumenChartSummary.resolve(series))

    LumenChartFrame(label, resolvedSummary, modifier, heading, description) {
        Canvas(Modifier.fillMaxWidth().height(240.dp)) {
            val layout = lumenChartAxisLayout(measurer, axisStyle, axis, categoryLabels.isNotEmpty())
            val plot = layout.plot
            val inset = LumenChartPointInset.toPx()

            drawLumenValueAxis(axis, layout.labels, plot, theme.colors.line)
            drawLumenBars(barSeries, axis.domain, theme, LumenBarChartLayout.Grouped, plot, categories)
            // Overlay lines follow the bars' tones, so the first overlay takes the second series'
            // dash, and ring every point like the web line overlay.
            lineSeries.forEachIndexed { index, item ->
                val tone = resolvedLumenChartTone(item.tone, index + barSeries.size)
                drawLumenLineSeries(
                    item,
                    axis.domain,
                    theme.chartColor(tone),
                    item.mark == LumenComboMark.Area,
                    plot,
                    inset,
                    categories,
                    centerInBands = centerInBands,
                    dash = lumenChartLineDash(tone),
                    markerFill = theme.colors.surface
                )
            }
            drawLumenCategoryAxis(
                measurer,
                axisStyle,
                categoryLabels,
                categories.indices.map { index -> lumenChartPointX(index, categories, plot, inset, centerInBands) },
                plot.bottom + LumenChartAxisGap.toPx()
            )
        }

        LumenChartLegend(lumenComboLegendItems(theme, series))
        if (showData) LumenChartDataList(series, selection, onSelectionChange, labels)
    }
}

/** The dashed per-point interval guide inside a range band, as web `.ui-range-chart__interval`. */
internal const val LumenRangeGuideOpacity = 0.45f

/** Combo legend entries in series order: bars count first, then overlays after them, as drawn. */
internal fun lumenComboLegendItems(theme: LumenThemeValues, series: List<LumenChartSeries>): List<LumenChartLegendItem> {
    val bars = series.filter { it.mark == LumenComboMark.Bar }
    val lines = series.filter { it.mark != LumenComboMark.Bar }

    return series.map { item ->
        val toneIndex = if (item.mark == LumenComboMark.Bar) bars.indexOf(item) else lines.indexOf(item) + bars.size
        LumenChartLegendItem(item.label, theme.chartColor(resolvedLumenChartTone(item.tone, toneIndex)))
    }
}

internal fun lumenChartRatio(value: Double, domain: ClosedFloatingPointRange<Double>): Float {
    val span = domain.endInclusive - domain.start
    if (!value.isFinite() || span <= 0) return 0.5f
    val ratio = if (span.isFinite()) (value - domain.start) / span
        else (value / 2 - domain.start / 2) / (domain.endInclusive / 2 - domain.start / 2)
    return ratio.coerceIn(0.0, 1.0).toFloat()
}
