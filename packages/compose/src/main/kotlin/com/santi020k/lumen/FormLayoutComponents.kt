// cspell:words measurables placeables
package com.santi020k.lumen

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.LayoutScopeMarker
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.displayCutout
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.union
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * How framed fields draw: a box, a tint with a bottom line, only a bottom line, or no edge at rest.
 * [Soft] is a brand tint with rounder corners and no edge until focus or an error; [Inset] keeps the
 * box and sinks the field into the surface with an inner shadow.
 */
enum class LumenFieldVariant { Outline, Filled, Underline, Quiet, Soft, Inset }

/** Where a field's label sits: above the control, at the top inside its frame, or in a leading column. */
enum class LumenLabelPlacement { Top, Inside, Start }

/** The share of a [LumenFieldSet] row that a field takes. */
enum class LumenFieldSpan { Full, Half, Third }

/**
 * Sets the look of every Lumen field in [content]. The nearest container wins, and a null value keeps
 * the enclosing one, so a nested [LumenFieldVariant.Outline] returns to the default box.
 *
 * Fields always show their full frame while focused or invalid. A label at the start moves back on top
 * in containers narrower than 400 dp and at accessibility text sizes. Controls without a single
 * frame, such as checkboxes, uploads and one-time codes, keep their label on top.
 */
@Composable
fun LumenFormAppearance(
    fieldVariant: LumenFieldVariant? = null,
    labelPlacement: LumenLabelPlacement? = null,
    content: @Composable () -> Unit
) {
    val look = LocalLumenFieldLook.current.adjusted(fieldVariant, labelPlacement)
    val contrast = lumenFieldVariantUsesContrast(look.variant) && rememberLumenIncreasedContrast()
    CompositionLocalProvider(LocalLumenFieldLook provides look.copy(increasedContrast = contrast), content = content)
}

/**
 * True where a field shouldn't draw its default box: under a [LumenFormAppearance] with another variant
 * or an inside label, or in a [LumenFieldSet]. A custom control can then use [LumenInputGroup],
 * which follows the look.
 */
@Composable
fun lumenUsesFormLook(): Boolean = LocalLumenFieldLook.current.changesFrame

/** The scope of a [LumenFieldSet]. */
@LayoutScopeMarker
@Immutable
interface LumenFieldSetScope {
    /** Sets the share of the row a direct child takes. Fields take a full row without it. */
    fun Modifier.lumenFieldSpan(span: LumenFieldSpan): Modifier
}

private object LumenFieldSetScopeInstance : LumenFieldSetScope {
    override fun Modifier.lumenFieldSpan(span: LumenFieldSpan): Modifier = lumenFieldSpanData(span)
}

/**
 * Joins fields in one rounded frame with hairlines between them. Each direct child is a cell: its
 * label sits inside, and the set draws the focus ring and the error ring of the cell. Give a field
 * part of a row with [LumenFieldSetScope.lumenFieldSpan]; cells stack in very narrow frames and at
 * accessibility text sizes. [legend] shows above the frame and names the group.
 *
 * Wrap a [LumenPicker], [LumenInputGroup] or phone input in a [LumenFieldGroup] to label its cell.
 * Other controls need the group too: it keeps them off the shared edges.
 */
@Composable
fun LumenFieldSet(
    modifier: Modifier = Modifier,
    legend: String? = null,
    content: @Composable LumenFieldSetScope.() -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    val look = LocalLumenFieldLook.current
    LumenJoinedFrame(
        legend = legend,
        fill = lumenFieldSetFill(colors, look.variant),
        divider = lumenFieldEdgeColor(colors),
        cells = true,
        modifier = modifier
    ) {
        LumenFieldSetScopeInstance.content()
    }
}

/**
 * Lists choices as rows of one frame. [LumenCheckboxCard] and [LumenRadioCardGroup] drop their own
 * borders here, put their mark at the end of the row, and keep the soft brand fill when selected.
 * [legend] shows above the frame and names the group.
 */
