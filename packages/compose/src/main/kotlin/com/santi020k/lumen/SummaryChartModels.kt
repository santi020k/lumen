package com.santi020k.lumen

import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.Color
import java.math.BigDecimal
import java.math.RoundingMode
import java.util.Locale
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min

/** One part of a whole for [LumenWaffleChart], [LumenTreemap] or one spoke of [LumenRadarChart]. */
@Immutable
data class LumenSummaryDatum(val label: String, val value: Double, val tone: LumenChartTone? = null)

/** One [LumenSlopeChart] row. A null endpoint is unavailable and stays distinct from zero. */
@Immutable
data class LumenSlopeDatum(
    val label: String,
    val before: Double?,
    val after: Double?,
    val tone: LumenChartTone? = null
)

/**
 * One [LumenDataLegend] entry. A non-blank [text] is shown as given; otherwise a finite [value] is
 * formatted and anything else reads `labels.notAvailable`. [muted] draws an outlined swatch for a
 * remainder or baseline entry instead of the tone color.
 */
@Immutable
data class LumenDataLegendItem(
    val label: String,
    val value: Double? = null,
    val text: String? = null,
    val tone: LumenChartTone? = null,
    val muted: Boolean = false
)

/** One [LumenColorScale] stop. A [tone] follows the active theme and takes precedence over [color]. */
@Immutable
data class LumenColorScaleStop(
    val label: String,
    val tone: LumenChartTone? = null,
    val color: Color = Color.Unspecified
)

/** Which direction of change [LumenMetricComparisonCard] colors as an improvement. */
enum class LumenMetricImprovement { Higher, Lower, Neutral }

/** Lays a [LumenDataLegend] out as a wrapping row or a stacked list. */
enum class LumenDataLegendOrientation { Horizontal, Vertical }

/** Cells in a waffle chart: a ten by ten grid where each cell is one percent. */
internal const val LumenWaffleCellCount = 100

/** Radar spoke values reach this outer ring unless a positive finite maximum is supplied. */
internal const val LumenRadarDefaultMax = 100.0

private fun isFiniteNonNegative(value: Double): Boolean = value.isFinite() && value >= 0

/** A share from 0 to 1 as a whole or one-decimal percentage, such as "48%" or "33.3%". */
internal fun lumenSummaryPercent(share: Double, locale: Locale = Locale.getDefault()): String {
    if (!share.isFinite()) return ""
    val percent = BigDecimal(share.toString()).movePointRight(2).setScale(1, RoundingMode.HALF_UP).toDouble()
    return "${lumenFormatChartValue(percent, locale)}%"
}

/**
 * Splits [count] whole units between [weights] with the largest remainder (Hamilton) method. Ties go
 * to the earlier weight. Weights must be finite and non-negative; a zero sum gives every weight zero.
 */
internal fun lumenLargestRemainder(weights: List<Double>, count: Int): List<Int> {
    val units = max(0, count)
    val sum = weights.sum()
    if (!(sum > 0) || units == 0) return weights.map { 0 }
    val exact = weights.map { it / sum * units }
    val shares = exact.map { floor(it).toInt() }.toMutableList()
    var remaining = units - shares.sum()
    val order = exact.indices
        .filter { weights[it] > 0 }
        .sortedWith(compareByDescending<Int> { exact[it] - floor(exact[it]) }.thenBy { it })
    for (index in order) {
        if (remaining <= 0) break
        shares[index] += 1
        remaining -= 1
    }
    return shares
}

internal data class LumenWaffleRow(
    val label: String,
    val value: Double,
    val tone: LumenChartTone,
    val share: Double,
    val cells: Int
)

internal data class LumenWaffleModel(
    val valid: Boolean,
    val empty: Boolean,
    val total: Double,
    val rows: List<LumenWaffleRow>,
    val unfilled: Int
) {
    /** The unfilled amount when [total] exceeds the values, or zero. */
    val remainder: Double get() = if (unfilled > 0) max(0.0, total - rows.sumOf { it.value }) else 0.0
}

private fun emptyWaffle(valid: Boolean) = LumenWaffleModel(valid, valid, 0.0, emptyList(), LumenWaffleCellCount)

/**
 * Assigns the 100 cells by share. Values need a visible label and a finite non-negative amount; a
 * [total] must be finite, positive and at least their sum, and leaves the rest of the cells unfilled.
 */
