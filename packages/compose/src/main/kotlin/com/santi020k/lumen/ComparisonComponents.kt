package com.santi020k.lumen

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalLocale
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import java.text.NumberFormat
import java.util.Locale

internal fun normalizeLumenComparisonValue(value: Float): Float =
    if (value.isFinite()) value.coerceIn(0f, 1f) else 0.5f

internal fun normalizeLumenComparisonRatio(value: Float): Float =
    value.takeIf { it.isFinite() && it in 0.1f..10f } ?: 16f / 9f

enum class LumenImageComparisonMode { Reveal, SideBySide, Before, After }

/** Painter-owned images and a native adjustable slider; value is the visible after fraction. */
@Composable
fun LumenImageComparison(
    label: String,
    before: Painter,
    after: Painter,
    value: Float,
    onValueChange: (Float) -> Unit,
    modifier: Modifier = Modifier,
    beforeLabel: String = "Before",
    afterLabel: String = "After",
    aspectRatio: Float = 16f / 9f,
    fit: LumenImageFit = LumenImageFit.Cover,
    locale: Locale = LocalLocale.current.platformLocale,
    enabled: Boolean = true,
    mode: LumenImageComparisonMode = LumenImageComparisonMode.Reveal
) {
    val position = normalizeLumenComparisonValue(value)
    val ratio = normalizeLumenComparisonRatio(aspectRatio)
    val percentage = NumberFormat.getPercentInstance(locale).format(position.toDouble())
    val colors = LocalLumenTheme.current.colors
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        if (mode == LumenImageComparisonMode.Reveal) {
            val frameShape = lumenScopedShape(LumenSurfaceRadius.Md)
            Box(modifier = Modifier.fillMaxWidth().aspectRatio(ratio).clip(frameShape).background(colors.surfaceMuted)
                .border(lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp), lumenSurfaceLine(), frameShape)) {
                LumenImage(before, label = null, modifier = Modifier.fillMaxSize(), fit = fit, radius = LumenImageRadius.None)
                Box(modifier = Modifier.fillMaxSize().drawWithContent {
                    clipRect(
                        left = if (rtl) size.width * (1f - position) else 0f,
                        right = if (rtl) size.width else size.width * position
                    ) { this@drawWithContent.drawContent() }
                }) {
                    LumenImage(after, label = null, modifier = Modifier.fillMaxSize(), fit = fit, radius = LumenImageRadius.None)
                }
                // A 2 dp surface divider with a faint ink edge, as the web draws it.
                Canvas(modifier = Modifier.fillMaxSize()) {
                    val x = size.width * (if (rtl) 1f - position else position)
                    val width = LumenComparisonDividerWidth.toPx()
                    drawLine(colors.ink.copy(alpha = 0.2f), Offset(x, 0f), Offset(x, size.height), strokeWidth = width + 2.dp.toPx())
                    drawLine(colors.surface, Offset(x, 0f), Offset(x, size.height), strokeWidth = width)
                }
                BoxWithConstraints(Modifier.fillMaxSize()) {
                    val x = maxWidth * position - LumenComparisonHandleSize / 2
                    Box(
                        Modifier
                            .align(Alignment.CenterStart)
                            .offset(x = x)
                            .size(LumenComparisonHandleSize)
                            .lumenDepth(lumenScopedDepth(LumenShadowLevel.Md), CircleShape)
                            .background(colors.surface, CircleShape)
                            .border(1.dp, colors.line, CircleShape)
                            .clearAndSetSemantics {},
                        contentAlignment = Alignment.Center
                    ) { LumenGlyph(LumenChromeIcons.ChevronsLeftRight, 16.dp, colors.ink) }
                }
            }
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text(afterLabel, color = colors.inkSoft, style = lumenTextStyle(13.sp, lineHeight = 18.sp))
                Text(beforeLabel, color = colors.inkSoft, style = lumenTextStyle(13.sp, lineHeight = 18.sp))
            }
            Text(label, color = colors.ink, style = lumenTextStyle(LumenTypography.SmSize, LumenTypography.SemiboldWeight, 20.sp))
            LumenComparisonSlider(position, enabled, label, "$afterLabel $percentage") { onValueChange(normalizeLumenComparisonValue(it)) }
        } else {
            Text(label)
            if (mode == LumenImageComparisonMode.SideBySide) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                    LumenComparisonPreview(before, beforeLabel, ratio, fit, Modifier.weight(1f))
                    LumenComparisonPreview(after, afterLabel, ratio, fit, Modifier.weight(1f))
                }
            } else if (mode == LumenImageComparisonMode.Before) {
                LumenComparisonPreview(before, beforeLabel, ratio, fit, Modifier.fillMaxWidth())
            } else {
                LumenComparisonPreview(after, afterLabel, ratio, fit, Modifier.fillMaxWidth())
            }
        }

    }
}

/** The divider between the two images and the round handle on it. */
internal val LumenComparisonDividerWidth: Dp = 2.dp
internal val LumenComparisonHandleSize: Dp = 36.dp

/** The comparison slider track: brand up to the value over a strong-surface rest, 4 dp tall. */
internal val LumenComparisonTrackHeight: Dp = 4.dp
internal val LumenComparisonThumbSize: Dp = 20.dp

/**
 * A continuous slider without stop indicators: a brand active track and thumb over a
 * strong-surface track, as the web range input with a brand accent.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun LumenComparisonSlider(position: Float, enabled: Boolean, label: String, state: String, onValueChange: (Float) -> Unit) {
    val colors = LocalLumenTheme.current.colors
    val interaction = remember { MutableInteractionSource() }
    val active = if (enabled) colors.brand else colors.inkMuted
    val slider = remember { SliderState(position) }
    slider.value = position
    Slider(
        state = slider,
        onValueChange = { if (enabled) onValueChange(it) },
        enabled = enabled,
        interactionSource = interaction,
        modifier = Modifier.fillMaxWidth().semantics {
            contentDescription = label
            stateDescription = state
        },
        thumb = {
            Box(
                Modifier
                    .size(LumenComparisonThumbSize)
                    .lumenDepth(lumenScopedDepth(LumenShadowLevel.Sm), CircleShape)
                    .background(colors.surface, CircleShape)
                    .padding(2.dp)
                    .background(active, CircleShape)
            )
        },
        track = {
            val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
            Canvas(Modifier.fillMaxWidth().height(LumenComparisonTrackHeight)) {
                val radius = CornerRadius(size.height / 2, size.height / 2)
                drawRoundRect(colors.surfaceStrong, cornerRadius = radius)
                val filled = size.width * position
                drawRoundRect(active, topLeft = Offset(if (rtl) size.width - filled else 0f, 0f),
                    size = Size(filled, size.height), cornerRadius = radius)
            }
        }
    )
}

@Composable
private fun LumenComparisonPreview(painter: Painter, label: String, ratio: Float, fit: LumenImageFit, modifier: Modifier) {
    Column(modifier, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
        LumenImage(painter, label = null, modifier = Modifier.fillMaxWidth().aspectRatio(ratio), fit = fit)
        Text(label)
    }
}
