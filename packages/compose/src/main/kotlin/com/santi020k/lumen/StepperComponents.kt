package com.santi020k.lumen

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

public enum class LumenStepState { Complete, Current, Upcoming }

fun resolveLumenStepState(index: Int, currentStep: Int, count: Int): LumenStepState {
    val current = currentStep.coerceIn(0, count.coerceAtLeast(0))
    return if (index < current) LumenStepState.Complete
    else if (index == current) LumenStepState.Current else LumenStepState.Upcoming
}

@Immutable
data class LumenStepItem(val id: String, val title: String, val description: String? = null)

internal fun isLumenStepItemsValid(steps: List<LumenStepItem>): Boolean {
    val ids = mutableSetOf<String>()
    return steps.all { it.id.isNotBlank() && ids.add(it.id) }
}

/** Web stepper geometry: a 28 dp marker with a 2 dp border and 2 dp connectors 10 dp from it. */
internal object LumenStepperMetrics {
    val MarkerSize: Dp = 28.dp
    val MarkerBorder: Dp = 2.dp
    val CurrentRing: Dp = 3.dp
    val ConnectorWidth: Dp = 2.dp
    val ConnectorMargin: Dp = 10.dp
    val ConnectorMinLength: Dp = 16.dp
    val CheckSize: Dp = 14.dp
    val ContentGap: Dp = 8.dp
    val VerticalStepMinHeight: Dp = 56.dp
    val VerticalStepPadding: Dp = 16.dp
    val VerticalConnectorInset: Dp = 6.dp
    val HorizontalStepWidth: Dp = 220.dp
}

/** The current marker's outer ring: brand at 10 %, as the web's 3 px box-shadow ring. */
internal const val LumenStepCurrentRingOpacity: Float = 0.1f

/** Marker colors for one step state. [ring] is null when the marker has no outer ring. */
@Immutable
internal data class LumenStepMarkerStyle(
    val fill: Color,
    val border: Color,
    val content: Color,
    val ring: Color?,
    val showsCheck: Boolean
)

internal fun lumenStepMarkerStyle(colors: LumenColorPalette, state: LumenStepState): LumenStepMarkerStyle = when (state) {
    LumenStepState.Upcoming -> LumenStepMarkerStyle(colors.surface, colors.line, colors.inkMuted, ring = null, showsCheck = false)
    LumenStepState.Current -> LumenStepMarkerStyle(
        fill = colors.brandSoft,
        border = colors.brand,
        content = colors.brand,
        ring = colors.brand.copy(alpha = LumenStepCurrentRingOpacity),
        showsCheck = false
    )
    // brandSolid keeps the onBrand check legible where brand is too light behind it (Classic dark).
    LumenStepState.Complete -> LumenStepMarkerStyle(colors.brandSolid, colors.brandSolid, colors.onBrand, ring = null, showsCheck = true)
}

/** Titles step up from muted to soft to full ink as a step moves from upcoming to complete to current. */
internal fun lumenStepTitleColor(colors: LumenColorPalette, state: LumenStepState): Color = when (state) {
    LumenStepState.Upcoming -> colors.inkMuted
    LumenStepState.Complete -> colors.inkSoft
    LumenStepState.Current -> colors.ink
}

/** A connector takes the brand once the step before it is complete. */
internal fun lumenStepConnectorColor(colors: LumenColorPalette, precedingState: LumenStepState): Color =
    if (precedingState == LumenStepState.Complete) colors.brand else colors.line

@Composable
fun LumenStepper(
    label: String,
    steps: List<LumenStepItem>,
    currentStep: Int,
    modifier: Modifier = Modifier,
    horizontal: Boolean = false,
    invalidText: String = "Steps unavailable",
    formatState: (LumenStepState) -> String = {
        when (it) {
            LumenStepState.Complete -> "Complete"
            LumenStepState.Current -> "Current"
            LumenStepState.Upcoming -> "Upcoming"
        }
    }
) {
    val colors = LocalLumenTheme.current.colors
    val content: @Composable () -> Unit = {
        steps.forEachIndexed { index, step ->
            androidx.compose.runtime.key(step.id) {
                val state = resolveLumenStepState(index, currentStep, steps.size)
                val last = index == steps.lastIndex
                // The state is announced, not shown: the marker carries it visually.
                val semantics = Modifier.clearAndSetSemantics {
                    contentDescription = "${index + 1} / ${steps.size}, ${step.title}" +
                        (step.description?.let { ", $it" } ?: "")
                    stateDescription = formatState(state)
                    selected = state == LumenStepState.Current
                }
                if (horizontal) {
                    LumenHorizontalStep(index, step, state, last, colors, semantics)
                } else {
                    LumenVerticalStep(index, step, state, last, colors, semantics)
                }
            }
        }
    }
    Column(modifier, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        LumenText(label)
        if (!isLumenStepItemsValid(steps)) {
            LumenText(invalidText)
        } else if (horizontal) {
            // The vertical padding keeps the current marker's outer ring inside the scroll clip.
            Row(
                Modifier
                    .horizontalScroll(rememberScrollState())
                    .padding(vertical = LumenStepperMetrics.CurrentRing),
                verticalAlignment = Alignment.Top
            ) { content() }
        } else {
            Column(Modifier.padding(top = LumenStepperMetrics.CurrentRing)) { content() }
        }
    }
}