@Composable
fun LumenChoiceList(
    modifier: Modifier = Modifier,
    legend: String? = null,
    content: @Composable () -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    LumenJoinedFrame(
        legend = legend,
        fill = colors.surface,
        divider = colors.line,
        cells = false,
        modifier = modifier,
        content = content
    )
}

/**
 * A titled part of a form. The title and [description] sit beside the fields from 640 dp up, and above
 * them in narrower containers and at accessibility text sizes. [title] is a heading. A hairline
 * closes the section; turn [showDivider] off for the last one, or before sticky [LumenFormActions].
 */
@Composable
fun LumenFormSection(
    title: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    showDivider: Boolean = true,
    content: @Composable ColumnScope.() -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    val largeText = lumenUsesLargeText()
    val lineWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp)
    val header: @Composable () -> Unit = {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
            Text(
                title,
                Modifier.semantics { heading() },
                color = colors.ink,
                style = lumenTextStyle(16.sp, LumenTypography.SemiboldWeight, 22.4.sp)
            )
            if (description != null) Text(description, color = colors.inkSoft, style = lumenTextStyle(14.sp))
        }
    }
    val fields: @Composable () -> Unit = {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg), content = content)
    }

    Layout(
        contents = listOf(header, fields),
        modifier = modifier
            .then(if (showDivider) Modifier.lumenEdgeHairline(colors.line, lineWidth, top = false) else Modifier)
            .padding(vertical = LumenFormSectionPadding)
    ) { (headers, bodies), constraints ->
        val beside = constraints.hasBoundedWidth && lumenFormSectionSplits(constraints.maxWidth.toDp(), largeText)
        if (beside) {
            val gap = LumenFormSectionColumnGap.roundToPx()
            val headerWidth = ((constraints.maxWidth - gap) * LumenFormSectionHeaderShare).toInt()
            val bodyWidth = constraints.maxWidth - gap - headerWidth
            val texts = headers.map { it.measure(Constraints.fixedWidth(headerWidth)) }
            val columns = bodies.map { it.measure(Constraints.fixedWidth(bodyWidth)) }
            val height = maxOf(texts.sumOf { it.height }, columns.sumOf { it.height })
            layout(constraints.maxWidth, height.coerceIn(constraints.minHeight, constraints.maxHeight)) {
                texts.forEach { it.placeRelative(0, 0) }
                columns.forEach { it.placeRelative(headerWidth + gap, 0) }
            }
        } else {
            val gap = LumenFormSectionRowGap.roundToPx()
            val stacked = Constraints(
                minWidth = if (constraints.hasBoundedWidth) constraints.maxWidth else constraints.minWidth,
                maxWidth = constraints.maxWidth
            )
            val texts = headers.map { it.measure(stacked) }
            val columns = bodies.map { it.measure(stacked) }
            val top = texts.sumOf { it.height }
            val height = top + gap + columns.sumOf { it.height }
            val width = (texts + columns).maxOfOrNull { it.width } ?: constraints.minWidth
            layout(width, height.coerceIn(constraints.minHeight, constraints.maxHeight)) {
                texts.forEach { it.placeRelative(0, 0) }
                columns.forEach { it.placeRelative(0, top + gap) }
            }
        }
    }
}

/**
 * The closing row of a form: [status] at the start and the buttons of [content] at the end. The status
 * moves above the buttons when they don't fit side by side, and changes to it are announced politely.
 *
 * [sticky] styles the row as a bar for the bottom of the screen, with the canvas fill, a hairline on
 * top, and room for the navigation bar and cutouts. It doesn't pin itself: place it after the
 * scrolling content, for example as a scaffold's bottom bar, and add `Modifier.imePadding()` there to
 * keep it above the keyboard.
 */