internal fun lumenWaffleModel(data: List<LumenSummaryDatum>, total: Double? = null): LumenWaffleModel {
    if (data.isEmpty()) return emptyWaffle(true)
    if (data.any { it.label.isBlank() || !isFiniteNonNegative(it.value) }) return emptyWaffle(false)
    val sum = data.sumOf { it.value }
    // Finite values can still overflow when added together.
    if (!sum.isFinite()) return emptyWaffle(false)
    if (total != null && (!total.isFinite() || total <= 0 || total < sum)) return emptyWaffle(false)
    val whole = total ?: sum
    if (!(whole > 0)) return emptyWaffle(true)
    val rest = whole - sum
    // The unfilled remainder takes part in the allocation so the filled cells stay proportional.
    val weights = data.map { it.value }
    val cells = lumenLargestRemainder(if (rest > 0) weights + rest else weights, LumenWaffleCellCount)
    val rows = data.mapIndexed { index, datum ->
        LumenWaffleRow(datum.label, datum.value, resolvedLumenChartTone(datum.tone, index), datum.value / whole, cells[index])
    }
    return LumenWaffleModel(true, false, whole, rows, LumenWaffleCellCount - rows.sumOf { it.cells })
}

internal data class LumenSlopeRow(
    val label: String,
    val before: Double?,
    val after: Double?,
    val tone: LumenChartTone,
    /** Vertical positions from 0 (top) to 1 (bottom) on the shared domain, or null without a value. */
    val beforePosition: Float?,
    val afterPosition: Float?
) {
    val change: Double? get() = if (before == null || after == null) null else after - before
}

internal data class LumenSlopeModel(
    val valid: Boolean,
    val empty: Boolean,
    val minimum: Double,
    val maximum: Double,
    val rows: List<LumenSlopeRow>
)

private fun emptySlope(valid: Boolean) = LumenSlopeModel(valid, valid, 0.0, 1.0, emptyList())

/** One domain for both columns, so before and after values compare on the same scale. */
private fun lumenSlopeDomain(values: List<Double>, requestedMin: Double?, requestedMax: Double?): Pair<Double, Double>? {
    if (requestedMin?.isFinite() == false || requestedMax?.isFinite() == false) return null
    if (requestedMin != null && requestedMax != null && requestedMin >= requestedMax) return null
    val low = values.minOrNull() ?: requestedMin ?: min(0.0, requestedMax ?: 0.0)
    val high = values.maxOrNull() ?: requestedMax ?: (low + 1)
    val minimum = requestedMin ?: min(low, requestedMax ?: low)
    var maximum = requestedMax ?: max(high, minimum)
    // A supplied domain must contain every value; clipping would misstate the comparison.
    if (values.isNotEmpty() && (low < minimum || high > maximum)) return null
    if (maximum == minimum) maximum = minimum + (abs(minimum).takeIf { it > 0 } ?: 1.0)
    if (!(maximum - minimum).isFinite() || maximum <= minimum) return null
    return minimum to maximum
}

/**
 * Positions before and after values on one shared domain. Labels must be visible and present values
 * finite; a supplied bound that would clip a value makes the data invalid.
 */
internal fun lumenSlopeModel(
    data: List<LumenSlopeDatum>,
    minimum: Double? = null,
    maximum: Double? = null
): LumenSlopeModel {
    if (data.isEmpty()) return emptySlope(true)
    if (data.any { row -> row.label.isBlank() || listOfNotNull(row.before, row.after).any { !it.isFinite() } }) {
        return emptySlope(false)
    }
    val values = data.flatMap { listOfNotNull(it.before, it.after) }
    val (low, high) = lumenSlopeDomain(values, minimum, maximum) ?: return emptySlope(false)
    val domain = low..high
    val position = { value: Double? -> value?.let { 1f - lumenChartRatio(it, domain) } }
    val rows = data.mapIndexed { index, row ->
        LumenSlopeRow(row.label, row.before, row.after, resolvedLumenChartTone(row.tone, index), position(row.before), position(row.after))
    }
    return LumenSlopeModel(true, values.isEmpty(), low, high, rows)
}

internal data class LumenRadarAxis(val label: String, val value: Double, val ratio: Float, val angle: Double) {
    /** Horizontal label placement: -1 hangs left of the point, 0 centers and 1 hangs right. */
    val anchor: Int get() = cos(angle).let { if (it > 0.2) 1 else if (it < -0.2) -1 else 0 }
}

