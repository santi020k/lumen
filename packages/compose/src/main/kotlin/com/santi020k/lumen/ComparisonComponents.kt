package com.santi020k.lumen

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.focusable
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.text.style.TextOverflow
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

/** The visible-after fraction under a touch at [x]. After fills from the leading edge. */
internal fun lumenComparisonPositionAt(x: Float, width: Float, rtl: Boolean): Float {
    if (!width.isFinite() || width <= 0f || !x.isFinite()) return 0.5f
    val shown = (x / width).coerceIn(0f, 1f)
    return if (rtl) 1f - shown else shown
}

/** Right and up arrows move the divider right or increase the value; right-to-left mirrors the horizontal arrows. */
internal fun lumenComparisonArrowIncreases(key: Key, rtl: Boolean): Boolean? = when (key) {
    Key.DirectionRight -> !rtl
    Key.DirectionLeft -> rtl
    Key.DirectionUp -> true
    Key.DirectionDown -> false
    else -> null
}

/** One key press moves one percent and one assistive adjustment moves five percent. */
internal const val LumenComparisonKeyStep: Float = 0.01f
internal const val LumenComparisonAdjustmentStep: Float = 0.05f

enum class LumenImageComparisonMode { Reveal, SideBySide, Before, After }

/** How the reveal stage meets its container. */
enum class LumenImageComparisonStage {
    /** The muted backing, theme radius and card hairline. */
    Framed,

    /** Edge-to-edge media without radius, hairline or backing, for photo editors. The aspect ratio stays. */
    FullBleed
}

/** Where the before and after labels sit. */
enum class LumenImageComparisonLabelPlacement {
    /** A row under the stage. */
    Below,

    /** Chips over the top corners of the stage: after on the start side, before on the end side. */
    Overlay
}

/** What the reveal handle does. */
enum class LumenImageComparisonHandle {
    /** The handle only shows the divider; the slider below is the control. */
    Decorative,

    /**
     * The stage follows horizontal drags and taps, the handle is the adjustable accessibility node and
     * keyboard target, and the slider below is removed.
     */
    Interactive
}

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
    LumenImageComparison(label, before, after, value, onValueChange, LumenImageComparisonStage.Framed, modifier,
        beforeLabel, afterLabel, aspectRatio, fit, locale, enabled, mode)
}

/**
 * The photo-editor comparison. [stage] opts in to full-bleed media, [labelPlacement] to overlay labels,
 * and [handle] to dragging the divider directly with an adjustable, keyboard-reachable handle.
 * [onEditingCompleted] runs once per drag, tap, key press, slider edit or assistive adjustment that
 * changed the value, with the value before it began and the final value; register one undo entry there.
 */
