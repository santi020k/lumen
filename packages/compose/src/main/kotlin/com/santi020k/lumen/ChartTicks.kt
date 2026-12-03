package com.santi020k.lumen

import java.math.BigDecimal
import java.math.MathContext
import java.math.RoundingMode
import java.text.NumberFormat
import java.util.Locale
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow

/*
 * A Kotlin port of the value-axis rules in packages/core/src/charts.ts: the data domain, the "nice"
 * domain rounded out to 1, 2, 2.5 or 5 × 10ⁿ ticks, the tick list, the shared tick-label formatter,
 * and the category-label culling. Keep it in step with core; the JVM tests pin core's fixtures.
 */

/** A value-axis extent. Unlike a closed range it can be empty or reversed until it is validated. */
internal data class LumenChartDomain(val minimum: Double, val maximum: Double)

/** The tick count a value axis aims for, as in core. */
internal const val LumenChartDefaultTickCount: Double = 5.0

private const val LumenChartMaximumTickCount = 4_096.0

/** JavaScript's Number.EPSILON. */
private const val LumenChartEpsilon = 2.220446049250313e-16

/**
 * Tick steps are 1, 2, 2.5 or 5 × 10ⁿ. A 2.5 step below 10 adds a decimal place that the
 * neighboring 2 and 5 steps avoid, so it ranks behind them when both fit the requested density.
 */
private val lumenChartTickMultipliers: DoubleArray = doubleArrayOf(1.0, 2.0, 2.5, 5.0)

private enum class LumenChartTickMode { Inner, Outer }

private class LumenChartTickCandidate(
    val aligned: Boolean,
    val firstIndex: Double,
    val intervals: Double,
    val lastIndex: Double,
    val penalty: Double,
    val step: Double
)

/** JavaScript's Math.round: the nearest integer, with halves rounded toward positive infinity. */
private fun lumenChartRound(value: Double): Double {
    if (!value.isFinite()) return value
    val lower = floor(value)
    return if (value - lower >= 0.5) lower + 1 else lower
}

private fun lumenChartTickCount(count: Double): Double =
    if (count.isFinite()) min(LumenChartMaximumTickCount, max(2.0, lumenChartRound(count))) else LumenChartDefaultTickCount

private fun lumenChartTickStep(multiplier: Double, exponent: Double): Double =
    if (exponent < 0) multiplier / 10.0.pow(-exponent) else multiplier * 10.0.pow(exponent)

// Keep decimal endpoint noise from adding a tick, without treating large fractional quotients as whole.
private fun lumenChartTickQuotientIsWhole(quotient: Double): Boolean =
    abs(quotient - lumenChartRound(quotient)) <= min(1e-7, max(1e-9, abs(quotient) * 16 * LumenChartEpsilon))

private fun lumenChartFloorQuotient(quotient: Double): Double =
    if (lumenChartTickQuotientIsWhole(quotient)) lumenChartRound(quotient) else floor(quotient)

private fun lumenChartCeilQuotient(quotient: Double): Double =
    if (lumenChartTickQuotientIsWhole(quotient)) lumenChartRound(quotient) else ceil(quotient)

private fun lumenChartTickCandidate(
    minimum: Double,
    maximum: Double,
    multiplier: Double,
    exponent: Double,
    mode: LumenChartTickMode
): LumenChartTickCandidate? {
    val step = lumenChartTickStep(multiplier, exponent)
    val low = minimum / step
    val high = maximum / step

    if (!step.isFinite() || step <= 0 || !low.isFinite() || !high.isFinite()) return null

    val outer = mode == LumenChartTickMode.Outer
    val firstIndex = if (outer) lumenChartFloorQuotient(low) else lumenChartCeilQuotient(low)
    val lastIndex = if (outer) lumenChartCeilQuotient(high) else lumenChartFloorQuotient(high)

    return LumenChartTickCandidate(
        aligned = lumenChartTickQuotientIsWhole(low) && lumenChartTickQuotientIsWhole(high),
        firstIndex = firstIndex,
        intervals = lastIndex - firstIndex,
        lastIndex = lastIndex,
        penalty = if (multiplier == 2.5 && exponent <= 0) 1.0 else 0.0,
        step = step
    )
}