@Composable
private fun LumenVerticalStep(
    index: Int,
    step: LumenStepItem,
    state: LumenStepState,
    last: Boolean,
    colors: LumenColorPalette,
    modifier: Modifier
) {
    val connector = lumenStepConnectorColor(colors, state)
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = LumenStepperMetrics.VerticalStepMinHeight)
            .drawBehind {
                if (!last) {
                    // The rail runs under the marker's center, 6 dp clear of the marker and the next step.
                    val width = LumenStepperMetrics.ConnectorWidth.toPx()
                    val center = LumenStepperMetrics.MarkerSize.toPx() / 2
                    val x = if (layoutDirection == LayoutDirection.Rtl) size.width - center else center
                    val top = LumenStepperMetrics.MarkerSize.toPx() + LumenStepperMetrics.VerticalConnectorInset.toPx()
                    val bottom = size.height - LumenStepperMetrics.VerticalConnectorInset.toPx()
                    if (bottom > top) {
                        drawLine(connector, Offset(x, top), Offset(x, bottom), width, StrokeCap.Round)
                    }
                }
            }
            .then(modifier)
            .padding(bottom = LumenStepperMetrics.VerticalStepPadding),
        verticalAlignment = Alignment.Top
    ) {
        LumenStepMarker(index, state, colors)
        LumenStepText(step, state, colors, Modifier.weight(1f))
    }
}

@Composable
private fun LumenHorizontalStep(
    index: Int,
    step: LumenStepItem,
    state: LumenStepState,
    last: Boolean,
    colors: LumenColorPalette,
    modifier: Modifier
) {
    val metrics = LumenStepperMetrics
    // Each step but the last is a fixed column whose connector fills the space after its text.
    val textMax = metrics.HorizontalStepWidth - metrics.MarkerSize - metrics.ConnectorMinLength - metrics.ConnectorMargin * 2
    Row(
        modifier = (if (last) Modifier.widthIn(max = metrics.HorizontalStepWidth) else Modifier.width(metrics.HorizontalStepWidth))
            .then(modifier),
        verticalAlignment = Alignment.Top
    ) {
        LumenStepMarker(index, state, colors)
        LumenStepText(
            step,
            state,
            colors,
            if (last) Modifier.weight(1f, fill = false) else Modifier.widthIn(max = textMax)
        )
        if (!last) {
            Box(
                Modifier
                    .weight(1f)
                    .padding(
                        start = metrics.ConnectorMargin,
                        end = metrics.ConnectorMargin,
                        top = metrics.MarkerSize / 2 - metrics.ConnectorWidth / 2
                    )
                    .height(metrics.ConnectorWidth)
                    .background(lumenStepConnectorColor(colors, state), CircleShape)
            )
        }
    }
}

@Composable
private fun LumenStepMarker(index: Int, state: LumenStepState, colors: LumenColorPalette) {
    val style = lumenStepMarkerStyle(colors, state)
    Box(
        modifier = Modifier
            .size(LumenStepperMetrics.MarkerSize)
            .drawBehind {
                style.ring?.let { ring ->
                    drawCircle(ring, radius = size.minDimension / 2 + LumenStepperMetrics.CurrentRing.toPx())
                }
            }
            .background(style.fill, CircleShape)
            .border(LumenStepperMetrics.MarkerBorder, style.border, CircleShape),
        contentAlignment = Alignment.Center
    ) {
        if (style.showsCheck) {
            LumenGlyph(LumenChromeIcons.Check, LumenStepperMetrics.CheckSize, style.content)
        } else {
            Text(
                text = "${index + 1}",
                color = style.content,
                style = lumenTextStyle(13.sp, LumenTypography.BoldWeight, 13.sp)
            )
        }
    }
}

@Composable
private fun LumenStepText(step: LumenStepItem, state: LumenStepState, colors: LumenColorPalette, modifier: Modifier) {
    Column(
        modifier = modifier.padding(start = LumenStepperMetrics.ContentGap, top = 1.dp),
        verticalArrangement = Arrangement.spacedBy(3.dp)
    ) {
        Text(
            text = step.title,
            color = lumenStepTitleColor(colors, state),
            style = lumenTextStyle(15.sp, LumenTypography.SemiboldWeight, 24.sp)
        )
        step.description?.let {
            Text(text = it, color = colors.inkMuted, style = lumenTextStyle(13.sp, lineHeight = 20.sp))
        }
    }
}
