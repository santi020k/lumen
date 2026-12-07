// cspell:words tnum
package com.santi020k.lumen

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLocale
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.text.rememberTextMeasurer
import java.text.DateFormatSymbols
import java.text.DateFormat
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.GregorianCalendar
import java.util.Locale
import java.util.TimeZone
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

@Immutable
data class LumenCalendarHeatmapDatum(val date: String, val value: Double?)
@Immutable
data class LumenFunnelDatum(val id: String, val label: String, val value: Double?, val tone: LumenChartTone? = null)
@Immutable
data class LumenBoxPlotDatum(val id: String, val label: String, val min: Double?, val q1: Double?, val median: Double?, val q3: Double?, val max: Double?, val outliers: List<Double> = emptyList(), val tone: LumenChartTone? = null)
@Immutable
data class LumenBoxPlotStatisticLabels(val min: String = "Lower whisker", val q1: String = "First quartile", val median: String = "Median", val q3: String = "Third quartile", val max: String = "Upper whisker", val outliers: String = "Outliers")
internal data class LumenCalendarCell(val date: String, val value: Double?, val week: Int, val day: Int)
internal data class LumenCalendarModel(val valid: Boolean, val cells: List<LumenCalendarCell>, val domain: ClosedFloatingPointRange<Double>, val weekCount: Int)
internal data class LumenExpandedDomain(val valid: Boolean, val domain: ClosedFloatingPointRange<Double>)

internal fun lumenExpandedDomain(values: List<Double>, domain: ClosedFloatingPointRange<Double>?): LumenExpandedDomain {
    val minimum = values.minOrNull() ?: 0.0
    val maximum = values.maxOrNull() ?: 1.0
    val offset = max(1.0, abs(minimum) * 0.01)
    val resolved = domain ?: if (minimum == maximum) max(-Double.MAX_VALUE, minimum - offset)..min(Double.MAX_VALUE, maximum + offset) else minimum..maximum
    return LumenExpandedDomain(resolved.start.isFinite() && resolved.endInclusive.isFinite() && resolved.start < resolved.endInclusive && (values.isEmpty() || resolved.start <= minimum && resolved.endInclusive >= maximum), resolved)
}

