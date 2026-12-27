package com.santi020k.lumen

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp

/** The slider track height, as the web range input's thin track. */
internal val LumenSliderTrackHeight: Dp = 4.dp

/** The slider thumb diameter includes a 2 dp surface ring. */
internal val LumenSliderThumbSize: Dp = 20.dp

/** The diameter of a step tick drawn on the track. */
internal val LumenSliderTickSize: Dp = 2.dp

/** Step ticks show only when the track has this many intervals or fewer. */
internal const val LumenSliderMaxTickedIntervals: Int = 10

/**
 * The number of tick positions to draw for a Material [steps] count, including both ends, or 0
 * when the track should stay plain: continuous sliders and sliders with more than
 * [LumenSliderMaxTickedIntervals] intervals draw no ticks.
 */
internal fun lumenSliderTickCount(steps: Int): Int {
    if (steps <= 0) return 0
    val intervals = steps.toLong() + 1
    return if (intervals <= LumenSliderMaxTickedIntervals) (intervals + 1).toInt() else 0
}

/** The fraction of [range] at [value], clamped to 0..1; an empty or non-finite range is 0. */
internal fun lumenSliderFraction(value: Float, range: ClosedFloatingPointRange<Float>): Float {
    val span = range.endInclusive - range.start
    if (!span.isFinite() || span <= 0f || !value.isFinite()) return 0f
    return ((value - range.start) / span).coerceIn(0f, 1f)
}

internal fun lumenSliderActiveColor(
    colors: LumenColorPalette,
    enabled: Boolean,
    tone: LumenMetricTone = LumenMetricTone.Brand,
    activeColor: Color? = null
): Color = if (enabled) activeColor ?: lumenMetricColor(colors, tone) else colors.inkMuted

/** A disc with a surface ring and the small depth, shared by both kinds of slider. */
@Composable
internal fun LumenSliderThumb(
    enabled: Boolean,
    modifier: Modifier = Modifier,
    tone: LumenMetricTone = LumenMetricTone.Brand,
    activeColor: Color? = null
) {
    val colors = LocalLumenTheme.current.colors
    Box(
        modifier
            .size(LumenSliderThumbSize)
            .lumenDepth(lumenScopedDepth(LumenShadowLevel.Sm), CircleShape)
            .background(colors.surface, CircleShape)
            .padding(2.dp)
            .background(lumenSliderActiveColor(colors, enabled, tone, activeColor), CircleShape)
    )
}

/**
 * A thin rounded track has a strong-surface rest with a colored segment from [activeStart] to
 * [activeEnd] (fractions of the width, mirrored in right-to-left layouts). With
 * [lumenSliderTickCount] above zero, small ticks sit on the track itself.
 */
@Composable
internal fun LumenSliderTrack(
    activeStart: Float,
    activeEnd: Float,
    steps: Int,
    enabled: Boolean,
    tone: LumenMetricTone = LumenMetricTone.Brand,
    activeColor: Color? = null
) {
    val colors = LocalLumenTheme.current.colors
    val active = lumenSliderActiveColor(colors, enabled, tone, activeColor)
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val ticks = lumenSliderTickCount(steps)
    Canvas(Modifier.fillMaxWidth().height(LumenSliderTrackHeight)) {
        val radius = CornerRadius(size.height / 2, size.height / 2)
        drawRoundRect(colors.surfaceStrong, cornerRadius = radius)
        val start = activeStart.coerceIn(0f, 1f)
        val end = activeEnd.coerceIn(start, 1f)
        val left = if (rtl) size.width * (1f - end) else size.width * start
        val width = size.width * (end - start)
        if (width > 0f) {
            drawRoundRect(active, topLeft = Offset(left, 0f), size = Size(width, size.height), cornerRadius = radius)
        }
        if (ticks > 1) {
            val tick = LumenSliderTickSize.toPx() / 2
            val inset = size.height / 2
            for (index in 0 until ticks) {
                val fraction = index.toFloat() / (ticks - 1)
                val shown = if (rtl) 1f - fraction else fraction
                val x = inset + (size.width - inset * 2) * shown
                val onActive = fraction in start..end && width > 0f
                drawCircle(
                    color = if (onActive) colors.surface.copy(alpha = 0.72f) else colors.inkMuted,
                    radius = tick,
                    center = Offset(x, size.height / 2)
                )
            }
        }
    }
}