private fun lumenChartTickCandidates(
    minimum: Double,
    maximum: Double,
    target: Double,
    mode: LumenChartTickMode
): List<LumenChartTickCandidate> {
    val rough = (maximum - minimum) / target
    val exponent = floor(log10(rough))

    if (!rough.isFinite() || rough <= 0 || !exponent.isFinite()) return emptyList()

    return buildList {
        for (offset in -1..1) {
            for (multiplier in lumenChartTickMultipliers) {
                val candidate = lumenChartTickCandidate(minimum, maximum, multiplier, exponent + offset, mode)

                if (candidate != null && candidate.intervals >= 1) add(candidate)
            }
        }
    }
}

private fun lumenCompareChartTickKeys(left: DoubleArray, right: DoubleArray): Double {
    left.forEachIndexed { index, value ->
        val difference = value - (right.getOrNull(index) ?: 0.0)

        if (abs(difference) > 1e-9) return difference
    }

    return 0.0
}

/**
 * Ranks candidate steps so the chosen ticks land within one of the requested count, prefer axis
 * ends that are themselves ticks, avoid needless decimals, waste as little of the plot as
 * possible, and otherwise use the coarser step.
 */
private fun lumenChartTickCandidateKey(
    candidate: LumenChartTickCandidate,
    span: Double,
    target: Double,
    mode: LumenChartTickMode
): DoubleArray {
    val distance = abs(candidate.intervals - target)
    val acceptable = candidate.intervals >= max(1.0, target - 1) && candidate.intervals <= target + 1
    val extent = candidate.intervals * candidate.step / span
    val density = if (acceptable) 0.0 else 1.0
    val densityDistance = if (acceptable) 0.0 else distance

    return if (mode == LumenChartTickMode.Outer) {
        doubleArrayOf(density, densityDistance, candidate.penalty, extent, distance, -candidate.step)
    } else {
        doubleArrayOf(
            density,
            densityDistance,
            if (candidate.aligned) 0.0 else 1.0,
            candidate.penalty,
            distance,
            -extent,
            -candidate.step
        )
    }
}

private fun lumenSelectChartTickCandidate(
    minimum: Double,
    maximum: Double,
    target: Double,
    mode: LumenChartTickMode
): LumenChartTickCandidate? {
    val span = maximum - minimum
    var best: LumenChartTickCandidate? = null
    var bestKey = DoubleArray(0)

    for (candidate in lumenChartTickCandidates(minimum, maximum, target, mode)) {
        val key = lumenChartTickCandidateKey(candidate, span, target, mode)

        if (best == null || lumenCompareChartTickKeys(key, bestKey) < 0) {
            best = candidate
            bestKey = key
        }
    }

    return best
}

private fun LumenChartDomain.isUsable(): Boolean {
    val span = maximum - minimum

    return minimum.isFinite() && maximum.isFinite() && span.isFinite() && span > 0
}

private fun lumenChartTickPrecision(first: Double, last: Double, step: Double): Int {
    val largest = max(max(abs(first), abs(last)), step)
    val precision = min(15.0, max(12.0, ceil(log10(largest / step)) + 2))

    return if (precision.isNaN()) 15 else precision.toInt()
}

/** `Number(value.toPrecision(precision))`, kept only when it moves the value by under a thousandth of a step. */
private fun lumenChartTickValue(rawValue: Double, step: Double, precision: Int): Double {
    if (!rawValue.isFinite()) return rawValue

    val rounded = BigDecimal(rawValue).round(MathContext(precision, RoundingMode.HALF_UP)).toDouble()

    return if (rounded.isFinite() && abs(rounded - rawValue) <= step * 1e-3) rounded else rawValue
}

/**
 * The extent of [values], ignoring missing and non-finite ones, widened to zero when
 * [includeZero] is set. A single value gets a ±10 % band; no values give 0–1.
 */
