// cspell:words tnum
package com.santi020k.lumen

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.LastBaseline
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

@Immutable
data class LumenBulletRange(val end: Double, val label: String, val tone: LumenChartTone? = null)

internal data class LumenBulletBand(val start: Double, val range: LumenBulletRange)
internal data class LumenBulletModel(
    val domain: ClosedFloatingPointRange<Double>, val ranges: List<LumenBulletBand>, val valid: Boolean
) {
    fun position(value: Double): Float = lumenChartRatio(value, domain)
    val ticks: List<Double> get() = lumenChartTicks(LumenChartDomain(domain.start, domain.endInclusive))
}

internal fun lumenBulletModel(
    value: Double?, target: Double, ranges: List<LumenBulletRange>, domain: ClosedFloatingPointRange<Double>?
): LumenBulletModel {
    val invalid = LumenBulletModel(0.0..1.0, emptyList(), false)
    val values = listOf(0.0, target) + ranges.map { it.end } + listOfNotNull(value)
    if (!values.all(Double::isFinite)) return invalid
    val minimum = values.minOrNull() ?: 0.0
    val maximum = values.maxOrNull() ?: 1.0
    val extent = minimum..(if (minimum == maximum) minimum + 1 else maximum)
    val nice = lumenChartNiceDomain(LumenChartDomain(extent.start, extent.endInclusive))
    val resolved = domain ?: nice.minimum..nice.maximum
    if (!resolved.start.isFinite() || !resolved.endInclusive.isFinite() || resolved.start >= resolved.endInclusive ||
        0.0 !in resolved || values.any { it !in resolved }) return invalid
    var previous = resolved.start
    val bands = mutableListOf<LumenBulletBand>()
    for (range in ranges.sortedBy { it.end }) {
        if (range.label.isBlank() || range.end <= previous) return invalid
        bands += LumenBulletBand(previous, range)
        previous = range.end
    }
    return LumenBulletModel(resolved, bands, true)
}

@Composable
fun LumenBulletChart(
    value: Double?, target: Double, label: String, modifier: Modifier = Modifier,
    ranges: List<LumenBulletRange> = emptyList(), domain: ClosedFloatingPointRange<Double>? = null,
    heading: String? = null, description: String? = null, labels: LumenChartLabels = LumenChartLabels(),
    targetLabel: String = "Target", valueLabel: String = labels.value,
    tone: LumenChartTone = LumenChartTone.Series1, showData: Boolean = true
) {
    val theme = LocalLumenTheme.current
    val model = lumenBulletModel(value, target, ranges, domain)
    val actual = value?.let(labels.formatValue) ?: labels.notAvailable
    val summary = if (model.valid) "$valueLabel: $actual. $targetLabel: ${labels.formatValue(target)}." else labels.invalidData
    LumenChartFrame(label, summary, modifier, heading, description) {
        if (!model.valid) {
            Text(labels.invalidData, color = theme.colors.inkSoft)
        } else {
            // The actual value and the target key share the big number's last baseline, as on the web.
            Row(
                Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Lg),
            ) {
                Column(Modifier.weight(1f).alignBy(LastBaseline), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
                    Text(valueLabel, color = theme.colors.inkSoft, style = lumenTextStyle(12.sp))
                    Text(actual, color = theme.colors.ink, style = MaterialTheme.typography.displaySmall.copy(fontFeatureSettings = "tnum"), fontWeight = FontWeight.Bold)
                }
                Row(
                    Modifier.alignBy(LastBaseline),
                    horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box(Modifier.size(LumenBulletTargetKeyWidth, 16.dp).background(theme.colors.ink, RoundedCornerShape(1.dp)))
                    Text(
                        buildAnnotatedString {
                            withStyle(SpanStyle(color = theme.colors.inkSoft)) { append(targetLabel) }
                            append(" ")
                            withStyle(SpanStyle(color = theme.colors.ink, fontWeight = FontWeight(LumenTypography.SemiboldWeight))) {
                                append(labels.formatValue(target))
                            }
                        },
                        style = lumenTextStyle(14.sp).copy(fontFeatureSettings = "tnum")
                    )
                }
            }
            LumenBulletPlot(model, value, target, tone, labels)
            LumenBulletRangeLabels(model, labels)
            if (showData) LumenStructuredChartDataList(listOf(
                LumenStructuredChartDataRow("actual", "$valueLabel: $actual"),
                LumenStructuredChartDataRow("target", "$targetLabel: ${labels.formatValue(target)}")
            ) + model.ranges.map { LumenStructuredChartDataRow("range:${it.range.end}", "${it.range.label}: ${labels.formatValue(it.start)}–${labels.formatValue(it.range.end)}") }, labels)
        }
    }
}

/** The web target key: a 3 dp ink rule beside the target label. */
internal val LumenBulletTargetKeyWidth = 3.dp

