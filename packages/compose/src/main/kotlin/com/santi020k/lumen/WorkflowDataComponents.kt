// cspell:words tnum measurables
package com.santi020k.lumen

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.State
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalLocale
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.CollectionItemInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.collectionItemInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// Attachment ------------------------------------------------------------------------------------

/** True inside a [LumenAttachmentList], where rows drop their own frame and take the list's padding. */
internal val LocalLumenAttachmentInList = staticCompositionLocalOf { false }

/** The leading tile of an attachment, as the web's 2.5 rem. */
internal val LumenAttachmentTileSize: Dp = 40.dp

/** The height of the busy progress bar along an attachment's bottom edge. */
internal val LumenAttachmentBusyBarHeight: Dp = 2.dp

/** The share of the width the busy sweep covers, and its period, as the web's shimmer. */
internal const val LumenAttachmentSweepFraction = 0.4f
internal const val LumenAttachmentSweepMillis = 1600

/** The busy bar's brand opacity when motion is reduced and the sweep stops. */
internal const val LumenAttachmentStaticBusyOpacity = 0.45f

/** A pressable attachment's border while pressed: brand at this opacity, as the web hover. */
internal const val LumenAttachmentPressedBorderOpacity = 0.42f

/**
 * The left edge of the busy sweep at [progress] (0 to 1) across [width]: from 1.2 widths before the
 * start to 1.2 widths past it, moving from the leading toward the trailing edge.
 */
internal fun lumenAttachmentSweepStart(progress: Float, width: Float, layoutDirection: LayoutDirection): Float {
    val ltr = -1.2f * width + 2.4f * width * progress
    return if (layoutDirection == LayoutDirection.Rtl) width - ltr - width * LumenAttachmentSweepFraction else ltr
}

/**
 * One file row: a 40 dp leading tile with [icon] (or a custom [leading] slot, such as an image,
 * avatar, or spinner), the file [name] on one line, optional [meta] such as size or type, and
 * [trailing] actions in muted ink. Name and meta read as one element.
 *
 * With [onClick] the row is a button, for example to open the file in the system viewer; the
 * trailing actions stay separate buttons. While [busy], a brand sweep runs along the bottom edge,
 * a static bar when motion is reduced, and [busyLabel] is spoken as the row's state.
 */
@Composable
fun LumenAttachment(
    name: String,
    modifier: Modifier = Modifier,
    meta: String? = null,
    icon: LumenIconResource = LumenChromeIcons.File,
    leading: (@Composable () -> Unit)? = null,
    trailing: (@Composable () -> Unit)? = null,
    busy: Boolean = false,
    busyLabel: String = "Uploading",
    onClick: (() -> Unit)? = null
) {
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val inList = LocalLumenAttachmentInList.current
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val active = onClick != null && pressed
    val radius = LumenSurfaceRadius.Md.scoped(theme.appearance.radiusScale)
    val shape = if (inList) RectangleShape else lumenScopedShape(LumenSurfaceRadius.Md)
    val line = lumenSurfaceLine()
    val borderWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp)
    val fill by animateColorAsState(
        when {
            active && inList -> colors.surfaceMuted
            active -> lumenColorMix(colors.surfaceMuted, colors.surface, 0.5f)
            else -> colors.surface
        },
        lumenTween(LumenMotion.FastDurationMillis),
        label = "attachment fill"
    )
    val border by animateColorAsState(
        if (active) colors.brand.copy(alpha = LumenAttachmentPressedBorderOpacity) else line,
        lumenTween(LumenMotion.FastDurationMillis),
        label = "attachment border"
    )
    val sweep = lumenAttachmentSweep(busy && !lumenReducedMotion())
    val brand = colors.brand

    Row(
        modifier
            .fillMaxWidth()
            .lumenFocusOutline(focused && !inList, colors.brand, radius, 2.dp)
            .clip(shape)
            .background(fill)
            .then(if (inList) Modifier else Modifier.border(borderWidth, border, shape))
            .then(
                if (onClick != null) {
                    Modifier.clickable(interactionSource = interaction, indication = null, role = Role.Button, onClick = onClick)
                } else {
                    Modifier
                }
            )
            .semantics(mergeDescendants = true) { if (busy) stateDescription = busyLabel }
            .lumenFocusRing(focused && inList, colors.brand, RectangleShape)
            .drawWithContent {
                drawContent()
                if (!busy) return@drawWithContent
                val height = LumenAttachmentBusyBarHeight.toPx()
                val top = size.height - height
                val progress = sweep?.value
                if (progress == null) {
                    drawRect(brand.copy(alpha = LumenAttachmentStaticBusyOpacity), Offset(0f, top), Size(size.width, height))
                } else {
                    val segment = size.width * LumenAttachmentSweepFraction
                    val start = lumenAttachmentSweepStart(progress, size.width, layoutDirection)
                    drawRect(
                        Brush.horizontalGradient(listOf(Color.Transparent, brand, Color.Transparent), startX = start, endX = start + segment),
                        Offset(start, top),
                        Size(segment, height)
                    )
                }
            }
            .padding(if (inList) PaddingValues(LumenSpacing.Md) else PaddingValues(horizontal = LumenSpacing.Md, vertical = 10.dp)),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Box(
            Modifier
                .size(LumenAttachmentTileSize)
                .clip(lumenScopedShape(LumenSurfaceRadius.Sm))
                .background(colors.surfaceMuted),
            contentAlignment = Alignment.Center
        ) {
            if (leading != null) LumenTintedSlot(colors.inkSoft, leading) else LumenGlyph(icon, 18.dp, colors.inkSoft)
        }
        Column(Modifier.weight(1f)) {
            Text(
                name,
                color = colors.ink,
                style = lumenTextStyle(14.sp, LumenTypography.MediumWeight, 19.6.sp),
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            if (meta != null) {
                Text(
                    meta,
                    Modifier.padding(top = 2.dp),
                    color = colors.inkMuted,
                    style = lumenTextStyle(12.sp, lineHeight = 16.8.sp)
                )
            }
        }
        if (trailing != null) {
            Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xs), verticalAlignment = Alignment.CenterVertically) {
                LumenTintedSlot(colors.inkMuted, trailing)
            }
        }
    }
}

