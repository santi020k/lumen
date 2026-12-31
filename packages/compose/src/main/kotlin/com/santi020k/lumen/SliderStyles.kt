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
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.waitForUpOrCancellation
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

/** A [LumenSliderAppearance.Stepped] track marks steps for this many intervals or fewer. */
internal const val LumenSliderMaxSteppedIntervals: Int = 20

/** The diameter of a stepped track's step dot, as tall as the track. */
internal val LumenSliderSteppedTickSize: Dp = 4.dp

/** The tick positions a stepped track draws, including both ends, or 0 when it stays plain. */
internal fun lumenSliderSteppedTickCount(steps: Int): Int {
    if (steps <= 0) return 0
    val intervals = steps.toLong() + 1
    return if (intervals <= LumenSliderMaxSteppedIntervals) (intervals + 1).toInt() else 0
}

/** The value bubble of a [LumenSliderAppearance.Labeled] slider and the room reserved above the track. */
internal val LumenSliderBubbleHeight: Dp = 22.dp
internal val LumenSliderBubbleReserve: Dp = 26.dp
private val LumenSliderBubblePadding: Dp = 8.dp

/**
 * The left edge of a [width] px bubble centered over the thumb at [fraction] of a [trackWidth] px
 * slider, kept inside the slider. Material centers the thumb [thumbWidth] / 2 in from each end.
 */
internal fun lumenSliderBubbleLeft(fraction: Float, rtl: Boolean, trackWidth: Float, thumbWidth: Float, width: Float): Float {
    val shown = fraction.coerceIn(0f, 1f).let { if (rtl) 1f - it else it }
    val center = thumbWidth / 2 + (trackWidth - thumbWidth).coerceAtLeast(0f) * shown
    return (center - width / 2).coerceIn(0f, (trackWidth - width).coerceAtLeast(0f))
}

/**
 * Draws [text] in an ink bubble above the thumb. The slider keeps its accessible value, so the
 * bubble is drawing only. Pair it with top padding of [LumenSliderBubbleReserve].
 */
internal fun Modifier.lumenSliderValueBubble(
    text: String,
    fraction: Float,
    rtl: Boolean,
    measurer: TextMeasurer,
    style: TextStyle,
    fill: Color
): Modifier = drawWithContent {
    drawContent()
    val layout = measurer.measure(text, style, maxLines = 1, constraints = Constraints(maxWidth = size.width.toInt().coerceAtLeast(0)))
    val padding = LumenSliderBubblePadding.toPx()
    val height = LumenSliderBubbleHeight.toPx()
    val width = layout.size.width + padding * 2
    val left = lumenSliderBubbleLeft(fraction, rtl, size.width, LumenSliderThumbSize.toPx(), width)
    drawRoundRect(fill, Offset(left, 0f), Size(width, height), CornerRadius(height / 2, height / 2))
    drawText(layout, topLeft = Offset(left + padding, (height - layout.size.height) / 2))
}

/** The fraction of [range] at [value], clamped to 0..1; an empty or non-finite range is 0. */
internal fun lumenSliderFraction(value: Float, range: ClosedFloatingPointRange<Float>): Float {
    val span = range.endInclusive - range.start
    if (!span.isFinite() || span <= 0f || !value.isFinite()) return 0f
    return ((value - range.start) / span).coerceIn(0f, 1f)
}

/**
 * [value] on the nearest of [steps] evenly spaced stops in [range], ends included, as Material
 * draws the thumb. Stepped sliders report this value, so a label built from it always matches the
 * thumb. Continuous sliders, empty or non-finite ranges and non-finite values pass through.
 */
internal fun lumenSliderStepValue(value: Float, range: ClosedFloatingPointRange<Float>, steps: Int): Float {
    val span = range.endInclusive - range.start
    if (steps <= 0 || !value.isFinite() || !span.isFinite() || span <= 0f) return value
    val intervals = steps.toLong() + 1
    val start = range.start.toDouble()
    val spanD = range.endInclusive.toDouble() - start
    // Multiply in Double before dividing so 65 on a 0..100 / 10-interval track stays exactly 6.5.
    val position = ((value.toDouble() - start) * intervals / spanD).coerceIn(0.0, intervals.toDouble())
    // Half steps round up, as Material places the thumb; kotlin.math.round would round half to even.
    val stop = kotlin.math.floor(position + 0.5).toLong().coerceIn(0L, intervals)
    if (stop == intervals) return range.endInclusive
    return (start + spanD * stop / intervals).toFloat().coerceIn(range.start, range.endInclusive)
}

/** The neutral marker: a short ink-soft bar across the track. */
internal val LumenSliderNeutralMarkerWidth: Dp = 2.dp
internal val LumenSliderNeutralMarkerHeight: Dp = 12.dp

/** Continuous drags settle on a detent within this fraction of the range. */
internal const val LumenSliderDetentSnapFraction: Float = 0.01f

/** The track fraction of [neutral], or null when it is missing, non-finite or outside [range]. */
internal fun lumenSliderNeutralFraction(neutral: Float?, range: ClosedFloatingPointRange<Float>): Float? {
    val span = range.endInclusive - range.start
    if (neutral == null || !neutral.isFinite() || !span.isFinite() || span <= 0f || neutral !in range) return null
    return lumenSliderFraction(neutral, range)
}

