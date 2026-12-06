package com.santi020k.lumen

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.dp
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

// A total replaces the running balance; a delta changes it by a signed amount.
enum class LumenWaterfallKind { Delta, Total }
enum class LumenHistogramFrequency { Count, Density }

@Immutable
data class LumenWaterfallDatum(
    val id: String,
    val label: String,
    val value: Double,
    val kind: LumenWaterfallKind = LumenWaterfallKind.Delta,
    val tone: LumenChartTone? = null
)

@Immutable
data class LumenHistogramBin(val start: Double, val end: Double, val count: Double, val label: String? = null)

internal data class LumenIntervalMark(
    val id: String, val label: String, val start: Double, val end: Double,
    val value: Double, val tone: LumenChartTone, val count: Double? = null
)

internal data class LumenIntervalModel(val marks: List<LumenIntervalMark>, val valid: Boolean)

internal fun lumenWaterfallModel(data: List<LumenWaterfallDatum>): LumenIntervalModel {
    var balance = 0.0
    val seen = mutableSetOf<String>()
    val marks = mutableListOf<LumenIntervalMark>()
    for (datum in data) {
        val start = if (datum.kind == LumenWaterfallKind.Total) 0.0 else balance
        val end = if (datum.kind == LumenWaterfallKind.Total) datum.value else balance + datum.value
        if (!datum.value.isFinite() || !end.isFinite() || !seen.add(datum.id)) {
            return LumenIntervalModel(emptyList(), false)
        }
        val tone = datum.tone ?: when {
            datum.kind == LumenWaterfallKind.Total -> LumenChartTone.Series1
            datum.value < 0 -> LumenChartTone.Series5
            else -> LumenChartTone.Series2
        }
        marks += LumenIntervalMark(datum.id, datum.label, start, end, datum.value, tone)
        balance = end
    }
    return LumenIntervalModel(marks, true)
}

internal fun lumenHistogramModel(
    data: List<LumenHistogramBin>, frequency: LumenHistogramFrequency,
    tone: LumenChartTone, formatBoundary: (Double) -> String
): LumenIntervalModel {
    val bins = data.sortedBy { it.start }
    val firstWidth = bins.firstOrNull()?.let { it.end - it.start } ?: 0.0
    var previousEnd: Double? = null
    val marks = mutableListOf<LumenIntervalMark>()
    for (bin in bins) {
        val width = bin.end - bin.start
        val value = if (frequency == LumenHistogramFrequency.Density) bin.count / width else bin.count
        if (!listOf(bin.start, bin.end, bin.count, width, value).all(Double::isFinite) ||
            width <= 0 || bin.count < 0 || previousEnd?.let { bin.start < it } == true ||
            (frequency == LumenHistogramFrequency.Count && abs(width - firstWidth) > abs(firstWidth) * 1e-9)
        ) return LumenIntervalModel(emptyList(), false)
        marks += LumenIntervalMark(bin.start.toString(), bin.label ?: "${formatBoundary(bin.start)}–${formatBoundary(bin.end)}", bin.start, bin.end, value, tone, bin.count)
        previousEnd = bin.end
    }
    return LumenIntervalModel(marks, true)
}

@Composable
fun LumenWaterfallChart(
    data: List<LumenWaterfallDatum>, label: String, modifier: Modifier = Modifier,
    heading: String? = null, description: String? = null, labels: LumenChartLabels = LumenChartLabels(),
    showData: Boolean = true, valueLabel: String = labels.value
) {
    LumenIntervalChart(lumenWaterfallModel(data), label, modifier, heading, description, labels, showData, valueLabel, labels.formatValue, false, false)
}

@Composable
fun LumenHistogram(
    data: List<LumenHistogramBin>, label: String, modifier: Modifier = Modifier,
    heading: String? = null, description: String? = null, labels: LumenChartLabels = LumenChartLabels(),
    frequency: LumenHistogramFrequency = LumenHistogramFrequency.Count,
    tone: LumenChartTone = LumenChartTone.Series1, showData: Boolean = true,
    formatBoundary: (Double) -> String = labels.formatValue
) {
    val density = frequency == LumenHistogramFrequency.Density
    LumenIntervalChart(lumenHistogramModel(data, frequency, tone, formatBoundary), label, modifier, heading, description, labels, showData, if (density) labels.density else labels.count, formatBoundary, true, density)
}