private fun lumenUtcDateFormat() = SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).apply {
    calendar = GregorianCalendar(TimeZone.getTimeZone("UTC"), Locale.ROOT).apply { gregorianChange = Date(Long.MIN_VALUE); isLenient = false }
    isLenient = false
}
internal fun lumenParseCalendarDate(value: String): Long? {
    if (value.length != 10 || value[4] != '-' || value[7] != '-' || value.filterIndexed { index, _ -> index != 4 && index != 7 }.any { it !in '0'..'9' } || value.startsWith("0000")) return null
    val formatter = lumenUtcDateFormat()
    return try { formatter.parse(value)?.takeIf { formatter.format(it) == value }?.time } catch (_: java.text.ParseException) { null }
}
private fun lumenFormatCalendarDate(date: String, locale: Locale): String {
    val epoch = lumenParseCalendarDate(date) ?: return date
    return DateFormat.getDateInstance(DateFormat.MEDIUM, locale).apply {
        calendar = GregorianCalendar(TimeZone.getTimeZone("UTC"), locale).apply { gregorianChange = Date(Long.MIN_VALUE) }
    }.format(Date(epoch))
}
internal fun lumenCalendarModel(data: List<LumenCalendarHeatmapDatum>, startDate: String, endDate: String, weekStartsOn: Int, domain: ClosedFloatingPointRange<Double>?): LumenCalendarModel {
    val invalid = LumenCalendarModel(false, emptyList(), 0.0..1.0, 0)
    val start = lumenParseCalendarDate(startDate) ?: return invalid
    val end = lumenParseCalendarDate(endDate) ?: return invalid
    val count = (end - start) / 86_400_000 + 1
    if (end < start || count !in 1..3660 || weekStartsOn !in 0..1) return invalid
    val seen = mutableSetOf<String>()
    for (row in data) {
        val date = lumenParseCalendarDate(row.date) ?: return invalid
        if (date !in start..end || !seen.add(row.date) || row.value?.isFinite() == false) return invalid
    }
    val scale = lumenExpandedDomain(data.mapNotNull { it.value }, domain)
    if (!scale.valid) return invalid
    val firstDay = GregorianCalendar(TimeZone.getTimeZone("UTC"), Locale.ROOT).apply { gregorianChange = Date(Long.MIN_VALUE); timeInMillis = start }.get(Calendar.DAY_OF_WEEK) - 1
    val offset = (firstDay - weekStartsOn + 7) % 7
    val values = data.associate { it.date to it.value }
    val formatter = lumenUtcDateFormat()
    val cells = (0 until count.toInt()).map { index ->
        val date = formatter.format(Date(start + index * 86_400_000L))
        LumenCalendarCell(date, values[date], (index + offset) / 7, (index + offset) % 7)
    }
    return LumenCalendarModel(true, cells, scale.domain, (count.toInt() + offset + 6) / 7)
}
internal fun lumenFunnelValid(data: List<LumenFunnelDatum>): Boolean {
    val ids = mutableSetOf<String>()
    return data.all { it.id.isNotBlank() && it.label.isNotBlank() && ids.add(it.id) && (it.value == null || it.value.isFinite() && it.value >= 0) }
}
internal fun lumenBoxPlotModel(data: List<LumenBoxPlotDatum>, domain: ClosedFloatingPointRange<Double>?): LumenExpandedDomain {
    val invalid = LumenExpandedDomain(false, 0.0..1.0)
    val ids = mutableSetOf<String>()
    val values = mutableListOf<Double>()
    for (row in data) {
        val stats = listOf(row.min, row.q1, row.median, row.q3, row.max)
        if (row.id.isBlank() || row.label.isBlank() || !ids.add(row.id) || row.outliers.any { !it.isFinite() }) return invalid
        if (stats.all { it == null }) { if (row.outliers.isNotEmpty()) return invalid; continue }
        if (stats.any { it == null || !it.isFinite() }) return invalid
        val finite = stats.filterNotNull()
        if (finite.zipWithNext().any { (left, right) -> left > right }) return invalid
        values += finite; values += row.outliers
    }
    val resolved = lumenExpandedDomain(values, domain)
    if (domain != null || !resolved.valid) return resolved
    // An automatic domain rounds out to the shared value axis; a supplied domain stays exact.
    val nice = lumenChartNiceDomain(LumenChartDomain(resolved.domain.start, resolved.domain.endInclusive), LumenBoxPlotTickCount)
    return LumenExpandedDomain(true, nice.minimum..nice.maximum)
}

/** Box plots share the core engine’s five-tick target. */
internal const val LumenBoxPlotTickCount: Double = LumenChartDefaultTickCount

/** The web calendar ramp: 15 % of the series color at the domain start, rising to full color. */
internal fun lumenCalendarHeatmapOpacity(ratio: Float): Float = 0.15f + ratio.coerceIn(0f, 1f) * 0.85f

/** The five legend swatches, which sample the same ramp in four equal steps. */
internal val lumenCalendarHeatmapLegendOpacities: List<Float> = List(5) { step -> lumenCalendarHeatmapOpacity(step / 4f) }

private fun DrawScope.drawLumenMissingMark(center: Offset, color: Color) {
    val arm = 3.5.dp.toPx()
    drawLine(color, center - Offset(arm, arm), center + Offset(arm, arm), 1.dp.toPx())
    drawLine(color, center + Offset(-arm, arm), center + Offset(arm, -arm), 1.dp.toPx())
}

/** A month label under the calendar grid: the week column it starts at and its localized name. */
internal data class LumenCalendarMonthLabel(val week: Int, val text: String)

/**
 * One label per month in the range, placed at the week column holding the month's first day (the
 * first month starts at week 0). Names are the localized short stand-alone month, such as "Jan".
 */
