package com.santi020k.lumen

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.dp
import java.text.DateFormat
import java.util.Date
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

sealed interface LumenChartX {
    val label: String

    @Immutable
    data class Category(val value: String) : LumenChartX {
        override val label: String = value
    }

    @Immutable
    data class Number(val value: Double) : LumenChartX {
        override val label: String = value.toString()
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
                "Values range from $minimumValue to $maximumValue.$missing"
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

@Composable
private fun LumenChartDataList(
    series: List<LumenChartSeries>,
    selection: LumenChartSelection?,
    onSelectionChange: ((LumenChartSelection) -> Unit)?,
    labels: LumenChartLabels,
    includeSize: Boolean = false
) {
    val colors = LocalLumenTheme.current.colors

    var expanded by rememberSaveable { mutableStateOf(false) }
    LumenDisclosure(title = labels.viewData, expanded = expanded, onExpandedChange = { expanded = it }) {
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

    var expanded by rememberSaveable { mutableStateOf(false) }
    LumenDisclosure(title = labels.viewData, expanded = expanded, onExpandedChange = { expanded = it }) {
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

private fun DrawScope.drawLumenLineSeries(
    series: LumenChartSeries,
    domain: LumenChartDomain,
    color: Color,
    area: Boolean,
    plot: LumenChartPlot,
    inset: Float,
    categories: List<LumenChartX> = lumenLineChartCategories(listOf(series)),
    centerInBands: Boolean = false
) {
    lumenLineValueSegments(series, categories).forEach { segment ->
        val available = segment.map { point ->
            val x = lumenChartPointX(point.categoryIndex, categories, plot, inset, centerInBands)
            val y = lumenChartScale(point.value, domain, plot.bottom, plot.top)

            Offset(x, y)
        }
        if (available.size == 1) {
            drawCircle(color, radius = 4.dp.toPx(), center = available.first())
        }
        val path = Path().apply {
            moveTo(available.first().x, available.first().y)
            available.drop(1).forEach { lineTo(it.x, it.y) }
        }

        if (area) {
            val areaPath = Path().apply {
                addPath(path)
                lineTo(available.last().x, plot.bottom)
                lineTo(available.first().x, plot.bottom)
                close()
            }

            drawPath(areaPath, color.copy(alpha = LumenChartMetrics.AreaOpacity))
        }

        drawPath(
            path,
            color,
            style = Stroke(
                width = LumenChartMetrics.SeriesStrokeWidth.toPx(),
                cap = StrokeCap.Round
            )
        )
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

    Canvas(
        modifier = modifier
            .width(120.dp)
            .height(40.dp)
            .clearAndSetSemantics { contentDescription = label }
    ) {
        val padding = 3.dp.toPx()
        val plot = LumenChartPlot(padding, padding, size.width - padding, size.height - padding)

        drawLumenLineSeries(series, domain, theme.chartColor(tone), area, plot, 0f)
    }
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
    val theme = LocalLumenTheme.current
    val axis = lumenChartValueAxis(
        lumenChartAxisDomain(
            series.flatMap { item -> item.data.map { it.y } } + listOf(reference?.value),
            includeZero = false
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
                drawLumenLineSeries(
                    item,
                    axis.domain,
                    theme.chartColor(resolvedLumenChartTone(item.tone, index)),
                    area || item.mark == LumenComboMark.Area,
                    plot,
                    inset,
                    categories
                )
                item.data.forEach { datum ->
                    val datumTone = datum.tone ?: return@forEach
                    val datumIndex = categories.indexOf(datum.x)
                    if (datumIndex < 0) return@forEach
                    val datumValue = datum.y?.takeIf(Double::isFinite) ?: return@forEach

                    drawCircle(
                        color = theme.chartColor(datumTone),
                        radius = 4.dp.toPx(),
                        center = Offset(
                            lumenChartPointX(datumIndex, categories, plot, inset, centerInBands = false),
                            lumenChartScale(datumValue, axis.domain, plot.bottom, plot.top)
                        )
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

        if (showData) LumenChartDataList(series, selection, onSelectionChange, labels)
    }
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

            drawRect(
                color = theme.chartColor(resolvedLumenChartTone(item.tone, seriesIndex)),
                topLeft = Offset(x, min(start, end)),
                size = Size(barWidth, abs(end - start))
            )

            if (layout == LumenBarChartLayout.Stacked) {
                if (value >= 0) positive += value else negative += value
            }
        }
    }
}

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
    onSelectionChange: ((LumenChartSelection) -> Unit)? = null
) {
    val theme = LocalLumenTheme.current
    val axis = lumenChartValueAxis(lumenChartAxisDomain(lumenBarDomainValues(series, layout), includeZero = true), labels)
    val categories = lumenChartCategories(series)
    val categoryLabels = categories.map(labels.formatX)
    val measurer = rememberTextMeasurer()
    val axisStyle = lumenChartAxisTextStyle()

    val resolvedSummary = summary ?: labels.formatSummary(LumenChartSummary.resolve(series))

    LumenChartFrame(label, resolvedSummary, modifier) {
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
    onSelectionChange: ((LumenChartSelection) -> Unit)? = null
) {
    val theme = LocalLumenTheme.current
    val availableData = lumenAvailablePieData(series.data)
    val available = availableData.map { datum -> datum to (datum.y ?: 0.0) }
    val total = available.sumOf { it.second }

    val resolvedSummary = summary ?: labels.formatSummary(
        LumenChartSummary.resolve(listOf(series.copy(data = availableData)))
    )

    LumenChartFrame(label, resolvedSummary, modifier) {
        if (available.isEmpty()) {
            Text(labels.empty, color = theme.colors.inkMuted)
        } else {
            Canvas(
                Modifier
                    .fillMaxWidth()
                    .height(240.dp)
                    .clearAndSetSemantics { contentDescription = "$label. $resolvedSummary" }
            ) {
                var startAngle = -90f
                val strokeWidth = min(size.width, size.height) * 0.21f
                val inset = if (variant == LumenPieChartVariant.Donut) strokeWidth / 2 else 0f
                val chartSize = Size(size.width - inset * 2, size.height - inset * 2)

                available.forEachIndexed { index, (_, value) ->
                    val sweep = if (total == 0.0) 0f else (value / total * 360).toFloat()
                    val color = theme.chartColor(resolvedLumenChartTone(series.tone, index))

                    if (variant == LumenPieChartVariant.Donut) {
                        drawArc(
                            color = color,
                            startAngle = startAngle,
                            sweepAngle = sweep,
                            useCenter = false,
                            topLeft = Offset(inset, inset),
                            size = chartSize,
                            style = Stroke(width = strokeWidth)
                        )
                    } else {
                        drawArc(
                            color = color,
                            startAngle = startAngle,
                            sweepAngle = sweep,
                            useCenter = true,
                            size = size
                        )
                    }

                    startAngle += sweep
                }
            }
        }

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

@Composable
fun LumenScatterChart(
    series: List<LumenChartSeries>,
    label: String,
    modifier: Modifier = Modifier,
    summary: String? = null,
    labels: LumenChartLabels = LumenChartLabels(),
    showData: Boolean = true,
    selection: LumenChartSelection? = null,
    onSelectionChange: ((LumenChartSelection) -> Unit)? = null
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

    LumenChartFrame(label, resolvedSummary, modifier) {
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

                    drawCircle(
                        color = theme.chartColor(resolvedLumenChartTone(item.tone, index)),
                        radius = radius,
                        center = Offset(xPosition(xValue), lumenChartScale(yValue, yAxis.domain, plot.bottom, plot.top))
                    )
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

        if (showData) {
            LumenChartDataList(availableSeries, selection, onSelectionChange, labels, includeSize = true)
        }
    }
}

@Composable
fun LumenRangeChart(
    data: List<LumenRangeDatum>,
    label: String,
    modifier: Modifier = Modifier,
    summary: String? = null,
    labels: LumenChartLabels = LumenChartLabels(),
    tone: LumenChartTone = LumenChartTone.Series1,
    showData: Boolean = true
) {
    val theme = LocalLumenTheme.current
    val segments = lumenRangeValueSegments(data)
    val axis = lumenChartValueAxis(lumenChartAxisDomain(lumenRangeDomainValues(data), includeZero = false), labels)
    val categoryLabels = data.map { datum -> labels.formatX(datum.x) }
    val measurer = rememberTextMeasurer()
    val axisStyle = lumenChartAxisTextStyle()

    val resolvedSummary = summary ?: labels.formatRangeSummary(segments.sumOf(List<LumenIndexedRangeValue>::size))

    LumenChartFrame(label, resolvedSummary, modifier) {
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

                drawPath(
                    path,
                    theme.chartColor(tone).copy(alpha = LumenChartMetrics.AreaOpacity)
                )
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
                    val low = datum.low?.takeIf(Double::isFinite)?.toString() ?: labels.notAvailable
                    val high = datum.high?.takeIf(Double::isFinite)?.toString() ?: labels.notAvailable

                    LumenStructuredChartDataRow(
                        datum.id,
                        "${datum.label ?: datum.x.label}: $low to $high"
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
    onSelectionChange: ((LumenChartSelection) -> Unit)? = null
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

    LumenChartFrame(label, resolvedSummary, modifier) {
        Canvas(Modifier.fillMaxWidth().height(240.dp)) {
            val layout = lumenChartAxisLayout(measurer, axisStyle, axis, categoryLabels.isNotEmpty())
            val plot = layout.plot
            val inset = LumenChartPointInset.toPx()

            drawLumenValueAxis(axis, layout.labels, plot, theme.colors.line)
            drawLumenBars(barSeries, axis.domain, theme, LumenBarChartLayout.Grouped, plot, categories)
            lineSeries.forEachIndexed { index, item ->
                drawLumenLineSeries(
                    item,
                    axis.domain,
                    theme.chartColor(resolvedLumenChartTone(item.tone, index + barSeries.size)),
                    item.mark == LumenComboMark.Area,
                    plot,
                    inset,
                    categories,
                    centerInBands = centerInBands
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


        if (showData) LumenChartDataList(series, selection, onSelectionChange, labels)
    }
}

internal fun lumenChartRatio(value: Double, domain: ClosedFloatingPointRange<Double>): Float {
    val span = domain.endInclusive - domain.start
    if (!value.isFinite() || span <= 0) return 0.5f
    val ratio = if (span.isFinite()) (value - domain.start) / span
        else (value / 2 - domain.start / 2) / (domain.endInclusive / 2 - domain.start / 2)
    return ratio.coerceIn(0.0, 1.0).toFloat()
}
