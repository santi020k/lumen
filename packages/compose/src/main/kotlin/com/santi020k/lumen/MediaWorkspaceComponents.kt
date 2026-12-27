// cspell:words tnum
package com.santi020k.lumen

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.calculatePan
import androidx.compose.foundation.gestures.calculateZoom
import androidx.compose.foundation.gestures.detectTapGestures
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
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalLocale
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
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

    /**
     * The double-tap step: a zoomed view returns to fit, and a fitted view zooms to [zoom] while
     * keeping the tapped point under the finger. Points are in stage pixels at fit.
     */
    fun togglingZoom(tapX: Float, tapY: Float, width: Float, height: Float, zoom: Float = 2f, maxZoom: Float = 4f): LumenMediaViewportValue {
        val current = normalized(maxZoom)
        if (current.zoom > 1f) return LumenMediaViewportValue()
        val scale = LumenMediaViewportValue(if (zoom.isFinite()) zoom else 2f).normalized(maxZoom).zoom
        if (scale <= 1f) return current
        fun anchor(point: Float, length: Float): Float =
            if (point.isFinite() && length.isFinite() && length > 0f) 1f - 2f * point / length else 0f
        return LumenMediaViewportValue(scale, anchor(tapX, width), anchor(tapY, height)).normalized(maxZoom)
    }
}

/** A composition guide drawn over the stage. It stays fixed while the media zooms and pans. */
enum class LumenMediaViewportGrid {
    None, Thirds, Quarters, Golden;

    /** Where the guide lines sit, as fractions of the stage width and height. */
    val fractions: List<Float>
        get() = when (this) {
            None -> emptyList()
            Thirds -> listOf(1f / 3f, 2f / 3f)
            Quarters -> listOf(0.25f, 0.5f, 0.75f)
            // 1 / φ² and 1 / φ.
            Golden -> listOf((3f - kotlin.math.sqrt(5f)) / 2f, (kotlin.math.sqrt(5f) - 1f) / 2f)
        }
}

/** Grid guides: a 1 dp surface line over a 3 dp ink halo, so they read on light and dark media. */
internal const val LumenMediaGridLineAlpha: Float = 0.72f
internal const val LumenMediaGridHaloAlpha: Float = 0.18f

/** The guide positions in pixels along a stage side; values outside the stage are dropped. */
internal fun lumenMediaGridOffsets(fractions: List<Float>, length: Float): List<Float> =
    fractions.filter { it.isFinite() && it > 0f && it < 1f }.map { it * length }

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
) = LumenMediaViewport(label, value, onValueChange, modifier, maxZoom, aspectRatio, enabled, labels, locale,
    grid = LumenMediaViewportGrid.None, content = content)

/**
 * The application owns media loading and the viewport value. Zoom is relative to fit. Double-tapping
 * the stage toggles between fit and [doubleTapZoom] around the tapped point while pinch and pan keep
 * working; TalkBack reaches the same step through the [toggleZoomLabel] custom action. An optional
 * [grid] draws a fixed composition guide over the stage.
 */
@Composable
fun LumenMediaViewport(
    label: String, value: LumenMediaViewportValue, onValueChange: (LumenMediaViewportValue) -> Unit,
    modifier: Modifier = Modifier, maxZoom: Float = 4f, aspectRatio: Float = 16f / 9f, enabled: Boolean = true,
    labels: LumenMediaViewportLabels = LumenMediaViewportLabels(), locale: Locale = LocalLocale.current.platformLocale,
    grid: LumenMediaViewportGrid = LumenMediaViewportGrid.None, doubleTapZoom: Float = 2f, toggleZoomLabel: String = stringResource(R.string.lumen_toggle_zoom),
    content: @Composable () -> Unit
) {
    val colors = LocalLumenTheme.current.colors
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
            }
            // Inner to the pinch and pan handler, so it sees each tap first; a drag that the handler
            // consumes cancels the tap, and pinch and pan keep their own events.
            .pointerInput(enabled, maxZoom, doubleTapZoom) {
                if (enabled) detectTapGestures(onDoubleTap = { tap ->
                    latestCallback(latestValue.togglingZoom(tap.x, tap.y, size.width.toFloat(), size.height.toFloat(), doubleTapZoom, maxZoom))
                })
            }
            .semantics {
                contentDescription = label
                stateDescription = zoomLabel
                if (enabled) customActions = listOf(CustomAccessibilityAction(toggleZoomLabel) {
                    onValueChange(current.togglingZoom(0.5f, 0.5f, 1f, 1f, doubleTapZoom, maxZoom))
                    true
                })
            }) {
            Box(Modifier.fillMaxSize().graphicsLayer {
                scaleX = current.zoom
                scaleY = current.zoom
                translationX = current.x * (current.zoom - 1f) * size.width / 2f
                translationY = current.y * (current.zoom - 1f) * size.height / 2f
            }) { content() }
            if (grid != LumenMediaViewportGrid.None) {
                val fractions = grid.fractions
                Canvas(Modifier.matchParentSize()) {
                    val line = colors.surface.copy(alpha = LumenMediaGridLineAlpha)
                    val halo = colors.ink.copy(alpha = LumenMediaGridHaloAlpha)
                    val xs = lumenMediaGridOffsets(fractions, this.size.width)
                    val ys = lumenMediaGridOffsets(fractions, this.size.height)
                    for ((color, width) in listOf(halo to 3.dp.toPx(), line to 1.dp.toPx())) {
                        xs.forEach { drawLine(color, Offset(it, 0f), Offset(it, this.size.height), width) }
                        ys.forEach { drawLine(color, Offset(0f, it), Offset(this.size.width, it), width) }
                    }
                }
            }
        }
        // The stage already carries the label for accessibility services.
        Text(label, Modifier.clearAndSetSemantics {})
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
 * A short score drawn as a badge at the bottom start of a thumbnail's media, such as a rating or an
 * aesthetic score. [accessibilityLabel] is the spoken form; an empty one falls back to [text].
 */