internal fun lumenCalendarMonthLabels(model: LumenCalendarModel, locale: Locale): List<LumenCalendarMonthLabel> {
    val format = SimpleDateFormat("LLL", locale).apply {
        calendar = GregorianCalendar(TimeZone.getTimeZone("UTC"), locale).apply { gregorianChange = Date(Long.MIN_VALUE) }
    }
    val labels = mutableListOf<LumenCalendarMonthLabel>()
    var previousMonth: String? = null
    model.cells.forEach { cell ->
        val month = cell.date.substring(0, 7)
        if (month != previousMonth) {
            val epoch = lumenParseCalendarDate(cell.date) ?: return@forEach
            labels += LumenCalendarMonthLabel(if (previousMonth == null) 0 else cell.week, format.format(Date(epoch)))
            previousMonth = month
        }
    }
    return labels
}

/** Calendar cells grow to fill the width between these bounds; past the minimum the grid scrolls. */
internal val LumenCalendarHeatmapMinimumCell = 12.dp
internal val LumenCalendarHeatmapMaximumCell = 32.dp

/** The cell side that fills [available] with [weeks] columns, kept between the minimum and maximum. */
internal fun lumenCalendarHeatmapCellSize(available: Float, weeks: Int, minimum: Float, maximum: Float): Float =
    if (weeks <= 0 || !available.isFinite()) minimum else (available / weeks).coerceIn(minimum, max(minimum, maximum))