/** The busy sweep progress, or null when it is off or motion is reduced. */
@Composable
private fun lumenAttachmentSweep(running: Boolean): State<Float>? {
    if (!running) return null
    val transition = rememberInfiniteTransition(label = "attachment busy")
    return transition.animateFloat(
        0f,
        1f,
        infiniteRepeatable(tween(LumenAttachmentSweepMillis, easing = LinearEasing), RepeatMode.Restart),
        label = "attachment sweep"
    )
}

/**
 * A framed list of [LumenAttachment] rows separated by hairlines. Rows inside drop their own frame
 * and keep their actions. [label] names the list for assistive technology.
 */
@Composable
fun LumenAttachmentList(label: String, modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    val line = lumenSurfaceLine()
    val width = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp)
    val shape = lumenScopedShape(LumenSurfaceRadius.Md)

    // The line shows through the gaps between rows, which draws the dividers. Rows are clipped to
    // the frame's inner curve, so their square corners and fills never cross the rounded border.
    Column(
        modifier
            .fillMaxWidth()
            .clip(shape)
            .background(line)
            .border(width, line, shape)
            .padding(width)
            .clip(lumenInnerShape(LumenSurfaceRadius.Md, width))
            .semantics {
                contentDescription = label
                isTraversalGroup = true
            },
        verticalArrangement = Arrangement.spacedBy(width)
    ) {
        CompositionLocalProvider(LocalLumenAttachmentInList provides true, content = content)
    }
}

/** The curve just inside a [radius] frame drawn [inset] wide, for clipping what the frame holds. */
@Composable
private fun lumenInnerShape(radius: LumenSurfaceRadius, inset: Dp): Shape =
    RoundedCornerShape((radius.scoped(LocalLumenTheme.current.appearance.radiusScale) - inset).coerceAtLeast(0.dp))

// Stat group ------------------------------------------------------------------------------------

/** The gap between framed stats in a group, as the web's 1 rem. */
internal val LumenStatGroupGap: Dp = LumenSpacing.Lg

/** The cells a stat group placed, in physical pixels, for its dividers. */
@Immutable
internal data class LumenStatGroupCells(val cells: List<Rect>, val columns: Int)

/**
 * A responsive grid of [LumenStat] items: as many columns of at least [minimumWidth] as fit, with
 * a 16 dp gap, and items stretched to fill each row. With [dividers], the stats share one framed
 * surface split by hairlines and their own frames are hidden. [label] names the group; each stat
 * keeps its own summary.
 */