internal fun lumenChartDataDomain(values: List<Double?>, includeZero: Boolean): LumenChartDomain {
    var minimum = Double.POSITIVE_INFINITY
    var maximum = Double.NEGATIVE_INFINITY

    for (value in values) {
        if (value == null || !value.isFinite()) continue
        minimum = min(minimum, value)
        maximum = max(maximum, value)
    }

    if (!minimum.isFinite() || !maximum.isFinite()) return LumenChartDomain(0.0, 1.0)

    if (includeZero) {
        minimum = min(0.0, minimum)
        maximum = max(0.0, maximum)
    }

    if (minimum == maximum) {
        val offset = max(Double.MIN_VALUE, abs(if (minimum == 0.0) 1.0 else minimum) * 0.1)

        minimum = max(-Double.MAX_VALUE, minimum - offset)
        maximum = min(Double.MAX_VALUE, maximum + offset)
    }

    return LumenChartDomain(minimum, maximum)
}

/**
 * Extends [domain] outward to the nearest 1, 2, 2.5 or 5 × 10ⁿ ticks so the data never rises past
 * the last labelled gridline. Non-finite, empty, or overflowing domains are returned unchanged.
 */
internal fun lumenChartNiceDomain(
    domain: LumenChartDomain,
    count: Double = LumenChartDefaultTickCount
): LumenChartDomain {
    if (!domain.isUsable()) return domain

    val best = lumenSelectChartTickCandidate(
        domain.minimum,
        domain.maximum,
        lumenChartTickCount(count) - 1,
        LumenChartTickMode.Outer
    ) ?: return domain
    val rawMinimum = best.firstIndex * best.step
    val rawMaximum = best.lastIndex * best.step
    val precision = lumenChartTickPrecision(rawMinimum, rawMaximum, best.step)
    val minimum = min(domain.minimum, lumenChartTickValue(rawMinimum, best.step, precision))
    val maximum = max(domain.maximum, lumenChartTickValue(rawMaximum, best.step, precision))

    return if (minimum.isFinite() && maximum.isFinite()) LumenChartDomain(minimum, maximum) else domain
}

/**
 * The extent of a value axis: the data (and zero when requested) rounded outward to nice ticks.
 * Finite requested bounds stay exact and only the automatic side is rounded. Empty and all-zero
 * data use 0–1 so the axis still has a readable scale.
 */
internal fun lumenChartAxisDomain(
    values: List<Double?>,
    includeZero: Boolean = true,
    requestedMinimum: Double? = null,
    requestedMaximum: Double? = null,
    count: Double = LumenChartDefaultTickCount
): LumenChartDomain {
    val hasData = values.any { value -> value != null && value.isFinite() && value != 0.0 }
    val automatic = if (hasData) lumenChartDataDomain(values, includeZero) else LumenChartDomain(0.0, 1.0)
    val minimum = requestedMinimum?.takeIf(Double::isFinite)
    val maximum = requestedMaximum?.takeIf(Double::isFinite)
    val merged = LumenChartDomain(minimum ?: automatic.minimum, maximum ?: automatic.maximum)

    if ((minimum != null && maximum != null) || !(merged.maximum > merged.minimum)) return merged

    val nice = lumenChartNiceDomain(merged, count)

    return LumenChartDomain(minimum ?: nice.minimum, maximum ?: nice.maximum)
}

private fun lumenChartTickSpanIsValid(first: Double, last: Double, stepCount: Double, count: Double): Boolean =
    first.isFinite() && last.isFinite() && stepCount.isFinite() && stepCount >= 1 && stepCount <= count * 4

private fun lumenCollectChartTicks(
    domain: LumenChartDomain,
    first: Double,
    last: Double,
    step: Double,
    stepCount: Int
): List<Double>? {
    val precision = lumenChartTickPrecision(first, last, step)
    val ticks = ArrayList<Double>(stepCount + 1)
    val tolerance = step * 1e-9

    for (index in 0..stepCount) {
        var tick = lumenChartTickValue(first + index * step, step, precision)

        if (!tick.isFinite()) return null
        if (tick < domain.minimum) {
            if (domain.minimum - tick > tolerance) continue
            tick = domain.minimum
        } else if (tick > domain.maximum) {
            if (tick - domain.maximum > tolerance) continue
            tick = domain.maximum
        }
        val previous = ticks.lastOrNull()

        if (previous != null && tick <= previous) return null

        ticks += tick
    }

    return ticks.takeIf { it.size >= 2 }
}