@Composable
fun LumenFormActions(
    modifier: Modifier = Modifier,
    status: String? = null,
    sticky: Boolean = false,
    content: @Composable () -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    val lineWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp)
    val announces = rememberLumenChangeAnnouncement(status.orEmpty())
    val hasStatus = !status.isNullOrBlank()
    val bar = if (sticky) {
        Modifier
            .fillMaxWidth()
            .background(colors.canvas)
            .lumenEdgeHairline(colors.line, lineWidth, top = true)
            .windowInsetsPadding(
                WindowInsets.navigationBars.union(WindowInsets.displayCutout)
                    .only(WindowInsetsSides.Horizontal + WindowInsetsSides.Bottom)
            )
            .padding(horizontal = LumenSpacing.Lg, vertical = LumenSpacing.Md)
    } else {
        Modifier.fillMaxWidth().padding(top = LumenSpacing.Xs)
    }
    // The status stays composed while it is empty, so the first message is a change to announce.
    val message: @Composable () -> Unit = {
        Text(
            status.orEmpty(),
            Modifier.semantics { if (announces) liveRegion = LiveRegionMode.Polite },
            color = colors.inkSoft,
            style = lumenTextStyle(14.sp)
        )
    }
    val buttons: @Composable () -> Unit = {
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm, Alignment.End),
            verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
            itemVerticalAlignment = Alignment.CenterVertically
        ) { content() }
    }

    Layout(contents = listOf(message, buttons), modifier = modifier.then(bar)) { (messages, rows), constraints ->
        val gap = LumenSpacing.Sm.roundToPx()
        val actions = rows.map { it.measure(Constraints(maxWidth = constraints.maxWidth)) }
        val actionsWidth = actions.maxOfOrNull { it.width } ?: 0
        val actionsHeight = actions.maxOfOrNull { it.height } ?: 0
        val natural = if (hasStatus) messages.maxOfOrNull { it.maxIntrinsicWidth(Constraints.Infinity) } ?: 0 else 0
        val width = if (constraints.hasBoundedWidth) constraints.maxWidth else maxOf(constraints.minWidth, natural + gap + actionsWidth)
        val beside = !hasStatus || lumenFormStatusFitsBeside(width, natural, actionsWidth, gap)
        val texts = messages.map {
            it.measure(Constraints(maxWidth = if (beside) (width - actionsWidth - gap).coerceAtLeast(0) else width))
        }
        val textHeight = if (hasStatus) texts.maxOfOrNull { it.height } ?: 0 else 0
        val actionsTop = if (beside) (maxOf(textHeight, actionsHeight) - actionsHeight) / 2 else textHeight + gap
        val height = if (beside) maxOf(textHeight, actionsHeight) else actionsTop + actionsHeight

        layout(width, height.coerceIn(constraints.minHeight, constraints.maxHeight)) {
            texts.forEach { it.placeRelative(0, if (beside) ((height - it.height) / 2).coerceAtLeast(0) else 0) }
            actions.forEach { it.placeRelative(width - it.width, actionsTop) }
        }
    }
}

/** A section keeps its title above the fields below this container width, as the web's 40 rem query. */
internal val LumenFormSectionSplitWidth: Dp = 640.dp

/** The title column takes 5 of 13 parts, beside 8 for the fields. */
internal const val LumenFormSectionHeaderShare: Float = 5f / 13f

internal val LumenFormSectionPadding: Dp = 28.dp
internal val LumenFormSectionColumnGap: Dp = 40.dp
internal val LumenFormSectionRowGap: Dp = 20.dp

/** Cells of a field set stack below this width, where half a row can't hold a label. */
internal val LumenFieldSetStackWidth: Dp = 280.dp

/** The ring a field set draws in an invalid cell; a focused one takes the full focus ring width. */
internal val LumenFieldSetInvalidRingWidth: Dp = 1.5.dp

internal fun lumenFormSectionSplits(width: Dp, largeText: Boolean): Boolean = !largeText && width >= LumenFormSectionSplitWidth

/** True when the whole status fits on one line beside the actions. */
internal fun lumenFormStatusFitsBeside(width: Int, status: Int, actions: Int, gap: Int): Boolean =
    status.toLong() + gap + actions <= width

internal fun lumenFieldSetStacks(width: Dp, largeText: Boolean): Boolean = largeText || width < LumenFieldSetStackWidth

/** Where one cell of a joined frame sits: its row, its leading edge, and its width. */
@Immutable
internal data class LumenJoinedCell(val row: Int, val start: Int, val width: Int)

/**
 * Lays [spans] out on six columns with a [divider] between cells. A cell that doesn't fit moves to the
 * next row, and the last cell of an incomplete row grows to the edge, so the frame has no holes.
 */