@Composable
fun LumenCalendarHeatmap(data: List<LumenCalendarHeatmapDatum>, startDate: String, endDate: String, label: String, modifier: Modifier = Modifier, weekStartsOn: Int = 0, domain: ClosedFloatingPointRange<Double>? = null, heading: String? = null, description: String? = null, labels: LumenChartLabels = LumenChartLabels(), showData: Boolean = true, formatDate: (String) -> String = LocalLocale.current.platformLocale.let { locale -> { date: String -> lumenFormatCalendarDate(date, locale) } }, weekdayLabels: List<String> = DateFormatSymbols.getInstance(LocalLocale.current.platformLocale).shortWeekdays.drop(1)) {
    val theme = LocalLumenTheme.current
    val model = lumenCalendarModel(data, startDate, endDate, weekStartsOn, domain)
    val available = model.cells.count { it.value != null }
    val measurer = rememberTextMeasurer()
    val axisStyle = lumenChartAxisTextStyle()
    val density = LocalDensity.current
    val days = (0..6).map { measurer.measure(weekdayLabels.getOrNull((it + weekStartsOn) % 7) ?: "", axisStyle) }
    val locale = LocalLocale.current.platformLocale
    val months = remember(model, locale) { lumenCalendarMonthLabels(model, locale) }
    val monthTexts = months.map { measurer.measure(it.text, axisStyle) }
    val labelWidth = (days.maxOfOrNull { it.size.width } ?: 0).toFloat()
    val labelHeight = (days.maxOfOrNull { it.size.height } ?: 0).toFloat()
    val series = theme.chartColors.series1
    LumenChartFrame(label, if (model.valid) "${labels.count}: $available." else labels.invalidData, modifier, heading, description) {
        if (!model.valid) Text(labels.invalidData, color = theme.colors.inkSoft)
        else {
            // The range is a muted caption under the heading, smaller than the title.
            Text("${formatDate(startDate)} – ${formatDate(endDate)}", color = theme.colors.inkSoft, style = lumenTextStyle(13.sp))
            if (available == 0) Text(labels.empty, color = theme.colors.inkSoft)
            BoxWithConstraints(Modifier.fillMaxWidth()) {
                val gutter = with(density) { labelWidth + 8.dp.toPx() }
                val cellSize = with(density) {
                    lumenCalendarHeatmapCellSize(
                        constraints.maxWidth.toFloat() - gutter,
                        model.weekCount,
                        LumenCalendarHeatmapMinimumCell.toPx(),
                        LumenCalendarHeatmapMaximumCell.toPx()
                    )
                }
                val monthHeight = (monthTexts.maxOfOrNull { it.size.height } ?: 0).toFloat()
                val gridWidth = with(density) { (gutter + cellSize * model.weekCount).toDp() }
                val gridHeight = with(density) { (cellSize * 7 + 6.dp.toPx() + monthHeight).toDp() }
                // Rows too short for every weekday label keep every other one, as the web does.
                val everyDay = cellSize >= labelHeight + with(density) { 2.dp.toPx() }
                Column(Modifier.horizontalScroll(rememberScrollState())) {
                    Canvas(Modifier.width(gridWidth).height(gridHeight).clearAndSetSemantics {
                        if (!showData) contentDescription = model.cells.joinToString(" ") { "${formatDate(it.date)}: ${it.value?.let(labels.formatValue) ?: labels.notAvailable}." }
                    }) {
                        val gap = max(2.dp.toPx(), cellSize * 0.14f)
                        val extent = Size(cellSize - gap, cellSize - gap)
                        val radius = CornerRadius(min(3.dp.toPx(), extent.width / 4))
                        val stroke = 1.dp.toPx()
                        days.forEachIndexed { day, text ->
                            if (everyDay || day % 2 == 1) drawText(text, topLeft = Offset(0f, day * cellSize + (cellSize - text.size.height) / 2))
                        }
                        model.cells.forEach { cell ->
                            val origin = Offset(gutter + cell.week * cellSize + gap / 2, cell.day * cellSize + gap / 2)
                            val ratio = cell.value?.let { lumenChartRatio(it, model.domain) }
                            if (ratio == null) {
                                // Only missing days take the hairline frame and × mark.
                                drawRoundRect(theme.colors.surfaceMuted, origin, extent, radius)
                                drawRoundRect(theme.colors.line, origin + Offset(stroke / 2, stroke / 2), Size(extent.width - stroke, extent.height - stroke), radius, style = Stroke(stroke))
                                drawLumenMissingMark(origin + Offset(extent.width / 2, extent.height / 2), theme.colors.inkMuted)
                            } else {
                                drawRoundRect(series.copy(alpha = lumenCalendarHeatmapOpacity(ratio)), origin, extent, radius)
                            }
                        }
                        var previousRight = Float.NEGATIVE_INFINITY
                        months.forEachIndexed { index, month ->
                            val text = monthTexts[index]
                            val x = gutter + month.week * cellSize + gap / 2
                            if (x >= previousRight + 4.dp.toPx() && x + text.size.width <= size.width + 1f) {
                                drawText(text, topLeft = Offset(x, cellSize * 7 + 6.dp.toPx()))
                                previousRight = x + text.size.width
                            }
                        }
                    }
                }
            }
            FlowRow(
                Modifier.semantics(mergeDescendants = true) {},
                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
                verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs),
                itemVerticalAlignment = Alignment.CenterVertically
            ) {
                Text(labels.formatValue(model.domain.start), style = axisStyle.copy(color = theme.colors.inkSoft))
                Canvas(Modifier.size(62.dp, 10.dp)) {
                    val swatch = 10.dp.toPx()
                    val step = (size.width - swatch) / (lumenCalendarHeatmapLegendOpacities.size - 1)
                    lumenCalendarHeatmapLegendOpacities.forEachIndexed { index, opacity ->
                        drawRoundRect(series.copy(alpha = opacity), Offset(index * step, 0f), Size(swatch, swatch), CornerRadius(2.dp.toPx()))
                    }
                }
                Text(labels.formatValue(model.domain.endInclusive), style = axisStyle.copy(color = theme.colors.inkSoft))
                Text("× ${labels.notAvailable}", style = axisStyle.copy(color = theme.colors.inkSoft))
            }
            if (showData) LumenStructuredChartDataList(model.cells.map { LumenStructuredChartDataRow(it.date, "${formatDate(it.date)}: ${it.value?.let(labels.formatValue) ?: labels.notAvailable}") }, labels)
        }
    }
}

