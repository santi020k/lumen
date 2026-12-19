// cspell:words tnum
package com.santi020k.lumen

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.calculatePan
import androidx.compose.foundation.gestures.calculateZoom
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalLocale
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.text.NumberFormat
import java.util.Locale

/** Zoom relative to fit, with x/y bounded to fractions of the pan extent. */
data class LumenMediaViewportValue(val zoom: Float = 1f, val x: Float = 0f, val y: Float = 0f) {
    fun normalized(maxZoom: Float = 4f): LumenMediaViewportValue {
        val limit = if (maxZoom.isFinite()) maxZoom.coerceIn(1f, 16f) else 4f
        val scale = if (zoom.isFinite()) zoom.coerceIn(1f, limit) else 1f
        return LumenMediaViewportValue(scale,
            if (scale == 1f || !x.isFinite()) 0f else x.coerceIn(-1f, 1f),
            if (scale == 1f || !y.isFinite()) 0f else y.coerceIn(-1f, 1f))
    }

    fun applying(action: LumenMediaViewportAction, maxZoom: Float = 4f): LumenMediaViewportValue {
        val current = normalized(maxZoom)
        return when (action) {
            LumenMediaViewportAction.ZoomIn -> current.copy(zoom = current.zoom + 0.25f)
            LumenMediaViewportAction.ZoomOut -> current.copy(zoom = current.zoom - 0.25f)
            LumenMediaViewportAction.Fit -> LumenMediaViewportValue()
            LumenMediaViewportAction.Left -> current.copy(x = current.x - 0.25f)
            LumenMediaViewportAction.Right -> current.copy(x = current.x + 0.25f)
            LumenMediaViewportAction.Up -> current.copy(y = current.y - 0.25f)
            LumenMediaViewportAction.Down -> current.copy(y = current.y + 0.25f)
        }.normalized(maxZoom)
    }

    fun panning(dx: Float, dy: Float, width: Float, height: Float, maxZoom: Float = 4f): LumenMediaViewportValue {
        val current = normalized(maxZoom)
        val extent = (current.zoom - 1f) / 2f
        if (extent == 0f || !width.isFinite() || !height.isFinite() || width <= 0f || height <= 0f) return current
        return current.copy(
            x = current.x + if (dx.isFinite()) dx / width / extent else 0f,
            y = current.y + if (dy.isFinite()) dy / height / extent else 0f
        ).normalized(maxZoom)
    }
}

enum class LumenMediaViewportAction { ZoomIn, ZoomOut, Fit, Left, Right, Up, Down }

data class LumenMediaViewportLabels(
    val zoomIn: String = "Zoom in", val zoomOut: String = "Zoom out", val fit: String = "Fit to view",
    val left: String = "Pan left", val right: String = "Pan right", val up: String = "Pan up", val down: String = "Pan down"
) {
    fun label(action: LumenMediaViewportAction): String = when (action) {
        LumenMediaViewportAction.ZoomIn -> zoomIn
        LumenMediaViewportAction.ZoomOut -> zoomOut
        LumenMediaViewportAction.Fit -> fit
        LumenMediaViewportAction.Left -> left
        LumenMediaViewportAction.Right -> right
        LumenMediaViewportAction.Up -> up
        LumenMediaViewportAction.Down -> down
    }
}