internal fun lumenJoinedCells(spans: List<LumenFieldSpan>, width: Int, divider: Int, stacked: Boolean): List<LumenJoinedCell> {
    fun edge(column: Int): Int = (width + divider) * column / LumenFieldSetColumns

    val rows = mutableListOf<MutableList<Int>>()
    var used = LumenFieldSetColumns
    spans.forEach { span ->
        val columns = if (stacked) LumenFieldSetColumns else lumenFieldSpanColumns(span)
        if (used + columns > LumenFieldSetColumns) {
            rows.add(mutableListOf())
            used = 0
        }
        rows.last().add(columns)
        used += columns
    }

    return rows.flatMapIndexed { row, cells ->
        var column = 0
        cells.mapIndexed { index, columns ->
            val start = edge(column)
            column += columns
            val end = if (index == cells.lastIndex) width else edge(column) - divider
            LumenJoinedCell(row, start, (end - start).coerceAtLeast(0))
        }
    }
}

private const val LumenFieldSetColumns = 6

private fun lumenFieldSpanColumns(span: LumenFieldSpan): Int = when (span) {
    LumenFieldSpan.Full -> 6
    LumenFieldSpan.Half -> 3
    LumenFieldSpan.Third -> 2
}

/** The ring around a cell: 2 dp brand on focus, 1.5 dp danger when invalid, and 2 dp danger for both. */
internal fun lumenFieldSetRing(colors: LumenColorPalette, focused: Boolean, invalid: Boolean): Pair<Color, Dp>? = when {
    focused -> (if (invalid) colors.danger else colors.brand) to LumenControlMetrics.FocusRingWidth
    invalid -> colors.danger to LumenFieldSetInvalidRingWidth
    else -> null
}

/** One measured cell and the field that reports to it. */
private data class LumenDrawnCell(
    val start: Int,
    val top: Int,
    val width: Int,
    val height: Int,
    val slot: LumenFieldSlot?
)

/**
 * The shared frame of [LumenFieldSet] and [LumenChoiceList]: an optional legend over a rounded box whose
 * direct children are cells split by hairlines. With [cells], fields inside drop their own frame.
 */
@Composable
private fun LumenJoinedFrame(
    legend: String?,
    fill: Color,
    divider: Color,
    cells: Boolean,
    modifier: Modifier,
    content: @Composable () -> Unit
) {
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val look = LocalLumenFieldLook.current
    val largeText = lumenUsesLargeText()
    val lineWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp)
    val radius = LumenSurfaceRadius.Md.scoped(theme.appearance.radiusScale)
    val shape = RoundedCornerShape(radius)
    var drawn by remember { mutableStateOf<List<LumenDrawnCell>>(emptyList()) }

    Column(
        modifier.semantics {
            if (legend != null) contentDescription = legend
            isTraversalGroup = true
        },
        verticalArrangement = Arrangement.spacedBy(LumenFieldGap)
    ) {
        if (legend != null) {
            // The group already carries the legend as its name.
            Text(
                legend,
                Modifier.clearAndSetSemantics {},
                color = colors.ink,
                style = lumenTextStyle(14.sp, LumenTypography.SemiboldWeight, 19.6.sp)
            )
        }
        Layout(
            content = {
                CompositionLocalProvider(
                    LocalLumenFieldLook provides look.copy(cell = cells),
                    LocalLumenFieldSlot provides null,
                    LocalLumenChoiceRow provides !cells,
                    content = content
                )
            },
            modifier = Modifier
                .fillMaxWidth()
                .clip(shape)
                .background(fill)
                .border(lineWidth, lumenFieldEdgeColor(colors), shape)
                .padding(lineWidth)
                .drawWithContent {
                    drawJoinedCells(drawn, divider, colors.surfaceMuted, lineWidth.toPx())
                    drawContent()
                    drawJoinedRings(drawn, colors, (radius - lineWidth).coerceAtLeast(0.dp).toPx())
                }
        ) { measurables, constraints ->
            val line = lineWidth.roundToPx()
            val width = if (constraints.hasBoundedWidth) {
                constraints.maxWidth
            } else {
                maxOf(constraints.minWidth, LumenFieldMinWidth.roundToPx())
            }
            val data = measurables.map { it.parentData as? LumenFieldCellData ?: LumenFieldCellData() }
            val grid = lumenJoinedCells(data.map { it.span }, width, line, lumenFieldSetStacks(width.toDp(), largeText))
            val placeables = measurables.mapIndexed { index, measurable ->
                measurable.measure(Constraints.fixedWidth(grid[index].width))
            }
            val heights = IntArray((grid.lastOrNull()?.row ?: -1) + 1)
            grid.forEachIndexed { index, cell ->
                heights[cell.row] = maxOf(heights[cell.row], placeables[index].height)
            }
            // A child that draws nothing takes no row and no hairline.
            val tops = IntArray(heights.size)
            var bottom = 0
            heights.forEachIndexed { row, height ->
                if (height > 0 && bottom > 0) bottom += line
                tops[row] = bottom
                bottom += height
            }
            drawn = grid.mapIndexedNotNull { index, cell ->
                if (heights[cell.row] == 0) {
                    null
                } else {
                    LumenDrawnCell(cell.start, tops[cell.row], cell.width, heights[cell.row], data[index].slot)
                }
            }

            layout(width, bottom.coerceIn(constraints.minHeight, constraints.maxHeight)) {
                placeables.forEachIndexed { index, placeable ->
                    placeable.placeRelative(grid[index].start, tops[grid[index].row])
                }
            }
        }
    }
}