@Immutable
data class LumenMediaThumbnailScore(
    val text: String,
    val accessibilityLabel: String = text,
    val tone: LumenBadgeTone = LumenBadgeTone.Neutral,
    val variant: LumenBadgeVariant = LumenBadgeVariant.Soft
)

/**
 * A contextual thumbnail action. Actions open from a visible "more" trigger on the media and are
 * listed as TalkBack custom actions of the tile. Disabled actions stay visible in the menu.
 */
class LumenMediaThumbnailAction(
    val id: String,
    val label: String,
    val icon: LumenIconResource? = null,
    val destructive: Boolean = false,
    val enabled: Boolean = true,
    val onClick: () -> Unit
)

/** The visible "more" trigger: a 26 dp surface disc inside a 48 dp target. */
internal val LumenMediaActionSize: Dp = 26.dp

/** The tile's spoken name: its label, then the spoken score when there is one. */
internal fun lumenMediaThumbnailDescription(label: String, score: LumenMediaThumbnailScore?): String {
    val spoken = score?.takeIf { it.text.isNotEmpty() }?.let { it.accessibilityLabel.ifEmpty { it.text } }
    return if (spoken.isNullOrEmpty()) label else "$label, $spoken"
}

/** The actions TalkBack lists: enabled ones only, since custom actions can't be disabled. */
internal fun lumenMediaThumbnailAccessibleActions(actions: List<LumenMediaThumbnailAction>, enabled: Boolean): List<LumenMediaThumbnailAction> =
    if (enabled) actions.filter { it.enabled } else emptyList()

@Composable
fun LumenMediaThumbnail(
    label: String, selected: Boolean, onSelectionChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier, order: Int? = null, enabled: Boolean = true,
    state: LumenMediaThumbnailState = LumenMediaThumbnailState.Ready, stateLabel: String = if (state == LumenMediaThumbnailState.Loading) "Loading" else "Unavailable",
    content: @Composable () -> Unit
) = LumenMediaThumbnail(label, selected, onSelectionChange, modifier, order, enabled, state, stateLabel,
    score = null, content = content)

/**
 * A photo-picker tile: the media is the surface. Selection draws an inset brand ring and a brand
 * check badge at the top start; an [order] shows in a surface chip at the top end; the caption is
 * one line. Loading and failed tiles keep their size and show [stateLabel] over the media, so tiles
 * in a row stay the same height.
 *
 * An optional [score] sits in a badge at the bottom start of the media. [actions] add a visible
 * "more" trigger named [actionsLabel] at the bottom end and TalkBack custom actions; they stay
 * available while the media loads or fails, so hosts can offer retry or removal.
 */