@Composable
fun LumenFunnelChart(data: List<LumenFunnelDatum>, label: String, modifier: Modifier = Modifier, heading: String? = null, description: String? = null, labels: LumenChartLabels = LumenChartLabels(), showData: Boolean = true) {
    val theme = LocalLumenTheme.current
    val valid = lumenFunnelValid(data)
    val maximum = data.mapNotNull { it.value }.maxOrNull() ?: 0.0
    LumenChartFrame(label, if (valid) "${labels.count}: ${data.size}." else labels.invalidData, modifier, heading, description) {
        if (!valid || data.isEmpty()) Text(if (valid) labels.empty else labels.invalidData, color = theme.colors.inkSoft)
        else {
            data.forEachIndexed { index, row ->
                val color = theme.chartColor(resolvedLumenChartTone(row.tone, index))
                Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                    Row(
                        Modifier.fillMaxWidth().semantics(mergeDescendants = true) {},
                        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
                        verticalAlignment = Alignment.Bottom
                    ) {
                        Text(row.label, Modifier.weight(1f), color = theme.colors.inkSoft, style = lumenTextStyle(13.sp))
                        Text(row.value?.let(labels.formatValue) ?: labels.notAvailable, color = theme.colors.ink, style = lumenTextStyle(13.sp, LumenTypography.SemiboldWeight).copy(fontFeatureSettings = "tnum"))
                    }
                    Canvas(Modifier.fillMaxWidth().height(28.dp).clearAndSetSemantics {}) {
                        val radius = CornerRadius(LumenRadius.Sm.toPx())
                        drawRoundRect(theme.colors.surfaceMuted, cornerRadius = radius)
                        val value = row.value
                        if (value == null) {
                            drawLumenMissingMark(center, theme.colors.inkMuted)
                        } else {
                            val width = size.width * (if (maximum == 0.0) 0f else (value / maximum).toFloat())
                            if (width > 0f) drawRoundRect(color, Offset((size.width - width) / 2, 0f), Size(width, size.height), radius)
                        }
                    }
                }
            }
            if (showData) LumenStructuredChartDataList(data.map { LumenStructuredChartDataRow(it.id, "${it.label}: ${it.value?.let(labels.formatValue) ?: labels.notAvailable}") }, labels)
        }
    }
}