/** The leading edge of [cell] on screen, which mirrors in right-to-left layouts. */
private fun DrawScope.cellLeft(cell: LumenDrawnCell): Float =
    if (layoutDirection == LayoutDirection.Rtl) size.width - cell.start - cell.width else cell.start.toFloat()

/** Hairlines above and before each cell, and the muted fill of disabled and read-only fields. */
private fun DrawScope.drawJoinedCells(cells: List<LumenDrawnCell>, divider: Color, muted: Color, line: Float) {
    cells.forEach { cell ->
        val left = cellLeft(cell)
        val top = cell.top.toFloat()
        val cellSize = Size(cell.width.toFloat(), cell.height.toFloat())
        if (cell.slot?.muted == true) drawRect(muted, Offset(left, top), cellSize)
        if (cell.top > 0 && cell.start == 0) drawRect(divider, Offset(0f, top - line), Size(size.width, line))
        if (cell.start > 0) {
            val x = if (layoutDirection == LayoutDirection.Rtl) left + cellSize.width else left - line
            drawRect(divider, Offset(x, top), Size(line, cellSize.height))
        }
    }
}

/** The state rings, drawn inside each cell and rounded where the cell meets a corner of the frame. */
private fun DrawScope.drawJoinedRings(cells: List<LumenDrawnCell>, colors: LumenColorPalette, corner: Float) {
    cells.forEach { cell ->
        val slot = cell.slot ?: return@forEach
        val (color, width) = lumenFieldSetRing(colors, slot.focused, slot.invalid) ?: return@forEach
        val stroke = width.toPx()
        val left = cellLeft(cell)
        val right = left + cell.width
        val bottom = cell.top + cell.height
        val radius = CornerRadius((corner - stroke / 2f).coerceAtLeast(0f))

        fun rounded(atSide: Boolean, atEnd: Boolean): CornerRadius = if (atSide && atEnd) radius else CornerRadius.Zero

        val atLeft = left <= 0f
        val atRight = right >= size.width
        val atTop = cell.top == 0
        val atBottom = bottom >= size.height
        val ring = Path().apply {
            addRoundRect(
                RoundRect(
                    rect = Rect(left, cell.top.toFloat(), right, bottom.toFloat()).deflate(stroke / 2f),
                    topLeft = rounded(atLeft, atTop),
                    topRight = rounded(atRight, atTop),
                    bottomRight = rounded(atRight, atBottom),
                    bottomLeft = rounded(atLeft, atBottom)
                )
            )
        }
        drawPath(ring, color, style = Stroke(stroke))
    }
}