/** The rule above a range label mixes the range tone (or soft ink) 25% into the surface, as on the web. */
internal fun lumenBulletRangeRuleColor(theme: LumenThemeValues, tone: LumenChartTone?): Color =
    lumenColorMix(tone?.let(theme::chartColor) ?: theme.colors.inkSoft, theme.colors.surface, 0.25f)

/** Range labels in equal columns, each under a 3 dp rule, as web `.ui-bullet-chart__ranges`. */
@Composable
private fun LumenBulletRangeLabels(model: LumenBulletModel, labels: LumenChartLabels) {
    val theme = LocalLumenTheme.current
    val item: @Composable (LumenBulletBand, Modifier) -> Unit = { band, modifier ->
        Column(modifier.semantics(mergeDescendants = true) {}, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
            Box(Modifier.fillMaxWidth().height(3.dp).background(lumenBulletRangeRuleColor(theme, band.range.tone), RoundedCornerShape(1.dp)))
            Text(band.range.label, color = theme.colors.ink, style = lumenTextStyle(12.sp, LumenTypography.SemiboldWeight), modifier = Modifier.padding(top = LumenSpacing.Xs))
            Text("${labels.formatValue(band.start)}–${labels.formatValue(band.range.end)}", color = theme.colors.inkSoft, style = lumenTextStyle(12.sp).copy(fontFeatureSettings = "tnum"))
        }
    }
    if (model.ranges.size <= LumenBulletRangeColumns) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
            model.ranges.forEach { band -> item(band, Modifier.weight(1f)) }
        }
    } else {
        FlowRow(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Lg), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
            model.ranges.forEach { band -> item(band, Modifier.width(96.dp)) }
        }
    }
}

/** Up to four ranges share the row in equal columns; more wrap. */
internal const val LumenBulletRangeColumns = 4

/**
 * A qualitative band fill. Bands without a tone step from `surfaceStrong` to `line` like the web's
 * stacked neutral ranges; toned bands keep the web's stepped tone opacity.
 */
internal fun lumenBulletBandColor(theme: LumenThemeValues, tone: LumenChartTone?, index: Int, count: Int): Color {
    val step = (index.toFloat() / max(1, count - 1)).coerceIn(0f, 1f)

    return if (tone == null) {
        lumenColorMix(theme.colors.line, theme.colors.surfaceStrong, step)
    } else {
        theme.chartColor(tone).copy(alpha = 0.08f + step * 0.14f)
    }
}

@Composable
private fun LumenBulletPlot(model: LumenBulletModel, value: Double?, target: Double, tone: LumenChartTone, labels: LumenChartLabels) {
    val theme = LocalLumenTheme.current
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md), modifier = Modifier.clearAndSetSemantics {}) {
        Canvas(Modifier.fillMaxWidth().height(52.dp)) {
            val top = 6.dp.toPx()
            val height = 40.dp.toPx()
            val separator = 1.dp.toPx()
            // The web track keeps the small radius rather than a capsule.
            val track = Path().apply {
                addRoundRect(RoundRect(0f, top, size.width, top + height, CornerRadius(LumenRadius.Sm.toPx())))
            }
            // The rounded track clips its bands and the value bar, so nothing squares off its ends.
            clipPath(track) {
                drawRect(theme.colors.surfaceMuted, Offset(0f, top), Size(size.width, height))
                model.ranges.forEachIndexed { index, band ->
                    val left = model.position(band.start) * size.width
                    val width = (model.position(band.range.end) - model.position(band.start)) * size.width
                    drawRect(lumenBulletBandColor(theme, band.range.tone, index, model.ranges.size), Offset(left, top), Size(max(0f, width), height))
                    drawRect(theme.colors.surface, Offset(left + width - separator, top), Size(separator, height))
                }
                if (value != null) {
                    val zero = model.position(0.0) * size.width
                    val actual = model.position(value) * size.width
                    val barHeight = 16.dp.toPx()
                    drawRoundRect(
                        theme.chartColor(tone),
                        Offset(min(zero, actual), top + (height - barHeight) / 2),
                        Size(abs(actual - zero), barHeight),
                        CornerRadius(4.dp.toPx())
                    )
                }
            }
            val markerWidth = 2.dp.toPx()
            val capWidth = 8.dp.toPx()
            val marker = (model.position(target) * size.width).coerceIn(capWidth / 2, max(capWidth / 2, size.width - capWidth / 2))
            drawRect(theme.colors.surface, Offset(marker - markerWidth * 1.5f, 0f), Size(markerWidth * 3, size.height))
            drawRect(theme.colors.ink, Offset(marker - markerWidth / 2, 0f), Size(markerWidth, size.height))
            drawRect(theme.colors.ink, Offset(marker - capWidth / 2, 0f), Size(capWidth, markerWidth))
            drawRect(theme.colors.ink, Offset(marker - capWidth / 2, size.height - markerWidth), Size(capWidth, markerWidth))
        }
        LumenHorizontalValueAxis(LumenChartDomain(model.domain.start, model.domain.endInclusive), labels, inset = 0.dp)
    }
}