/**
 * Ticks inside [domain] on 1, 2, 2.5 or 5 × 10ⁿ steps. When both ends are multiples of a suitable
 * step, as they are for [lumenChartNiceDomain], the ends are ticks too.
 */
internal fun lumenChartTicks(domain: LumenChartDomain, count: Double = LumenChartDefaultTickCount): List<Double> {
    val fallback = listOf(domain.minimum, domain.maximum)
    val safeCount = lumenChartTickCount(count)

    if (!domain.isUsable()) return fallback

    val best = lumenSelectChartTickCandidate(domain.minimum, domain.maximum, safeCount - 1, LumenChartTickMode.Inner)
        ?: return fallback
    val first = best.firstIndex * best.step
    val last = best.lastIndex * best.step

    if (!lumenChartTickSpanIsValid(first, last, best.intervals, safeCount)) return fallback

    return lumenCollectChartTicks(domain, first, last, best.step, best.intervals.toInt()) ?: fallback
}

/** Scales [value] from [domain] onto start–end; a domain spanning opposite extremes is halved first. */
internal fun lumenChartScale(value: Double, domain: LumenChartDomain, start: Float, end: Float): Float {
    val span = domain.maximum - domain.minimum

    if (!value.isFinite() || !domain.minimum.isFinite() || !domain.maximum.isFinite() || span == 0.0) return start

    val ratio = if (span.isFinite()) {
        (value - domain.minimum) / span
    } else {
        (value / 2 - domain.minimum / 2) / (domain.maximum / 2 - domain.minimum / 2)
    }

    return start + (ratio * (end - start)).toFloat()
}

/** Characters of a tick label beyond which a value axis switches to compact notation. */
private const val LumenChartTickLabelLength = 5

private val lumenChartCompactSuffixes: Array<String> = arrayOf("", "K", "M", "B", "T")

/** The exact value rounded to 15 significant digits, as JavaScript's `toPrecision(15)` reads it. */
private fun lumenChartTickDigits(value: Double): BigDecimal =
    BigDecimal(abs(value)).round(MathContext(15, RoundingMode.HALF_UP)).stripTrailingZeros()

private fun lumenChartTickDecimals(value: Double): Int =
    if (!value.isFinite() || value == 0.0) 0 else lumenChartTickDigits(value).scale().coerceIn(0, 20)

private fun lumenChartTickSignificantDigits(value: Double): Int =
    if (!value.isFinite() || value == 0.0) 1 else lumenChartTickDigits(value).precision().coerceIn(1, 21)

private fun lumenGroupChartDigits(digits: String, minimumLength: Int): String {
    if (digits.length < minimumLength) return digits

    val grouped = StringBuilder(digits.length + digits.length / 3)

    digits.forEachIndexed { index, digit ->
        if (index > 0 && (digits.length - index) % 3 == 0) grouped.append(',')
        grouped.append(digit)
    }

    return grouped.toString()
}

private fun lumenChartNumberText(value: BigDecimal, sign: String, minimumGroupingLength: Int, suffix: String): String {
    val stripped = value.stripTrailingZeros()
    val plain = (if (stripped.scale() < 0) stripped.setScale(0) else stripped).toPlainString()
    val separator = plain.indexOf('.')
    val whole = if (separator < 0) plain else plain.substring(0, separator)
    val fraction = if (separator < 0) "" else plain.substring(separator)

    return sign + lumenGroupChartDigits(whole, minimumGroupingLength) + fraction + suffix
}

private fun lumenChartNonFiniteText(value: Double): String = when {
    value.isNaN() -> "NaN"
    value > 0 -> "∞"
    else -> "-∞"
}

private fun lumenChartSign(value: Double): String = if (value < 0 || (value == 0.0 && 1 / value < 0)) "-" else ""