@Composable
private fun LumenIntervalChart(
    model: LumenIntervalModel, label: String, modifier: Modifier, heading: String?, description: String?,
    labels: LumenChartLabels, showData: Boolean, valueLabel: String, formatBoundary: (Double) -> String,
    histogram: Boolean, density: Boolean
) {
    val theme = LocalLumenTheme.current
    val summary = if (model.valid) labels.formatSummary(LumenChartSummary.resolve(listOf(LumenChartSeries(
        "values", valueLabel, model.marks.map { LumenChartDatum(it.id, LumenChartX.Category(it.label), it.value) }
    )))) else labels.invalidData
    val textMeasurer = rememberTextMeasurer()
    val axisStyle = lumenChartAxisTextStyle()
    val values = model.marks.flatMap { if (histogram) listOf(0.0, it.value) else listOf(it.start, it.end, 0.0) }
    val axis = lumenChartValueAxis(lumenChartAxisDomain(values, includeZero = true), labels)
    val categoryValues = if (histogram) model.marks.flatMap { listOf(it.start, it.end) }.distinct().sorted() else emptyList()
    // Numeric bin boundaries share the value-axis label rule unless the application formats them.
    val boundaryFormat = if (formatBoundary === lumenDefaultChartValueFormat) lumenChartTickFormatter(categoryValues) else formatBoundary
    val categoryLabels = if (histogram) categoryValues.map(boundaryFormat) else model.marks.map { it.label }

    LumenChartFrame(label, summary, modifier, heading, description) {
        if (model.marks.isEmpty()) {
            Text(if (model.valid) labels.empty else labels.invalidData, color = theme.colors.inkSoft)
        } else {
            Text(valueLabel, color = theme.colors.inkSoft, style = MaterialTheme.typography.labelMedium)
            Canvas(Modifier.fillMaxWidth().height(260.dp).clearAndSetSemantics {}) {
                val tickLabels = axis.labels.map { textMeasurer.measure(it, axisStyle) }
                val plot = lumenChartPlot(tickLabels, lumenChartLabelHeight(textMeasurer, axisStyle))
                fun y(value: Double): Float = lumenChartScale(value, axis.domain, plot.bottom, plot.top)
                val xMin = model.marks.first().start
                val xMax = model.marks.last().end
                // Halving first avoids overflowing a valid domain spanning opposite extremes.
                fun x(value: Double): Float = plot.left + ((value / 2 - xMin / 2) / (xMax / 2 - xMin / 2)).toFloat() * plot.width
                drawLumenValueAxis(axis, tickLabels, plot, theme.colors.line)
                val band = plot.width / model.marks.size
                model.marks.forEachIndexed { index, mark ->
                    val markLeft = if (histogram) x(mark.start) else plot.left + band * (index + 0.15f)
                    val markRight = if (histogram) x(mark.end) else plot.left + band * (index + 0.85f)
                    val from = y(if (histogram) 0.0 else mark.start)
                    val to = y(if (histogram) mark.value else mark.end)
                    drawRect(theme.chartColor(mark.tone), Offset(markLeft, min(from, to)), Size(max(0f, markRight - markLeft - if (histogram) 1.dp.toPx() else 0f), abs(to - from)))
                    if (!histogram && index < model.marks.lastIndex) {
                        drawLine(theme.colors.inkSoft, Offset(markRight, to), Offset(plot.left + band * (index + 1.15f), to), pathEffect = PathEffect.dashPathEffect(floatArrayOf(4.dp.toPx(), 4.dp.toPx())))
                    }
                }
                val positions = categoryLabels.indices.map { index ->
                    if (histogram) x(categoryValues[index]) else plot.left + band * (index + 0.5f)
                }
                drawLumenCategoryAxis(textMeasurer, axisStyle, categoryLabels, positions, plot.bottom + LumenChartAxisGap.toPx())
            }
            if (showData) {
                LumenStructuredChartDataList(model.marks.map { mark ->
                    val count = if (density) mark.count?.let { ", ${labels.count}: ${labels.formatValue(it)}" } ?: "" else ""
                    LumenStructuredChartDataRow(mark.id, "${mark.label}, ${labels.start}: ${formatBoundary(mark.start)}, ${labels.end}: ${formatBoundary(mark.end)}, $valueLabel: ${labels.formatValue(mark.value)}$count")
                }, labels)
            }
        }
    }
}