internal data class LumenRadarModel(val valid: Boolean, val max: Double, val axes: List<LumenRadarAxis>)

internal fun lumenRadarMax(max: Double?): Double = max?.takeIf { it.isFinite() && it > 0 } ?: LumenRadarDefaultMax

/** Spokes start at the top and turn clockwise. */
internal fun lumenRadarAngle(index: Int, count: Int): Double = -Math.PI / 2 + index.toDouble() / count * Math.PI * 2

/**
 * One spoke per datum, each value clamped to `0..max`. A radar needs three or more labeled finite
 * values to draw an area, so other input is invalid.
 */
internal fun lumenRadarModel(data: List<LumenSummaryDatum>, max: Double? = null): LumenRadarModel {
    val resolved = lumenRadarMax(max)
    if (data.size < 3 || data.any { it.label.isBlank() || !it.value.isFinite() }) return LumenRadarModel(false, resolved, emptyList())
    val axes = data.mapIndexed { index, datum ->
        LumenRadarAxis(datum.label, datum.value, (datum.value / resolved).coerceIn(0.0, 1.0).toFloat(), lumenRadarAngle(index, data.size))
    }
    return LumenRadarModel(true, resolved, axes)
}

/** A treemap tile in fractions of the plot. [key] is the visible rank, starting at 1. */
internal data class LumenTreemapTile(
    val key: Int,
    val index: Int,
    val label: String,
    val value: Double,
    val tone: LumenChartTone,
    val share: Double,
    val x: Float,
    val y: Float,
    val width: Float,
    val height: Float
)

internal data class LumenTreemapLayout(val valid: Boolean, val total: Double, val tiles: List<LumenTreemapTile>)

private data class LumenTreemapTask(val start: Int, val end: Int, val x: Double, val y: Double, val width: Double, val height: Double)

/** The split in `(start, end)` that best balances the two halves of a prefix-summed range. */
private fun lumenTreemapSplit(prefix: DoubleArray, start: Int, end: Int): Int {
    val base = prefix[start]
    val half = (prefix[end] - base) / 2
    var low = start + 1
    var high = end - 1
    while (low < high) {
        val middle = (low + high) ushr 1
        if (prefix[middle] - base < half) low = middle + 1 else high = middle
    }
    val before = low - 1
    return if (before > start && half - (prefix[before] - base) < prefix[low] - base - half) before else low
}

/** The treemap plot's width over its height. */
internal const val LumenTreemapAspect = 1.6

/**
 * Lays positive values out as a flat treemap. Items are sorted by value, then split into two groups
 * of near-equal sums along the longer side until each holds one item. An explicit stack and prefix
 * sums keep the work at `O(n log n)` for any input. Negative, non-finite or unlabeled data is invalid.
 */
internal fun lumenTreemapLayout(data: List<LumenSummaryDatum>, aspect: Double = LumenTreemapAspect): LumenTreemapLayout {
    if (data.any { it.label.isBlank() || !isFiniteNonNegative(it.value) }) return LumenTreemapLayout(false, 0.0, emptyList())
    val items = data.withIndex().filter { it.value.value > 0 }
        .sortedWith(compareByDescending<IndexedValue<LumenSummaryDatum>> { it.value.value }.thenBy { it.index })
    val prefix = DoubleArray(items.size + 1)
    items.forEachIndexed { index, item -> prefix[index + 1] = prefix[index] + item.value.value }
    val total = prefix.last()
    if (!total.isFinite()) return LumenTreemapLayout(false, 0.0, emptyList())
    if (items.isEmpty() || total <= 0) return LumenTreemapLayout(true, 0.0, emptyList())
    val ratio = aspect.takeIf { it.isFinite() && it > 0 } ?: 1.0
    val tiles = mutableListOf<LumenTreemapTile>()
    val stack = ArrayDeque(listOf(LumenTreemapTask(0, items.size, 0.0, 0.0, 1.0, 1.0)))
    while (stack.isNotEmpty()) {
        val task = stack.removeLast()
        if (task.end - task.start == 1) {
            val item = items[task.start]
            tiles += LumenTreemapTile(
                key = task.start + 1,
                index = item.index,
                label = item.value.label,
                value = item.value.value,
                tone = resolvedLumenChartTone(item.value.tone, task.start),
                share = item.value.value / total,
                x = task.x.toFloat(),
                y = task.y.toFloat(),
                width = task.width.toFloat(),
                height = task.height.toFloat()
            )
            continue
        }
        val split = lumenTreemapSplit(prefix, task.start, task.end)
        val sum = prefix[task.end] - prefix[task.start]
        // Tiny values can vanish next to a large running sum; split those groups by count instead.
        val fraction = if (sum > 0) (prefix[split] - prefix[task.start]) / sum
        else (split - task.start).toDouble() / (task.end - task.start)
        if (task.width * ratio >= task.height) {
            val first = task.width * fraction
            stack.addLast(task.copy(start = split, x = task.x + first, width = task.width - first))
            stack.addLast(task.copy(end = split, width = first))
        } else {
            val first = task.height * fraction
            stack.addLast(task.copy(start = split, y = task.y + first, height = task.height - first))
            stack.addLast(task.copy(end = split, height = first))
        }
    }
    return LumenTreemapLayout(true, total, tiles.sortedBy { it.key })
}

