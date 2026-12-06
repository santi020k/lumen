package com.santi020k.lumen

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentWidth
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** Web timeline geometry: a 12 dp hollow dot, a 2 dp rail under its center, and 24 dp to the content. */
internal object LumenTimelineMetrics {
    val DotSize: Dp = 12.dp
    val DotBorder: Dp = 2.dp
    val DotTop: Dp = 5.dp
    val CustomDotTop: Dp = 4.dp
    val RailWidth: Dp = 2.dp
    val ContentStart: Dp = 24.dp
    val ItemGap: Dp = 20.dp
}

/**
 * The rail's vertical span in an item [itemHeight] tall: from this dot's center to the next
 * item's dot center. Both ends sit under a surface-filled dot, so the rail reads as one
 * continuous line between dots with no gap.
 */
internal fun lumenTimelineRailSpan(itemHeight: Float, dotTop: Float, dotSize: Float): ClosedFloatingPointRange<Float> {
    val center = dotTop + dotSize / 2
    return center..(itemHeight + center).coerceAtLeast(center)
}

@Composable
fun LumenTimeline(
    label: String,
    modifier: Modifier = Modifier,
    content: @Composable ColumnScope.() -> Unit
) {
    // Items space themselves so each rail can run straight into the next dot.
    Column(modifier.semantics { contentDescription = label }, content = content)
}

/**
 * One timeline event. A custom [dot] replaces the ring marker; `LumenIcon` and `LumenText` inside
 * it take the brand color unless they set their own.
 */
@Composable
fun LumenTimelineItem(
    modifier: Modifier = Modifier,
    dot: (@Composable () -> Unit)? = null,
    isLast: Boolean = false,
    content: @Composable ColumnScope.() -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    val metrics = LumenTimelineMetrics
    Box(
        modifier
            .drawBehind {
                if (!isLast) {
                    val span = lumenTimelineRailSpan(size.height, metrics.DotTop.toPx(), metrics.DotSize.toPx())
                    val center = metrics.DotSize.toPx() / 2
                    val x = if (layoutDirection == LayoutDirection.Rtl) size.width - center else center
                    drawLine(colors.line, Offset(x, span.start), Offset(x, span.endInclusive), metrics.RailWidth.toPx())
                }
            }
            .padding(bottom = if (isLast) 0.dp else metrics.ItemGap)
    ) {
        Box(
            Modifier
                .padding(top = if (dot == null) metrics.DotTop else metrics.CustomDotTop)
                .width(metrics.DotSize)
                .clearAndSetSemantics {},
            contentAlignment = Alignment.TopCenter
        ) {
            if (dot != null) {
                Box(Modifier.wrapContentWidth(unbounded = true).background(colors.surface)) {
                    // A Lumen icon or text placed in the dot takes the brand marker color.
                    LumenTintedSlot(colors.brand, dot)
                }
            } else {
                Box(
                    Modifier
                        .size(metrics.DotSize)
                        .background(colors.surface, CircleShape)
                        .border(metrics.DotBorder, colors.brand, CircleShape)
                )
            }
        }
        Column(Modifier.padding(start = metrics.ContentStart)) {
            CompositionLocalProvider(LocalContentColor provides colors.inkSoft) {
                ProvideTextStyle(lumenTextStyle(14.sp)) { content() }
            }
        }
    }
}