/** en-US grouped standard notation with at most [decimals] fraction digits, like Intl.NumberFormat. */
private fun lumenFormatChartStandard(value: Double, decimals: Int): String {
    if (!value.isFinite()) return lumenChartNonFiniteText(value)

    val rounded = BigDecimal(abs(value).toString()).setScale(decimals, RoundingMode.HALF_UP)

    return lumenChartNumberText(rounded, lumenChartSign(value), 4, "")
}

/** en-US compact notation (15K, 1.25M) with [significantDigits], like Intl.NumberFormat. */
private fun lumenFormatChartCompact(value: Double, significantDigits: Int): String {
    if (!value.isFinite()) return lumenChartNonFiniteText(value)

    val sign = lumenChartSign(value)
    val magnitude = BigDecimal(abs(value).toString())

    if (magnitude.signum() == 0) return "${sign}0"

    val rounded = magnitude.round(MathContext(significantDigits, RoundingMode.HALF_UP))
    val exponent = rounded.precision() - rounded.scale() - 1
    val group = if (exponent < 3) 0 else min(lumenChartCompactSuffixes.lastIndex, exponent / 3)

    // Compact notation groups digits only from five integer digits, as Intl's "min2" grouping does.
    return lumenChartNumberText(rounded.movePointLeft(group * 3), sign, 5, lumenChartCompactSuffixes[group])
}

/**
 * Formats every tick on one value axis with the same rule, as core's createLumenChartTickFormatter
 * does with its default en-US locale. Labels use grouped standard notation (`1,000`, `2.5`). When
 * the longest standard label exceeds [maximumLength] characters, the whole axis switches to compact
 * notation (`15K`, `1.25M`) with just enough significant digits to keep every tick exact, but only
 * if that is shorter and keeps the labels distinct.
 */
internal fun lumenChartTickFormatter(
    ticks: List<Double>,
    maximumLength: Int = LumenChartTickLabelLength
): (Double) -> String {
    val values = ticks.filter(Double::isFinite)
    val decimals = values.maxOfOrNull(::lumenChartTickDecimals) ?: 0
    val standard: (Double) -> String = { value -> lumenFormatChartStandard(value, decimals) }
    val standardLabels = values.map(standard)
    val limit = if (maximumLength >= 1) maximumLength else LumenChartTickLabelLength
    val standardLength = standardLabels.maxOfOrNull { label -> label.codePointCount(0, label.length) } ?: 0

    if (standardLength <= limit) return standard

    val significantDigits = max(1, values.maxOfOrNull(::lumenChartTickSignificantDigits) ?: 1)
    val compact: (Double) -> String = { value -> lumenFormatChartCompact(value, significantDigits) }
    val compactLabels = values.map(compact)
    val compactLength = compactLabels.maxOfOrNull { label -> label.codePointCount(0, label.length) } ?: 0
    val compactIsUsable = compactLength < standardLength && compactLabels.toSet().size == standardLabels.toSet().size

    return if (compactIsUsable) compact else standard
}

/** The most fraction digits a default chart value shows; trailing zeros are dropped. */
internal const val LumenChartValueFractionDigits = 2

/**
 * A chart value for display: grouped in [locale] with at most two fraction digits and no trailing
 * zeros ("1,200", "88", "35.5"), rounding halves away from zero as Intl.NumberFormat does. A value
 * that rounds to zero never shows a minus sign; non-finite values read "∞", "-∞" or "NaN".
 */
internal fun lumenFormatChartValue(value: Double, locale: Locale = Locale.getDefault()): String {
    if (!value.isFinite()) return lumenChartNonFiniteText(value)

    val rounded = BigDecimal(value.toString()).setScale(LumenChartValueFractionDigits, RoundingMode.HALF_UP)
    val format = NumberFormat.getNumberInstance(locale).apply {
        isGroupingUsed = true
        minimumFractionDigits = 0
        maximumFractionDigits = LumenChartValueFractionDigits
        roundingMode = RoundingMode.HALF_UP
    }

    return format.format(if (rounded.signum() == 0) BigDecimal.ZERO else rounded.stripTrailingZeros())
}

/**
 * The default value formatter: [lumenFormatChartValue] in the current locale. Value axes replace
 * only this one with [lumenChartTickFormatter].
 */