@Composable
fun LumenStatGroup(
    label: String,
    modifier: Modifier = Modifier,
    dividers: Boolean = false,
    minimumWidth: Dp = 160.dp,
    content: @Composable () -> Unit
) {
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val named = LocalLumenNamedTheme.current
    val gap = if (dividers) 0.dp else LumenStatGroupGap
    val shape = lumenScopedShape(LumenSurfaceRadius.Lg)
    val frameWidth = lumenStructuralBorderWidth(named, 1.dp)
    // A stat draws its own frame at these values; with dividers the group paints over it.
    val statBorder = lumenStructuralBorderWidth(named, theme.appearance.borderWidth.dp)
    val statRadius = LumenSurfaceRadius.Lg.scoped(theme.appearance.radiusScale)
    val cellsState = remember { mutableStateOf(LumenStatGroupCells(emptyList(), 1)) }
    val surface = colors.surface
    val divider = colors.line

    Layout(
        content = content,
        modifier = modifier
            .fillMaxWidth()
            .semantics {
                contentDescription = label
                isTraversalGroup = true
            }
            .then(
                if (dividers) {
                    Modifier
                        .clip(shape)
                        .background(surface)
                        .border(frameWidth, lumenSurfaceLine(), shape)
                        .padding(frameWidth)
                        // Stats, their cover strokes, and the hairlines stay inside the frame's inner curve.
                        .clip(lumenInnerShape(LumenSurfaceRadius.Lg, frameWidth))
                        .drawWithContent {
                            drawContent()
                            val placed = cellsState.value
                            val edge = statBorder.toPx()
                            val corner = statRadius.toPx()
                            val hairline = 1.dp.toPx()
                            placed.cells.forEachIndexed { index, cell ->
                                // A stat draws its border inside its rounded shape on the same surface;
                                // tracing that outline in the surface color hides it, antialiasing included.
                                drawRoundRect(
                                    surface,
                                    Offset(cell.left + edge / 2f, cell.top + edge / 2f),
                                    Size(cell.width - edge, cell.height - edge),
                                    CornerRadius((corner - edge / 2f).coerceAtLeast(0f)),
                                    style = Stroke(edge + 1f)
                                )
                                val column = index % placed.columns
                                val row = index / placed.columns
                                if (column > 0) {
                                    val x = if (layoutDirection == LayoutDirection.Rtl) cell.right - hairline / 2f else cell.left + hairline / 2f
                                    drawLine(divider, Offset(x, cell.top), Offset(x, cell.bottom), hairline)
                                }
                                if (row > 0) drawLine(divider, Offset(cell.left, cell.top + hairline / 2f), Offset(cell.right, cell.top + hairline / 2f), hairline)
                            }
                        }
                } else {
                    Modifier
                }
            )
    ) { measurables, constraints ->
        val gapPx = gap.roundToPx()
        val minimum = minimumWidth.takeIf { it.value.isFinite() && it.value > 0f } ?: 160.dp
        val minimumPx = (minimum * fontScale.coerceAtLeast(1f)).roundToPx().coerceAtLeast(1)
        val bounded = constraints.hasBoundedWidth
        val columns = lumenStatGroupColumns(if (bounded) constraints.maxWidth else null, measurables.size, minimumPx, gapPx)
        val width = if (bounded) constraints.maxWidth else columns * minimumPx + gapPx * (columns - 1)
        val cellWidth = ((width - gapPx * (columns - 1)) / columns).coerceAtLeast(0)
        val rows = measurables.chunked(columns)
        val rowHeights = rows.map { row -> row.maxOf { it.maxIntrinsicHeight(cellWidth) } }
        val placeables = rows.mapIndexed { rowIndex, row ->
            row.map { it.measure(Constraints.fixed(cellWidth, rowHeights[rowIndex])) }
        }
        val height = (rowHeights.sum() + gapPx * (rows.size - 1).coerceAtLeast(0)).coerceAtLeast(constraints.minHeight)
        val rtl = layoutDirection == LayoutDirection.Rtl
        val cells = ArrayList<Rect>(measurables.size)
        var y = 0
        placeables.forEachIndexed { rowIndex, row ->
            row.forEachIndexed { column, _ ->
                val left = column * (cellWidth + gapPx)
                val physicalLeft = if (rtl) width - left - cellWidth else left
                cells += Rect(physicalLeft.toFloat(), y.toFloat(), (physicalLeft + cellWidth).toFloat(), (y + rowHeights[rowIndex]).toFloat())
            }
            y += rowHeights[rowIndex] + gapPx
        }
        // An equal value is not a change, so this write only redraws when the cells move.
        cellsState.value = LumenStatGroupCells(cells, columns)
        layout(width.coerceAtLeast(constraints.minWidth), height) {
            var top = 0
            placeables.forEachIndexed { rowIndex, row ->
                row.forEachIndexed { column, placeable -> placeable.placeRelative(column * (cellWidth + gapPx), top) }
                top += rowHeights[rowIndex] + gapPx
            }
        }
    }
}

// Steps -----------------------------------------------------------------------------------------

/** The step marker circle, the gap between steps, and the gap between a marker and its content. */
internal val LumenStepsMarkerSize: Dp = 32.dp
internal val LumenStepsGap: Dp = 28.dp
internal val LumenStepsColumnGap: Dp = LumenSpacing.Lg

/** The rail starts and ends this far from the markers it joins. */
internal val LumenStepsRailInset: Dp = 6.dp

