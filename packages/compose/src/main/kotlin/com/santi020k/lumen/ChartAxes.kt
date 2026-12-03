// cspell:words tnum
package com.santi020k.lumen

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.Dp
import androidx.compose.runtime.Composable
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.max
import kotlin.math.min

/** Space between an axis label and the plot, and the smallest space between category labels. */
internal val LumenChartAxisGap = 8.dp

/** Keeps the last mark and gridline end off the card edge. */
internal val LumenChartPlotEndInset = 12.dp

/** Keeps edge points and their markers off the value labels and the plot ends. */
internal val LumenChartPointInset = 8.dp

/** A value axis: its domain, ticks, and one formatted label per tick. */
internal data class LumenChartValueAxis(
    val domain: LumenChartDomain,
    val ticks: List<Double>,
    val labels: List<String>
)

internal fun lumenChartValueAxis(
    domain: LumenChartDomain,
    labels: LumenChartLabels,
    count: Double = LumenChartDefaultTickCount
): LumenChartValueAxis {
    val ticks = lumenChartTicks(domain, count)

    return LumenChartValueAxis(domain, ticks, labels.formatTicks(ticks))
}

/** The plotting rectangle left inside a chart canvas once axis labels have their room. */
internal data class LumenChartPlot(val left: Float, val top: Float, val right: Float, val bottom: Float) {
    val width: Float get() = right - left
    val height: Float get() = bottom - top
}

/** Chart axis labels: 12sp muted ink with tabular digits so tick values line up. */
@Composable
internal fun lumenChartAxisTextStyle(): TextStyle =
    lumenTextStyle(LumenTypography.XsSize, lineHeight = 16.sp).copy(
        color = LocalLumenTheme.current.colors.inkMuted,
        fontFeatureSettings = "tnum"
    )

/** The height of one line of axis labels in [style]. */
internal fun lumenChartLabelHeight(measurer: TextMeasurer, style: TextStyle): Float =
    measurer.measure("0", style).size.height.toFloat()

/**
 * Reserves room for value labels on the left and, when [categoryLabelHeight] is positive, for
 * category labels below, so no label touches the plot. The top keeps half a label of room so the
 * highest tick label is never clipped.
 */
internal fun DrawScope.lumenChartPlot(valueLabels: List<TextLayoutResult>, categoryLabelHeight: Float): LumenChartPlot {
    val gap = LumenChartAxisGap.toPx()
    val labelWidth = valueLabels.maxOfOrNull { it.size.width }?.toFloat() ?: 0f
    val halfLabel = (valueLabels.maxOfOrNull { it.size.height }?.toFloat() ?: 0f) / 2
    val left = min(size.width / 2, if (labelWidth > 0f) labelWidth + gap else 0f)
    val top = max(halfLabel, gap / 2)
    val right = max(left + 1f, size.width - LumenChartPlotEndInset.toPx())
    val reservedBottom = if (categoryLabelHeight > 0f) categoryLabelHeight + gap else max(halfLabel, gap / 2)
    val bottom = max(top + 1f, size.height - reservedBottom)

    return LumenChartPlot(left, top, right, bottom)
}

/**
 * Hairline gridlines in `line` at the token grid opacity, one per tick, with the tick labels right
 * aligned before the plot. Zero gets a stronger full-opacity baseline. There is no plot frame.
 */
internal fun DrawScope.drawLumenValueAxis(
    axis: LumenChartValueAxis,
    labels: List<TextLayoutResult>,
    plot: LumenChartPlot,
    line: Color
) {
    val gap = LumenChartAxisGap.toPx()
    val stroke = LumenChartMetrics.GridStrokeWidth.toPx()

    axis.ticks.forEachIndexed { index, tick ->
        val y = lumenChartScale(tick, axis.domain, plot.bottom, plot.top)

        drawLine(line.copy(alpha = LumenChartMetrics.GridOpacity), Offset(plot.left, y), Offset(plot.right, y), stroke)
        labels.getOrNull(index)?.let { text ->
            drawText(text, topLeft = Offset(max(0f, plot.left - gap - text.size.width), y - text.size.height / 2f))
        }
    }

    if (axis.domain.minimum <= 0.0 && axis.domain.maximum >= 0.0) {
        val zero = lumenChartScale(0.0, axis.domain, plot.bottom, plot.top)

        drawLine(line, Offset(plot.left, zero), Offset(plot.right, zero), stroke)
    }
}

/**
 * Draws category (or numeric x-axis) labels centered on [positions] from [top], shortening long
 * labels with an ellipsis and culling only those that would collide, as core's category ticks do.
 */
internal fun DrawScope.drawLumenCategoryAxis(
    measurer: TextMeasurer,
    style: TextStyle,
    labels: List<String>,
    positions: List<Float>,
    top: Float
) {
    val count = min(labels.size, positions.size)

    if (count == 0) return

    val gap = LumenChartAxisGap.toPx()
    val span = positions[count - 1] - positions[0]
    val maximumWidth = if (count == 1) size.width else min(size.width, (span - gap) / 2)
    val constraints = Constraints(maxWidth = max(1, maximumWidth.toInt()))
    val layouts = arrayOfNulls<TextLayoutResult>(count)

    fun layout(index: Int): TextLayoutResult = layouts[index] ?: measurer.measure(
        labels[index],
        style,
        overflow = TextOverflow.Ellipsis,
        maxLines = 1,
        constraints = constraints
    ).also { layouts[index] = it }

    lumenChartCategoryTicks(
        count = count,
        gap = gap,
        bounds = 0f..size.width,
        position = { index -> positions[index] },
        width = { index -> layout(index).size.width.toFloat() }
    ).forEach { tick ->
        val text = layout(tick.index)

        drawText(text, topLeft = Offset(tick.position - text.size.width / 2f, top))
    }
}

/** A horizontal numeric axis positioned on the same scale and insets as the marks above it. */
@Composable
internal fun LumenHorizontalValueAxis(
    domain: LumenChartDomain,
    labels: LumenChartLabels,
    inset: Dp = LumenChartPointInset
) {
    val axis = lumenChartValueAxis(domain, labels)
    val measurer = rememberTextMeasurer()
    val style = lumenChartAxisTextStyle()
    val height = with(LocalDensity.current) { lumenChartLabelHeight(measurer, style).toDp() }
    Canvas(Modifier.fillMaxWidth().height(height).clearAndSetSemantics {}) {
        val left = min(inset.toPx(), size.width / 2)
        val right = max(left, size.width - inset.toPx())
        drawLumenCategoryAxis(measurer, style, axis.labels,
            axis.ticks.map { lumenChartScale(it, domain, left, right) }, 0f)
    }
}