@Composable
fun LumenMediaThumbnail(
    label: String, selected: Boolean, onSelectionChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier, order: Int? = null, enabled: Boolean = true,
    state: LumenMediaThumbnailState = LumenMediaThumbnailState.Ready, stateLabel: String = if (state == LumenMediaThumbnailState.Loading) "Loading" else "Unavailable",
    score: LumenMediaThumbnailScore? = null, actions: List<LumenMediaThumbnailAction> = emptyList(), actionsLabel: String = stringResource(R.string.lumen_more_actions),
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
    val description = lumenMediaThumbnailDescription(label, score)
    val accessibleActions = lumenMediaThumbnailAccessibleActions(actions, enabled)
    Column(
        modifier
            .width(LumenMediaThumbnailSize)
            .clip(tileShape)
            .background(if (pressed && interactive) colors.surfaceMuted else Color.Transparent)
            .lumenFocusRing(focused, colors.brand, tileShape)
            .clickable(interactionSource = interaction, indication = null, enabled = interactive, role = Role.Button) {
                if (interactive) onSelectionChange(!selected)
            }
            .semantics {
                this.selected = selected
                contentDescription = description
                if (accessibleActions.isNotEmpty()) {
                    customActions = accessibleActions.map { action -> CustomAccessibilityAction(action.label) { action.onClick(); true } }
                }
            }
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
            if (score != null && score.text.isNotEmpty()) {
                // The tile's description already speaks the score.
                Box(
                    Modifier
                        .align(Alignment.BottomStart)
                        .padding(LumenMediaBadgeInset)
                        .padding(end = if (actions.isEmpty()) 0.dp else LumenMinTouchTarget - LumenMediaBadgeInset)
                        .clearAndSetSemantics {}
                ) { LumenBadge(score.text, tone = score.tone, variant = score.variant) }
            }
            if (actions.isNotEmpty()) {
                LumenMediaThumbnailActionsTrigger(actions, actionsLabel, enabled, Modifier.align(Alignment.BottomEnd))
            }
        }
        Text(label, Modifier.padding(horizontal = 2.dp), color = colors.ink, maxLines = 1, overflow = TextOverflow.Ellipsis,
            style = lumenTextStyle(13.sp, LumenTypography.MediumWeight, 20.sp))
    }
}

/**
 * The visible "more" trigger: a surface disc with a hairline and soft shadow, so it reads on any
 * image, inside a 48 dp target with its own accessible name. It opens a [LumenMenu].
 */
