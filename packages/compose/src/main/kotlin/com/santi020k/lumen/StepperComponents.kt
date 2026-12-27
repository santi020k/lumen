package com.santi020k.lumen

import androidx.compose.animation.animateColor
import androidx.compose.animation.core.FiniteAnimationSpec
import androidx.compose.animation.core.Transition
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.updateTransition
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
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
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

/**
 * Milliseconds a step takes to follow a controlled `currentStep` change: the standard duration scaled
 * by the motion intensity, or zero when the user removed animations.
 */
internal fun lumenStepperMotionMillis(reducedMotion: Boolean, intensity: LumenMotionIntensity): Int =
    if (reducedMotion) 0 else intensity.millis(LumenMotionDuration.Standard)

private fun <T> lumenStepSpec(millis: Int): FiniteAnimationSpec<T> = if (millis <= 0) snap() else lumenTween(millis)

/** The scale a check grows from as its step completes. */
private const val LumenStepCheckEnterScale = 0.5f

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
    // Read once for the whole stepper, so long lists don't repeat the lookup per step.
    val motionMillis = lumenStepperMotionMillis(lumenReducedMotion(), LocalLumenMotionIntensity.current)
    val content: @Composable () -> Unit = {
        steps.forEachIndexed { index, step ->
            androidx.compose.runtime.key(step.id) {
                val state = resolveLumenStepState(index, currentStep, steps.size)
                // Only the drawing follows this transition; semantics below read the target state at once.
                // It starts at the first state, so nothing plays on entrance.
                val transition = updateTransition(state, label = "step state")
                val last = index == steps.lastIndex
                // The state is announced, not shown: the marker carries it visually.
                val semantics = Modifier.clearAndSetSemantics {
                    contentDescription = "${index + 1} / ${steps.size}, ${step.title}" +
                        (step.description?.let { ", $it" } ?: "")
                    stateDescription = formatState(state)
                    selected = state == LumenStepState.Current
                }
                if (horizontal) {
                    LumenHorizontalStep(index, step, transition, motionMillis, last, colors, semantics)
                } else {
                    LumenVerticalStep(index, step, transition, motionMillis, last, colors, semantics)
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
    transition: Transition<LumenStepState>,
    motionMillis: Int,
    last: Boolean,
    colors: LumenColorPalette,
    modifier: Modifier
) {
    // Read in the draw phase only, so the rail recolors without recomposing the row.
    val connector = transition.animateColor({ lumenStepSpec(motionMillis) }, label = "step connector") {
        lumenStepConnectorColor(colors, it)
    }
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
                        drawLine(connector.value, Offset(x, top), Offset(x, bottom), width, StrokeCap.Round)
                    }
                }
            }
            .then(modifier)
            .padding(bottom = LumenStepperMetrics.VerticalStepPadding),
        verticalAlignment = Alignment.Top
    ) {
        LumenStepMarker(index, transition, motionMillis, colors)
        LumenStepText(step, transition, motionMillis, colors, Modifier.weight(1f))
    }
}

@Composable
private fun LumenHorizontalStep(
    index: Int,
    step: LumenStepItem,
    transition: Transition<LumenStepState>,
    motionMillis: Int,
    last: Boolean,
    colors: LumenColorPalette,
    modifier: Modifier
) {
    val connector = transition.animateColor({ lumenStepSpec(motionMillis) }, label = "step connector") {
        lumenStepConnectorColor(colors, it)
    }
    val metrics = LumenStepperMetrics
    // Each step but the last is a fixed column whose connector fills the space after its text.
    val textMax = metrics.HorizontalStepWidth - metrics.MarkerSize - metrics.ConnectorMinLength - metrics.ConnectorMargin * 2
    Row(
        modifier = (if (last) Modifier.widthIn(max = metrics.HorizontalStepWidth) else Modifier.width(metrics.HorizontalStepWidth))
            .then(modifier),
        verticalAlignment = Alignment.Top
    ) {
        LumenStepMarker(index, transition, motionMillis, colors)
        LumenStepText(
            step,
            transition,
            motionMillis,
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
                    .drawBehind {
                        drawRoundRect(connector.value, cornerRadius = CornerRadius(size.height / 2))
                    }
            )
        }
    }
}

@Composable
private fun LumenStepMarker(
    index: Int,
    transition: Transition<LumenStepState>,
    motionMillis: Int,
    colors: LumenColorPalette
) {
    // Fill, border and halo are read only while drawing, inside the fixed marker size, so a state
    // change recolors the marker without layout or recomposition.
    val fill = transition.animateColor({ lumenStepSpec(motionMillis) }, label = "step fill") {
        lumenStepMarkerStyle(colors, it).fill
    }
    val border = transition.animateColor({ lumenStepSpec(motionMillis) }, label = "step border") {
        lumenStepMarkerStyle(colors, it).border
    }
    // A step without a halo fades it to transparent brand rather than popping it away.
    val ring = transition.animateColor({ lumenStepSpec(motionMillis) }, label = "step ring") {
        lumenStepMarkerStyle(colors, it).ring ?: colors.brand.copy(alpha = 0f)
    }
    val content by transition.animateColor({ lumenStepSpec(motionMillis) }, label = "step content") {
        lumenStepMarkerStyle(colors, it).content
    }
    val check by transition.animateFloat({ lumenStepSpec(motionMillis) }, label = "step check") {
        if (lumenStepMarkerStyle(colors, it).showsCheck) 1f else 0f
    }
    Box(
        modifier = Modifier
            .size(LumenStepperMetrics.MarkerSize)
            .drawBehind {
                val radius = size.minDimension / 2
                val stroke = LumenStepperMetrics.MarkerBorder.toPx()
                drawCircle(ring.value, radius = radius + LumenStepperMetrics.CurrentRing.toPx())
                drawCircle(fill.value, radius = radius)
                drawCircle(border.value, radius = radius - stroke / 2, style = Stroke(stroke))
            },
        contentAlignment = Alignment.Center
    ) {
        // The number fades out as the check grows in; at rest only one of them is composed.
        if (check < 1f) {
            Text(
                text = "${index + 1}",
                color = content,
                style = lumenTextStyle(13.sp, LumenTypography.BoldWeight, 13.sp),
                modifier = Modifier.graphicsLayer { alpha = 1f - check }
            )
        }
        if (check > 0f) {
            LumenGlyph(
                LumenChromeIcons.Check,
                LumenStepperMetrics.CheckSize,
                content,
                Modifier.graphicsLayer {
                    val scale = LumenStepCheckEnterScale + (1f - LumenStepCheckEnterScale) * check
                    alpha = check
                    scaleX = scale
                    scaleY = scale
                }
            )
        }
    }
}

@Composable
private fun LumenStepText(
    step: LumenStepItem,
    transition: Transition<LumenStepState>,
    motionMillis: Int,
    colors: LumenColorPalette,
    modifier: Modifier
) {
    val title by transition.animateColor({ lumenStepSpec(motionMillis) }, label = "step title") {
        lumenStepTitleColor(colors, it)
    }
    Column(
        modifier = modifier.padding(start = LumenStepperMetrics.ContentGap, top = 1.dp),
        verticalArrangement = Arrangement.spacedBy(3.dp)
    ) {
        Text(
            text = step.title,
            color = title,
            style = lumenTextStyle(15.sp, LumenTypography.SemiboldWeight, 24.sp)
        )
        step.description?.let {
            Text(text = it, color = colors.inkMuted, style = lumenTextStyle(13.sp, lineHeight = 20.sp))
        }
    }
}