/**
 * An ordered list of [steps], numbered from [start] (values beyond one million in either direction
 * fall back to 1). Each step shows its number in a marker, a [LumenStepsItem.title] heading, its
 * optional body text, and then [content] for that step, such as a code block or links. The
 * [LumenStepsLayout.Rail] layout joins each marker to the next with a line.
 *
 * The list exposes collection semantics and each title is a heading; markers are hidden because
 * the position is already announced.
 */
@Composable
fun LumenSteps(
    steps: List<LumenStepsItem>,
    modifier: Modifier = Modifier,
    start: Int = 1,
    layout: LumenStepsLayout = LumenStepsLayout.List,
    content: (@Composable (LumenStepsItem) -> Unit)? = null
) {
    val first = resolveLumenStepsStart(start)
    val locale = LocalLocale.current.platformLocale
    Column(
        modifier
            .fillMaxWidth()
            .semantics { collectionInfo = CollectionInfo(steps.size, 1) },
        verticalArrangement = Arrangement.spacedBy(LumenStepsGap)
    ) {
        steps.forEachIndexed { index, step ->
            key(step.id ?: index) {
                LumenStepsRow(
                    number = formatLumenCount(first + index, locale),
                    step = step,
                    index = index,
                    rail = layout == LumenStepsLayout.Rail && index < steps.lastIndex,
                    content = content
                )
            }
        }
    }
}

@Composable
private fun LumenStepsRow(number: String, step: LumenStepsItem, index: Int, rail: Boolean, content: (@Composable (LumenStepsItem) -> Unit)?) {
    val colors = LocalLumenTheme.current.colors
    val marker: @Composable () -> Unit = {
        Box(
            Modifier
                .widthIn(min = LumenStepsMarkerSize)
                .height(LumenStepsMarkerSize)
                .background(colors.surface, CircleShape)
                .border(1.dp, colors.line, CircleShape)
                .padding(horizontal = 6.dp)
                .clearAndSetSemantics { },
            contentAlignment = Alignment.Center
        ) {
            Text(
                number,
                color = colors.brand,
                style = lumenTextStyle(14.sp, LumenTypography.BoldWeight, 14.sp).copy(fontFeatureSettings = "tnum"),
                maxLines = 1,
                softWrap = false
            )
        }
    }
    val body: @Composable () -> Unit = {
        Column(Modifier.padding(top = (LumenStepsMarkerSize - 24.dp) / 2), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
            Text(
                step.title,
                // The marker is hidden, so the heading announces the number it shows.
                Modifier.semantics {
                    heading()
                    contentDescription = lumenStepsAccessibleTitle(number, step.title)
                },
                color = colors.ink,
                style = lumenTextStyle(16.sp, 650, 24.sp)
            )
            if (step.body != null || content != null) {
                LumenSoftContentSlot(colors.inkSoft, lumenTextStyle(15.sp, lineHeight = 24.sp)) {
                    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
                        step.body?.let { Text(it) }
                        content?.invoke(step)
                    }
                }
            }
        }
    }
    val connector: @Composable () -> Unit = {
        if (rail) Box(Modifier.background(colors.line, CircleShape))
    }

    Layout(
        contents = listOf(marker, body, connector),
        modifier = Modifier.semantics { collectionItemInfo = CollectionItemInfo(index, 1, 0, 1) }
    ) { (markers, bodies, connectors), constraints ->
        val gap = LumenStepsColumnGap.roundToPx()
        val markerPlaceables = markers.map { it.measure(Constraints()) }
        val markerWidth = markerPlaceables.maxOfOrNull { it.width } ?: 0
        val markerHeight = markerPlaceables.maxOfOrNull { it.height } ?: 0
        val width = if (constraints.hasBoundedWidth) constraints.maxWidth else constraints.minWidth
        val bodyWidth = (width - markerWidth - gap).coerceAtLeast(0)
        val bodyPlaceables = bodies.map { it.measure(Constraints(maxWidth = bodyWidth)) }
        val height = maxOf(markerHeight, bodyPlaceables.maxOfOrNull { it.height } ?: 0)
        val railTop = LumenStepsMarkerSize.roundToPx() + LumenStepsRailInset.roundToPx()
        // The rail reaches into the gap and stops just above the next marker.
        val railBottom = height + LumenStepsGap.roundToPx() - LumenStepsRailInset.roundToPx()
        val railWidth = 2.dp.roundToPx()
        val railPlaceables = if (railBottom > railTop) {
            connectors.map { it.measure(Constraints.fixed(railWidth, railBottom - railTop)) }
        } else {
            emptyList()
        }
        layout(width, height) {
            markerPlaceables.forEach { it.placeRelative((markerWidth - it.width) / 2, 0) }
            railPlaceables.forEach { it.placeRelative((markerWidth - railWidth) / 2, railTop) }
            bodyPlaceables.forEach { it.placeRelative(markerWidth + gap, 0) }
        }
    }
}