@Composable
private fun LumenMediaThumbnailActionsTrigger(
    actions: List<LumenMediaThumbnailAction>, label: String, enabled: Boolean, modifier: Modifier = Modifier
) {
    val colors = LocalLumenTheme.current.colors
    var expanded by remember { mutableStateOf(false) }
    val interaction = remember { MutableInteractionSource() }
    val focused by interaction.collectIsFocusedAsState()
    val pressed by interaction.collectIsPressedAsState()
    Box(modifier) {
        Box(
            Modifier
                .size(LumenMinTouchTarget)
                .clickable(interactionSource = interaction, indication = null, enabled = enabled, role = Role.Button) { expanded = true }
                .semantics { contentDescription = label }
                .alpha(if (enabled) 1f else LumenGhostDisabledOpacity),
            contentAlignment = Alignment.Center
        ) {
            Box(
                Modifier
                    .size(LumenMediaActionSize)
                    .lumenDepth(lumenScopedDepth(LumenShadowLevel.Sm), CircleShape)
                    .background(if (pressed) colors.surfaceMuted else colors.surface.copy(alpha = LumenMediaChipSurfaceOpacity), CircleShape)
                    .border(1.dp, colors.line, CircleShape)
                    .lumenFocusRing(focused && enabled, colors.brand, CircleShape),
                contentAlignment = Alignment.Center
            ) { LumenGlyph(LumenChromeIcons.Ellipsis, 16.dp, colors.ink) }
        }
        LumenMenu(
            expanded = expanded,
            onDismissRequest = { expanded = false },
            items = actions.map { action ->
                LumenMenuItem(label = action.label, enabled = action.enabled, destructive = action.destructive,
                    leadingIconName = action.icon, onClick = action.onClick)
            }
        )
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

/**
 * One tool in a [LumenToolPalette]. [modified] marks a tool whose adjustment differs from its
 * default; a disabled tool stays visible but ignores input.
 */
@Immutable
data class LumenToolPaletteItem(
    val id: String,
    val label: String,
    val icon: LumenIconResource,
    val modified: Boolean = false,
    val enabled: Boolean = true
)

/** The next palette selection: an enabled, known tool; anything else keeps [current]. */
internal fun lumenToolPaletteSelection(current: String?, choosing: String, tools: List<LumenToolPaletteItem>): String? =
    tools.firstOrNull { it.id == choosing }?.takeIf { it.enabled }?.id ?: current

/** A tool's spoken name: its label, then [modifiedLabel] when the tool is modified. */
internal fun lumenToolPaletteDescription(label: String, modified: Boolean, modifiedLabel: String): String =
    if (modified && modifiedLabel.isNotEmpty()) "$label, $modifiedLabel" else label

/**
 * Tool colors: selection fills brand soft with a brand hairline and ink content, like a pressed
 * toggle button; the modified dot is the solid brand; disabled tools fade.
 */
@Immutable
internal data class LumenToolPaletteChrome(val fill: Color, val border: Color, val foreground: Color, val dot: Color, val alpha: Float)

internal fun lumenToolPaletteChrome(colors: LumenColorPalette, selected: Boolean, highlighted: Boolean, disabled: Boolean): LumenToolPaletteChrome =
    LumenToolPaletteChrome(
        fill = when {
            selected -> colors.brandSoft
            highlighted && !disabled -> colors.surfaceMuted
            else -> Color.Transparent
        },
        border = if (selected) colors.brand.copy(alpha = LumenToolPaletteSelectedBorderAlpha) else Color.Transparent,
        foreground = if (selected) colors.ink else colors.inkSoft,
        dot = colors.brandSolid,
        alpha = if (disabled) LumenGhostDisabledOpacity else 1f
    )

internal const val LumenToolPaletteSelectedBorderAlpha: Float = 0.28f

/** A 40 dp icon well, an 8 dp modified dot and a 64 dp minimum tool width; targets stay 48 dp tall. */
internal val LumenToolPaletteWellSize: Dp = 40.dp
internal val LumenToolPaletteDotSize: Dp = 8.dp
internal val LumenToolPaletteMinWidth: Dp = 64.dp

/**
 * A horizontally scrolling row of editing tools, such as crop, light and color. Each tool shows its
 * icon in a rounded well above a short label; the selected tool fills brand soft, a modified tool
 * carries a brand dot, and disabled tools fade and ignore input. TalkBack reads each tool as a
 * selectable button whose name ends with [modifiedLabel] when the tool is modified.
 */
@Composable
fun LumenToolPalette(
    label: String, tools: List<LumenToolPaletteItem>, selectedId: String?, onSelectedChange: (String) -> Unit,
    modifier: Modifier = Modifier, enabled: Boolean = true, modifiedLabel: String = stringResource(R.string.lumen_modified)
) {
    require(tools.map { it.id }.distinct().size == tools.size) { "Tool ids must be unique." }
    Row(
        modifier
            .horizontalScroll(rememberScrollState())
            .selectableGroup()
            .semantics { contentDescription = label }
            .padding(LumenSpacing.Xs),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xs),
        verticalAlignment = Alignment.Top
    ) {
        tools.forEach { tool ->
            key(tool.id) {
                LumenToolPaletteTool(tool, selected = tool.id == selectedId, enabled = enabled && tool.enabled, modifiedLabel) {
                    lumenToolPaletteSelection(selectedId, tool.id, tools)?.takeIf { it != selectedId }?.let(onSelectedChange)
                }
            }
        }
    }
}

@Composable
private fun LumenToolPaletteTool(
    tool: LumenToolPaletteItem, selected: Boolean, enabled: Boolean, modifiedLabel: String, onSelect: () -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val chrome = lumenToolPaletteChrome(colors, selected, highlighted = pressed, disabled = !enabled)
    val toolShape = lumenScopedShape(LumenSurfaceRadius.Md)
    val wellShape = lumenScopedShape(LumenSurfaceRadius.Sm)
    Column(
        Modifier
            .widthIn(min = LumenToolPaletteMinWidth)
            .heightIn(min = LumenMinTouchTarget)
            .clip(toolShape)
            .lumenFocusRing(focused && enabled, colors.brand, toolShape)
            .selectable(selected, interactionSource = interaction, indication = null, enabled = enabled, role = Role.Button, onClick = onSelect)
            .semantics { contentDescription = lumenToolPaletteDescription(tool.label, tool.modified, modifiedLabel) }
            .alpha(chrome.alpha)
            .padding(LumenSpacing.Xs),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)
    ) {
        Box(Modifier.size(LumenToolPaletteWellSize)) {
            Box(
                Modifier.matchParentSize().clip(wellShape).background(chrome.fill).border(1.dp, chrome.border, wellShape),
                contentAlignment = Alignment.Center
            ) { LumenGlyph(tool.icon, 20.dp, chrome.foreground) }
            if (tool.modified) {
                Box(
                    Modifier
                        .align(Alignment.TopEnd)
                        .offset(x = 2.dp, y = (-2).dp)
                        .size(LumenToolPaletteDotSize + 3.dp)
                        .background(colors.surface, CircleShape)
                        .padding(1.5.dp)
                        .background(chrome.dot, CircleShape)
                )
            }
        }
        Text(tool.label, Modifier.clearAndSetSemantics {}, color = chrome.foreground, maxLines = 1, overflow = TextOverflow.Ellipsis,
            style = lumenTextStyle(12.sp, if (selected) LumenTypography.SemiboldWeight else LumenTypography.MediumWeight, 16.sp))
    }
}