@Composable
fun LumenMediaViewport(
    label: String, value: LumenMediaViewportValue, onValueChange: (LumenMediaViewportValue) -> Unit,
    modifier: Modifier = Modifier, maxZoom: Float = 4f, aspectRatio: Float = 16f / 9f, enabled: Boolean = true,
    labels: LumenMediaViewportLabels = LumenMediaViewportLabels(), locale: Locale = LocalLocale.current.platformLocale,
    content: @Composable () -> Unit
) {
    val current = value.normalized(maxZoom)
    val latestValue by rememberUpdatedState(current)
    val latestCallback by rememberUpdatedState(onValueChange)
    var size by remember { mutableStateOf(IntSize.Zero) }
    val ratio = aspectRatio.takeIf { it.isFinite() && it in 0.1f..10f } ?: 16f / 9f
    val zoomLabel = NumberFormat.getPercentInstance(locale).format(current.zoom.toDouble())
    Column(modifier, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        Box(Modifier.fillMaxWidth().aspectRatio(ratio).clip(RoundedCornerShape(LumenRadius.Lg))
            .onSizeChanged { size = it }
            .pointerInput(enabled, maxZoom) {
                if (enabled) awaitEachGesture {
                    awaitFirstDown(requireUnconsumed = false)
                    do {
                        val event = awaitPointerEvent()
                        val inspecting = latestValue.zoom > 1f || event.changes.count { it.pressed } > 1
                        if (inspecting && event.changes.none { it.isConsumed }) {
                            val pan = event.calculatePan()
                            val zoomed = latestValue.copy(zoom = latestValue.zoom * event.calculateZoom()).normalized(maxZoom)
                            latestCallback(zoomed.panning(pan.x, pan.y, size.width.toFloat(), size.height.toFloat(), maxZoom))
                            event.changes.forEach { it.consume() }
                        }
                    } while (event.changes.any { it.pressed })
                }
            }) {
            Box(Modifier.fillMaxSize().graphicsLayer {
                scaleX = current.zoom
                scaleY = current.zoom
                translationX = current.x * (current.zoom - 1f) * size.width / 2f
                translationY = current.y * (current.zoom - 1f) * size.height / 2f
            }) { content() }
        }
        Text(label)
        Text(zoomLabel, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
        FlowRow(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
            LumenMediaViewportAction.entries.forEach { action ->
                val next = current.applying(action, maxZoom)
                LumenButton(onClick = { onValueChange(next) }, intent = LumenButtonIntent.Secondary,
                    enabled = enabled && next != current) { Text(labels.label(action)) }
            }
        }
    }
}

enum class LumenMediaThumbnailState { Ready, Loading, Error }

/** A thumbnail's default width, as the web's 9 rem tile. */
internal val LumenMediaThumbnailSize: Dp = 144.dp

/** The inset of a thumbnail's media inside its pressable tile. */
internal val LumenMediaThumbnailInset: Dp = 4.dp

/** The check badge and order chip size, and their inset from the media's corners. */
internal val LumenMediaBadgeSize: Dp = 22.dp
internal val LumenMediaBadgeInset: Dp = 6.dp

/** A failed preview fades its media, as the web's 0.55 opacity. */
internal const val LumenMediaErrorOpacity: Float = 0.55f

/** The surface share behind the order chip and state pill, as the web's 92 % surface. */
internal const val LumenMediaChipSurfaceOpacity: Float = 0.92f

/**
 * A photo-picker tile: the media is the surface. Selection draws an inset brand ring and a brand
 * check badge at the top start; an [order] shows in a surface chip at the top end; the caption is
 * one line. Loading and failed tiles keep their size and show [stateLabel] over the media, so tiles
 * in a row stay the same height.
 */
@Composable
fun LumenMediaThumbnail(
    label: String, selected: Boolean, onSelectionChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier, order: Int? = null, enabled: Boolean = true,
    state: LumenMediaThumbnailState = LumenMediaThumbnailState.Ready, stateLabel: String = if (state == LumenMediaThumbnailState.Loading) "Loading" else "Unavailable",
    content: @Composable () -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    val ready = state == LumenMediaThumbnailState.Ready
    val interactive = enabled && ready
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val tileShape = lumenScopedShape(LumenSurfaceRadius.Md)
    val mediaShape = lumenScopedShape(LumenSurfaceRadius.Sm)
    Column(
        modifier
            .width(LumenMediaThumbnailSize)
            .clip(tileShape)
            .background(if (pressed && interactive) colors.surfaceMuted else Color.Transparent)
            .lumenFocusRing(focused, colors.brand, tileShape)
            .clickable(interactionSource = interaction, indication = null, enabled = interactive, role = Role.Button) {
                if (interactive) onSelectionChange(!selected)
            }
            .semantics { this.selected = selected; contentDescription = label }
            .alpha(if (enabled) 1f else LumenControlMetrics.DisabledOpacity)
            .padding(LumenMediaThumbnailInset),
        verticalArrangement = Arrangement.spacedBy(6.dp)
    ) {
        Box(
            Modifier
                .fillMaxWidth()
                .aspectRatio(1f)
                .clip(mediaShape)
                .background(colors.surfaceMuted)
                .border(1.dp, colors.ink.copy(alpha = 0.08f), mediaShape)
        ) {
            Box(Modifier.fillMaxSize().alpha(if (state == LumenMediaThumbnailState.Error) LumenMediaErrorOpacity else 1f)) { content() }
            if (selected) {
                // An inset brand ring with a thin surface ring inside it, as the web draws selection.
                Box(Modifier.matchParentSize().border(2.dp, colors.brand, mediaShape).padding(2.dp)
                    .border(2.dp, colors.surface.copy(alpha = 0.85f), mediaShape))
                Box(
                    Modifier
                        .align(Alignment.TopStart)
                        .padding(LumenMediaBadgeInset - 2.dp)
                        .size(LumenMediaBadgeSize + 4.dp)
                        .background(colors.surface, CircleShape)
                        .padding(2.dp)
                        .background(colors.brand, CircleShape),
                    contentAlignment = Alignment.Center
                ) { LumenGlyph(LumenChromeIcons.Check, 14.dp, colors.onBrand) }
            }
            if (order != null && order > 0) {
                Box(
                    Modifier
                        .align(Alignment.TopEnd)
                        .padding(LumenMediaBadgeInset)
                        .lumenDepth(lumenScopedDepth(LumenShadowLevel.Sm), CircleShape)
                        .heightIn(min = LumenMediaBadgeSize)
                        .widthIn(min = LumenMediaBadgeSize)
                        .background(colors.surface.copy(alpha = LumenMediaChipSurfaceOpacity), CircleShape)
                        .padding(horizontal = 6.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Text(order.toString(), color = colors.ink, maxLines = 1,
                        style = lumenTextStyle(12.sp, LumenTypography.SemiboldWeight, 12.sp).copy(fontFeatureSettings = "tnum"))
                }
            }
            if (!ready) {
                Row(
                    Modifier
                        .align(Alignment.Center)
                        .padding(LumenSpacing.Sm)
                        .background(colors.surface.copy(alpha = LumenMediaChipSurfaceOpacity), lumenScopedShape(LumenSurfaceRadius.Sm))
                        .padding(horizontal = LumenSpacing.Sm, vertical = LumenSpacing.Xs),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    if (state == LumenMediaThumbnailState.Loading) LumenSpinner(Modifier.size(14.dp), label = stateLabel)
                    else LumenGlyph(LumenChromeIcons.ImageOff, 14.dp, colors.inkMuted)
                    Text(stateLabel, color = colors.inkSoft, maxLines = 2, overflow = TextOverflow.Ellipsis,
                        style = lumenTextStyle(12.sp, lineHeight = 16.sp))
                }
            }
        }
        Text(label, Modifier.padding(horizontal = 2.dp), color = colors.ink, maxLines = 1, overflow = TextOverflow.Ellipsis,
            style = lumenTextStyle(13.sp, LumenTypography.MediumWeight, 20.sp))
    }
}

/**
 * A row of thumbnails under a heading: [label] at the start and the [selectionLabel] count in muted
 * tabular figures at the end, announced politely as it changes. The row scrolls sideways.
 */
@Composable
fun LumenMediaFilmstrip(label: String, selectionLabel: String, modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    val colors = LocalLumenTheme.current.colors
    Column(modifier, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalAlignment = Alignment.CenterVertically) {
            Text(label, Modifier.weight(1f).semantics { heading() }, color = colors.ink,
                style = lumenTextStyle(LumenTypography.SmSize, LumenTypography.SemiboldWeight, 20.sp))
            Text(selectionLabel, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite }, color = colors.inkMuted,
                style = lumenTextStyle(13.sp, lineHeight = 20.sp).copy(fontFeatureSettings = "tnum"))
        }
        Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) { content() }
    }
}