/** Resolves every stop's color, or returns null when fewer than two labeled, drawable stops remain. */
internal fun lumenColorScaleColors(stops: List<LumenColorScaleStop>, theme: LumenThemeValues): List<Color>? {
    if (stops.size < 2) return null
    val colors = stops.map { stop ->
        if (stop.label.isBlank()) return null
        stop.tone?.let(theme::chartColor) ?: stop.color.takeIf { it != Color.Unspecified } ?: return null
    }
    return colors
}

/** A clamped gauge or ring reading. [fraction] runs from 0 to 1 across `min..max`. */
internal data class LumenRadialReading(val current: Double, val min: Double, val max: Double, val fraction: Float, val text: String)

/**
 * Clamps [value] into `min..max`. Without [formatValue] the text is the percentage of the range with
 * at most one decimal. Returns null for a non-finite value or an empty or non-finite range.
 */
internal fun lumenRadialReading(
    value: Double?,
    min: Double = 0.0,
    max: Double = 100.0,
    formatValue: ((Double) -> String)? = null,
    locale: Locale = Locale.getDefault()
): LumenRadialReading? {
    val span = max - min
    if (value == null || !value.isFinite() || !span.isFinite() || span <= 0) return null
    val current = value.coerceIn(min, max)
    val fraction = ((current - min) / span).coerceIn(0.0, 1.0)
    // Halves round up, as the web reading does; the fraction is never negative.
    val text = formatValue?.invoke(current) ?: "${lumenFormatChartValue(floor(fraction * 1000 + 0.5) / 10, locale)}%"
    return LumenRadialReading(current, min, max, fraction.toFloat(), text)
}

/** The visible parts of a [LumenMetricComparisonCard]. A null [change] has no trend. */
internal data class LumenMetricComparison(
    val valueText: String,
    val previousText: String,
    val change: Double?,
    val changeText: String?,
    val tone: LumenMetricTone
)

internal fun lumenMetricComparison(
    value: Double?,
    previous: Double?,
    improvement: LumenMetricImprovement,
    formatValue: (Double) -> String,
    notAvailable: String
): LumenMetricComparison {
    val format = { number: Double? -> number?.takeIf(Double::isFinite)?.let(formatValue) ?: notAvailable }
    val change = if (value != null && previous != null) (value - previous).takeIf(Double::isFinite) else null
    val tone = when {
        change == null || change == 0.0 || improvement == LumenMetricImprovement.Neutral -> LumenMetricTone.Neutral
        (change > 0) == (improvement == LumenMetricImprovement.Higher) -> LumenMetricTone.Success
        else -> LumenMetricTone.Danger
    }
    val changeText = change?.let { if (it > 0) "+${formatValue(it)}" else formatValue(it) }
    return LumenMetricComparison(format(value), format(previous), change, changeText, tone)
}

/** The legend text for a value: given text, then a finite number, then `notAvailable`. */
internal fun lumenDataLegendText(item: LumenDataLegendItem, formatValue: (Double) -> String, notAvailable: String): String =
    item.text?.takeIf(String::isNotBlank) ?: item.value?.takeIf(Double::isFinite)?.let(formatValue) ?: notAvailable