@Composable
fun LumenImageComparison(
    label: String,
    before: Painter,
    after: Painter,
    value: Float,
    onValueChange: (Float) -> Unit,
    stage: LumenImageComparisonStage,
    modifier: Modifier = Modifier,
    beforeLabel: String = "Before",
    afterLabel: String = "After",
    aspectRatio: Float = 16f / 9f,
    fit: LumenImageFit = LumenImageFit.Cover,
    locale: Locale = LocalLocale.current.platformLocale,
    enabled: Boolean = true,
    mode: LumenImageComparisonMode = LumenImageComparisonMode.Reveal,
    labelPlacement: LumenImageComparisonLabelPlacement = LumenImageComparisonLabelPlacement.Below,
    handle: LumenImageComparisonHandle = LumenImageComparisonHandle.Decorative,
    onEditingCompleted: ((before: Float, after: Float) -> Unit)? = null
) {
    val position = normalizeLumenComparisonValue(value)
    val ratio = normalizeLumenComparisonRatio(aspectRatio)
    val percentage = NumberFormat.getPercentInstance(locale).format(position.toDouble())
    val state = "$afterLabel $percentage"
    val colors = LocalLumenTheme.current.colors
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val fullBleed = stage == LumenImageComparisonStage.FullBleed
    val interactive = handle == LumenImageComparisonHandle.Interactive
    val editing = remember { LumenComparisonEditing() }
    editing.position = position
    editing.onValueChange = onValueChange
    editing.onEditingCompleted = onEditingCompleted
    DisposableEffect(editing) { onDispose { editing.finish() } }
    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        if (mode == LumenImageComparisonMode.Reveal) {
            val frameShape = lumenScopedShape(LumenSurfaceRadius.Md)
            val frame = if (fullBleed) {
                Modifier.clipToBounds()
            } else {
                Modifier.clip(frameShape).background(colors.surfaceMuted)
                    .border(lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp), lumenSurfaceLine(), frameShape)
            }
            Box(modifier = Modifier.fillMaxWidth().aspectRatio(ratio).then(frame)
                .then(if (interactive) Modifier.lumenComparisonDrag(enabled, rtl, editing) else Modifier)) {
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
                if (labelPlacement == LumenImageComparisonLabelPlacement.Overlay) {
                    Row(
                        Modifier.fillMaxWidth().align(Alignment.TopCenter).padding(LumenSpacing.Sm).clearAndSetSemantics {},
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Top
                    ) {
                        LumenComparisonOverlayLabel(afterLabel, Modifier.weight(1f, fill = false))
                        LumenComparisonOverlayLabel(beforeLabel, Modifier.weight(1f, fill = false).padding(start = LumenSpacing.Sm))
                    }
                }
                BoxWithConstraints(Modifier.fillMaxSize()) {
                    val x = maxWidth * position - LumenComparisonHandleSize / 2
                    LumenComparisonHandle(
                        modifier = Modifier.align(Alignment.CenterStart).offset(x = x),
                        interactive = interactive,
                        enabled = enabled,
                        label = label,
                        state = state,
                        position = position,
                        rtl = rtl,
                        editing = editing
                    )
                }
            }
            if (labelPlacement == LumenImageComparisonLabelPlacement.Below) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text(afterLabel, color = colors.inkSoft, style = lumenTextStyle(13.sp, lineHeight = 18.sp))
                    Text(beforeLabel, color = colors.inkSoft, style = lumenTextStyle(13.sp, lineHeight = 18.sp))
                }
            }
            Text(label, color = colors.ink, style = lumenTextStyle(LumenTypography.SmSize, LumenTypography.SemiboldWeight, 20.sp))
            if (!interactive) {
                LumenComparisonSlider(position, enabled, label, state, onFinished = editing::finish) {
                    editing.change(normalizeLumenComparisonValue(it))
                }
            }
        } else {
            Text(label)
            if (mode == LumenImageComparisonMode.SideBySide) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                    LumenComparisonPreview(before, beforeLabel, ratio, fit, fullBleed, Modifier.weight(1f))
                    LumenComparisonPreview(after, afterLabel, ratio, fit, fullBleed, Modifier.weight(1f))
                }
            } else if (mode == LumenImageComparisonMode.Before) {
                LumenComparisonPreview(before, beforeLabel, ratio, fit, fullBleed, Modifier.fillMaxWidth())
            } else {
                LumenComparisonPreview(after, afterLabel, ratio, fit, fullBleed, Modifier.fillMaxWidth())
            }
        }

    }
}

/** Groups comparison changes into single edits. Updated on every composition. */
internal class LumenComparisonEditing {
    private val session = LumenSliderEditSession()
    var position: Float = 0.5f
    var onValueChange: (Float) -> Unit = {}
    var onEditingCompleted: ((Float, Float) -> Unit)? = null

    fun change(next: Float) {
        val target = normalizeLumenComparisonValue(next)
        session.change(position, target)
        onValueChange(target)
    }

    fun finish() {
        session.finish()?.let { (start, end) -> onEditingCompleted?.invoke(start, end) }
    }

    /** One key press or assistive adjustment is one complete edit. */
    fun adjust(next: Float) {
        change(next)
        finish()
    }
}

/** Drags and taps anywhere on the stage move the divider. Vertical drags keep scrolling the page. */
private fun Modifier.lumenComparisonDrag(enabled: Boolean, rtl: Boolean, editing: LumenComparisonEditing): Modifier =
    if (!enabled) this else pointerInput(rtl, editing) {
        detectTapGestures { offset -> editing.adjust(lumenComparisonPositionAt(offset.x, size.width.toFloat(), rtl)) }
    }.pointerInput(rtl, editing) {
        detectHorizontalDragGestures(
            onDragStart = { offset -> editing.change(lumenComparisonPositionAt(offset.x, size.width.toFloat(), rtl)) },
            onDragEnd = { editing.finish() },
            onDragCancel = { editing.finish() }
        ) { change, _ ->
            change.consume()
            editing.change(lumenComparisonPositionAt(change.position.x, size.width.toFloat(), rtl))
        }
    }