@Composable
fun LumenBoxPlot(data: List<LumenBoxPlotDatum>, label: String, modifier: Modifier = Modifier, domain: ClosedFloatingPointRange<Double>? = null, heading: String? = null, description: String? = null, labels: LumenChartLabels = LumenChartLabels(), statisticLabels: LumenBoxPlotStatisticLabels = LumenBoxPlotStatisticLabels(), showData: Boolean = true) {
    val theme = LocalLumenTheme.current
    val model = lumenBoxPlotModel(data, domain)
    val ticks = lumenChartTicks(LumenChartDomain(model.domain.start, model.domain.endInclusive), LumenBoxPlotTickCount)
    val tickLabels = labels.formatTicks(ticks)
    val measurer = rememberTextMeasurer()
    val axisStyle = lumenChartAxisTextStyle()
    val axisHeight = with(LocalDensity.current) { lumenChartLabelHeight(measurer, axisStyle).toDp() }
    fun format(value: Double?) = value?.let(labels.formatValue) ?: labels.notAvailable
    fun rowDescription(row: LumenBoxPlotDatum) = "${row.label}. ${statisticLabels.min}: ${format(row.min)}. ${statisticLabels.q1}: ${format(row.q1)}. ${statisticLabels.median}: ${format(row.median)}. ${statisticLabels.q3}: ${format(row.q3)}. ${statisticLabels.max}: ${format(row.max)}. ${statisticLabels.outliers}: ${row.outliers.joinToString(transform = labels.formatValue).ifEmpty { labels.notAvailable }}."
    // Whiskers, caps, and outliers stay inset from the plot ends, as the web track's margin keeps them.
    fun DrawScope.x(value: Double) = LumenChartPointInset.toPx() + lumenChartRatio(value, model.domain) * max(0f, size.width - LumenChartPointInset.toPx() * 2)
    LumenChartFrame(label, if (model.valid) "${labels.count}: ${data.size}." else labels.invalidData, modifier, heading, description) {
        if (!model.valid || data.isEmpty()) Text(if (model.valid) labels.empty else labels.invalidData, color = theme.colors.inkSoft)
        else {
            data.forEachIndexed { index, row ->
                // The row label: the name on the left and "Median" with its bold value on the right.
                Row(
                    Modifier.fillMaxWidth().semantics(mergeDescendants = true) {},
                    horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
                    verticalAlignment = Alignment.Bottom
                ) {
                    Text(row.label, Modifier.weight(1f).alignByBaseline(), color = theme.colors.ink, style = lumenTextStyle(14.sp))
                    Text(
                        buildAnnotatedString {
                            withStyle(SpanStyle(color = theme.colors.inkSoft)) { append("${statisticLabels.median}: ") }
                            withStyle(SpanStyle(color = theme.colors.ink, fontWeight = FontWeight(LumenTypography.SemiboldWeight))) { append(format(row.median)) }
                        },
                        Modifier.alignByBaseline(),
                        style = lumenTextStyle(14.sp).copy(fontFeatureSettings = "tnum")
                    )
                }
                Canvas(Modifier.fillMaxWidth().height(40.dp).clearAndSetSemantics { if (!showData) contentDescription = rowDescription(row) }) {
                    // Rows take the series palette in order, as on the web.
                    val color = theme.chartColor(resolvedLumenChartTone(row.tone, index))
                    val inset = LumenChartPointInset.toPx()
                    drawLine(theme.colors.line, Offset(inset, center.y), Offset(size.width - inset, center.y), LumenChartMetrics.GridStrokeWidth.toPx())
                    val minimum = row.min; val q1 = row.q1; val median = row.median; val q3 = row.q3; val maximum = row.max
                    if (minimum != null && q1 != null && median != null && q3 != null && maximum != null) {
                        val stroke = 2.dp.toPx()
                        val boxTop = size.height * 0.1f
                        val boxHeight = size.height * 0.8f
                        drawLine(color, Offset(x(minimum), center.y), Offset(x(maximum), center.y), 2.dp.toPx())
                        listOf(minimum, maximum).forEach { drawLine(color, Offset(x(it), size.height * 0.2f), Offset(x(it), size.height * 0.8f), 2.dp.toPx()) }
                        val box = Size(max(stroke * 2, x(q3) - x(q1)), boxHeight)
                        val origin = Offset(x(q1), boxTop)
                        drawRoundRect(lumenColorMix(color, theme.colors.surface, 0.25f), origin, box, CornerRadius(3.dp.toPx()))
                        drawRoundRect(color, origin + Offset(stroke / 2, stroke / 2), Size(box.width - stroke, box.height - stroke), CornerRadius(3.dp.toPx()), style = Stroke(stroke))
                        drawLine(theme.colors.ink, Offset(x(median), boxTop), Offset(x(median), boxTop + boxHeight), 2.dp.toPx())
                        row.outliers.forEach { drawCircle(theme.colors.surface, 3.dp.toPx(), Offset(x(it), center.y)); drawCircle(color, 3.dp.toPx(), Offset(x(it), center.y), style = Stroke(stroke)) }
                    } else {
                        drawLumenMissingMark(center, theme.colors.inkMuted)
                    }
                }
            }
            Canvas(Modifier.fillMaxWidth().height(axisHeight).clearAndSetSemantics {}) {
                drawLumenCategoryAxis(measurer, axisStyle, tickLabels, ticks.map { x(it) }, 0f)
            }
            if (showData) LumenStructuredChartDataList(data.map { row -> LumenStructuredChartDataRow(row.id, rowDescription(row)) }, labels)
        }
    }
}