/** Finite, in-range, unique detents in ascending order. */
internal fun lumenSliderDetents(values: List<Float>, range: ClosedFloatingPointRange<Float>): List<Float> =
    values.filter { it.isFinite() && it in range }.distinct().sorted()

/** The detent a move from [previous] to [next] reaches or crosses. Leaving a detent does not count. */
internal fun lumenSliderCrossedDetent(previous: Float, next: Float, detents: List<Float>): Float? {
    if (previous == next || !previous.isFinite() || !next.isFinite()) return null
    val low = minOf(previous, next)
    val high = maxOf(previous, next)
    return detents.firstOrNull { it != previous && it in low..high }
}

/** Continuous values within [LumenSliderDetentSnapFraction] of the range settle on the nearest detent. */
internal fun lumenSliderSnapped(value: Float, detents: List<Float>, range: ClosedFloatingPointRange<Float>, steps: Int): Float {
    val span = range.endInclusive - range.start
    if (steps > 0 || !value.isFinite() || !span.isFinite() || span <= 0f) return value
    val nearest = detents.minByOrNull { kotlin.math.abs(it - value) } ?: return value
    return if (kotlin.math.abs(nearest - value) <= span * LumenSliderDetentSnapFraction) nearest else value
}

/** The reset target: [explicit], else [neutral], else the range start, clamped to [range]. */
internal fun lumenSliderResetValue(explicit: Float?, neutral: Float?, range: ClosedFloatingPointRange<Float>): Float {
    val candidate = listOfNotNull(explicit, neutral).firstOrNull { it.isFinite() } ?: range.start
    return candidate.coerceIn(range.start, range.endInclusive)
}

/** The filled part of the track: from the [neutral] fraction, else the start, to [fraction]. */
internal fun lumenSliderActiveSpan(fraction: Float, neutral: Float?): ClosedFloatingPointRange<Float> {
    val origin = neutral ?: 0f
    return minOf(origin, fraction)..maxOf(origin, fraction)
}

/** Groups one drag, tap, key press or reset into a single change, so hosts can register one undo entry. */
internal class LumenSliderEditSession {
    private var initial: Float? = null

    /** The last value requested in this session, or null when idle. */
    var latest: Float? = null
        private set

    val isEditing: Boolean get() = initial != null

    /** Records [previous] on the first change of a session and [next] as the latest value. */
    fun change(previous: Float, next: Float) {
        if (initial == null) initial = previous
        latest = next
    }

    /** Closes the session and returns the change, or null when the value ended where it began. */
    fun finish(): Pair<Float, Float>? {
        val start = initial ?: return null
        val end = latest ?: start
        initial = null
        latest = null
        return if (start != end) start to end else null
    }
}

/** True when a press that lifted at [up] after going down at [down] stayed within [slop]. */
internal fun lumenIsTap(down: Offset, up: Offset, slop: Float): Boolean = (up - down).getDistance() <= slop

/** Reserve tap releases for reset before Material can seek. Let drags and scrolling proceed. */
internal fun Modifier.lumenDoubleTapObserver(enabled: Boolean, editing: LumenSliderEditing): Modifier =
    if (!enabled) this else pointerInput(editing) {
        var previous: Offset? = null
        var releasedAt = 0L
        awaitEachGesture {
            val down = awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
            val first = previous
            previous = null
            val up = waitForUpOrCancellation(PointerEventPass.Initial) ?: return@awaitEachGesture
            val slop = viewConfiguration.touchSlop
            if (!lumenIsTap(down.position, up.position, slop)) return@awaitEachGesture
            up.consume()
            if (first != null && down.uptimeMillis - releasedAt in
                viewConfiguration.doubleTapMinTimeMillis..viewConfiguration.doubleTapTimeoutMillis &&
                lumenIsTap(first, down.position, slop * 2)
            ) {
                editing.reset()
            } else {
                previous = up.position
                releasedAt = up.uptimeMillis
            }
        }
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
 * [lumenSliderTickCount] above zero, small ticks sit on the track itself. A [neutral] fraction draws
 * a marker across the track.
 */
@Composable
internal fun LumenSliderTrack(
    activeStart: Float,
    activeEnd: Float,
    steps: Int,
    enabled: Boolean,
    tone: LumenMetricTone = LumenMetricTone.Brand,
    activeColor: Color? = null,
    neutral: Float? = null,
    stepped: Boolean = false
) {
    val colors = LocalLumenTheme.current.colors
    val active = lumenSliderActiveColor(colors, enabled, tone, activeColor)
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val ticks = if (stepped) lumenSliderSteppedTickCount(steps) else lumenSliderTickCount(steps)
    val tickSize = if (stepped) LumenSliderSteppedTickSize else LumenSliderTickSize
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
            val tick = tickSize.toPx() / 2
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
        if (neutral != null) {
            val markerWidth = LumenSliderNeutralMarkerWidth.toPx()
            val markerHeight = LumenSliderNeutralMarkerHeight.toPx()
            val shown = neutral.coerceIn(0f, 1f).let { if (rtl) 1f - it else it }
            val x = (size.width * shown).coerceIn(markerWidth / 2, (size.width - markerWidth / 2).coerceAtLeast(markerWidth / 2))
            drawRoundRect(
                colors.inkSoft,
                topLeft = Offset(x - markerWidth / 2, size.height / 2 - markerHeight / 2),
                size = Size(markerWidth, markerHeight),
                cornerRadius = CornerRadius(markerWidth / 2, markerWidth / 2)
            )
        }
    }
}