/**
 * The round handle on the divider. Decorative by default; as the interactive handle, it is the
 * adjustable node with the slider's label and value and a focusable arrow-key target.
 */
@Composable
private fun LumenComparisonHandle(
    modifier: Modifier,
    interactive: Boolean,
    enabled: Boolean,
    label: String,
    state: String,
    position: Float,
    rtl: Boolean,
    editing: LumenComparisonEditing
) {
    val colors = LocalLumenTheme.current.colors
    var focused by remember { mutableStateOf(false) }
    val currentPosition by rememberUpdatedState(position)
    val access = if (interactive) {
        Modifier
            .onFocusChanged { focused = it.isFocused }
            .onKeyEvent { event ->
                val increases = lumenComparisonArrowIncreases(event.key, rtl)
                if (!enabled || event.type != KeyEventType.KeyDown || increases == null) return@onKeyEvent false
                editing.adjust(currentPosition + if (increases) LumenComparisonKeyStep else -LumenComparisonKeyStep)
                true
            }
            .focusable(enabled)
            .clearAndSetSemantics {
                contentDescription = label
                stateDescription = state
                progressBarRangeInfo = ProgressBarRangeInfo(position, 0f..1f, steps = (1f / LumenComparisonAdjustmentStep).toInt() - 1)
                if (enabled) {
                    setProgress { target -> editing.adjust(target); true }
                } else {
                    disabled()
                }
            }
    } else {
        Modifier.clearAndSetSemantics {}
    }
    Box(
        modifier
            .size(LumenComparisonHandleSize)
            .lumenDepth(lumenScopedDepth(LumenShadowLevel.Md), CircleShape)
            .background(colors.surface, CircleShape)
            .border(if (focused && enabled) 2.dp else 1.dp, if (focused && enabled) colors.brand else colors.line, CircleShape)
            .then(access),
        contentAlignment = Alignment.Center
    ) { LumenGlyph(LumenChromeIcons.ChevronsLeftRight, 16.dp, colors.ink) }
}

/** A surface chip that stays legible over any photo. */
@Composable
private fun LumenComparisonOverlayLabel(text: String, modifier: Modifier) {
    val colors = LocalLumenTheme.current.colors
    Text(
        text,
        modifier = modifier
            .background(colors.surface.copy(alpha = LumenComparisonOverlayLabelAlpha), RoundedCornerShape(percent = 50))
            .padding(horizontal = LumenSpacing.Sm, vertical = LumenSpacing.Xs),
        color = colors.ink,
        style = lumenTextStyle(12.sp, lineHeight = 16.sp),
        maxLines = 1,
        overflow = TextOverflow.Ellipsis
    )
}

/** The divider between the two images and the round handle on it. */
internal val LumenComparisonDividerWidth: Dp = 2.dp
internal val LumenComparisonHandleSize: Dp = 36.dp

/** Overlay label chips use the surface at this opacity. */
internal const val LumenComparisonOverlayLabelAlpha: Float = 0.88f

/** The comparison slider track: brand up to the value over a strong-surface rest, 4 dp tall. */
internal val LumenComparisonTrackHeight: Dp = 4.dp
internal val LumenComparisonThumbSize: Dp = 20.dp

/**
 * A continuous slider without stop indicators: a brand active track and thumb over a
 * strong-surface track, as the web range input with a brand accent.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun LumenComparisonSlider(
    position: Float,
    enabled: Boolean,
    label: String,
    state: String,
    onFinished: () -> Unit,
    onValueChange: (Float) -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    val interaction = remember { MutableInteractionSource() }
    val active = if (enabled) colors.brand else colors.inkMuted
    val slider = remember { SliderState(position) }
    slider.value = position
    Slider(
        state = slider,
        onValueChangeFinished = { if (enabled) onFinished() },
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
private fun LumenComparisonPreview(painter: Painter, label: String, ratio: Float, fit: LumenImageFit, fullBleed: Boolean, modifier: Modifier) {
    Column(modifier, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
        LumenImage(painter, label = null, modifier = Modifier.fillMaxWidth().aspectRatio(ratio), fit = fit,
            radius = if (fullBleed) LumenImageRadius.None else LumenImageRadius.Lg)
        Text(label)
    }
}