internal val lumenDefaultChartValueFormat: (Double) -> String = { value -> lumenFormatChartValue(value) }

/** The default coordinate formatter. Numeric axes replace only this one with [lumenChartTickFormatter]. */
internal val lumenDefaultChartXFormat: (LumenChartX) -> String = { x -> x.label }

/** Value-axis labels: an application `formatValue` always wins, as a core `formatValue` does. */
internal fun LumenChartLabels.formatTicks(ticks: List<Double>): List<String> {
    val format = if (formatValue === lumenDefaultChartValueFormat) lumenChartTickFormatter(ticks) else formatValue

    return ticks.map(format)
}

/** Numeric x-axis labels: an application `formatX` wins; otherwise ticks share the value-axis rule. */
internal fun LumenChartLabels.formatNumericTicks(ticks: List<Double>): List<String> {
    if (formatX === lumenDefaultChartXFormat) return ticks.map(lumenChartTickFormatter(ticks))

    return ticks.map { tick -> formatX(LumenChartX.Number(tick)) }
}

/** A category label kept on an axis, centered on [position] after any move inward into the bounds. */
internal data class LumenChartCategoryTick(val index: Int, val position: Float, val width: Float)

private fun lumenChartCategoryTicksCollide(
    previous: LumenChartCategoryTick,
    next: LumenChartCategoryTick,
    gap: Float
): Boolean = next.position - next.width / 2 < previous.position + previous.width / 2 + gap

// Keeps every `stride`-th label, then the final label in place of any stride labels it would hit.
private fun lumenSelectChartCategoryStride(
    count: Int,
    stride: Int,
    gap: Float,
    candidate: (Int) -> LumenChartCategoryTick
): List<LumenChartCategoryTick>? {
    val selected = ArrayList<LumenChartCategoryTick>()
    var index = 0

    while (index < count) {
        val next = candidate(index)
        val previous = selected.lastOrNull()

        if (previous != null && lumenChartCategoryTicksCollide(previous, next, gap)) return null

        selected += next
        index += stride
    }

    val last = candidate(count - 1)

    if (selected.lastOrNull()?.index == last.index) return selected

    var previous = selected.lastOrNull()

    while (selected.size > 1 && previous != null && lumenChartCategoryTicksCollide(previous, last, gap)) {
        selected.removeAt(selected.lastIndex)
        previous = selected.lastOrNull()
    }

    if (previous != null && lumenChartCategoryTicksCollide(previous, last, gap)) return null

    selected += last

    return selected
}

/**
 * Selects readable category labels as core's getLumenChartCategoryTicks does, without changing the
 * data: each label is centered on its point or band and moves inward only to stay inside [bounds].
 * Labels are culled only when they would actually collide, keeping every n-th label with the
 * smallest n that fits plus the first and last labels when both fit. [width] is read lazily, so a
 * renderer measures only the labels the search visits.
 */
internal fun lumenChartCategoryTicks(
    count: Int,
    gap: Float,
    bounds: ClosedFloatingPointRange<Float>?,
    position: (Int) -> Float,
    width: (Int) -> Float
): List<LumenChartCategoryTick> {
    if (count <= 0) return emptyList()

    val safeGap = if (gap.isFinite()) max(0f, gap) else 0f
    val safeBounds = bounds?.takeIf { it.start.isFinite() && it.endInclusive.isFinite() && it.endInclusive > it.start }
    val candidates = arrayOfNulls<LumenChartCategoryTick>(count)

    fun candidate(index: Int): LumenChartCategoryTick = candidates[index] ?: run {
        val labelWidth = max(0f, width(index))
        val center = position(index)
        val placed = if (safeBounds == null) {
            center
        } else {
            val half = min(labelWidth, safeBounds.endInclusive - safeBounds.start) / 2

            min(safeBounds.endInclusive - half, max(safeBounds.start + half, center))
        }

        LumenChartCategoryTick(index, placed, labelWidth).also { candidates[index] = it }
    }

    for (stride in 1 until count) {
        lumenSelectChartCategoryStride(count, stride, safeGap, ::candidate)?.let { return it }
    }

    return listOf(candidate(0))
}
